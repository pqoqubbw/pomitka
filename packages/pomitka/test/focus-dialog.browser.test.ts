import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { dialogFocus } from "../src/rules/dialog-focus";
import { focusInvisible } from "../src/rules/focus-invisible";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer, pressTab } from "./helpers";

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

const addStyle = (css: string): void => {
  const style = document.createElement("style");

  style.dataset.test = "";
  style.textContent = css;
  document.head.append(style);
};

const tabThrough = async (presses: number): Promise<void> => {
  for (let count = 0; count < presses; count += 1) {
    await pressTab();
    await pause(400);
  }
};

const SR_ONLY =
  ".sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0; }";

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
    document.head.querySelector("style[data-test]")?.remove();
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

  describe("focus invisible", () => {
    it(
      "asks about tab stops nobody can see",
      async () => {
        addStyle(SR_ONLY);

        const current = await run(
          `<span id="start" tabindex="-1"></span>
           <a id="hidden-link" class="sr-only" href="#main">skip to content</a>
           <button id="ghost" style="opacity: 0">ghost</button>
           <a id="away" href="#away" style="position: absolute; left: -9999px">away</a>
           <div id="faded" style="opacity: 0"><a id="inside" href="#inside">inside</a></div>
           <button id="end">end</button>`,
          [focusInvisible]
        );

        element("#start").focus();
        await tabThrough(5);

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual([
            "away:focus-invisible:review",
            "ghost:focus-invisible:review",
            "hidden-link:focus-invisible:review",
            "inside:focus-invisible:review",
          ]);
      },
      LONG
    );

    it(
      "stays quiet on skip links, custom controls and focus guards",
      async () => {
        addStyle(
          `${SR_ONLY} .skip:focus { position: static; width: auto; height: auto; margin: 0; clip: auto; } .slide { transform: translateY(-200%); transition: transform 150ms; position: absolute; top: 0; } .slide:focus { transform: none; } .peer:focus-visible + span { outline: 2px solid blue; } .fade { opacity: 0; transition: opacity 120ms; } .fade:focus { opacity: 1; }`
        );

        const current = await run(
          `<span id="start" tabindex="-1"></span>
           <a id="skip" class="sr-only skip" href="#main">skip to content</a>
           <a id="slide" class="slide" href="#main">skip again</a>
           <label><input id="peer" class="sr-only peer" type="checkbox"><span>remember me</span></label>
           <label style="position: relative; display: inline-block; padding: 8px">upload<input id="file" type="file" style="position: absolute; inset: 0; opacity: 0"></label>
           <span id="guard" data-radix-focus-guard tabindex="0" style="opacity: 0; position: fixed; outline: none" onfocus="document.getElementById('real').focus()"></span>
           <button id="real">real</button>
           <a id="floated" href="#floated"><img alt="logo" style="float: left; width: 20px; height: 20px" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></a>
           <button id="fade" class="fade">fade in</button>
           <button id="plain">plain</button>`,
          [focusInvisible]
        );

        element("#start").focus();
        await tabThrough(8);

        expect(document.activeElement?.id).toBe("plain");
        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });
});
