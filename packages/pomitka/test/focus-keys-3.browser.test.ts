import { describe, expect, it } from "vitest";

import {
  FOLLOW_MS as COMPOSITE_MS,
  compositeKeys,
} from "../src/rules/composite-keys";
import {
  LONG,
  POLL,
  ROVE,
  STEP,
  press,
  run,
  tabs,
  useKeyPage,
} from "./focus-keys";
import { mismatches } from "./helpers";

const arrows = async (
  selector: string,
  keys: readonly string[]
): Promise<void> => {
  await press(selector, keys, COMPOSITE_MS);
};

describe("keyboard contracts", () => {
  useKeyPage();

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

        await arrows("#dead-tabs-1", ["{ArrowRight}", "{ArrowRight}"]);
        await arrows("#dead-slider", ["{ArrowRight}", "{ArrowRight}"]);
        await arrows("#o-0", ["{ArrowDown}", "{ArrowDown}"]);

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

        await arrows("#good-tabs-0", ["{ArrowRight}"]);
        await arrows("#good-tabs-1", ["{ArrowRight}"]);
        await arrows("#vertical-tabs-1", ["{ArrowRight}", "{ArrowRight}"]);
        await arrows("#one-tab-0", ["{ArrowRight}", "{ArrowRight}"]);
        await arrows("#edge-tabs-2", ["{ArrowRight}", "{ArrowRight}"]);
        await arrows("#off-tabs-1", ["{ArrowRight}", "{ArrowRight}"]);
        await arrows("#good-slider", ["{ArrowRight}", "{ArrowRight}"]);
        await arrows("#max-slider", ["{ArrowRight}", "{ArrowRight}"]);
        await arrows("#active-list", ["{ArrowDown}"]);
        await arrows("#g-0", ["{ArrowRight}"]);
        await arrows("#radio-input", ["{ArrowLeft}", "{ArrowLeft}"]);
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
