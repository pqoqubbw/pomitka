import { describe, expect, it } from "vitest";

import { FOLLOW_MS as ESCAPE_MS, escapeClose } from "../src/rules/escape-close";
import {
  FOLLOW_MS as ACTIVATION_MS,
  keyActivation,
} from "../src/rules/key-activation";
import { unfocusableControl } from "../src/rules/unfocusable-control";
import {
  ADD,
  CLOSE,
  LONG,
  POLL,
  click,
  element,
  onKey,
  onPointer,
  press,
  run,
  useKeyPage,
} from "./focus-keys";
import { mismatches } from "./helpers";

describe("keyboard contracts", () => {
  useKeyPage();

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
        await press("#dead", ["{Enter}", " "], ACTIVATION_MS);
        await click("#half");
        await press("#half", ["{Enter}", " "], ACTIVATION_MS);
        await click("#link");
        await press("#link", ["{Enter}"], ACTIVATION_MS);
        await click("#card");
        await press("#card", ["{Enter}"], ACTIVATION_MS);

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
        await current.flushNow();

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect([...current.issues.values()]).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("escape close", () => {
    it(
      "reviews popups that stay open on Escape",
      async () => {
        const current = await run(
          `<section>
          <button id="menu-button" aria-haspopup="menu" aria-expanded="true" aria-controls="menu" data-expect="escape-close:review">actions</button>
          <div id="menu" role="menu" aria-labelledby="menu-button"><div role="menuitem" id="copy" tabindex="-1">copy</div><div role="menuitem" tabindex="-1">paste</div></div>
          <input id="combo" role="combobox" aria-label="city" aria-expanded="true" aria-controls="cities" data-expect="escape-close:review">
          <div id="cities" role="listbox" aria-label="cities" style="position: absolute"><div role="option" aria-selected="false">kyiv</div></div>
        </section>`,
          [escapeClose]
        );

        await press("#copy", ["{Escape}"], ESCAPE_MS);
        await press("#combo", ["{Escape}"], ESCAPE_MS);

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "reviews lists that opened in the page or in a floating panel",
      async () => {
        const current = await run(
          `<section>
          <input id="town" role="combobox" aria-label="town" aria-expanded="false" aria-controls="towns" oninput="this.setAttribute('aria-expanded', 'true'); document.querySelector('#towns').hidden = false" data-expect="escape-close:review">
          <div id="towns" role="listbox" aria-label="towns" hidden><div role="option" aria-selected="false">kyiv</div></div>
          <button aria-expanded="true" aria-controls="panel">country</button>
          <div id="panel" style="position: absolute"><input id="search" role="combobox" aria-label="search" aria-expanded="true" aria-controls="countries" data-expect="escape-close:review">
          <div id="countries" role="listbox" aria-label="countries"><div role="option" aria-selected="false">ukraine</div></div></div>
        </section>`,
          [escapeClose]
        );

        await press("#town", ["k", "{Escape}"], ESCAPE_MS);
        await press("#search", ["{Escape}"], ESCAPE_MS);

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
          <input id="command" role="combobox" aria-label="command" aria-expanded="true" aria-controls="commands"><div id="commands" role="listbox" aria-label="commands"><div role="option" aria-selected="true">open</div></div>
          <button id="modal-button" aria-haspopup="dialog" aria-expanded="true" aria-controls="modal">edit</button>
          <div id="modal" role="dialog" aria-modal="true" aria-label="edit"><button id="modal-inside">save</button></div>
          <button id="closed-button" aria-expanded="false" aria-controls="closed-menu">more</button>
          <div id="closed-menu" role="menu" aria-label="more"><div role="menuitem" id="closed-item" tabindex="-1">share</div></div>
        </section>`,
          [escapeClose]
        );

        await press("#good-item", ["{Escape}"], ESCAPE_MS);
        await press("#static", ["{Escape}"], ESCAPE_MS);
        await press("#command", ["{Escape}"], ESCAPE_MS);
        await press("#modal-inside", ["{Escape}"], ESCAPE_MS);
        await press("#closed-item", ["{Escape}"], ESCAPE_MS);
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
