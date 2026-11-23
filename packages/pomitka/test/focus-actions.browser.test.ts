import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { ariaStateSync } from "../src/rules/aria-state-sync";
import { pointerCancel } from "../src/rules/pointer-cancel";
import { statusMessage } from "../src/rules/status-message";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const ACTION_MS = 1200;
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

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  engine = await audit("aa", rules);

  return engine;
};

const clickAll = async (selectors: readonly string[]): Promise<void> => {
  for (const selector of selectors) {
    await userEvent.click(element(selector));
    await pause(ACTION_MS);
  }
};

const TOGGLE =
  "const panel = document.getElementById(this.getAttribute('aria-controls')); panel.hidden = !panel.hidden;";

const TOGGLE_BOTH = `${TOGGLE} this.setAttribute('aria-expanded', String(!panel.hidden));`;

const SELECT_TAB =
  "for (const tab of this.parentElement.children) { document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== this; }";

const TOAST = (html: string): string =>
  `const holder = document.createElement('div'); holder.innerHTML = \`${html}\`; document.querySelector('section').append(holder.firstElementChild);`;

describe("live action checks", () => {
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
    window.navigation.removeEventListener("navigate", guard);
    window.open = nativeOpen;
    history.replaceState(null, "", startUrl);
  });

  describe("pointer cancel", () => {
    it(
      "flags a page load, window or submit on the down event",
      async () => {
        const current = await run(
          `<section>
          <button id="down" onpointerdown="location.href = '/pressed.html'" data-expect="pointer-cancel:certain">down</button>
          <a id="mouse" href="#mouse" onmousedown="window.open('/popup')" data-expect="pointer-cancel:certain">mouse</a>
          <form action="/sent"><button id="send" type="button" onmousedown="this.form.requestSubmit()" data-expect="pointer-cancel:certain">send</button></form>
          <div id="route" role="link" tabindex="0" onpointerdown="history.pushState(null, '', '?route=1')" data-expect="pointer-cancel:review">route</div>
        </section>`,
          [pointerCancel]
        );

        await clickAll(["#down", "#mouse", "#send", "#route"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect(attempts).toContain("/pressed.html");
        expect(attempts).toContain("/sent");
        expect(opened).toStrictEqual(["/popup"]);
      },
      LONG
    );

    it(
      "stays quiet on actions that wait for the up event",
      async () => {
        const current = await run(
          `<section>
          <button id="click" onclick="location.href = '/clicked.html'">click</button>
          <a id="link" href="/linked.html">link</a>
          <button id="up" onpointerup="window.open('/up')">up</button>
          <button id="state" onpointerdown="history.replaceState(null, '', '?scroll=1')">state</button>
          <input id="range" type="range" aria-label="volume" onpointerdown="this.value = 80">
          <div id="drag" draggable="true" onpointerdown="this.dataset.held = 'yes'">drag me</div>
          <form action="/form"><button id="submit">submit</button></form>
          <button id="synthetic" onpointerdown="window.open('/synthetic')">synthetic</button>
        </section>`,
          [pointerCancel]
        );

        await clickAll([
          "#click",
          "#link",
          "#up",
          "#state",
          "#range",
          "#drag",
          "#submit",
        ]);

        element("#synthetic").dispatchEvent(
          new PointerEvent("pointerdown", { bubbles: true, isPrimary: true })
        );

        await pause(ACTION_MS);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect(attempts).toContain("/clicked.html");
        expect(attempts).toContain("/form");
        expect(opened).toStrictEqual(["/up", "/synthetic"]);
      },
      LONG
    );
  });

  describe("aria state sync", () => {
    it(
      "flags expanded and selected states that miss a panel change",
      async () => {
        const current = await run(
          `<section>
          <button id="open" aria-expanded="false" aria-controls="p-open" onclick="${TOGGLE}" data-expect="aria-state-sync:certain">open</button>
          <div id="p-open" hidden>details</div>
          <button id="close" aria-expanded="true" aria-controls="p-close" onclick="${TOGGLE}" data-expect="aria-state-sync:certain">close</button>
          <div id="p-close">details</div>
          <button id="two" aria-expanded="false" aria-controls="p-two p-other" onclick="document.getElementById('p-two').hidden = false" data-expect="aria-state-sync:review">two</button>
          <div id="p-two" hidden>first</div><div id="p-other">second</div>
          <div role="tablist" aria-label="views">
            <button role="tab" id="tab-a" aria-selected="true" aria-controls="panel-a" onclick="${SELECT_TAB}">a</button>
            <button role="tab" id="tab-b" aria-selected="false" aria-controls="panel-b" onclick="${SELECT_TAB}" data-expect="aria-state-sync:certain">b</button>
          </div>
          <div role="tabpanel" id="panel-a" aria-labelledby="tab-a">panel a</div>
          <div role="tabpanel" id="panel-b" aria-labelledby="tab-b" hidden>panel b</div>
          <div role="tablist" aria-label="split views">
            <button role="tab" id="tab-c" aria-selected="false" aria-controls="panel-c panel-d" onclick="document.getElementById('panel-c').hidden = false" data-expect="aria-state-sync:review">c</button>
          </div>
          <div role="tabpanel" id="panel-c" aria-labelledby="tab-c" hidden>panel c</div>
          <div role="tabpanel" id="panel-d" aria-labelledby="tab-c">panel d</div>
        </section>`,
          [ariaStateSync]
        );

        await clickAll(["#open", "#close", "#two", "#tab-b", "#tab-c"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "reviews pressed, checked and range states that miss a visible change",
      async () => {
        const current = await run(
          `<section>
          <button id="bold" aria-pressed="false" onclick="this.classList.toggle('is-active')" data-expect="aria-state-sync:review">bold</button>
          <div id="check" style="width: 20px; height: 20px" role="checkbox" tabindex="0" aria-checked="false" aria-label="agree" onclick="this.dataset.state = this.dataset.state === 'checked' ? 'unchecked' : 'checked'" data-state="unchecked" data-expect="aria-state-sync:review"></div>
          <div id="slide" role="slider" tabindex="0" aria-label="items" aria-valuemin="0" aria-valuemax="10" aria-valuenow="5" aria-valuetext="5 items" onkeydown="if (event.key === 'ArrowRight') this.setAttribute('aria-valuetext', '6 items')" data-expect="aria-state-sync:review">5</div>
          <div id="page" role="slider" tabindex="0" aria-label="pages" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50 pages" onkeydown="if (event.key === 'PageDown') this.setAttribute('aria-valuetext', '40 pages')" data-expect="aria-state-sync:review">50</div>
        </section>`,
          [ariaStateSync]
        );

        await clickAll(["#bold", "#check"]);
        element("#slide").focus();
        await userEvent.keyboard("{ArrowRight}");
        await pause(ACTION_MS);
        element("#page").focus();
        await userEvent.keyboard("{PageDown}");
        await pause(ACTION_MS);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "stays quiet on widgets that keep their state in step",
      async () => {
        addStyle(`
        @keyframes fold { from { opacity: 1 } to { opacity: 0 } }
        #p-anim[data-state="closed"] { animation: fold 200ms linear forwards; }
        #p-zero { height: 0; overflow: hidden; }
        #p-zero.open { height: auto; }
      `);

        const current = await run(
          `<section>
          <button id="good" aria-expanded="false" aria-controls="p-good" onclick="${TOGGLE_BOTH}">good</button>
          <div id="p-good" hidden>details</div>
          <button id="late" aria-expanded="false" aria-controls="p-late" onclick="${TOGGLE} setTimeout(() => this.setAttribute('aria-expanded', String(!panel.hidden)), 150)">late</button>
          <div id="p-late" hidden>details</div>
          <button id="mount" aria-expanded="false" aria-controls="p-mount" onclick="const open = this.getAttribute('aria-expanded') === 'true'; this.setAttribute('aria-expanded', String(!open)); if (open) { document.getElementById('p-mount').remove(); } else { const p = document.createElement('div'); p.id = 'p-mount'; p.textContent = 'mounted'; this.after(p); }">mount</button>
          <button id="anim" aria-expanded="true" aria-controls="p-anim" onclick="const p = document.getElementById('p-anim'); this.setAttribute('aria-expanded', 'false'); p.dataset.state = 'closed'; p.addEventListener('animationend', () => { p.hidden = true; }, { once: true })">anim</button>
          <div id="p-anim" data-state="open">animated</div>
          <button id="swap" aria-expanded="false" aria-controls="p-swap" onclick="document.getElementById('p-swap').textContent = 'other'">swap</button>
          <div id="p-swap">content</div>
          <button id="zero" aria-expanded="false" aria-controls="p-zero" onclick="document.getElementById('p-zero').classList.toggle('open')">zero</button>
          <div id="p-zero">collapsed</div>
          <button id="more" aria-expanded="false" aria-controls="p-more" onclick="document.getElementById('p-more').hidden = false; this.hidden = true">more</button>
          <div id="p-more" hidden>rest</div>
          <div id="p-inside"><button id="inside" aria-expanded="true" aria-controls="p-inside" onclick="document.getElementById('p-inside').hidden = true">close all</button></div>
          <button id="toggle" aria-pressed="false" onclick="const on = this.getAttribute('aria-pressed') === 'true'; this.setAttribute('aria-pressed', String(!on)); this.dataset.state = on ? 'off' : 'on'" data-state="off">italic</button>
          <div id="switch" style="width: 20px; height: 20px" role="switch" tabindex="0" aria-checked="false" aria-label="wifi" data-state="unchecked" onclick="const on = this.getAttribute('aria-checked') === 'true'; this.setAttribute('aria-checked', String(!on)); this.dataset.state = on ? 'unchecked' : 'checked'"></div>
          <input id="native" type="checkbox" aria-label="native">
          <div role="tablist" aria-label="views">
            <button role="tab" id="tab-c" aria-selected="true" aria-controls="panel-c" onclick="for (const tab of this.parentElement.children) { tab.setAttribute('aria-selected', String(tab === this)); } ${SELECT_TAB}">c</button>
            <button role="tab" id="tab-d" aria-selected="false" aria-controls="panel-d" onclick="for (const tab of this.parentElement.children) { tab.setAttribute('aria-selected', String(tab === this)); } ${SELECT_TAB}">d</button>
          </div>
          <div role="tabpanel" id="panel-c" aria-labelledby="tab-c">panel c</div>
          <div role="tabpanel" id="panel-d" aria-labelledby="tab-d" hidden>panel d</div>
        </section>`,
          [ariaStateSync]
        );

        await clickAll([
          "#good",
          "#good",
          "#late",
          "#mount",
          "#mount",
          "#anim",
          "#swap",
          "#zero",
          "#inside",
          "#more",
          "#toggle",
          "#switch",
          "#native",
          "#tab-d",
          "#tab-c",
        ]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );
  });

  describe("status message", () => {
    it(
      "reviews toasts and form results that reach no live region",
      async () => {
        const current = await run(
          `<section>
          <button id="save" onclick="${TOAST("<div style=&quot;position: fixed; bottom: 16px; right: 16px; padding: 8px&quot; data-expect=&quot;status-message:review&quot;>saved to drafts</div>")}">save</button>
          <div><form id="contact" onsubmit="event.preventDefault(); const p = document.createElement('p'); p.textContent = 'thanks, we got your message'; p.dataset.expect = 'status-message:review'; this.after(p)"><input aria-label="email" type="email"><button id="send">send</button></form></div>
        </section>`,
          [statusMessage]
        );

        await clickAll(["#save", "#send"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "stays quiet on live regions, popups, focus moves and wired errors",
      async () => {
        const current = await run(
          `<section>
          <section id="sonner" aria-label="Notifications alt+T" tabindex="-1" aria-live="polite" aria-relevant="additions text" aria-atomic="false"></section>
          <button id="sonner-go" onclick="const ol = document.createElement('ol'); ol.style.cssText = 'position: fixed; bottom: 0; right: 0'; ol.innerHTML = '<li data-sonner-toast>event created</li>'; document.getElementById('sonner').append(ol)">sonner</button>
          <button id="hot" onclick="${TOAST("<div style=&quot;position: fixed; inset: 16px; pointer-events: none&quot;><div><div role=&quot;status&quot; aria-live=&quot;polite&quot;>successfully saved</div></div></div>")}">hot toast</button>
          <button id="mui" onclick="${TOAST("<div role=&quot;presentation&quot; style=&quot;position: fixed; bottom: 24px; left: 24px&quot;><div role=&quot;alert&quot;><div>note archived</div></div></div>")}">mui</button>
          <button id="radix" onclick="${TOAST("<div role=&quot;region&quot; aria-label=&quot;Notifications (F8)&quot; style=&quot;position: fixed; bottom: 0; right: 0&quot;><ol tabindex=&quot;-1&quot;><li role=&quot;status&quot; aria-live=&quot;off&quot; aria-atomic=&quot;true&quot; tabindex=&quot;0&quot;>scheduled: catch up</li></ol></div>")}">radix</button>
          <div id="announcer" aria-live="polite" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)"></div>
          <button id="aria-announce" onclick="document.getElementById('announcer').textContent = 'copied to clipboard'; ${TOAST("<div style=&quot;position: fixed; top: 8px; left: 8px&quot;>copied to clipboard</div>")}">announced</button>
          <button id="menu" aria-haspopup="menu" aria-expanded="false" onclick="this.setAttribute('aria-expanded', 'true'); ${TOAST("<div style=&quot;position: fixed; top: 40px; left: 0&quot;>more options</div>")}">menu</button>
          <button id="dialog" onclick="const d = document.createElement('dialog'); d.innerHTML = '<p>delete this file?</p><button>ok</button>'; document.body.append(d); d.showModal()">dialog</button>
          <button id="focus" onclick="const d = document.createElement('div'); d.tabIndex = -1; d.style.cssText = 'position: fixed; top: 0; left: 0'; d.textContent = 'you have 3 new messages'; document.body.append(d); d.focus()">focus</button>
          <button id="route" onclick="history.pushState(null, '', '?page=2'); ${TOAST("<div style=&quot;position: fixed; top: 0; right: 0&quot;>page two</div>")}">route</button>
          <button id="copy" onclick="this.textContent = 'copied'">copy</button>
          <button id="inline" onclick="const p = document.createElement('p'); p.textContent = 'more text loaded here'; this.after(p)">load more</button>
          <div><form onsubmit="event.preventDefault(); const e = document.createElement('p'); e.id = 'email-error'; e.textContent = 'enter an email address'; this.append(e); this.elements[0].setAttribute('aria-describedby', 'email-error')"><input aria-label="email" type="email"><button id="wired">send</button></form></div>
        </section>`,
          [statusMessage]
        );

        await clickAll([
          "#sonner-go",
          "#hot",
          "#mui",
          "#radix",
          "#aria-announce",
          "#menu",
        ]);

        await clickAll(["#dialog"]);
        document.querySelector("dialog")?.remove();
        await clickAll(["#focus", "#route", "#copy", "#inline", "#wired"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect([...current.issues.values()]).toStrictEqual([]);
      },
      LONG
    );
  });
});
