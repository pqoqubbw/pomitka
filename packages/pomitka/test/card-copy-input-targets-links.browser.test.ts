import { afterEach, describe, expect, it } from "vitest";

import { capitalize } from "../src/core/text";
import { headlineOf } from "../src/report/describe";
import { autocomplete } from "../src/rules/autocomplete";
import { errorSuggestion } from "../src/rules/error-suggestion";
import { pasteBlocked } from "../src/rules/paste-blocked";
import { redundantEntry } from "../src/rules/redundant-entry";
import { skipLink } from "../src/rules/skip-link";
import type { Rule } from "../src/types";
import { copyOf } from "../src/ui/card/body";
import type { Made } from "./copy-kit";
import { issueOf, madeOf, rowText, stopAudit } from "./copy-kit";

type Case = {
  readonly rule: Rule;
  readonly html: string;
  readonly at?: string;
  readonly made?: Made;
  readonly title: string;
  readonly line: string;
  readonly sheet: readonly string[];
  readonly code?: string;
};

const SIGN_UP =
  "this form creates or changes a password, and 3.3.8 does not cover creating an account";

const PASSKEY =
  "the page offers a passkey, a sign-in link or another account, which may be the other way in";

const MISSING = "Points to an id that isn't on the page";

const AGAIN = "Asks again for data already entered";

const BLOCKED = "Paste is blocked";

const SUGGEST = "Error doesn't say what to enter";

const HINT = "// fine if a hint nearby shows it";

const CASES: readonly Case[] = [
  {
    code: 'id="pricing"',
    html: '<a href="#pricing">Pricing</a>',
    line: "None found 2 s after load",
    made: {
      data: { fragment: "pricing", text: "Pricing", where: "a" },
      tier: "review",
    },
    rule: skipLink,
    sheet: ['+ id="pricing"', "// on the section it should jump to"],
    title: MISSING,
  },
  {
    code: '<main id="start">',
    html: '<a href="#start">Skip to content</a>',
    line: "None found 2 s after load",
    made: {
      data: { fragment: "start", text: "Skip to content", where: "a" },
      tier: "review",
    },
    rule: skipLink,
    sheet: ['+ <main id="start">', "// or point it at an existing id"],
    title: MISSING,
  },
  {
    code: '<main id="main-content">',
    html: '<a href="#main-content">Jump</a>',
    line: "None found 2 s after load",
    made: {
      data: { fragment: "main-content", text: "Jump", where: "a" },
      tier: "review",
    },
    rule: skipLink,
    sheet: ['+ <main id="main-content">', "// or point it at an existing id"],
    title: MISSING,
  },
  {
    html: '<input id="mail">',
    line: "Typed as “email” earlier",
    made: {
      data: { element: "input#mail", was: "Email" },
      tier: "review",
    },
    rule: redundantEntry,
    sheet: ['+ value="…"', "// prefill it with the earlier answer"],
    title: AGAIN,
  },
  {
    code: '<label><input type="checkbox"> Billing address is the same as shipping</label>',
    html: '<input id="line">',
    line: "Typed as “line 1” earlier",
    made: {
      data: { address: "yes", element: "input#line", was: "Line 1" },
      tier: "review",
    },
    rule: redundantEntry,
    sheet: [
      "+ <label>",
      '+   <input type="checkbox">',
      "+   Same as shipping",
      "+ </label>",
      "// or prefill the field",
    ],
    title: AGAIN,
  },
  {
    html: '<input type="password">',
    line: "A real paste left it unchanged",
    made: {
      data: { element: "input", split: "no" },
      reason: SIGN_UP,
      tier: "review",
    },
    rule: pasteBlocked,
    sheet: [
      "// remove the handler blocking it",
      "// fine if it sets a new password",
    ],
    title: BLOCKED,
  },
  {
    html: '<input type="password">',
    line: "A real paste left it unchanged",
    made: {
      data: { element: "input", split: "no" },
      reason: PASSKEY,
      tier: "review",
    },
    rule: pasteBlocked,
    sheet: [
      "// remove the handler blocking it",
      "// fine if that other way also signs in",
    ],
    title: BLOCKED,
  },
  {
    html: '<input type="password">',
    line: "A real paste left it unchanged",
    made: {
      data: { element: "input", split: "no" },
      reason: "could not tell whether this field logs people in to this site",
      tier: "review",
    },
    rule: pasteBlocked,
    sheet: [
      "// remove the handler blocking it",
      "// fine if it isn't for signing in",
    ],
    title: BLOCKED,
  },
  {
    code: 'autocomplete="email"',
    html: '<input type="email" autocomplete="tel">',
    line: "The input type asks for other data",
    rule: autocomplete,
    sheet: ['− autocomplete="tel"', '+ autocomplete="email"'],
    title: 'Autocomplete "tel" on an email field',
  },
  {
    html: '<input type="number" autocomplete="email">',
    line: "The input type asks for other data",
    rule: autocomplete,
    sheet: ["// pick a name that fits the type"],
    title: 'Autocomplete "email" on a number field',
  },
  {
    html: '<input autocomplete="on shipping">',
    line: "On or off must stand alone",
    rule: autocomplete,
    sheet: ["// use on alone, or a field name"],
    title: 'Autocomplete="on shipping" is not valid',
  },
  {
    html: '<input autocomplete="shipping">',
    line: "Has no field name",
    rule: autocomplete,
    sheet: ["// add one, like email"],
    title: 'Autocomplete="shipping" is not valid',
  },
  {
    html: '<input autocomplete="section-a section-b email">',
    line: "Names two sections",
    rule: autocomplete,
    sheet: ["// keep one section- token"],
    title: 'Autocomplete="section-a section-b email" is not valid',
  },
  {
    html: '<input autocomplete="shipping billing email">',
    line: "Names both shipping and billing",
    rule: autocomplete,
    sheet: ["// keep shipping or billing"],
    title: 'Autocomplete="shipping billing email" is not valid',
  },
  {
    html: '<input autocomplete="home work tel">',
    line: "Names two kinds of contact",
    rule: autocomplete,
    sheet: ["// keep one of them"],
    title: 'Autocomplete="home work tel" is not valid',
  },
  {
    html: '<input autocomplete="work name">',
    line: "Work fits only tel, email or impp",
    rule: autocomplete,
    sheet: ['− autocomplete="work name"', '+ autocomplete="name"'],
    title: 'Autocomplete="work name" is not valid',
  },
  {
    html: "<input>",
    line: "Field expects at most 20 characters",
    made: {
      data: {
        constraint: 'maxlength="20"',
        message: "Too long",
        where: "input",
      },
      tier: "review",
    },
    rule: errorSuggestion,
    sheet: ["− Too long", "+ Enter at most 20 characters", HINT],
    title: SUGGEST,
  },
  {
    html: "<input>",
    line: "Field expects a multiple of 5",
    made: {
      data: { constraint: 'step="5"', message: "Invalid", where: "input" },
      tier: "review",
    },
    rule: errorSuggestion,
    sheet: ["− Invalid", "+ Enter a multiple of 5", HINT],
    title: SUGGEST,
  },
  {
    html: "<input>",
    line: "Field expects a date",
    made: {
      data: { constraint: 'type="date"', message: "Invalid", where: "input" },
      tier: "review",
    },
    rule: errorSuggestion,
    sheet: ["− Invalid", "+ Enter a date, for example …", HINT],
    title: SUGGEST,
  },
];

describe("card copy: input, targets and links", () => {
  afterEach(() => {
    stopAudit();
    document.body.replaceChildren();
  });

  it.each(CASES)("$rule.meta.id: $title / $line", async (item) => {
    document.body.innerHTML = item.html;

    const issue = await issueOf(item);

    if (issue === undefined) {
      throw new Error("no issue");
    }

    const copy = copyOf(issue, item.rule);

    expect({
      code: item.code === undefined ? undefined : item.rule.fix?.(issue).code,
      line: copy.line,
      sheet: copy.sheet.map(rowText),
      title: capitalize(headlineOf(issue, item.rule)),
    }).toStrictEqual({
      code: item.code,
      line: item.line,
      sheet: item.sheet,
      title: item.title,
    });
  });

  it("drops the checkbox from the fix for a field that is not an address", () => {
    document.body.innerHTML = '<input id="mail">';

    const issue = madeOf(
      { rule: redundantEntry },
      { data: { element: "input#mail", was: "Email" }, tier: "review" }
    );

    expect(redundantEntry.fix?.(issue).code).toBeUndefined();
  });
});
