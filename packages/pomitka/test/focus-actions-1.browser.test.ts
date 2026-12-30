import { describe, expect, it } from "vitest";

import { pointerCancel } from "../src/rules/pointer-cancel";
import { statusMessage } from "../src/rules/status-message";
import {
  LONG,
  POLL,
  TOAST,
  acted,
  attempts,
  clickAll,
  element,
  opened,
  run,
  useActionPage,
} from "./focus-actions";
import { mismatches } from "./helpers";

describe("live action checks", () => {
  useActionPage();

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

        await acted();
        await current.flushNow();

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

  describe("status message", () => {
    it(
      "reviews toasts and form results that reach no live region",
      async () => {
        const current = await run(
          `<section>
          <button id="save" onclick="${TOAST("<div style=&quot;position: fixed; bottom: 16px; right: 16px; padding: 8px&quot; data-expect=&quot;status-message:review&quot;>saved to drafts</div>")}">save</button>
          <button id="silent" onclick="${TOAST("<div aria-hidden=&quot;true&quot; style=&quot;position: fixed; top: 16px; right: 16px; padding: 8px&quot; data-expect=&quot;status-message:review&quot;>link copied</div>")}">silent</button>
          <div><form id="contact" onsubmit="event.preventDefault(); const p = document.createElement('p'); p.textContent = 'thanks, we got your message'; p.dataset.expect = 'status-message:review'; this.after(p)"><input aria-label="email" type="email"><button id="send">send</button></form></div>
        </section>`,
          [statusMessage]
        );

        await clickAll(["#save", "#silent", "#send"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "tells a toast from new content in a page that sits in a fixed shell",
      async () => {
        const current = await run(
          `<div style="position: fixed; inset: 0; overflow: auto; background: #fff">
          <button id="tab" onclick="document.querySelector('pre').innerHTML = '<span>import</span> <span>from</span>'">Manual</button>
          <button id="copy" onclick="const t = document.createElement('div'); t.style.cssText = 'position: fixed; bottom: 0; right: 0'; t.dataset.expect = 'status-message:review'; t.textContent = 'link copied'; this.parentElement.append(t)">Copy</button>
          <button id="save" onclick="const t = document.createElement('div'); t.style.cssText = 'position: absolute; top: 200px; left: 200px'; t.dataset.expect = 'status-message:review'; t.textContent = 'draft saved'; this.parentElement.append(t)">Save</button>
          <pre></pre>
        </div>
        <section style="position: fixed; top: 300px; left: 0; width: 240px"><button id="apply" onclick="const t = document.createElement('p'); t.dataset.expect = 'status-message:review'; t.textContent = 'coupon applied'; this.parentElement.append(t)">Apply</button></section>
        <aside style="position: fixed; top: 100px; left: 0"><button id="next" onclick="document.querySelector('#body').innerHTML = '<p>Second chapter</p>'">Next</button></aside>
        <div style="position: fixed; top: 100px; left: 200px; right: 0; bottom: 0"><h1>Guide</h1><div id="body"></div></div>
        <div id="toaster" style="position: fixed; inset: 0; pointer-events: none"></div>
        <button id="send" style="position: fixed; top: 400px; left: 0" onclick="const t = document.createElement('div'); t.dataset.expect = 'status-message:review'; t.textContent = 'message sent'; document.querySelector('#toaster').append(t)">Send</button>
        <div style="position: fixed; inset: 0; pointer-events: none"><aside style="pointer-events: auto; position: absolute; top: 460px; left: 0; width: 180px"><button id="layers" onclick="document.querySelector('#panel').innerHTML = '<p>Terrain</p>'">Layers</button><div id="panel"><p>Streets</p></div></aside></div>
        <div style="position: fixed; inset: 0; pointer-events: none"><button id="pin" style="pointer-events: auto; position: absolute; top: 500px; left: 0" onclick="const t = document.createElement('div'); t.dataset.expect = 'status-message:review'; t.textContent = 'place saved'; document.querySelector('#hud').append(t)">Pin</button><div id="hud"></div></div>
        <div style="position: fixed; inset: 0; pointer-events: none"><div style="height: 100%"><button id="mark" style="pointer-events: auto; position: absolute; top: 540px; left: 0" onclick="const t = document.createElement('div'); t.dataset.expect = 'status-message:review'; t.textContent = 'place marked'; document.querySelector('#notes').append(t)">Mark</button><div id="notes"></div></div></div>
        <div style="position: fixed; inset: 0; pointer-events: none"><div style="height: 100%; pointer-events: none"><div style="height: 100%"><aside style="pointer-events: auto; position: absolute; top: 580px; left: 0; width: 180px"><button id="legend" onclick="document.querySelector('#keys').innerHTML = '<p>Rivers</p>'">Legend</button><div id="keys"><p>Roads</p></div></aside></div></div></div>`,
          [statusMessage]
        );

        await clickAll([
          "#tab",
          "#copy",
          "#save",
          "#apply",
          "#next",
          "#send",
          "#layers",
          "#pin",
          "#mark",
          "#legend",
        ]);

        await current.flushNow();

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
          <div id="spoken" aria-live="polite" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)"></div>
          <button id="hidden-toast" onclick="document.getElementById('spoken').textContent = 'moved to trash'; ${TOAST("<div aria-hidden=&quot;true&quot; style=&quot;position: fixed; bottom: 8px; left: 8px&quot;>moved to trash</div>")}">trash</button>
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

        await clickAll([
          "#focus",
          "#route",
          "#hidden-toast",
          "#copy",
          "#inline",
          "#wired",
        ]);

        await current.flushNow();

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect([...current.issues.values()]).toStrictEqual([]);
      },
      LONG
    );
  });
});
