import { afterEach, describe, expect, it, vi } from "vitest";

import { createPomitka } from "../src";
import type { Instance, Issue } from "../src";
import { animates } from "../src/core/animated";
import { uniqueTarget } from "../src/core/ids";
import { contrast } from "../src/rules/contrast";
import { emptyHeading } from "../src/rules/empty-heading";
import { name } from "../src/rules/name";
import { nonTextContrast } from "../src/rules/non-text-contrast";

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

const refuse = (): never => {
  throw new Error("Disallowed method on ShadowRoot.");
};

const imitate = (shadow: ShadowRoot): void => {
  Object.defineProperties(shadow, {
    adoptedStyleSheets: { value: undefined },
    getAnimations: { value: undefined },
    getElementById: { value: refuse },
    styleSheets: { get: refuse },
  });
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

  it("checks an imitated shadow root without animations, sheets and ids (help.salesforce.com)", async () => {
    const shadow = host(
      "open",
      `<p style="color: rgb(187, 187, 187); background: rgb(255, 255, 255)">Search results</p>
      <span id="label">Close</span>
      <button aria-labelledby="label"></button>
      <button><svg width="20" height="20"><use href="#"></use></svg></button>
      <div style="position: relative; width: 200px; height: 60px; background: #fff">
        <svg style="position: absolute; inset: 0" width="200" height="60"><use href="#"></use><rect width="100" height="60" fill="#000"></rect></svg>
        <p style="position: relative; color: #999">Words here to read</p>
      </div>`
    );
    const errors: string[] = [];

    imitate(shadow);

    const instance = make({});

    instance.subscribe((event) => {
      if (event.type === "error") {
        errors.push(event.message);
      }
    });

    await instance.settled();

    expect([summary(instance.issues()), errors]).toStrictEqual([
      ["contrast:certain", "contrast:review", "name:certain"],
      [],
    ]);
  });

  it("sees the animations of an imitated root whose elements live in a native one", () => {
    const outer = host(
      "open",
      "<style>@keyframes pale { 50% { color: #000 } } p { animation: pale 2s infinite }</style><x-inner></x-inner><p>Pale words</p>"
    );
    const stand = outer
      .querySelector("x-inner")
      ?.attachShadow({ mode: "open" });
    const text = outer.querySelector("p");

    if (!stand || !text) {
      throw new Error("fixture is missing its text");
    }

    imitate(stand);
    vi.spyOn(text, "getRootNode").mockReturnValue(stand);

    expect(animates(text, new Set(["color"]))).toBe(true);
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

  it("rechecks a button when the color of its slotted icon changes", async () => {
    const shadow = host(
      "open",
      '<button type="button" aria-label="Add" style="background:#fff"><slot></slot></button>'
    );

    shadow.host.innerHTML =
      '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="#111" stroke-width="2" d="M5 12h14M12 5v14"/></svg>';

    const instance = make({ rules: [nonTextContrast] });

    await instance.settled();

    const before = summary(instance.issues());

    shadow.host.querySelector("path")?.setAttribute("stroke", "#ddd");
    await instance.settled();

    expect([before, summary(instance.issues())]).toStrictEqual([
      [],
      ["non-text-contrast:certain"],
    ]);
  });

  it("rechecks a button when words arrive in its slot and when they go", async () => {
    const { host: card } = host(
      "open",
      '<button type="button" aria-label="Add" style="background:#fff;color:#111"><svg width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="#ddd" stroke-width="2" d="M5 12h14M12 5v14"/></svg><slot></slot></button>'
    );
    const instance = make({ rules: [nonTextContrast] });
    const seen: string[][] = [];

    await instance.settled();
    seen.push(summary(instance.issues()));

    const word = document.createTextNode("Add");

    card.append(word);
    await instance.settled();
    seen.push(summary(instance.issues()));

    word.data = "";
    await instance.settled();
    seen.push(summary(instance.issues()));

    expect(seen).toStrictEqual([
      ["non-text-contrast:certain"],
      [],
      ["non-text-contrast:certain"],
    ]);
  });

  it("rechecks slotted words when the button around them is turned on", async () => {
    const shadow = host(
      "open",
      '<button type="button" disabled style="background:#fff;color:#bbb"><slot></slot></button>'
    );

    shadow.host.textContent = "Save";

    const instance = make({ rules: [contrast] });

    await instance.settled();

    const before = summary(instance.issues());

    shadow.querySelector("button")?.toggleAttribute("disabled", false);
    await instance.settled();

    expect([before, summary(instance.issues())]).toStrictEqual([
      [],
      ["contrast:certain"],
    ]);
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
