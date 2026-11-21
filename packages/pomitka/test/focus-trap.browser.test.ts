import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { keyboardTrap } from "../src/rules/keyboard-trap";
import type { Engine } from "../src/watch/engine";
import { audit, pressTab } from "./helpers";

const QUIET_MS = 150;
const POLL = { interval: 50, timeout: 4000 };

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const tabThrough = async (presses: number): Promise<void> => {
  for (let press = 0; press < presses; press += 1) {
    await pressTab();
    await pause(QUIET_MS);
  }
};

const escape = async (): Promise<void> => {
  await userEvent.keyboard("{Escape}");
  await pause(QUIET_MS);
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const trapTab = (container: HTMLElement): void => {
  container.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") {
      return;
    }

    const items = [...container.querySelectorAll<HTMLElement>("button")];
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = items.at(
      (index + (event.shiftKey ? -1 : 1) + items.length) % items.length
    );

    event.preventDefault();
    next?.focus();
  });
};

const eatTab = (el: HTMLElement): void => {
  el.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
    }
  });
};

const OUTSIDE =
  '<button id="before" style="display: block">before</button><button id="after" style="display: block">after</button>';

describe("live keyboard trap check", () => {
  let engine: Engine | null = null;

  const run = async (html: string): Promise<Engine> => {
    document.body.innerHTML = html;
    engine = await audit("aa", [keyboardTrap]);

    return engine;
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("asks about a widget that cycles tab between its own buttons", async () => {
    const current = await run(
      `${OUTSIDE}<div id="trap"><button id="one">one</button><button id="two">two</button></div>`
    );

    trapTab(element("#trap"));
    element("#one").focus();

    await tabThrough(5);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["trap:keyboard-trap:review"]);
  });

  it("asks about a field that swallows tab", async () => {
    const current = await run(`${OUTSIDE}<input id="field" aria-label="code">`);

    eatTab(element("#field"));
    element("#field").focus();

    await tabThrough(4);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["field:keyboard-trap:review"]);
  });

  it("clears once tab moves on", async () => {
    const current = await run(`${OUTSIDE}<input id="field" aria-label="code">`);
    let eat = true;

    element("#field").addEventListener("keydown", (event) => {
      if (event.key === "Tab" && eat) {
        event.preventDefault();
      }
    });

    element("#field").focus();

    await tabThrough(4);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["field:keyboard-trap:review"]);

    eat = false;
    await tabThrough(1);

    await expect.poll(() => findings(current), POLL).toStrictEqual([]);
  });

  it("accepts plain tabbing through a short page", async () => {
    const current = await run(
      `${OUTSIDE}<a id="link" href="#x">link</a><input id="field" aria-label="name">`
    );

    element("#before").focus();
    await tabThrough(10);

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts a focus trap inside an aria-modal dialog", async () => {
    const current = await run(
      `${OUTSIDE}<div id="trap" role="dialog" aria-modal="true" aria-label="settings"><button id="one">one</button><button id="two">two</button></div>`
    );

    trapTab(element("#trap"));
    element("#one").focus();
    await tabThrough(6);
    await escape();
    await tabThrough(4);

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts a native modal dialog", async () => {
    const current = await run(
      `${OUTSIDE}<dialog id="modal"><button id="one">one</button><button id="two">two</button></dialog>`
    );
    const dialog = element("#modal");

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
    });

    if (dialog instanceof HTMLDialogElement) {
      dialog.showModal();
    }

    element("#one").focus();
    await tabThrough(6);

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts a menu that eats tab while the page behind is hidden", async () => {
    const current = await run(
      `<div id="page" aria-hidden="true">${OUTSIDE}</div><div id="menu" role="menu"><div id="item" role="menuitem" tabindex="-1">profile</div></div>`
    );

    eatTab(element("#menu"));
    element("#item").focus();
    await tabThrough(6);

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts a menu that eats tab and closes on escape", async () => {
    const current = await run(
      `${OUTSIDE}<div id="menu" role="menu"><div id="item" role="menuitem" tabindex="-1">profile</div></div>`
    );
    const menu = element("#menu");

    eatTab(menu);

    menu.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        menu.hidden = true;
        element("#before").focus();
      }
    });

    element("#item").focus();
    await tabThrough(6);
    await escape();
    await tabThrough(2);

    expect(findings(current)).toStrictEqual([]);
  });

  it("asks about a menu that eats tab and ignores escape", async () => {
    const current = await run(
      `${OUTSIDE}<div id="menu" role="menu"><div id="item" role="menuitem" tabindex="-1">profile</div></div>`
    );

    eatTab(element("#menu"));
    element("#item").focus();
    await tabThrough(4);
    expect(findings(current)).toStrictEqual([]);

    await escape();
    await tabThrough(4);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["item:keyboard-trap:review"]);
  });

  it("accepts an editor that indents on tab and lets go after escape", async () => {
    const current = await run(
      `${OUTSIDE}<div id="editor" class="cm-editor"><div id="content" class="cm-content" contenteditable="true" role="textbox" aria-multiline="true" aria-label="code">x</div></div>`
    );
    const content = element("#content");
    let released = false;

    content.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        released = true;

        return;
      }

      if (event.key === "Tab" && !released) {
        event.preventDefault();
      }

      released = false;
    });

    content.focus();
    await tabThrough(6);
    await escape();
    await tabThrough(2);

    expect(findings(current)).toStrictEqual([]);
  });

  it("asks about an editor that keeps tab after escape", async () => {
    const current = await run(
      `${OUTSIDE}<textarea id="editor" aria-label="code"></textarea>`
    );

    eatTab(element("#editor"));
    element("#editor").focus();
    await tabThrough(4);
    await escape();
    await tabThrough(4);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["editor:keyboard-trap:review"]);
  });

  it("accepts an editor that tells people how to leave", async () => {
    const current = await run(
      `${OUTSIDE}<textarea id="editor" aria-label="code" aria-describedby="hint"></textarea><p id="hint">press control m to move focus with tab</p>`
    );

    eatTab(element("#editor"));
    element("#editor").focus();
    await tabThrough(4);
    await escape();
    await tabThrough(4);

    expect(findings(current)).toStrictEqual([]);
  });

  it("ignores tab events a script sends", async () => {
    const current = await run(`${OUTSIDE}<input id="field" aria-label="code">`);
    const field = element("#field");

    eatTab(field);
    field.focus();

    for (let press = 0; press < 8; press += 1) {
      field.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, key: "Tab" })
      );

      await pause(30);
    }

    await pause(300);

    expect(findings(current)).toStrictEqual([]);
  });
});
