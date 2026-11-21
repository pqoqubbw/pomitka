import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { keyActivation } from "../src/rules/key-activation";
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
});
