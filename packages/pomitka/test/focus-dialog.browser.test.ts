import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { dialogFocus } from "../src/rules/dialog-focus";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const ACTION_MS = 1100;
const LONG = 60_000;

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();

const press = async (selector: string, key: string): Promise<void> => {
  element(selector).focus();
  await userEvent.keyboard(key);
  await pause(ACTION_MS);
};

const MODAL = (id: string, inner: string, focus: string): string =>
  `const d = document.createElement('div'); d.id = '${id}'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '${id}'); d.style.cssText = 'position: fixed; top: 20px; left: 20px; background: white; padding: 8px'; d.innerHTML = '${inner}'; document.body.append(d); ${focus}`;

const CLOSABLE = (id: string, restore: string): string =>
  MODAL(
    id,
    "<button class=&quot;close&quot;>close</button>",
    `const opener = this; const close = d.querySelector('.close'); const shut = () => { d.remove(); ${restore} }; close.addEventListener('click', shut); d.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); }); close.focus();`
  );

let engine: Engine | null = null;

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  engine = await audit("aa", rules);

  return engine;
};

describe("live dialog and focus checks", () => {
  beforeEach(async () => {
    await parkPointer();
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  describe("dialog focus", () => {
    it(
      "asks about a modal that leaves focus behind or drops it on close",
      async () => {
        const current = await run(
          `<button id="stay" onclick="${MODAL("stay-modal", "<button>ok</button>", "")}">stay</button>
           <button id="blur" onclick="${MODAL("blur-modal", "<button>ok</button>", "this.blur();")}">blur</button>
           <button id="drop" onclick="${CLOSABLE("drop-modal", "")}">drop</button>`,
          [dialogFocus]
        );

        await press("#stay", "{Enter}");
        element("#stay-modal").hidden = true;
        await press("#blur", "{Enter}");
        element("#blur-modal").hidden = true;
        await press("#drop", "{Enter}");
        await press("#drop-modal .close", "{Escape}");

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual([
            "blur-modal:dialog-focus:review",
            "drop:dialog-focus:review",
            "stay-modal:dialog-focus:review",
          ]);
      },
      LONG
    );

    it(
      "stays quiet on dialogs that move focus in and back",
      async () => {
        const current = await run(
          `<button id="native" onclick="document.getElementById('native-dialog').showModal()">native</button>
           <dialog id="native-dialog"><button id="native-close" onclick="this.closest('dialog').close()">close</button></dialog>
           <button id="good" onclick="${CLOSABLE("good-modal", "opener.focus();")}">good</button>
           <button id="late" onclick="${MODAL("late-modal", "<button class=&quot;first&quot;>ok</button>", "setTimeout(() => d.querySelector('.first').focus(), 150);")}">late</button>
           <button id="mui" onclick="const root = document.createElement('div'); root.setAttribute('role', 'presentation'); root.innerHTML = '<div tabindex=&quot;0&quot; data-testid=&quot;sentinelStart&quot;></div><div id=&quot;mui-container&quot; role=&quot;presentation&quot; tabindex=&quot;-1&quot;><div id=&quot;mui-paper&quot; role=&quot;dialog&quot; aria-modal=&quot;true&quot; aria-label=&quot;mui&quot;><button>ok</button></div></div><div tabindex=&quot;0&quot; data-testid=&quot;sentinelEnd&quot;></div>'; document.body.append(root); document.getElementById('mui-container').focus()">mui</button>
           <button id="alert" onclick="${MODAL("alert-modal", "<button>delete</button><button class=&quot;cancel&quot;>cancel</button>", "d.setAttribute('role', 'alertdialog'); d.querySelector('.cancel').focus();")}">alert</button>
           <button id="plain" onclick="const d = document.createElement('div'); d.id = 'plain-dialog'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'chat'); d.textContent = 'chat'; document.body.append(d)">plain</button>
           <button id="self" onclick="${MODAL("self-modal", "<p>saved</p>", "d.tabIndex = -1; d.focus();")}">self</button>`,
          [dialogFocus]
        );

        await press("#native", "{Enter}");
        await press("#native-close", "{Escape}");
        await press("#good", "{Enter}");
        await press("#good-modal .close", "{Escape}");
        await press("#late", "{Enter}");
        element("#late-modal").remove();
        await press("#mui", "{Enter}");
        element("#mui-container").parentElement?.remove();
        await press("#alert", "{Enter}");
        element("#alert-modal").remove();
        await press("#plain", "{Enter}");
        await press("#self", "{Enter}");
        element("#self-modal").remove();

        const scripted = document.createElement("div");

        scripted.id = "scripted";
        scripted.setAttribute("role", "dialog");
        scripted.setAttribute("aria-modal", "true");
        scripted.textContent = "cookies";
        document.body.append(scripted);
        await pause(ACTION_MS);

        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });
});
