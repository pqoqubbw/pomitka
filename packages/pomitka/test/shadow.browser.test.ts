import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance, Issue } from "../src";
import { uniqueTarget } from "../src/core/ids";
import { contrast } from "../src/rules/contrast";
import { emptyHeading } from "../src/rules/empty-heading";
import { name } from "../src/rules/name";

const live: Instance[] = [];

const make = (options: Parameters<typeof createPomitka>[0]): Instance => {
  const instance = createPomitka({ rules: [name, contrast], ...options });

  live.push(instance);

  return instance;
};

const host = (mode: ShadowRootMode, html: string): ShadowRoot => {
  const el = document.createElement("x-card");

  document.body.append(el);

  const shadow = el.attachShadow({ mode });

  shadow.innerHTML = html;

  return shadow;
};

const summary = (issues: readonly Issue[]): string[] =>
  issues.map((issue) => `${issue.rule}:${issue.tier}`).toSorted();

describe("shadow dom", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("checks open shadow roots, nested ones too", async () => {
    const outer = host("open", "<button></button><div id='slot'></div>");
    const inner = outer.querySelector("#slot")?.attachShadow({ mode: "open" });

    if (!inner) {
      throw new Error("fixture is missing its inner host");
    }

    inner.innerHTML = '<a href="/x"></a>';

    const instance = make({});

    await instance.settled();

    expect(summary(instance.issues())).toStrictEqual([
      "name:certain",
      "name:certain",
    ]);
  });

  it("resolves id references inside the same shadow root", async () => {
    host(
      "open",
      '<span id="label">Close</span><button aria-labelledby="label"></button>'
    );

    const instance = make({});

    await instance.settled();

    expect(instance.issues()).toHaveLength(0);
  });

  it("resolves ids that are not valid css selectors inside a shadow root", async () => {
    const shadow = host(
      "open",
      '<span id="1a">Close</span><span id="a:b">Open</span><button aria-labelledby="1a"></button><button aria-labelledby="a:b"></button>'
    );

    expect(uniqueTarget(shadow, "1a")?.textContent).toBe("Close");
    expect(uniqueTarget(shadow, "a:b")?.textContent).toBe("Open");

    const instance = make({});

    await instance.settled();

    expect(instance.issues()).toHaveLength(0);
  });

  it("sends findings that rely on layout to review inside shadow roots", async () => {
    host("open", "<h2></h2>");

    const instance = make({ rules: [emptyHeading] });

    await instance.settled();

    const [issue] = instance.issues();

    expect(issue?.rule).toBe("empty-heading");
    expect(issue?.tier).toBe("review");
  });

  it("sees changes made inside a shadow root after the first pass", async () => {
    const shadow = host("open", "<p>fine</p>");
    const instance = make({});

    await instance.settled();

    expect(instance.issues()).toHaveLength(0);

    shadow.append(document.createElement("button"));

    await expect
      .poll(() => summary(instance.issues()))
      .toStrictEqual(["name:certain"]);
  });

  it("skips closed shadow roots unless a resolver opens them", async () => {
    const roots = new WeakMap<Element, ShadowRoot>();
    const closed = host("closed", "<button></button>");

    roots.set(closed.host, closed);

    const blind = make({ id: "blind" });

    await blind.settled();

    expect(blind.issues()).toHaveLength(0);

    const seeing = make({
      id: "seeing",
      shadowRootOf: (el) => roots.get(el) ?? el.shadowRoot,
    });

    await seeing.settled();

    expect(summary(seeing.issues())).toStrictEqual(["name:certain"]);
  });

  it("finds shadow roots that custom elements attach after the first pass", async () => {
    const tag = `x-late-${Math.random().toString(36).slice(2)}`;

    document.body.innerHTML = `<${tag}></${tag}>`;

    const instance = make({});

    await instance.settled();

    expect(instance.issues()).toHaveLength(0);

    customElements.define(
      tag,
      class extends HTMLElement {
        constructor() {
          super();
          this.attachShadow({ mode: "open" }).innerHTML = "<button></button>";
        }
      }
    );

    await expect
      .poll(() => summary(instance.issues()), { interval: 20, timeout: 800 })
      .toStrictEqual(["name:certain"]);
  });

  it("rechecks slotted light children when a shadow wrapper hides them", async () => {
    const shadow = host("open", "<div id='wrap'><slot></slot></div>");

    shadow.host.innerHTML = "<button></button>";

    const instance = make({});

    await instance.settled();

    expect(summary(instance.issues())).toStrictEqual(["name:certain"]);

    shadow.querySelector("#wrap")?.setAttribute("aria-hidden", "true");

    await expect
      .poll(() => summary(instance.issues()), { interval: 20, timeout: 800 })
      .toStrictEqual([]);
  });
});
