import { afterEach, describe, expect, it } from "vitest";

import { ratioText } from "../src/core/color";
import {
  OFFSCREEN_REASON,
  ROUNDING_REASON,
  SCHEME_REASON,
} from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import { placeholderContrast } from "../src/rules/placeholder";
import type { Rule, Target } from "../src/types";
import type { Made } from "./copy-kit";
import { issueOf, madeOf, shownOf, stopAudit } from "./copy-kit";

type Case = {
  readonly rule: Rule;
  readonly html: string;
  readonly at?: string;
  readonly made?: Made;
  readonly level?: Target;
  readonly title: string;
  readonly line: string;
  readonly sheet: readonly string[];
};

const FIELD = "font: 16px sans-serif; width: 200px; height: 32px";

const BROWSER_REASON = "the placeholder keeps the browser's default color";

const CASES: readonly Case[] = [
  {
    at: "#box",
    html: `<section style="background:#fff;padding:24px"><input type="checkbox" id="box" aria-label="Accept" style="display:inline-block;width:16px;height:16px;padding:0;margin:0;appearance:none;border:1px solid #b7b7b7;background:#fff"></section>`,
    line: "Darkened the border just enough",
    rule: nonTextContrast,
    sheet: ["− [#b7b7b7] #b7b7b7 2.00:1", "+ [#949494] #949494 3.03:1"],
    title: "Control contrast 2.00:1, needs 3:1",
  },
  {
    at: "#a",
    html: `<style>.p::placeholder { color: #a7a7a7; opacity: 1 }</style><input id="a" class="p" placeholder="search" style="background: #ffffff; color: #000000; ${FIELD}">`,
    line: "Darkened just enough, on ::placeholder",
    rule: placeholderContrast,
    sheet: ["− [#a7a7a7] #a7a7a7 2.40:1", "+ [#767676] #767676 4.54:1"],
    title: "Placeholder contrast 2.40:1, needs 4.5:1",
  },
  {
    at: "#a",
    html: `<style>.p::placeholder { color: #333333; opacity: 1 }</style><input id="a" class="p" placeholder="search" style="background: #7a7a7a; color: #000000; ${FIELD}">`,
    level: "aaa",
    line: "Placeholder color alone can't fix this",
    rule: placeholderContrast,
    sheet: ["− [#333333] #333333 2.94:1", "// make the background lighter"],
    title: "Placeholder contrast 2.94:1, needs 7:1",
  },
  {
    at: "#a",
    html: `<div style="background:url(/missing.png) #fff"><style>.p::placeholder { color: #ffffff; opacity: 1 }</style><input id="a" class="p" placeholder="search" style="background: transparent; color: #000000; ${FIELD}"></div>`,
    line: "Text sits on an image or gradient",
    rule: placeholderContrast,
    sheet: ["− [#ffffff] #ffffff", "// check the weakest spot by eye"],
    title: "Placeholder contrast unknown",
  },
  {
    at: "#a",
    html: '<p id="a">Hero</p>',
    line: "The background follows the color scheme",
    made: {
      data: { color: "#777777", need: 4.5, ratio: "?" },
      reason: SCHEME_REASON,
      tier: "review",
    },
    rule: contrast,
    sheet: ["− [#777777] #777777", "// check it in light and dark mode"],
    title: "Text contrast unknown, needs 4.5:1",
  },
  {
    at: "#a",
    html: '<input id="a" placeholder="search">',
    line: "The background follows the color scheme",
    made: {
      data: { color: "#777777", need: 4.5, ratio: "?" },
      reason: SCHEME_REASON,
      tier: "review",
    },
    rule: placeholderContrast,
    sheet: ["− [#777777] #777777", "// check it in light and dark mode"],
    title: "Placeholder contrast unknown",
  },
  {
    at: "#a",
    html: '<input id="a" placeholder="search">',
    line: "The placeholder is see-through",
    made: {
      data: { color: "rgba(0, 0, 0, 0)", need: 4.5, ratio: "?" },
      reason: "the placeholder is transparent",
      tier: "review",
    },
    rule: placeholderContrast,
    sheet: ["− [#000000] #000000", "// check it by eye"],
    title: "Placeholder contrast unknown",
  },
  {
    at: "#a",
    html: '<input id="a" placeholder="search">',
    line: "Within rounding of the threshold",
    made: {
      data: {
        bg: "rgb(255, 255, 255)",
        fg: "rgb(118, 119, 119)",
        need: 4.5,
        ratio: 4.49,
      },
      reason: ROUNDING_REASON,
      tier: "review",
    },
    rule: placeholderContrast,
    sheet: ["− [#767777] #767777 4.49:1", "+ [#757676] #757676 4.55:1"],
    title: "Placeholder contrast 4.49:1, needs 4.5:1",
  },
  {
    at: "#a",
    html: '<input id="a" placeholder="search">',
    line: "Uses the browser's default color",
    made: {
      data: {
        bg: "rgb(221, 221, 221)",
        fg: "rgb(117, 117, 117)",
        need: 4.5,
        ratio: 3.4,
      },
      reason: BROWSER_REASON,
      tier: "review",
    },
    rule: placeholderContrast,
    sheet: ["− [#757575] #757575 3.40:1", "+ [#616161] #616161 4.55:1"],
    title: "Placeholder contrast 3.40:1, needs 4.5:1",
  },
  {
    at: "#a",
    html: '<button id="a" aria-label="Close">x</button>',
    line: "Checked again once scrolled into view",
    made: {
      data: {
        bg: "rgb(255, 255, 255)",
        fg: "rgb(161, 161, 170)",
        kind: "icon",
        part: "icon",
        ratio: 2.5,
      },
      reason: OFFSCREEN_REASON,
      tier: "review",
    },
    rule: nonTextContrast,
    sheet: ["− [#a1a1aa] #a1a1aa 2.50:1", "+ [#93939c] #93939c 3.04:1"],
    title: "Icon contrast 2.50:1, needs 3:1",
  },
];

describe("card copy for color", () => {
  afterEach(() => {
    stopAudit();
    document.body.replaceChildren();
  });

  it.each(CASES)("$rule.meta.id: $title", async (item) => {
    document.body.innerHTML = item.html;

    const issue = await issueOf(item);

    expect(issue && shownOf(issue, item.rule)).toStrictEqual({
      line: item.line,
      sheet: item.sheet,
      title: item.title,
    });
  });

  it("floors ratios to two decimals", () => {
    expect([2, 2.5, 1.15, 2.996, 4.499].map(ratioText)).toStrictEqual([
      "2.00:1",
      "2.50:1",
      "1.15:1",
      "2.99:1",
      "4.49:1",
    ]);
  });

  it("pads chip values to two decimals", () => {
    document.body.innerHTML = '<p id="a">Hero</p>';

    const text = madeOf(
      { at: "#a", rule: contrast },
      { data: { bg: "#ffffff", fg: "#b7b7b7", need: 4.5, ratio: 2 } }
    );
    const icon = madeOf(
      { at: "#a", rule: nonTextContrast },
      {
        data: { bg: "#ffffff", fg: "#b7b7b7", kind: "icon", ratio: 2.5 },
      }
    );

    expect([
      contrast.value?.(text),
      nonTextContrast.value?.(icon),
    ]).toStrictEqual(["2.00:1", "2.50:1"]);
  });
});
