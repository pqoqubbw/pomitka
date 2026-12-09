import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance, Issue } from "../src";
import { labelFor } from "../src/rules/label-for";
import { name } from "../src/rules/name";

const live: Instance[] = [];

const REGISTRY = {
  configurable: true,
  value: window.customElements,
};

const make = (): Instance => {
  const instance = createPomitka({ rules: [name, labelFor] });

  live.push(instance);

  return instance;
};

const elementOf = (
  formAssociated: boolean,
  onConnect: (host: HTMLElement) => void = () => {}
): CustomElementConstructor =>
  class extends HTMLElement {
    static formAssociated = formAssociated;

    connectedCallback(): void {
      onConnect(this);
    }
  };

const summary = (issues: readonly Issue[]): string[] =>
  issues.map((issue) => `${issue.rule}:${issue.tier}`).toSorted();

const ATTACH_LATER_MS = 200;

describe("custom element hosts", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    Object.defineProperty(window, "customElements", REGISTRY);
    document.body.replaceChildren();
  });

  it("finds a root that a defined element attaches later", async () => {
    const tag = `x-lazy-${Math.random().toString(36).slice(2)}`;

    customElements.define(
      tag,
      elementOf(false, (host) => {
        window.setTimeout(() => {
          host.attachShadow({ mode: "open" }).innerHTML = "<button></button>";
        }, ATTACH_LATER_MS);
      })
    );

    document.body.innerHTML = `<${tag}></${tag}>`;

    const instance = make();

    await instance.settled();

    await expect
      .poll(() => summary(instance.issues()), { timeout: 4000 })
      .toStrictEqual(["name:certain"]);
  });

  it("finishes a pass in a world without a custom element registry", async () => {
    const tag = `x-world-${Math.random().toString(36).slice(2)}`;

    customElements.define(`${tag}-field`, elementOf(true));
    customElements.define(`${tag}-box`, elementOf(false));

    Object.defineProperty(window, "customElements", {
      configurable: true,
      value: null,
    });

    document.body.innerHTML = `<${tag}>plain</${tag}><button></button><label for="f">Amount</label><${tag}-field id="f"></${tag}-field><label for="b">Amount</label><${tag}-box id="b"></${tag}-box><label for="u">Amount</label><${tag}-later id="u"></${tag}-later>`;

    const instance = make();
    const settled = await instance.settled(3000);

    expect({
      found: summary(instance.issues()),
      passes: instance.stats().passes > 0,
      settled,
    }).toStrictEqual({
      found: ["label-for:review", "name:certain"],
      passes: true,
      settled: true,
    });
  });
});
