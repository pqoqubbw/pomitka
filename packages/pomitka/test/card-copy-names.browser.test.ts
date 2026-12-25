import { afterEach, describe, expect, it } from "vitest";

import { HIDDEN_WORDS_REASON, UNSURE_REASON } from "../src/core/reasons";
import { altText } from "../src/rules/alt-text";
import { frameNames } from "../src/rules/frame-names";
import { mediaAlternative } from "../src/rules/media-alternative";
import { name } from "../src/rules/name";
import { placeholderLabel } from "../src/rules/placeholder-label";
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

const IMG = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

const SIZE = 'width="40" height="40"';

const CASES: readonly Case[] = [
  {
    at: "a",
    html: '<a href="/"><svg width="16" height="16"></svg></a>',
    line: "Read as just “link”",
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "button",
    html: '<button role="switch" aria-checked="false"><svg width="16" height="16"></svg></button>',
    line: "Read as just “switch”",
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "summary",
    html: '<details><summary><svg width="16" height="16"></svg></summary><p>More</p></details>',
    line: "Read as just “button”",
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "[role=combobox]",
    html: '<div role="combobox" id="city" tabindex="0" aria-expanded="false" style="width: 120px; height: 24px"></div>',
    line: "Read as just “combobox”",
    rule: name,
    sheet: ['+ aria-labelledby="…"'],
    title: "No accessible name",
  },
  {
    at: "[role=combobox]",
    html: '<div role="combobox" tabindex="0" aria-expanded="false" style="width: 120px; height: 24px"></div>',
    line: "Read as just “combobox”",
    rule: name,
    sheet: ['+ aria-labelledby="…"'],
    title: "No accessible name",
  },
  {
    at: "[role=tooltip]",
    html: '<div role="tooltip" style="width: 80px; height: 20px; background: #000"></div>',
    line: "Tooltip text often arrives on open",
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "button",
    html: "<button></button>",
    line: "Invisible, may cover a visible control",
    made: {
      data: { role: "button" },
      reason: "the control is invisible and may sit on top of a visible one",
      tier: "review",
    },
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    html: '<span id="search-label">Search</span><site-search><template shadowrootmode="open"><button aria-labelledby="search-label"><svg width="16" height="16"></svg></button></template></site-search>',
    line: "Its label is outside its shadow root",
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "button",
    html: '<button><span style="visibility:hidden">Send</span></button>',
    line: "Its text is hidden for now",
    made: {
      data: { role: "button" },
      reason: HIDDEN_WORDS_REASON,
      tier: "review",
    },
    rule: name,
    sheet: ["// check that the text shows up"],
    title: "No accessible name",
  },
  {
    at: "button",
    html: "<button></button>",
    line: "Its name may come from shadow DOM",
    made: { data: { role: "button" }, reason: UNSURE_REASON, tier: "review" },
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "button",
    html: '<button aria-labelledby="l"></button>',
    line: "Its label is outside its shadow root",
    made: {
      data: { role: "button" },
      reason:
        "aria-labelledby points at an id outside its shadow root, which browsers do not follow",
      tier: "review",
    },
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "img",
    html: `<img src="${IMG}" ${SIZE} alt="Chart" role="presentation">`,
    line: "The role keeps it from being read",
    rule: altText,
    sheet: ['role="presentation"', `// or alt="" if it's decoration`],
    title: "Role hides the alt text",
  },
  {
    at: "img",
    html: `<img src="${IMG}" ${SIZE} alt="" aria-label="foo">`,
    line: "One hides it, the other names it",
    rule: altText,
    sheet: ['aria-label="foo"', "// or describe the image in alt"],
    title: "Marked decorative but also has a label",
  },
  {
    at: "img",
    html: `<img src="${IMG}" ${SIZE} alt="" title="Sunset">`,
    line: "It still gives the image a name",
    rule: altText,
    sheet: [
      "// drop title if it's decoration",
      "// or describe it in alt instead",
    ],
    title: "Marked decorative but also has a title",
  },
  {
    at: "input",
    html: '<input type="text" id="fn1" title="First name">',
    line: "Shows only on mouse hover",
    rule: placeholderLabel,
    sheet: ['+ <label for="fn1">', "+   First name", "+ </label>"],
    title: "Title attribute is the only label",
  },
  {
    at: "textarea",
    html: '<textarea placeholder="Message"></textarea>',
    line: "Gone once people start typing",
    rule: placeholderLabel,
    sheet: ["+ <label>", "+   Message", "+   <textarea …>", "+ </label>"],
    title: "Placeholder is the only label",
  },

  {
    at: "audio",
    html: '<audio controls src="/talk.mp3"></audio>',
    line: "None found next to the player",
    made: { data: { kind: "audio" }, tier: "review" },
    rule: mediaAlternative,
    sheet: [
      '+ <a href="…">Transcript</a>',
      "// fine if one is linked elsewhere",
    ],
    title: "Transcript may be missing",
  },
  {
    at: "video",
    html: '<video controls muted src="/loop.mp4"></video>',
    line: "Has no sound and no text nearby",
    made: { data: { kind: "video-only" }, tier: "review" },
    rule: mediaAlternative,
    sheet: ['+ <a href="…">Transcript</a>', "// fine if it's only decoration"],
    title: "Text alternative may be missing",
  },
  {
    at: "iframe",
    html: '<iframe aria-label="Customer support conversation" srcdoc="<p>one</p>"></iframe><iframe aria-label="Customer support conversation" srcdoc="<p>two</p>"></iframe>',
    line: "But they load different pages",
    rule: frameNames,
    sheet: [
      '− aria-label="Customer support…"',
      '+ aria-label="…"',
      "// say what each one shows",
    ],
    title: "2 frames share this name",
  },
];

describe("card copy for names", () => {
  afterEach(() => {
    stopAudit();
    document.body.replaceChildren();
  });

  it.each(CASES)("$rule.meta.id: $title", async (item) => {
    document.body.setHTMLUnsafe(item.html);

    const issue = await issueOf(item);

    expect(issue && shownOf(issue, item.rule)).toStrictEqual({
      line: item.line,
      sheet: item.sheet,
      title: item.title,
    });
  });
});
