import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { compositeKeys } from "../src/rules/composite-keys";
import { escapeClose } from "../src/rules/escape-close";
import { keyActivation } from "../src/rules/key-activation";
import { unfocusableControl } from "../src/rules/unfocusable-control";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const CLICK_MS = 700;
const KEY_MS = 1700;
const LONG = 90_000;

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

const startUrl = location.href;

const onKey = (): void => {
  document.documentElement.dataset.focusVisible = "";
  document.documentElement.classList.add("js-focus-visible");
};

const onPointer = (): void => {
  delete document.documentElement.dataset.focusVisible;
  document.documentElement.classList.remove("js-focus-visible");
};

let engine: Engine | null = null;

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  engine = await audit("aa", rules);

  return engine;
};

const click = async (selector: string): Promise<void> => {
  await userEvent.click(element(selector), { force: true });
  await pause(CLICK_MS);
};

const press = async (
  selector: string,
  keys: readonly string[]
): Promise<void> => {
  for (const key of keys) {
    element(selector).focus();
    await userEvent.keyboard(key);
    await pause(KEY_MS);
  }
};

const ADD =
  "const p = document.createElement('p'); p.textContent = 'opened'; document.getElementById('out').append(p);";

const ROVE = (role: string, keys: string): string =>
  `const items = [...this.querySelectorAll('[role=${role}]')]; const i = items.indexOf(document.activeElement); const d = ${keys}[event.key]; if (d) { event.preventDefault(); const n = items[(i + d + items.length) % items.length]; n.focus(); }`;

const STEP =
  "const d = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (d) { event.preventDefault(); this.setAttribute('aria-valuenow', String(Number(this.getAttribute('aria-valuenow')) + d)); }";

const tabs = (id: string, attrs: string, count = 3): string =>
  `<div id="${id}" role="tablist" aria-label="${id}" ${attrs}>${Array.from({ length: count }, (_, i) => `<button role="tab" id="${id}-${i}" tabindex="${i === 0 ? 0 : -1}" aria-selected="${i === 0}">tab ${i}</button>`).join("")}</div>`;

const ON_KEYS = `if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.click(); }`;

describe("keyboard contracts", () => {
  beforeEach(async () => {
    await parkPointer();
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    history.replaceState(null, "", startUrl);
  });

  describe("key activation", () => {
    it(
      "reviews controls that work with a click and ignore their keys",
      async () => {
        document.addEventListener("keydown", onKey, true);
        document.addEventListener("pointerdown", onPointer, true);

        const current = await run(
          `<section>
          <div id="out"></div>
          <div id="dead" role="button" tabindex="0" onclick="${ADD}" data-expect="key-activation:review">add</div>
          <div id="half" role="button" tabindex="0" onclick="${ADD}" onkeydown="if (event.key === 'Enter') this.click()" data-expect="key-activation:review">half</div>
          <span id="link" role="link" tabindex="0" onclick="history.pushState(null, '', '?page=2')" data-expect="key-activation:review">next page</span>
          <div id="card" tabindex="0" style="cursor: pointer" onclick="${ADD}" data-expect="key-activation:review">card</div>
        </section>`,
          [keyActivation]
        );

        await click("#dead");
        await press("#dead", ["{Enter}", " "]);
        await click("#half");
        await press("#half", ["{Enter}", " "]);
        await click("#link");
        await press("#link", ["{Enter}"]);
        await click("#card");
        await press("#card", ["{Enter}"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        const half = [...current.issues.values()].find(
          (issue) => issue.el.id === "half"
        );

        expect(half?.data?.keys).toBe("Space");

        document.removeEventListener("keydown", onKey, true);
        document.removeEventListener("pointerdown", onPointer, true);
        onPointer();
      },
      LONG
    );

    it(
      "stays quiet on controls that handle their keys or do nothing on click",
      async () => {
        const current = await run(
          `<section>
          <div id="out"></div>
          <div id="good" role="button" tabindex="0" onclick="${ADD}" onkeydown="${ON_KEYS}">good</div>
          <div id="up" role="button" tabindex="0" onclick="${ADD}" onkeyup="if (event.key === 'Enter' || event.key === ' ') this.click()">keyup</div>
          <div id="late" role="button" tabindex="0" onclick="${ADD}" onkeydown="if (event.key === 'Enter' || event.key === ' ') setTimeout(() => this.click(), 600)">late</div>
          <button id="native" onclick="${ADD}">native</button>
          <div id="noop" role="button" tabindex="0" onclick="">noop</div>
          <div id="ripple" role="button" tabindex="0" onpointerdown="this.append(document.createElement('span'))">ripple</div>
          <div id="handle" role="button" tabindex="0" aria-roledescription="sortable" onclick="${ADD}">drag</div>
          <div id="grip" role="button" tabindex="0" style="cursor: grab" onclick="${ADD}">grip</div>
          <div id="off" role="button" tabindex="0" aria-disabled="true" onclick="${ADD}">off</div>
          <div id="tab" role="tab" tabindex="0" onclick="${ADD}">tab</div>
        </section>`,
          [keyActivation]
        );

        for (const id of [
          "#good",
          "#up",
          "#late",
          "#native",
          "#noop",
          "#ripple",
          "#handle",
          "#grip",
          "#off",
          "#tab",
        ]) {
          await click(id);
          await press(id, ["{Enter}"]);
        }

        await press("#good", [" "]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect([...current.issues.values()]).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("unfocusable control", () => {
    it(
      "reviews clickable elements the keyboard cannot reach",
      async () => {
        const current = await run(
          `<section>
          <div id="out"></div>
          <div id="role" role="button" onclick="${ADD}" data-expect="unfocusable-control:review">add</div>
          <span id="plain" style="cursor: pointer" onclick="${ADD}" data-expect="unfocusable-control:review">plain</span>
          <div id="outer" style="cursor: pointer" onclick="${ADD}" data-expect="unfocusable-control:review"><span id="inner">inner text</span></div>
          <div id="gone" style="cursor: pointer" onclick="document.getElementById('out').replaceChildren()" data-expect="unfocusable-control:review">clear</div>
        </section>`,
          [unfocusableControl]
        );

        for (const id of ["#role", "#plain", "#inner", "#gone"]) {
          await click(id);
        }

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "stays quiet on cards, labels, backdrops, focus helpers and dismissals",
      async () => {
        const current = await run(
          `<section>
          <div id="out"></div>
          <div id="card" style="cursor: pointer" onclick="${ADD}"><a href="#post">post title</a><p id="card-text">summary</p></div>
          <input id="agree" type="checkbox"><label id="label" for="agree" style="cursor: pointer">agree</label>
          <div id="field-label" style="cursor: pointer" onclick="document.getElementById('field').focus()">email</div><input id="field" aria-label="email">
          <div id="noop" role="button">noop</div>
          <div id="grab" role="button" style="cursor: grab" onclick="${ADD}">reorder</div>
          <div id="focusable" role="button" tabindex="0" onclick="${ADD}">focusable</div>
          <div id="self" style="cursor: pointer" onclick="this.textContent = 'less'">more</div>
          <div id="option-box" role="listbox" aria-label="fruit"><div id="option" role="option" aria-selected="false" style="cursor: pointer" onclick="this.setAttribute('aria-selected', 'true')">apple</div></div>
          <button id="menu-trigger" aria-haspopup="menu" aria-expanded="false" aria-controls="menu">actions</button><div id="menu" role="menu" aria-label="actions" hidden><div role="menuitem" tabindex="-1">copy</div></div>
          <div id="away" style="cursor: pointer" onclick="document.getElementById('menu').remove()">elsewhere</div>
          <div id="backdrop" style="cursor: pointer; position: fixed; inset: 0; z-index: 5" onclick="this.remove(); ${ADD}"></div>
        </section>`,
          [unfocusableControl]
        );

        for (const id of [
          "#backdrop",
          "#card-text",
          "#label",
          "#field-label",
          "#noop",
          "#grab",
          "#focusable",
          "#self",
          "#option",
        ]) {
          await click(id);
        }

        element("#menu").hidden = false;
        element("#menu-trigger").setAttribute("aria-expanded", "true");
        await click("#away");

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect([...current.issues.values()]).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("composite keys", () => {
    it(
      "reviews widgets that ignore their arrow keys",
      async () => {
        const current = await run(
          `<section>
          ${tabs("dead-tabs", 'data-expect="composite-keys:review"')}
          <div id="dead-slider" role="slider" tabindex="0" aria-label="volume" aria-valuemin="0" aria-valuemax="10" aria-valuenow="5" data-expect="composite-keys:review">5</div>
          <div id="dead-list" role="listbox" aria-label="fruit" data-expect="composite-keys:review"><div role="option" id="o-0" tabindex="0" aria-selected="true">apple</div><div role="option" tabindex="-1" aria-selected="false">pear</div><div role="option" tabindex="-1" aria-selected="false">plum</div></div>
        </section>`,
          [compositeKeys]
        );

        await press("#dead-tabs-1", ["{ArrowRight}", "{ArrowRight}"]);
        await press("#dead-slider", ["{ArrowRight}", "{ArrowRight}"]);
        await press("#o-0", ["{ArrowDown}", "{ArrowDown}"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "stays quiet on handled keys, edges, other axes and disabled widgets",
      async () => {
        const current = await run(
          `<section>
          ${tabs("good-tabs", `onkeydown="${ROVE("tab", "{ ArrowRight: 1, ArrowLeft: -1 }")}"`)}
          ${tabs("vertical-tabs", 'aria-orientation="vertical"')}
          ${tabs("one-tab", "", 1)}
          ${tabs("edge-tabs", "")}
          ${tabs("off-tabs", 'aria-disabled="true"')}
          <div id="good-slider" role="slider" tabindex="0" aria-label="volume" aria-valuemin="0" aria-valuemax="10" aria-valuenow="5" onkeydown="${STEP}">5</div>
          <div id="max-slider" role="slider" tabindex="0" aria-label="bass" aria-valuemin="0" aria-valuemax="10" aria-valuenow="10">10</div>
          <div id="active-list" role="listbox" tabindex="0" aria-label="fruit" aria-activedescendant="a-0" onkeydown="if (event.key === 'ArrowDown') { event.preventDefault(); this.setAttribute('aria-activedescendant', 'a-1'); }"><div role="option" id="a-0" aria-selected="true">apple</div><div role="option" id="a-1" aria-selected="false">pear</div><div role="option" id="a-2" aria-selected="false">plum</div></div>
          <div id="good-grid" role="grid" aria-label="days" onkeydown="${ROVE("gridcell", "{ ArrowRight: 1, ArrowLeft: -1 }")}"><div role="row"><div role="gridcell" id="g-0" tabindex="0">1</div><div role="gridcell" tabindex="-1">2</div><div role="gridcell" tabindex="-1">3</div></div></div>
          <div role="radiogroup" aria-label="size"><div role="radio" id="r-0" tabindex="0" aria-checked="true">s</div><div role="radio" tabindex="-1" aria-checked="false"><input id="radio-input" aria-label="note"></div></div>
        </section>`,
          [compositeKeys]
        );

        await press("#good-tabs-0", ["{ArrowRight}"]);
        await press("#good-tabs-1", ["{ArrowRight}"]);
        await press("#vertical-tabs-1", ["{ArrowRight}", "{ArrowRight}"]);
        await press("#one-tab-0", ["{ArrowRight}", "{ArrowRight}"]);
        await press("#edge-tabs-2", ["{ArrowRight}", "{ArrowRight}"]);
        await press("#off-tabs-1", ["{ArrowRight}", "{ArrowRight}"]);
        await press("#good-slider", ["{ArrowRight}", "{ArrowRight}"]);
        await press("#max-slider", ["{ArrowRight}", "{ArrowRight}"]);
        await press("#active-list", ["{ArrowDown}"]);
        await press("#g-0", ["{ArrowRight}"]);
        await press("#radio-input", ["{ArrowLeft}", "{ArrowLeft}"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect([...current.issues.values()]).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("escape close", () => {
    const CLOSE =
      "if (event.key === 'Escape') { this.hidden = true; document.getElementById(this.dataset.trigger).setAttribute('aria-expanded', 'false'); }";

    it(
      "reviews popups that stay open on Escape",
      async () => {
        const current = await run(
          `<section>
          <button id="menu-button" aria-haspopup="menu" aria-expanded="true" aria-controls="menu" data-expect="escape-close:review">actions</button>
          <div id="menu" role="menu" aria-labelledby="menu-button"><div role="menuitem" id="copy" tabindex="-1">copy</div><div role="menuitem" tabindex="-1">paste</div></div>
          <input id="combo" role="combobox" aria-label="city" aria-expanded="true" aria-controls="cities" data-expect="escape-close:review">
          <div id="cities" role="listbox" aria-label="cities"><div role="option" aria-selected="false">kyiv</div></div>
        </section>`,
          [escapeClose]
        );

        await press("#copy", ["{Escape}"]);
        await press("#combo", ["{Escape}"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "stays quiet on popups that close, static lists and modal dialogs",
      async () => {
        const current = await run(
          `<section>
          <button id="good-button" aria-haspopup="menu" aria-expanded="true" aria-controls="good-menu">actions</button>
          <div id="good-menu" role="menu" aria-labelledby="good-button" data-trigger="good-button" onkeydown="${CLOSE}"><div role="menuitem" id="good-item" tabindex="-1">copy</div></div>
          <div role="listbox" aria-label="static"><div role="option" id="static" tabindex="0" aria-selected="true">apple</div></div>
          <button id="modal-button" aria-haspopup="dialog" aria-expanded="true" aria-controls="modal">edit</button>
          <div id="modal" role="dialog" aria-modal="true" aria-label="edit"><button id="modal-inside">save</button></div>
          <button id="closed-button" aria-expanded="false" aria-controls="closed-menu">more</button>
          <div id="closed-menu" role="menu" aria-label="more"><div role="menuitem" id="closed-item" tabindex="-1">share</div></div>
        </section>`,
          [escapeClose]
        );

        await press("#good-item", ["{Escape}"]);
        await press("#static", ["{Escape}"]);
        await press("#modal-inside", ["{Escape}"]);
        await press("#closed-item", ["{Escape}"]);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect([...current.issues.values()]).toStrictEqual([]);
      },
      LONG
    );
  });
});
