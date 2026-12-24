import { afterEach, describe, expect, it } from "vitest";

import {
  conditionsHold,
  cssIndexOf,
  cssWatcher,
  cssVersion,
  matchingIn,
  triggeredIn,
  viewOf,
} from "../src/core/css-index";
import type { CssEntry, CssIndex } from "../src/core/css-index";
import { sheetRules } from "../src/core/css-rules";
import { motionReduced } from "../src/rules/motion-reduced";
import type { RuleContext } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const contextOf = (): RuleContext => {
  const memo = new Map<string, unknown>();

  const remember = <T>(key: string, create: () => T): T => {
    if (!memo.has(key)) {
      memo.set(key, create());
    }

    return memo.get(key) as T;
  };

  return {
    byId: () => null,
    doc: document,
    hosts: false,
    isOwn: () => false,
    pass: remember,
    passthrough: new Set(),
    shadowRootOf: (el) => el.shadowRoot,
    slice: remember,
    target: "aa",
    win: window,
  };
};

const added: Element[] = [];

const addStyle = (
  css: string,
  parent: ParentNode = document.head
): HTMLStyleElement => {
  const style = document.createElement("style");

  style.textContent = css;
  parent.append(style);
  added.push(style);

  return style;
};

const pendingLink = (at: number): HTMLLinkElement => {
  const link = document.createElement("link");

  link.rel = "stylesheet";
  link.href = `/packages/pomitka/test/gds/assets/stylesheets/tests.css?pending=${at}`;

  return link;
};

const indexFor = (el: Element): CssIndex => cssIndexOf(el, contextOf());

const bySelector = (index: CssIndex, selector: string): CssEntry | undefined =>
  index.entries.find((entry) => entry.selector === selector);

const statesOf = (index: CssIndex, selector: string): string[] => [
  ...(bySelector(index, selector)?.states ?? []),
];

const poke = (value: string): void => {
  const el = document.querySelector<HTMLElement>("#poke");

  if (el) {
    el.dataset.x = value;
  }
};

const fixture = (html: string): HTMLElement => {
  const host = document.createElement("div");

  host.innerHTML = html;
  document.body.append(host);

  return host;
};

const lockedSheet = (href: string, read: () => void): CSSStyleSheet =>
  Object.create(CSSStyleSheet.prototype, {
    cssRules: {
      get: () => {
        read();

        throw new DOMException("cross-origin", "SecurityError");
      },
    },
    href: { value: href },
  }) as CSSStyleSheet;

describe("css index", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;

    for (const el of added.splice(0)) {
      el.remove();
    }

    document.adoptedStyleSheets = [];
    document.body.replaceChildren();
  });

  it("splits selector lists and strips states into subject and trigger", () => {
    addStyle(`
      .menu:hover .sub, .menu:focus-within > .sub { display: block }
      .hover\\:bg-red:hover { background-color: red }
      a:hover::after { content: "x" }
      :not(:hover) > .x { color: red }
      .y::placeholder { color: red }
    `);

    const index = indexFor(document.body);
    const sub = bySelector(index, ".menu:hover .sub");
    const within = bySelector(index, ".menu:focus-within > .sub");
    const escaped = bySelector(index, ".hover\\:bg-red:hover");
    const after = bySelector(index, "a:hover::after");
    const complex = bySelector(index, ":not(:hover) > .x");

    expect(sub).toMatchObject({
      key: ".sub",
      rest: " .sub",
      states: new Set(["hover"]),
      subject: ".menu .sub",
      trigger: ".menu",
      triggerKey: ".menu",
    });

    expect({
      after: [after?.pseudo, after?.subject],
      complete: index.complete,
      complex: [complex?.key, complex?.subject],
      escaped: [escaped?.key, escaped?.subject],
      placeholder: bySelector(index, ".y::placeholder"),
      within: [within?.rest, within?.subject],
    }).toStrictEqual({
      after: ["after", "a"],
      complete: true,
      complex: [".x", null],
      escaped: [".hover:bg-red", ".hover\\:bg-red"],
      placeholder: undefined,
      within: [">.sub", ".menu>.sub"],
    });
  });

  it("records media conditions and evaluates them lazily", () => {
    addStyle(`
      @media (hover: hover) { .a:hover { opacity: 1 } }
      @media (prefers-reduced-motion: reduce) { .b { animation: none } }
      @media (forced-colors: active) { .c { outline: 2px solid } }
      @media (min-width: 1px) { .d:hover { opacity: 1 } }
      @media print { .e:hover { opacity: 1 } }
      @supports (display: grid) { .f:hover { opacity: 1 } }
    `);

    const ctx = contextOf();
    const index = cssIndexOf(document.body, ctx);

    const entry = (selector: string): CssEntry => {
      const found = bySelector(index, selector);

      if (!found) {
        throw new Error(`missing ${selector}`);
      }

      return found;
    };

    expect(entry(".a:hover").mentions).toStrictEqual({
      forced: false,
      hover: true,
      reduced: false,
      scheme: false,
    });

    expect({
      d: entry(".d:hover").mentions.hover,
      forced: entry(".c").mentions.forced,
      reduced: entry(".b").mentions.reduced,
    }).toStrictEqual({ d: false, forced: true, reduced: true });

    expect(
      [".d:hover", ".e:hover", ".f:hover"].map((selector) =>
        conditionsHold(entry(selector), ctx)
      )
    ).toStrictEqual([true, false, true]);
  });

  it("flags safe-area use in any declaration", () => {
    const style = addStyle(".a { color: red }");
    const flags = [indexFor(document.body).safeArea];

    for (const css of [
      ":root { --bottom: env(safe-area-inset-bottom) }",
      ".bar { margin-bottom: calc(8px + env(safe-area-inset-bottom)) }",
      ".bar { padding-block-end: max(1rem, env( safe-area-inset-bottom )) }",
    ]) {
      style.textContent = css;
      flags.push(indexFor(document.body).safeArea);
    }

    expect(flags).toStrictEqual([false, true, true, true]);
  });

  it("records keyframes with the properties they animate", () => {
    addStyle(`
      @keyframes spin { to { transform: rotate(360deg) } }
      @keyframes bounce { 50% { transform: translateY(-25%) } }
      @keyframes pulse { 50% { opacity: .5 } }
    `);

    const { keyframes } = indexFor(document.body);

    expect([
      keyframes.get("spin")?.rotateOnly,
      keyframes.get("bounce")?.rotateOnly,
    ]).toStrictEqual([true, false]);

    expect([...(keyframes.get("pulse")?.props ?? [])]).toStrictEqual([
      "opacity",
    ]);
  });

  it("finds entries by subject and by trigger through the buckets", () => {
    addStyle(`
      .menu:hover .sub { display: block }
      li:hover > ul { display: block }
      #solo:hover { opacity: 1 }
    `);

    const host = fixture(`
      <ul class="menu"><li id="item"><span class="sub">a</span><ul id="inner"></ul></li></ul>
      <p id="solo">b</p>
    `);
    const index = indexFor(host);
    const view = viewOf(index, "test:hover", (entry) =>
      entry.states.has("hover")
    );
    const menu = host.querySelector(".menu");
    const sub = host.querySelector(".sub");
    const item = host.querySelector("#item");
    const inner = host.querySelector("#inner");
    const solo = host.querySelector("#solo");

    if (!(menu && sub && item && inner && solo)) {
      throw new Error("missing fixture");
    }

    expect(
      triggeredIn(menu, view).map((entry) => entry.selector)
    ).toStrictEqual([".menu:hover .sub"]);

    expect(
      triggeredIn(item, view).map((entry) => entry.selector)
    ).toStrictEqual(["li:hover > ul"]);

    expect(
      [sub, inner, solo, menu].map((el) => matchingIn(el, view).hits.length)
    ).toStrictEqual([1, 1, 1, 0]);
  });

  it("reports unmatchable selectors as unsure", () => {
    addStyle(".x:not(:focus-visible) { outline: none }");

    const host = fixture('<button class="x">a</button>');
    const button = host.querySelector("button");

    if (!button) {
      throw new Error("missing fixture");
    }

    const lookup = matchingIn(
      button,
      viewOf(indexFor(button), "test:all", () => true)
    );

    expect(lookup.hits).toHaveLength(0);
    expect(lookup.unsure).toHaveLength(1);
  });

  it("marks the index incomplete when a sheet cannot be read", async () => {
    const other = location.hostname === "localhost" ? "127.0.0.1" : "localhost";
    const link = document.createElement("link");

    link.rel = "stylesheet";
    link.href = `${location.protocol}//${other}:${location.port}/packages/pomitka/test/gds/assets/stylesheets/tests.css`;

    const loaded = new Promise<void>((resolve) => {
      link.addEventListener("load", () => {
        resolve();
      });

      link.addEventListener("error", () => {
        resolve();
      });
    });

    document.head.append(link);
    added.push(link);
    await loaded;

    const unreadable = indexFor(document.body).complete;

    link.remove();

    expect([unreadable, indexFor(document.body).complete]).toStrictEqual([
      false,
      true,
    ]);
  });

  it("marks the first index incomplete while a stylesheet link is loading", () => {
    const host = document.createElement("div");
    const root = host.attachShadow({ mode: "open" });
    const inner = document.createElement("p");

    root.append(pendingLink(1), inner);
    document.body.append(host);
    added.push(host);

    expect(indexFor(inner).complete).toBe(false);
  });

  it("keeps a complete index while a stylesheet added later is loading", () => {
    const before = indexFor(document.body).complete;
    const link = pendingLink(2);

    document.head.append(link);
    added.push(link);

    expect([
      before,
      link.sheet,
      indexFor(document.body).complete,
    ]).toStrictEqual([true, null, true]);
  });

  it("reads shadow root sheets for elements inside the shadow tree", () => {
    const host = fixture("<div id='host'></div>");
    const shadowHost = host.querySelector("#host");

    if (!shadowHost) {
      throw new Error("missing fixture");
    }

    const shadow = shadowHost.attachShadow({ mode: "open" });

    shadow.innerHTML =
      "<style>.in:hover { opacity: 1 }</style><p class='in'>a</p>";

    const inner = shadow.querySelector(".in");

    if (!inner) {
      throw new Error("missing fixture");
    }

    expect(statesOf(indexFor(inner), ".in:hover")).toStrictEqual(["hover"]);
    expect(bySelector(indexFor(document.body), ".in:hover")).toBeUndefined();
  });

  it("reads adopted sheets on the document and on shadow roots", () => {
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(".adopted:hover { opacity: 1 }");
    document.adoptedStyleSheets = [sheet];

    expect(statesOf(indexFor(document.body), ".adopted:hover")).toStrictEqual([
      "hover",
    ]);

    const host = fixture("<div id='host'></div>");
    const shadowHost = host.querySelector("#host");

    if (!shadowHost) {
      throw new Error("missing fixture");
    }

    const shadow = shadowHost.attachShadow({ mode: "open" });
    const own = new CSSStyleSheet();

    own.replaceSync(".shadowed:hover { opacity: 1 }");
    shadow.adoptedStyleSheets = [own];
    shadow.innerHTML = "<p>a</p>";

    const inner = shadow.querySelector("p");

    if (!inner) {
      throw new Error("missing fixture");
    }

    expect(statesOf(indexFor(inner), ".shadowed:hover")).toStrictEqual([
      "hover",
    ]);
  });

  it("picks up insertRule on the next pass and bumps the version", () => {
    const style = addStyle(".a { color: red }");
    const first = indexFor(document.body);

    const cssMoved = cssWatcher();

    expect(indexFor(document.body)).toBe(first);

    const quiet = cssMoved(document);

    style.sheet?.insertRule(".b:hover { opacity: 1 }", 1);

    expect([quiet, cssMoved(document), cssMoved(document)]).toStrictEqual([
      false,
      true,
      false,
    ]);

    const before = cssVersion(document);
    const next = indexFor(document.body);

    expect(next).not.toBe(first);
    expect(statesOf(next, ".b:hover")).toStrictEqual(["hover"]);
    expect(cssVersion(document)).toBe(before + 1);
  });

  it("keeps a css version per document", () => {
    const other = document.implementation.createHTMLDocument("other");
    const style = other.createElement("style");

    style.textContent = ".a { color: red }";
    other.head.append(style);

    const first = indexFor(other.body);
    const here = cssVersion(document);
    const there = cssVersion(other);

    style.sheet?.insertRule(".b:hover { opacity: 1 }", 1);

    expect(indexFor(other.body)).not.toBe(first);

    expect([cssVersion(document), cssVersion(other)]).toStrictEqual([
      here,
      there + 1,
    ]);
  });

  it("reads a sheet that refuses access only once", () => {
    let reads = 0;

    const locked = lockedSheet("https://example.com/a.css", () => {
      reads += 1;
    });

    expect([sheetRules(locked), sheetRules(locked)]).toStrictEqual([
      null,
      null,
    ]);

    expect(reads).toBe(1);
  });

  it("counts a locked sheet of a font host as empty", () => {
    const fonts = lockedSheet(
      "https://fonts.googleapis.com/css2?family=Inter",
      () => {}
    );

    for (const rules of [sheetRules(fonts), sheetRules(fonts)]) {
      expect(rules).toHaveLength(0);
    }
  });

  it("rechecks elements when rules arrive through insertRule or adoptedStyleSheets", async () => {
    const style = addStyle(".x { color: black }");

    document.body.innerHTML = `
      <section><button class="ring" type="button">a</button><span id="poke"></span></section>
    `;

    engine = await audit("aa", [motionReduced]);

    expect(engine.issues.size).toBe(0);

    style.sheet?.insertRule(
      "@keyframes hop { 50% { transform: translateY(-4px) } }",
      0
    );

    style.sheet?.insertRule(".ring { animation: hop 1s infinite }", 0);
    poke("1");

    await expect.poll(() => engine?.issues.size).toBe(1);

    const fix = new CSSStyleSheet();

    fix.replaceSync(
      "@media (prefers-reduced-motion: reduce) { .ring { animation: none } }"
    );

    document.adoptedStyleSheets = [fix];
    poke("2");

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
