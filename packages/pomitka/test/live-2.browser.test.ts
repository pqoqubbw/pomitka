import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { nextFrame, wait } from "../src/live/keyboard";
import {
  characterShortcuts,
  EFFECT_MS,
} from "../src/rules/character-shortcuts";
import { focusAppearance } from "../src/rules/focus-appearance";
import { focusNavigation } from "../src/rules/focus-navigation";
import {
  inputNavigates,
  WINDOW_MS as CHANGE_MS,
} from "../src/rules/input-navigates";
import { AFTER_MS, pasteBlocked } from "../src/rules/paste-blocked";
import type { Rule, Target } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer, pressTab } from "./helpers";

const POLL = { interval: 50, timeout: 4000 };
const MARGIN_MS = 50;
const LONG = 40_000;

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const field = (selector: string): HTMLInputElement => {
  const el = element(selector);

  if (!(el instanceof HTMLInputElement)) {
    throw new TypeError(`${selector} is not an input`);
  }

  return el;
};

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id || issue.el.localName}:${issue.rule}:${issue.tier}`
    )
    .toSorted();

const settleFrames = async (): Promise<void> => {
  await nextFrame();
  await nextFrame();
  await nextFrame();
};

const tabThrough = async (presses: number): Promise<void> => {
  for (let press = 0; press < presses; press += 1) {
    await pressTab();
    await settleFrames();
  }
};

const addStyle = (css: string): void => {
  const style = document.createElement("style");

  style.dataset.test = "";
  style.textContent = css;
  document.head.append(style);
};

const attempts: string[] = [];
const opened: string[] = [];
const nativeOpen = window.open;
const startUrl = location.href;

const guard = (event: NavigateEvent): void => {
  if (!event.destination.sameDocument) {
    attempts.push(new URL(event.destination.url).pathname);
    event.preventDefault();
  }
};

let engine: Engine | null = null;

const run = async (
  html: string,
  target: Target,
  rules: readonly Rule[]
): Promise<Engine> => {
  document.body.innerHTML = `<span id="start" tabindex="-1"></span>${html}`;
  engine = await audit(target, rules);
  element("#start").focus();

  return engine;
};

const APPEARANCE_STYLE = `
  .fa { border: 0; background: rgb(255 255 255); color: rgb(0 0 0); padding: 4px 8px; margin: 16px; font: 14px/20px sans-serif; outline: none; }
  #thin:focus-visible { outline: 1px solid #ccc; }
  #faint:focus-visible { outline: 2px solid #ddd; }
  #inset:focus-visible { outline: 2px solid #000; outline-offset: -2px; }
  #auto:focus-visible { outline: auto; }
  #far { width: 20px; height: 20px; padding: 0; margin: 24px; }
  #far:focus-visible { outline: 1px solid #000; outline-offset: 10px; }
  .ring:focus-visible { outline: 2px solid #000; }
  #fraction:focus-visible { outline: 2px solid #000; outline-offset: 2px; }
  #drawn-in:focus-visible { outline: 3px solid #000; outline-offset: -3px; }
  #solid:focus-visible { outline: 2px solid #000; }
  #mixed:focus-visible { outline: 1px solid #000; background: rgb(220 220 255); }
  #dotted:focus-visible { outline: 2px dotted #000; }
  #wrap { outline: none; }
  #wrap:focus-visible { outline: 1px solid #000; }
  #flag:focus-visible { outline: 1px solid #ccc; }
`;

const US_STRIPES = Array.from(
  { length: 13 },
  (_, row) =>
    `<rect y="${row * 10}" width="247" height="10" fill="${row % 2 === 0 ? "#b22234" : "#fff"}"></rect>`
).join("");

const US_STARS = Array.from({ length: 9 }, (_, row) =>
  Array.from(
    { length: row % 2 === 0 ? 6 : 5 },
    (__, column) =>
      `<circle cx="${8 + column * 16 + (row % 2) * 8}" cy="${4 + row * 7.5}" r="2.5" fill="#fff"></circle>`
  ).join("")
).join("");

const US_FLAG = `<svg viewBox="0 0 247 130" width="19" height="10" aria-hidden="true">${US_STRIPES}<rect width="99" height="70" fill="#3c3b6e"></rect>${US_STARS}</svg>`;

const APPEARANCE = `<section>
  <button class="fa" id="thin" data-expect-aaa="focus-appearance:certain">thin</button>
  <button class="fa" id="faint" data-expect-aaa="focus-appearance:certain">faint</button>
  <button class="fa" id="inset" data-expect-aaa="focus-appearance:certain">inset</button>
  <button class="fa" id="auto">auto</button>
  <button class="fa" id="far"></button>
  <button class="fa" id="solid">solid</button>
  <button class="fa" id="flag" aria-label="English (US)" data-expect-aaa="focus-appearance:review">${US_FLAG}</button>
  <button class="fa" id="mixed" data-expect-aaa="focus-appearance:review">mixed</button>
  <button class="fa" id="dotted" data-expect-aaa="focus-appearance:review">dotted</button>
  <p style="width: 80px; margin: 16px"><a id="wrap" href="#wrap" data-expect-aaa="focus-appearance:review">a link that wraps over lines</a></p>
  <div style="overflow: hidden; width: 90px; margin: 16px"><button class="fa ring" id="cut" style="margin: 0; width: 90px" data-expect-aaa="focus-appearance:certain">cut</button></div>
  <div style="overflow: hidden; width: 90px; padding: 4px; margin: 16px"><button class="fa ring" id="roomy" style="margin: 0; width: 90px">roomy</button></div>
  <div style="overflow: auto; width: 90px; height: 60px; margin: 16px"><div style="padding: 8px; height: 200px"><button class="fa ring" id="scrolled" style="margin: 0">s</button></div></div>
  <div style="position: relative; height: 40px; margin: 16px"><div style="overflow: hidden; width: 90px; height: 24px"><button class="fa ring" id="free" style="position: absolute; left: 0; top: 4px; margin: 0; width: 90px">free</button></div></div>
  <div id="log" style="display: flex; flex-direction: column-reverse; overflow: auto; width: 140px; height: 90px; margin: 16px"><div style="flex: none; height: 200px"></div><div style="flex: none; padding: 20px"><button class="fa ring" id="upward" style="margin: 0; width: 90px">up</button></div><div style="flex: none; height: 200px"></div></div>
  <div style="margin: 16px"><span style="overflow: hidden"><button class="fa ring" id="inline" style="margin: 0">inline</button></span></div>
  <div style="display: contents; overflow: hidden"><button class="fa ring" id="contents">contents</button></div>
  <div style="overflow: hidden; width: 200.4px; padding: 4px; margin: 16px"><button class="fa" id="fraction" style="display: block; margin: 0; width: 200.4px; height: 40.4px">fraction</button></div>
  <div style="overflow: hidden; width: 90px; margin: 16px"><button class="fa" id="drawn-in" style="margin: 0; width: 90px">in</button></div>
  <button class="fa" id="end">end</button>
</section>`;

const APPEARANCE_STOPS = 20;

const LOGIN = '<input type="email" autocomplete="username" aria-label="email">';

const PASTE = `<section>
  <form>${LOGIN}<input id="current" type="password" autocomplete="current-password" aria-label="password" onpaste="return false" data-expect="paste-blocked:certain"></form>
  <form>${LOGIN}<input id="before" type="password" aria-label="password" data-expect="paste-blocked:certain"></form>
  <form>${LOGIN}<input id="wipe" type="password" aria-label="password" onpaste="setTimeout(() => { this.value = '' }, 0)" data-expect="paste-blocked:certain"></form>
  <form>${LOGIN}<input id="open" type="password" autocomplete="current-password" aria-label="password"></form>
  <form><input id="signup" type="password" autocomplete="new-password" aria-label="new password" onpaste="return false" data-expect="paste-blocked:review"></form>
  <form>${LOGIN}<input id="change" type="password" autocomplete="current-password" aria-label="current password" onpaste="return false" data-expect="paste-blocked:review"><input type="password" autocomplete="new-password" aria-label="new password"></form>
  <form>${LOGIN}<input id="full" type="password" autocomplete="current-password" aria-label="password" maxlength="4" value="abcd" onpaste="return false"></form>
  <form>${LOGIN}<input id="mask" type="password" autocomplete="current-password" aria-label="password"></form>
  <form>${LOGIN}<input id="locked" type="password" autocomplete="current-password" aria-label="password" readonly onpaste="return false"></form>
  <form>${LOGIN}<input id="same" type="password" autocomplete="current-password" aria-label="password" value="hunter2" onpaste="return false"></form>
  <form>${LOGIN}<input id="passkey" type="password" aria-label="password" onpaste="return false" data-expect="paste-blocked:review"><button type="button">sign in with a passkey</button></form>
  <form><input aria-label="smtp host"><input id="smtp" type="password" autocomplete="off" aria-label="smtp password" onpaste="return false" data-expect="paste-blocked:review"></form>
  <form><input autocomplete="username" aria-label="user name"><input id="named" type="password" aria-label="password" onpaste="return false" data-expect="paste-blocked:certain"></form>
  <form><input autocomplete="email" aria-label="email"><input id="mail" type="password" aria-label="password" onpaste="return false" data-expect="paste-blocked:certain"></form>
  <form>${LOGIN}<input id="search" aria-label="search" onpaste="return false"></form>
  <form>${LOGIN}<input id="second" type="password" autocomplete="current-password" aria-label="password" onpaste="return false" data-expect="paste-blocked:certain"><input maxlength="1" aria-label="digit 1"><input maxlength="1" aria-label="digit 2"><input maxlength="1" aria-label="digit 3"><input maxlength="1" aria-label="digit 4"></form>
  <form>${LOGIN}<input id="synthetic" type="password" autocomplete="current-password" aria-label="password" onpaste="return false"></form>
  <fieldset id="code"><legend>code</legend>
    <input id="d1" maxlength="1" aria-label="digit 1" data-expect="paste-blocked:review"><input maxlength="1" aria-label="digit 2"><input maxlength="1" aria-label="digit 3"><input maxlength="1" aria-label="digit 4"><input maxlength="1" aria-label="digit 5"><input maxlength="1" aria-label="digit 6">
  </fieldset>
  <fieldset id="spread"><legend>spread</legend>
    <input id="s1" maxlength="1" aria-label="digit 1"><input maxlength="1" aria-label="digit 2"><input maxlength="1" aria-label="digit 3"><input maxlength="1" aria-label="digit 4"><input maxlength="1" aria-label="digit 5"><input maxlength="1" aria-label="digit 6">
  </fieldset>
</section>`;

const copyText = async (): Promise<void> => {
  const source = document.createElement("input");

  source.value = "hunter2";
  document.body.prepend(source);
  source.focus();
  source.select();
  await userEvent.copy();
  source.remove();
};

const pasteInto = async (selector: string, selectAll = false) => {
  const input = field(selector);

  input.focus();

  if (selectAll) {
    input.select();
  } else {
    input.setSelectionRange(input.value.length, input.value.length);
  }

  await userEvent.paste();
  await nextFrame();
  await nextFrame();
  await wait(AFTER_MS + MARGIN_MS);
};

const wirePaste = (): void => {
  element("#before").addEventListener("beforeinput", (event) => {
    if (event.inputType === "insertFromPaste") {
      event.preventDefault();
    }
  });

  const mask = field("#mask");

  mask.addEventListener("paste", (event) => {
    const text = event.clipboardData?.getData("text/plain") ?? "";

    event.preventDefault();

    requestAnimationFrame(() => {
      mask.value = text;
    });
  });

  const boxes = [
    ...document.querySelectorAll<HTMLInputElement>("#spread input"),
  ];

  boxes[0]?.addEventListener("paste", (event) => {
    const text = event.clipboardData?.getData("text/plain") ?? "";

    event.preventDefault();

    for (const [index, box] of boxes.entries()) {
      box.value = text[index] ?? "";
    }
  });
};

describe("live interaction checks", () => {
  beforeEach(async () => {
    await parkPointer();
    attempts.length = 0;
    opened.length = 0;

    window.open = (url?: string | URL): Window | null => {
      opened.push(String(url));

      return null;
    };

    window.navigation.addEventListener("navigate", guard);
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.head.querySelector("style[data-test]")?.remove();
    document.documentElement.style.removeProperty("color-scheme");
    window.navigation.removeEventListener("navigate", guard);
    window.open = nativeOpen;
    history.replaceState(null, "", startUrl);
  });

  describe("focus appearance", () => {
    it(
      "flags a lone thin or faint outline and reviews the rest at aaa",
      async () => {
        addStyle(APPEARANCE_STYLE);

        const current = await run(APPEARANCE, "aaa", [focusAppearance]);

        await tabThrough(APPEARANCE_STOPS);
        await current.flushNow();

        await expect
          .poll(() => mismatches(current, "aaa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "stays quiet at aa and starts when the level switches to aaa",
      async () => {
        addStyle(APPEARANCE_STYLE);

        const current = await run(APPEARANCE, "aa", [focusAppearance]);

        await tabThrough(APPEARANCE_STOPS);
        await current.flushNow();

        expect(findings(current)).toStrictEqual([]);

        current.setTarget("aaa");
        element("#start").focus();

        await tabThrough(APPEARANCE_STOPS);

        await expect
          .poll(() => mismatches(current, "aaa"), POLL)
          .toStrictEqual([]);

        current.setTarget("aa");

        await expect.poll(() => findings(current), POLL).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("focus appearance edges", () => {
    it(
      "reviews an outline on an unknown dark background and skips a hovered element",
      async () => {
        addStyle(`${APPEARANCE_STYLE}
          .fa:hover { background: rgb(240 240 240); }
          #light:focus-visible { outline: 2px solid rgb(250 250 250); }
          #hovered:focus-visible { outline: 1px solid #ccc; }
        `);

        document.documentElement.style.colorScheme = "dark";

        const current = await run(
          `<div><button class="fa" id="light">light</button></div><div><button class="fa" id="hovered">hovered</button></div><div><button class="fa" id="after">after</button></div>`,
          "aaa",
          [focusAppearance]
        );

        try {
          await tabThrough(2);
          await userEvent.hover(element("#hovered"));
          await tabThrough(1);
          await current.flushNow();

          await expect
            .poll(() => findings(current), POLL)
            .toStrictEqual(["light:focus-appearance:review"]);
        } finally {
          await parkPointer();
        }
      },
      LONG
    );

    it(
      "skips a focusable canvas and reviews the rest of its page",
      async () => {
        addStyle(
          `${APPEARANCE_STYLE} #canvas:focus-visible, #after:focus-visible { outline: 1px solid #ccc; }`
        );

        const current = await run(
          `<div><canvas class="fa" id="canvas" tabindex="0" width="40" height="20"></canvas></div><div><button class="fa" id="after">after</button></div><div><button class="fa" id="end">end</button></div>`,
          "aaa",
          [focusAppearance]
        );

        await tabThrough(3);
        await current.flushNow();

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["after:focus-appearance:review"]);
      },
      LONG
    );
  });

  describe("focus navigation", () => {
    it(
      "flags tab focus that loads a page, submits or opens a window",
      async () => {
        const current = await run(
          `<section>
            <input id="go" aria-label="go" onfocus="location.href = '/other.html'" data-expect="focus-navigation:certain">
            <a id="pop" href="#pop" onfocus="window.open('/popup')" data-expect="focus-navigation:certain">pop</a>
            <form action="/sent"><input id="send" aria-label="send" onfocus="this.form.requestSubmit()" data-expect="focus-navigation:certain"></form>
            <button id="tabs" onfocus="history.replaceState(null, '', '?tab=2')">tabs</button>
            <button id="hash" onfocus="location.hash = 'two'">hash</button>
            <button id="push" onfocus="history.pushState(null, '', '?route=1')">push</button>
            <button id="late" onfocus="setTimeout(() => {}, 0)">late</button>
          </section>`,
          "aa",
          [focusNavigation]
        );

        await tabThrough(7);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect(attempts).toContain("/other.html");
        expect(attempts).toContain("/sent");
        expect(opened).toStrictEqual(["/popup"]);
      },
      LONG
    );

    it(
      "ignores focus moved by a click, by script or a link opened with enter",
      async () => {
        const current = await run(
          `<section>
            <button id="clicker">clicker</button>
            <input id="field" aria-label="field">
            <a id="link" href="/linked">link</a>
            <a id="opener" href="/x" onclick="event.preventDefault(); window.open('/opened')">opener</a>
            <input id="query" aria-label="query">
          </section>`,
          "aa",
          [focusNavigation]
        );

        element("#clicker").addEventListener("click", () => {
          element("#field").focus();
          location.href = "/clicked";
        });

        await userEvent.click(element("#clicker"));
        await nextFrame();

        element("#field").blur();
        element("#field").focus();
        location.href = "/scripted";

        await nextFrame();
        await tabThrough(1);
        await userEvent.keyboard("{Enter}");
        await nextFrame();
        await tabThrough(1);
        await userEvent.keyboard("{Enter}");
        await nextFrame();

        element("#query").addEventListener("keydown", (event) => {
          if (event.key === "Enter") {
            element("#field").focus();
            location.href = "/searched";
          }
        });

        element("#query").focus();
        await userEvent.keyboard("{Enter}");
        await nextFrame();
        await current.flushNow();

        expect(attempts).toContain("/searched");
        expect(attempts).toContain("/clicked");
        expect(attempts).toContain("/scripted");
        expect(opened).toStrictEqual(["/opened"]);
        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("input navigates", () => {
    it(
      "asks about a field that navigates or opens a window on change",
      async () => {
        const current = await run(
          `<section>
            <input type="checkbox" id="filter" aria-label="filter" onchange="location.href = '/filtered'" data-expect="input-navigates:review">
            <label><input type="radio" name="size" id="small" onchange="window.open('/popup')" data-expect="input-navigates:review"> small</label>
            <input type="checkbox" id="quiet" aria-label="quiet" onchange="this.dataset.on = String(this.checked)">
            <input type="checkbox" id="slow" aria-label="slow" onchange="setTimeout(() => { location.href = '/late' }, 700)">
            <select id="pick" aria-label="pick" onchange="location.href = '/picked'"><option>a</option><option>b</option></select>
            <form action="/applied"><input type="checkbox" id="option" aria-label="option"><button id="apply">apply</button></form>
          </section>`,
          "aa",
          [inputNavigates]
        );

        await userEvent.click(element("#filter"));
        await wait(CHANGE_MS + MARGIN_MS);
        await userEvent.click(element("#small"));
        await wait(CHANGE_MS + MARGIN_MS);
        await userEvent.click(element("#quiet"));
        await wait(CHANGE_MS + MARGIN_MS);
        await userEvent.click(element("#slow"));
        await expect.poll(() => attempts, POLL).toContain("/late");

        const pick = element("#pick");

        if (pick instanceof HTMLSelectElement) {
          pick.value = "b";
        }

        pick.dispatchEvent(new Event("change", { bubbles: true }));

        await userEvent.click(element("#option"));
        await userEvent.click(element("#apply"));
        await wait(CHANGE_MS + MARGIN_MS);
        await current.flushNow();

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect(attempts).toStrictEqual([
          "/filtered",
          "/late",
          "/picked",
          "/applied",
        ]);

        expect(opened).toStrictEqual(["/popup"]);
      },
      LONG
    );
  });

  describe("character shortcuts", () => {
    it(
      "asks about a letter key that the page handles",
      async () => {
        const current = await run(
          `<section>
            <input id="text" aria-label="text">
            <div id="list" role="listbox" tabindex="0" aria-label="list"><div role="option" aria-selected="true">one</div></div>
            <button id="focus">focus</button>
          </section>`,
          "aa",
          [characterShortcuts]
        );

        document.addEventListener("keydown", (event) => {
          if (event.key === "j") {
            event.preventDefault();
          }
        });

        element("#text").focus();
        await userEvent.keyboard("j");
        element("#list").focus();
        await userEvent.keyboard("j");
        element("#focus").focus();
        await userEvent.keyboard("{Control>}j{/Control}");
        await userEvent.keyboard("x");
        await wait(EFFECT_MS + MARGIN_MS);
        await current.flushNow();

        expect(findings(current)).toStrictEqual([]);

        await userEvent.keyboard("j");

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["focus:character-shortcuts:review"]);

        await userEvent.keyboard("j");
        await wait(EFFECT_MS + MARGIN_MS);
        await current.flushNow();

        expect(findings(current)).toHaveLength(1);
      },
      LONG
    );

    it(
      "reports a key that opens a panel on the page itself",
      async () => {
        const current = await run(
          '<section><div id="help" hidden>help</div></section>',
          "aa",
          [characterShortcuts]
        );

        document.addEventListener("keydown", (event) => {
          if (event.key === "?") {
            element("#help").hidden = false;
          }
        });

        element("#start").blur();
        await userEvent.keyboard("?");

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["html:character-shortcuts:review"]);
      },
      LONG
    );

    it(
      "reports a key that moves focus",
      async () => {
        const current = await run(
          '<section><button id="one">one</button><button id="two">two</button></section>',
          "aa",
          [characterShortcuts]
        );

        document.addEventListener("keydown", (event) => {
          if (event.key === "n") {
            element("#two").focus();
          }
        });

        element("#one").focus();
        await userEvent.keyboard("n");

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["one:character-shortcuts:review"]);
      },
      LONG
    );

    it(
      "ignores keys on a page that keeps changing by itself",
      async () => {
        const current = await run(
          '<section><p id="clock">0</p><button id="idle">idle</button></section>',
          "aa",
          [characterShortcuts]
        );
        const clock = element("#clock");
        const ticker = setInterval(() => {
          clock.textContent = String(Number(clock.textContent) + 1);
        }, 50);

        document.addEventListener("keydown", (event) => {
          if (event.key === "x") {
            clock.dataset.key = "x";
          }
        });

        element("#idle").focus();

        await expect
          .poll(() => Number(clock.textContent), POLL)
          .toBeGreaterThanOrEqual(2);

        await userEvent.keyboard("q");
        await userEvent.keyboard("x");
        await wait(EFFECT_MS + MARGIN_MS);
        clearInterval(ticker);
        await current.flushNow();

        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("paste blocked", () => {
    it(
      "flags blocked paste in login passwords and reviews the unclear fields",
      async () => {
        await copyText();

        const current = await run(PASTE, "aa", [pasteBlocked]);

        wirePaste();

        for (const selector of [
          "#current",
          "#before",
          "#wipe",
          "#open",
          "#signup",
          "#change",
          "#full",
          "#mask",
          "#locked",
          "#passkey",
          "#smtp",
          "#named",
          "#mail",
          "#search",
          "#second",
          "#d1",
          "#s1",
        ]) {
          await pasteInto(selector);
        }

        await pasteInto("#same", true);

        const synthetic = element("#synthetic");

        synthetic.focus();

        synthetic.dispatchEvent(
          new ClipboardEvent("paste", { bubbles: true, cancelable: true })
        );

        await nextFrame();
        await nextFrame();
        await wait(AFTER_MS + MARGIN_MS);
        await current.flushNow();

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect(field("#open").value).toBe("hunter2");
        expect(field("#mask").value).toBe("hunter2");
      },
      LONG
    );

    it(
      "asks instead of failing when the page offers another account outside the form",
      async () => {
        await copyText();

        const current = await run(
          `<section><button type="button">Continue with Google</button><form>${LOGIN}<input id="sso" type="password" autocomplete="current-password" aria-label="password" onpaste="return false"></form></section>`,
          "aa",
          [pasteBlocked]
        );

        await pasteInto("#sso");

        await expect
          .poll(
            () =>
              [...current.issues.values()].map(
                (issue) => `${issue.el.id}:${issue.tier}`
              ),
            POLL
          )
          .toStrictEqual(["sso:review"]);
      },
      LONG
    );

    it(
      "adds 3.3.9 at aaa",
      async () => {
        await copyText();

        const current = await run(PASTE, "aaa", [pasteBlocked]);

        await pasteInto("#current");

        await expect
          .poll(
            () =>
              [...current.issues.values()]
                .map((issue) => `${issue.el.id}:${issue.wcag}:${issue.level}`)
                .toSorted(),
            POLL
          )
          .toStrictEqual(["current:3.3.8:aa", "current:3.3.9:aaa"]);
      },
      LONG
    );
  });
});
