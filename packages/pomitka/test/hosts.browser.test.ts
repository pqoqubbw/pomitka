import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance, Issue } from "../src";
import { name } from "../src/rules/name";

const live: Instance[] = [];

const make = (): Instance => {
  const instance = createPomitka({ rules: [name] });

  live.push(instance);

  return instance;
};

const summary = (issues: readonly Issue[]): string[] =>
  issues.map((issue) => `${issue.rule}:${issue.tier}`).toSorted();

describe("custom element hosts", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("finds a root that a defined element attaches later", async () => {
    const tag = `x-lazy-${Math.random().toString(36).slice(2)}`;

    customElements.define(
      tag,
      class extends HTMLElement {
        connectedCallback(): void {
          window.setTimeout(() => {
            this.attachShadow({ mode: "open" }).innerHTML = "<button></button>";
          }, 200);
        }
      }
    );

    document.body.innerHTML = `<${tag}></${tag}>`;

    const instance = make();

    await instance.settled();

    await expect
      .poll(() => summary(instance.issues()), { timeout: 4000 })
      .toStrictEqual(["name:certain"]);
  });
});
