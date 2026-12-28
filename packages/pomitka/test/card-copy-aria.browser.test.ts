import { afterEach, describe, expect, it } from "vitest";

import { ariaActivedescendant } from "../src/rules/aria-activedescendant";
import { ariaAllowed } from "../src/rules/aria-allowed";
import { ariaOwns } from "../src/rules/aria-owns";
import { ariaRange } from "../src/rules/aria-range";
import { ariaRequired } from "../src/rules/aria-required";
import { requiredParent } from "../src/rules/required-parent";
import { role } from "../src/rules/role";
import type { Rule } from "../src/types";
import { issueOf, shownOf, stopAudit } from "./copy-kit";

type Case = {
  readonly rule: Rule;
  readonly html: string;
  readonly at?: string;
  readonly title: string;
  readonly line: string;
  readonly sheet: readonly string[];
};

const CHECK = "// check what a screen reader says";

const ARROWS = "// check what arrows announce";

const TREE = "// check the accessibility tree";

const CASES: readonly Case[] = [
  {
    html: '<input type="text" role="slider" aria-label="Volume" value="3">',
    line: "Its field value may count as the value",
    rule: ariaRequired,
    sheet: ['+ aria-valuenow="0"', "// keep it in sync with the state"],
    title: "Missing aria-valuenow",
  },
  {
    at: "input",
    html: '<input role="combobox" list="fruit" aria-label="Fruit"><datalist id="fruit"><option value="Apple"></option></datalist>',
    line: "Its suggestion list may give the state",
    rule: ariaRequired,
    sheet: ['+ aria-expanded="false"', "// keep it in sync with the state"],
    title: "Missing aria-expanded",
  },
  {
    html: '<div role="heading" aria-level="0">Title</div>',
    line: "Browsers clamp it to a valid level",
    rule: ariaRange,
    sheet: ['aria-level="0"', "// check the level it announces"],
    title: "Aria-level must be 1 or more",
  },
  {
    html: '<div role="slider" tabindex="0" aria-label="v" aria-valuemin="10" aria-valuemax="0" aria-valuenow="5"></div>',
    line: "The range runs backwards",
    rule: ariaRange,
    sheet: ['aria-valuemin="10"', 'aria-valuemax="0"', CHECK],
    title: "Aria-valuemin is above aria-valuemax",
  },
  {
    html: '<div role="meter" aria-label="m" aria-valuemin="0" aria-valuemax="10" aria-valuenow="40"></div>',
    line: "Browsers clamp it into the range",
    rule: ariaRange,
    sheet: ['aria-valuemax="10"', 'aria-valuenow="40"', CHECK],
    title: "Aria-valuenow is out of range",
  },
  {
    at: "[aria-posinset]",
    html: '<div role="listbox" aria-label="l"><div role="option" aria-posinset="0" aria-selected="false">a</div></div>',
    line: "Renumber every option in the set",
    rule: ariaRange,
    sheet: ['− aria-posinset="0"', '+ aria-posinset="1"'],
    title: "Aria-posinset must be 1 or more",
  },
  {
    at: "[aria-posinset]",
    html: '<div role="treegrid" aria-label="files"><div role="row" aria-level="1" aria-posinset="0" aria-setsize="2"><div role="gridcell">a</div></div></div>',
    line: "Renumber every row in the set",
    rule: ariaRange,
    sheet: ['− aria-posinset="0"', '+ aria-posinset="1"'],
    title: "Aria-posinset must be 1 or more",
  },
  {
    at: "li",
    html: '<ul role="listbox" aria-label="l"><li role="option" aria-selected="false" aria-posinset="5" aria-setsize="3">a</li></ul>',
    line: "This item sits past the set's end",
    rule: ariaRange,
    sheet: [
      '− aria-setsize="3"',
      '+ aria-setsize="…"',
      "// count every option in the set",
    ],
    title: "Aria-posinset is above aria-setsize",
  },
  {
    html: '<button role="slider" aria-valuenow="1" aria-expanded="true" aria-pressed="true">x</button>',
    line: "Role slider supports neither",
    rule: ariaAllowed,
    sheet: [
      'aria-expanded="true"',
      'aria-pressed="true"',
      "// or use a role that has them",
    ],
    title: "2 unsupported aria attributes",
  },
  {
    html: '<label aria-level="5">About us</label>',
    line: "A label can't carry aria-level",
    rule: ariaAllowed,
    sheet: ['aria-level="5"', "// only global aria attributes work here"],
    title: "Unsupported aria-level",
  },
  {
    html: '<span class="ref" role="bibliographic-reference lnik">Docs</span>',
    line: "No word in it is an ARIA role",
    rule: role,
    sheet: ["bibliographic-reference lnik", "// lnik may be link misspelled"],
    title: 'Unknown role "bibliogr…ce lnik"',
  },
  {
    at: "input",
    html: '<input role="combobox" aria-label="Date" aria-haspopup="dialog" aria-expanded="true" aria-controls="d" aria-activedescendant="c1"><div id="d" role="dialog"><div role="grid"><div role="row"><div id="c1" role="gridcell">1</div></div></div></div>',
    line: "The dialog popup can't track it",
    rule: ariaActivedescendant,
    sheet: ['aria-activedescendant="c1"', ARROWS],
    title: "Active item sits in an unexpected popup",
  },
  {
    at: "[contenteditable]",
    html: '<div contenteditable="true" aria-activedescendant="o1">Hi @</div><div role="listbox" aria-label="p"><div id="o1" role="option" aria-selected="true">Ann</div></div>',
    line: "Editor has no role to allow it",
    rule: ariaActivedescendant,
    sheet: ['+ role="textbox"', '+ aria-controls="…"'],
    title: "Active item is outside the editor",
  },
  {
    html: '<input id="tag_combo" role="combobox" aria-expanded="false" aria-activedescendant="selected_option">',
    line: "Clear it while the popup is closed",
    rule: ariaActivedescendant,
    sheet: ["selected_option", "// fine if a virtual row unmounted"],
    title: "Active item id doesn't exist",
  },
  {
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="a"><div role="option" aria-selected="false">x</div></div>',
    line: "It should name an item inside it",
    rule: ariaActivedescendant,
    sheet: ['aria-activedescendant="a"', ARROWS],
    title: "Aria-activedescendant points at itself",
  },
  {
    at: "#a",
    html: '<div id="a" aria-owns="b">a</div><div id="b" aria-owns="a">b</div>',
    line: "The owned one owns it right back",
    rule: ariaOwns,
    sheet: ['aria-owns="b"', TREE],
    title: "Aria-owns forms a loop",
  },
  {
    at: "#b",
    html: '<div id="a" aria-owns="i1">a</div><div id="b" aria-owns="i1">b</div><div id="i1">i</div>',
    line: "An earlier element owns it first",
    rule: ariaOwns,
    sheet: ['aria-owns="i1"', "// or render one owner at a time"],
    title: "Another element already owns this id",
  },
  {
    at: "#a",
    html: '<div id="a" aria-owns="i1">a</div><div hidden aria-owns="i1">b</div><div id="i1">i</div>',
    line: "The other owner is hidden now",
    rule: ariaOwns,
    sheet: ['aria-owns="i1"', "// fine if both never show at once"],
    title: "A hidden element also owns this id",
  },
  {
    html: '<input type="checkbox" id="ybarNotificationMenu" aria-owns="ybarNotificationMenu">',
    line: "Name another element's id here",
    rule: ariaOwns,
    sheet: ['aria-owns="ybarNotificationMenu"', "// check which id was meant"],
    title: "Aria-owns points at itself",
  },
  {
    at: '[role="tab"]',
    html: '<main><div role="tab">Tab</div></main>',
    line: "The nearest role around it is main",
    rule: requiredParent,
    sheet: ['+ <div role="tablist">', "// wrap every tab in it"],
    title: "No tablist parent",
  },
];

describe("aria card copy", () => {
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
});
