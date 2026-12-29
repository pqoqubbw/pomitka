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
  <label for="animal">Animal</label>
  <input id="animal" role="combobox" aria-expanded="${expanded}" aria-controls="animals">
  ${expanded ? `<ul ${mark} id="animals" role="listbox" aria-label="Suggestions"><li role="option">Cat</li></ul>` : ""}`;

const SENTINEL = '<div tabindex="0" data-testid="sentinelStart"></div>';

const menu = (guard: string, position = "fixed"): string => `
  <div aria-hidden="true">
    <a id="docs" href="/docs">Docs</a>
    <button id="save">Save</button>
  </div>
  <div role="dialog" aria-modal="false" aria-label="Cookies">Cookies</div>
  <div role="presentation" style="position: ${position}; inset: 0">
    ${guard}
    <ul role="menu" aria-label="Actions"><li id="animal" role="menuitem" tabindex="0">Copy</li></ul>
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

  it("stays quiet for a React Aria list, which closes on Tab (react-aria.adobe.com)", async () => {
    expect(found(await open(page(true, 'data-rac=""'), true))).toStrictEqual(
      []
    );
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

    document.body.append(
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

  it("fails a layer with guards once Tab really lands on the page it hides", async () => {
    await expect(
      tabbed(() => {
        document.querySelector<HTMLElement>("#docs")?.focus();
      })
    ).resolves.toStrictEqual(["certain a#docs"]);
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
