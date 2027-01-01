import { afterEach, describe, expect, it } from "vitest";

import { RESTORE_MS, focusEscape } from "../src/rules/focus-escape";
import { hiddenFocus } from "../src/rules/hidden-focus";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, pressTab } from "./helpers";

const found = (engine: Engine): string[] =>
  [...engine.issues.values()].map(
    ({ data, el, tier }) => `${tier} ${el.id} ${String(data?.count ?? "")}`
  );

const page = (expanded: boolean, mark = ""): string => `
  <div id="behind" ${expanded ? 'aria-hidden="true"' : ""}>
    <a id="docs" href="/docs">Docs</a>
    <button id="save">Save</button>
  </div>
  <label for="animal" ${expanded ? 'aria-hidden="true"' : ""}>Animal</label>
  <input id="animal" role="combobox" aria-expanded="${expanded}" aria-controls="animals">
  ${expanded ? `<ul ${mark} id="animals" role="listbox" aria-label="Suggestions"><li role="option">Cat</li></ul>` : ""}`;

const SENTINEL = '<div tabindex="0" data-testid="sentinelStart"></div>';

const menu = (guard: string, position = "fixed"): string => `
  <div aria-hidden="true">
    <a id="docs" href="/docs">Docs</a>
    <button id="save">Save</button>
  </div>
  <div role="dialog" aria-modal="false" aria-label="Cookies" style="position: fixed; bottom: 0">Cookies</div>
  <div role="presentation" style="position: ${position}; inset: 0">
    ${guard}
    <ul role="menu" aria-label="Actions"><li id="animal" role="menuitem" tabindex="0">Copy</li></ul>
  </div>`;

const PICKER = "position: fixed; inset: 0";

const picker = (style: string, attrs = "", beside = ""): string => `
  <div aria-hidden="true">
    <a id="docs" href="/docs">Docs</a>
    <button id="save">Save</button>
  </div>
  ${beside}
  <div style="${style}">
    <div role="dialog" aria-label="Pick a city" ${attrs}>Helsinki</div>
  </div>`;

describe("hidden-focus behind an open layer", () => {
  let engine: Engine | null = null;

  const open = async (
    html: string,
    focus: boolean,
    rule: Rule = hiddenFocus
  ): Promise<Engine> => {
    document.body.innerHTML = html;

    if (focus) {
      document.querySelector<HTMLElement>("#animal")?.focus();
    }

    engine = await audit("aa", [rule]);

    return engine;
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("asks once for the page that the list of a focused combobox hides", async () => {
    expect(found(await open(page(true), true))).toStrictEqual([
      "review docs 2",
    ]);
  });

  it("asks about a list whose library closes it on Tab, and about one that ends in a scroll marker", async () => {
    expect(found(await open(page(true, 'data-rac=""'), true))).toStrictEqual([
      "review docs 2",
    ]);

    engine?.stop();

    expect(
      found(await open(page(true, 'data-testid="sentinel"'), true))
    ).toStrictEqual(["review docs 2"]);
  });

  it.each([
    [
      "a focused cookie banner",
      '<div role="dialog" aria-label="Cookies" style="position: fixed; bottom: 0"><button id="animal">Accept</button></div>',
    ],
    [
      "a page that Fluent wraps in guards",
      `<div style="position: relative"><i data-tabster-dummy tabindex="0" aria-hidden="true" style="position: fixed; width: 1px; height: 1px; opacity: 0.001"></i><button id="animal">Save</button></div>`,
    ],
    [
      "a cookie banner over an app laid out as a fixed shell",
      '<div style="position: fixed; inset: 0"><a href="/inbox">Inbox</a></div><div role="dialog" aria-label="Cookies" style="position: fixed; bottom: 0"><button id="animal">Accept</button></div>',
    ],
    [
      "an open combobox in the page",
      '<label for="animal">City</label><input id="animal" role="combobox" aria-expanded="true" aria-controls="cities"><ul id="cities" role="listbox" aria-label="Cities"><li role="option">Rome</li></ul>',
    ],
  ])("fails links hidden in a closed drawer beside %s", async (_name, html) => {
    const drawer =
      '<div aria-hidden="true"><a id="docs" href="/docs">Docs</a><a id="save" href="/save">Save</a></div>';

    expect(
      found(
        await open(
          `${drawer}<main><h1>Orders</h1><p>Two open orders</p></main>${html}`,
          true
        )
      )
    ).toStrictEqual(["certain docs ", "certain save "]);
  });

  it("stays quiet behind a menu whose layer keeps the focus with guards (mui.com)", async () => {
    expect(found(await open(menu(SENTINEL), true))).toStrictEqual([]);
  });

  it("asks once behind a focused menu without guards, and fails when the menu lies in the page or lacks the focus", async () => {
    expect(found(await open(menu(""), true))).toStrictEqual(["review docs 2"]);

    engine?.stop();

    expect(found(await open(menu("", "static"), true))).toStrictEqual([
      "certain docs ",
      "certain save ",
    ]);

    engine?.stop();

    expect(found(await open(menu(SENTINEL), false))).toStrictEqual([
      "certain docs ",
      "certain save ",
    ]);
  });

  it("asks once for the page that an open dialog hides before it takes the focus (biorex.fi)", async () => {
    expect(found(await open(picker(PICKER), false))).toStrictEqual([
      "review docs 2",
    ]);
  });

  it.each([
    ["that is not shown", picker(`${PICKER}; visibility: hidden`)],
    ["that is faded out", picker(`${PICKER}; opacity: 0`)],
    ["that lies in the page", picker("")],
    ["hidden from screen readers too", picker(PICKER, 'aria-hidden="true"')],
    ["that is inert", picker(PICKER, "inert")],
    [
      "folded to nothing",
      picker(PICKER, 'style="height: 0; overflow: hidden"'),
    ],
    [
      "moved off the page",
      picker("position: fixed; top: 0; left: -900px; width: 300px"),
    ],
    [
      "beside content that stays open",
      picker(PICKER, "", "<main><h1>Orders</h1><p>Two open orders</p></main>"),
    ],
  ])(
    "fails hidden links when the page has a dialog %s",
    async (_name, html) => {
      expect(found(await open(html, false))).toStrictEqual([
        "certain docs ",
        "certain save ",
      ]);
    }
  );

  it("fails links hidden beside a combobox that does not hold the focus", async () => {
    expect(found(await open(page(true), false))).toStrictEqual([
      "certain docs ",
      "certain save ",
    ]);
  });

  it("fails the links again once the list closes and leaves them hidden", async () => {
    const engineOf = await open(page(true), true);

    document.querySelector("#animals")?.remove();
    document.querySelector("#animal")?.setAttribute("aria-expanded", "false");

    await expect
      .poll(async () => {
        await engineOf.flushNow();

        return found(engineOf);
      })
      .toStrictEqual(["certain docs ", "certain save "]);
  });

  const tabbed = async (onTab: () => void): Promise<string[]> => {
    const engineOf = await open(menu(SENTINEL), true, focusEscape);
    const layer = document.querySelector('[role="presentation"]');

    layer?.addEventListener("focusout", onTab, { once: true });

    layer?.append(
      Object.assign(document.createElement("a"), {
        href: "#after",
        textContent: "After",
      })
    );

    await pressTab();

    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, RESTORE_MS * 2);
    });

    await engineOf.flushNow();

    return [...engineOf.issues.values()].map(
      ({ data, tier }) => `${tier} ${String(data?.target)}`
    );
  };

  it("asks about a layer with guards once Tab really lands on the page it hides", async () => {
    await expect(
      tabbed(() => {
        document.querySelector<HTMLElement>("#docs")?.focus();
      })
    ).resolves.toStrictEqual(["review a#docs"]);
  });

  it("stays quiet when Tab leaves a cookie banner for a link in a closed drawer, which hidden-focus fails", async () => {
    const engineOf = await open(
      '<main><h1>Orders</h1><p>Two open orders</p></main><div role="dialog" aria-label="Cookies" style="position: fixed; bottom: 0"><button id="animal">Accept</button></div><div aria-hidden="true"><a id="docs" href="/docs">Docs</a></div>',
      true,
      focusEscape
    );

    await pressTab();

    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, RESTORE_MS * 2);
    });

    await engineOf.flushNow();

    expect(found(engineOf)).toStrictEqual([]);
  });

  it("stays quiet when Tab closes the layer or reaches content that is not hidden", async () => {
    await expect(
      tabbed(() => {
        document.querySelector('[role="presentation"]')?.remove();

        document
          .querySelector('[aria-hidden="true"]')
          ?.removeAttribute("aria-hidden");

        document.querySelector<HTMLElement>("#docs")?.focus();
      })
    ).resolves.toStrictEqual([]);

    engine?.stop();

    await expect(
      tabbed(() => {
        document.body.dataset.tabbed = "";
      })
    ).resolves.toStrictEqual([]);
  });
});
