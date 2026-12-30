import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { ariaStateSync } from "../src/rules/aria-state-sync";
import {
  LONG,
  POLL,
  SELECT_TAB,
  TOGGLE,
  TOGGLE_BOTH,
  acted,
  addStyle,
  clickAll,
  element,
  run,
  useActionPage,
} from "./focus-actions";
import { mismatches } from "./helpers";

const slider = (id: string, next: string): string =>
  `<div id="${id}" role="slider" tabindex="0" aria-label="saturation and brightness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72.5" aria-valuetext="saturation 72.5, brightness 92" onkeydown="if (event.key === 'ArrowUp') this.setAttribute('aria-valuetext', '${next}')">72</div>`;

describe("live action checks", () => {
  useActionPage();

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
          <div aria-hidden="true"><button id="mock" tabindex="-1" aria-expanded="false" aria-controls="p-mock" onclick="${TOGGLE}">mock</button></div>
          <div id="p-mock" hidden>mock details</div>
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
          <div id="key" role="button" tabindex="0" aria-expanded="false" aria-controls="p-key" onkeydown="if (event.key === 'Enter') { ${TOGGLE} }" data-expect="aria-state-sync:certain">filters</div>
          <div id="p-key" hidden>filter list</div>
        </section>`,
          [ariaStateSync]
        );

        await clickAll([
          "#open",
          "#close",
          "#two",
          "#mock",
          "#tab-b",
          "#tab-c",
        ]);

        element("#key").focus();
        await userEvent.keyboard("{Enter}");
        await acted();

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
        await acted();
        element("#page").focus();
        await userEvent.keyboard("{PageDown}");
        await acted();

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "accepts a slider with two axes whose text still names the value (ark-ui.com)",
      async () => {
        const current = await run(
          `<section>${slider("area", "saturation 72.5, brightness 93")}${slider("stuck", "saturation 73.5, brightness 92").replace("role=", 'data-expect="aria-state-sync:review" role=')}${slider("pure", "saturation 100, brightness 99").replace('now="72.5"', 'now="100"').replace("saturation 72.5, brightness 92", "saturation 100, brightness 100")}</section>`,
          [ariaStateSync]
        );

        element("#area").focus();
        await userEvent.keyboard("{ArrowUp}");
        await acted();
        element("#stuck").focus();
        await userEvent.keyboard("{ArrowUp}");
        await acted();
        element("#pure").focus();
        await userEvent.keyboard("{ArrowUp}");
        await acted();

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it.each([
      [
        "a player whose minutes hold the same number",
        "0",
        "0:00 of 3:20",
        "0:05 of 3:20",
      ],
      [
        "a rating whose limit is the same number",
        "5",
        "5 of 5 stars",
        "4 of 5 stars",
      ],
      ["a rating in German", "5", "5 von 5 Sternen", "4 von 5 Sternen"],
      [
        "a rating that names its limit apart",
        "5",
        "5 stars, out of 5",
        "4 stars, out of 5",
      ],
      ["a rating that starts with a word", "5", "Excellent", "4 of 5"],
    ])(
      "asks about %s",
      async (_name, now, before, after) => {
        const current = await run(
          `<div id="at" role="slider" tabindex="0" aria-label="at" aria-valuemin="0" aria-valuemax="${now === "0" ? 200 : now}" aria-valuenow="${now}" aria-valuetext="${before}" onkeydown="if (event.key === 'ArrowUp') this.setAttribute('aria-valuetext', '${after}')" data-expect="aria-state-sync:review">at</div>`,
          [ariaStateSync]
        );

        element("#at").focus();
        await userEvent.keyboard("{ArrowUp}");
        await acted();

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

        await current.flushNow();

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );
  });
});
