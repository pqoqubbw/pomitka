import { afterEach, describe, expect, it } from "vitest";

import { compositeKeys } from "../src/rules/composite-keys";
import { focusAppearance } from "../src/rules/focus-appearance";
import { focusEscape } from "../src/rules/focus-escape";
import { focusObscured } from "../src/rules/focus-obscured";
import { hiddenFocus } from "../src/rules/hidden-focus";
import { hoverContent } from "../src/rules/hover-content";
import type { Rule } from "../src/types";
import { groupIdOf } from "../src/ui/groups";
import type { Made } from "./copy-kit";
import { madeOf, shownOf } from "./copy-kit";

type Case = {
  readonly rule: Rule;
  readonly html: string;
  readonly at?: string;
  readonly made: Made;
  readonly title: string;
  readonly line: string;
  readonly sheet: readonly string[];
};

const ring = (style: string): Made => ({
  data: { color: "#000", element: "button", style, width: 2 },
  reason: `the outline is ${style}, so its painted area is unclear`,
  tier: "review",
});

const CASES: readonly Case[] = [
  {
    html: "<button>cut</button>",
    line: "Cut off by overflow, 120 of 440 px² show",
    made: {
      data: {
        area: 120,
        color: "#000",
        cut: 1,
        element: "button",
        ratio: 21,
        required: 440,
        style: "solid",
        width: 2,
      },
      tier: "certain",
    },
    rule: focusAppearance,
    sheet: [
      "+ outline-width: 3px;",
      "+ outline-offset: -3px;",
      "// or add padding to the box that clips",
    ],
    title: "Focus indicator is too small or faint",
  },
  {
    html: "<button>dotted</button>",
    line: "Dots make the painted area unclear",
    made: ring("dotted"),
    rule: focusAppearance,
    sheet: ["outline: 2px dotted #000;", "// fine if the dots stand out"],
    title: "Focus indicator may be too faint",
  },
  {
    html: "<button>dashed</button>",
    line: "Dashes make the painted area unclear",
    made: ring("dashed"),
    rule: focusAppearance,
    sheet: ["outline: 2px dashed #000;", "// fine if the dashes stand out"],
    title: "Focus indicator may be too faint",
  },
  {
    html: "<button>double</button>",
    line: "A double ring makes the painted area unclear",
    made: ring("double"),
    rule: focusAppearance,
    sheet: ["outline: 2px double #000;", "// fine if it stands out"],
    title: "Focus indicator may be too faint",
  },
  {
    html: "<button>under</button>",
    line: "The header overlaps it",
    made: {
      data: { bar: "header", cover: "header", edge: "top", share: "4/9" },
      level: "aaa",
      tier: "certain",
      wcag: "2.4.12",
    },
    rule: focusObscured,
    sheet: ["+ scroll-padding-top: …;", "// use the header's height for …"],
    title: "Partly covered when it gets focus",
  },
  {
    html: "<button>Play</button>",
    line: "The modal usually keeps focus out",
    made: { data: { count: 1, dialog: "div#sampleModal" }, tier: "review" },
    rule: hiddenFocus,
    sheet: ["// fine if Tab stays in the dialog"],
    title: "Behind the dialog but still focusable",
  },
  {
    html: "<button>Play</button>",
    line: "First one, behind div#sampleModal",
    made: { data: { count: 2, dialog: "div#sampleModal" }, tier: "review" },
    rule: hiddenFocus,
    sheet: ["// fine if Tab stays in the dialog"],
    title: "2 hidden elements still focusable",
  },
  {
    html: '<div role="tablist" tabindex="0" aria-label="views"></div>',
    line: "Pressed twice, nothing happened",
    made: { data: { key: "ArrowRight", role: "tablist" } },
    rule: compositeKeys,
    sheet: [
      "// focus the next tab on arrows",
      "// as in the APG tablist pattern",
    ],
    title: "ArrowRight doesn't move focus inside",
  },
  {
    html: "<button>info</button>",
    line: "Fine if another key hides it",
    made: {
      data: { content: "div", kinds: "dismissible" },
      reason: "the content is not a tooltip, or another key may dismiss it",
      tier: "review",
    },
    rule: hoverContent,
    sheet: ["// hide it on Escape, keep focus"],
    title: "Hover content ignores Escape",
  },
  {
    html: "<button>info</button>",
    line: "Fine if it isn't a tooltip",
    made: {
      data: { content: "div", kinds: "hoverable" },
      reason: "the content is not a tooltip, or another key may dismiss it",
      tier: "review",
    },
    rule: hoverContent,
    sheet: ["// keep it open while it's hovered"],
    title: "Hover content closes on the way to it",
  },
  {
    html: '<div role="dialog" aria-modal="true"></div>',
    line: "Tab landed in another open popup",
    made: {
      data: { dialog: "div", target: "button#page" },
      reason: "a floating popup is open and may belong to the dialog",
      tier: "review",
    },
    rule: focusEscape,
    sheet: ["// fine if the popup belongs to it"],
    title: "Tab may leave the open dialog",
  },
];

describe("card copy: focus and keyboard", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each(CASES)("$rule.meta.id: $title", (item) => {
    document.body.innerHTML = item.html;

    expect(shownOf(madeOf(item, item.made), item.rule)).toStrictEqual({
      line: item.line,
      sheet: item.sheet,
      title: item.title,
    });
  });

  it("files hidden focus under focus and keyboard", () => {
    expect(groupIdOf(hiddenFocus)).toBe(groupIdOf(focusEscape));
  });
});
