import { afterEach, describe, expect, it } from "vitest";

import { clippedText } from "../src/rules/clipped-text";
import { flashes } from "../src/rules/flashes";
import { lang } from "../src/rules/lang";
import { langValid } from "../src/rules/lang-valid";
import { layoutTable } from "../src/rules/layout-table";
import { marquee } from "../src/rules/marquee";
import { metaRefresh } from "../src/rules/meta-refresh";
import { orientationLock } from "../src/rules/orientation-lock";
import { tdHeaders } from "../src/rules/td-headers";
import { viewport } from "../src/rules/viewport";
import type { Rule } from "../src/types";
import type { Made } from "./copy-kit";
import { issueOf, shownOf, stopAudit } from "./copy-kit";

type Case = {
  readonly rule: Rule;
  readonly html: string;
  readonly at?: string;
  readonly made?: Made;
  readonly title: string;
  readonly line: string;
  readonly sheet: readonly string[];
};

const CASES: readonly Case[] = [
  {
    at: "html",
    html: "",
    line: "Swapped for the two-letter code",
    made: { data: { problem: "invalid", value: "eng" }, tier: "certain" },
    rule: lang,
    sheet: ['− lang="eng"', '+ lang="en"'],
    title: 'Invalid lang value "eng"',
  },
  {
    at: "html",
    html: "",
    line: "Swapped the name for its code",
    made: { data: { problem: "invalid", value: "english" }, tier: "certain" },
    rule: lang,
    sheet: ['− lang="english"', '+ lang="en"'],
    title: 'Invalid lang value "english"',
  },
  {
    at: "html",
    html: "",
    line: "Not a valid language code",
    made: { data: { problem: "invalid", value: "q1" }, tier: "certain" },
    rule: lang,
    sheet: ['− lang="q1"', "// use a code like en or fr"],
    title: 'Invalid lang value "q1"',
  },
  {
    at: "html",
    html: "",
    line: "Not in the language registry yet",
    made: { data: { problem: "invalid", value: "zzz" }, tier: "review" },
    rule: lang,
    sheet: ['lang="zzz"', "// fine if newly registered"],
    title: 'Unknown lang value "zzz"',
  },
  {
    html: '<p lang="english">Hello</p>',
    line: "Swapped the name for its code",
    rule: langValid,
    sheet: ['− lang="english"', '+ lang="en"'],
    title: 'Invalid lang value "english"',
  },
  {
    at: "html",
    html: "",
    line: "Removed the timer",
    made: {
      data: { content: "30", delay: 30, kind: "reload" },
      tier: "certain",
    },
    rule: metaRefresh,
    sheet: ['<meta http-equiv="refresh">', "// let people reload themselves"],
    title: "Reloads every 30 s without asking",
  },
  {
    at: "html",
    html: "",
    line: "Added so phones use their width",
    made: { data: { found: "" }, tier: "improve" },
    rule: viewport,
    sheet: ['+ <meta name="viewport"', '+   content="width=device-width">'],
    title: "No mobile viewport",
  },
  {
    at: "body",
    html: "",
    line: "Removed the rotation",
    made: {
      data: {
        declared: "transform: matrix3d(…)",
        media: "(orientation: landscape)",
        orientation: "landscape",
        selector: "body",
      },
      tier: "certain",
    },
    rule: orientationLock,
    sheet: [
      "@media (orientation: landscape) {",
      "  body { transform: matrix3d(…) }",
      "}",
      "// keep if one way is essential",
    ],
    title: "Rotated to stay in landscape",
  },
  {
    at: "#a",
    html: '<div id="a"></div>',
    line: "Can trigger seizures",
    made: { data: { area: 90_000, kind: "general", rate: 4 }, tier: "certain" },
    rule: flashes,
    sheet: ["// slow it or shrink the area"],
    title: "Flashes more than 3 times a second",
  },
  {
    at: "#a",
    html: '<div id="a">moving</div>',
    line: "Replaced with static text",
    made: { data: { kind: "endless" }, tier: "certain" },
    rule: marquee,
    sheet: [
      "− <marquee>…</marquee>",
      "+ <p>…</p>",
      "// or add a visible pause button",
    ],
    title: "Scrolls with no way to stop it",
  },
  {
    at: "td",
    html: "<table><tr><td>World</td></tr></table>",
    line: "One id still points to a header",
    made: {
      data: { missing: "non-existing", value: "f1h1 non-existing" },
      tier: "review",
    },
    rule: tdHeaders,
    sheet: [
      '− headers="f1h1 non-existing"',
      '+ headers="f1h1"',
      "// or fix it if it's a typo",
    ],
    title: "Some headers ids match no header cell",
  },
  {
    at: "td",
    html: '<table><tr><td id="headerBday">x</td></tr></table>',
    line: "A cell can't be its own header",
    made: {
      data: { self: "headerBday", value: "headerBday" },
      tier: "certain",
    },
    rule: tdHeaders,
    sheet: [
      '− headers="headerBday"',
      '+ headers="…"',
      "// or drop it, use th with scope",
    ],
    title: "Headers points at the cell itself",
  },
  {
    at: "table",
    html: '<table role="presentation"><tr><td>x</td></tr></table>',
    line: "Screen readers never hear it",
    made: {
      data: { caption: 1, headers: 0, role: "presentation" },
      tier: "review",
    },
    rule: layoutTable,
    sheet: ['role="presentation"', "// for layout, drop the caption"],
    title: "Layout table has a caption",
  },
  {
    at: "table",
    html: '<table role="presentation"><tr><td>x</td></tr></table>',
    line: "Screen readers hear neither",
    made: {
      data: { caption: 1, headers: 2, role: "presentation" },
      tier: "review",
    },
    rule: layoutTable,
    sheet: ['role="presentation"', "// for layout, use css instead"],
    title: "Layout table has headers and a caption",
  },
  {
    at: "#a",
    html: '<div id="a" class="wordClip">x</div>',
    line: "Nothing shows the cut part",
    made: { data: { kind: "cut" }, tier: "review" },
    rule: clippedText,
    sheet: ['+ title="…"', "// or let the box grow with it"],
    title: "Text is cut off with no way to read it",
  },
  {
    at: "#a",
    html: '<p id="a">x</p>',
    line: "Lines past the clamp are lost",
    made: { data: { kind: "clamp" }, tier: "review" },
    rule: clippedText,
    sheet: ["+ <button>Show more</button>", "// or let the box grow with it"],
    title: "Clamped text has no way to expand",
  },
];

describe("card copy: page and structure", () => {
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
