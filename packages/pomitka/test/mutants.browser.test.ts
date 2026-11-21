import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const ARIA_ALLOWED: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<aside id="a" aria-pressed="true">x</aside>',
    name: "unsupported attribute on aside",
    why: "aside maps to complementary or generic depending on the spec, so no role to judge against",
  },
];

const ARIA_CHILDREN: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<div id="a" role="list"><input role="combobox" aria-expanded="false" aria-label="city"></div>',
    name: "focusable combobox straight inside a list",
    why: "ARIA 1.2: list owns only listitem children",
  },
];

const ARIA_CONFLICT: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<textarea id="a" aria-label="note" required aria-required="false"></textarea>',
    name: "required textarea with aria-required false",
    why: "ARIA in HTML: aria-required=false must not be used with required",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="url" readonly aria-readonly="false" aria-label="site">',
    name: "readonly url field with aria-readonly false",
    why: "ARIA in HTML: aria-readonly=false must not be used with readonly",
  },
];

const ARIA_KEYSHORTCUTS: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<button id="a" aria-keyshortcuts="Space+Shift">Play</button>',
    name: "named key before a modifier",
    why: "ARIA 1.2 MUST: modifiers come first",
  },
  {
    expect: { "#a": "review" },
    html: '<button id="a" aria-keyshortcuts="SymbolLock">Symbols</button>',
    name: "lock key alone",
    why: "a lock key may act as a modifier on some keyboards",
  },
];

const ARIA_PROHIBITED: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<dl><dt id="a" aria-label="term">x</dt><dd>y</dd></dl>',
    name: "aria-label on dt",
    why: "HTML-AAM and ARIA in HTML disagree on the dt role",
  },
  {
    expect: { "#a": "none" },
    html: '<h2 id="a" role="none" aria-label="Billing">Billing</h2>',
    name: "role none with aria-label on a heading",
    why: "a global aria attribute keeps the heading role, which allows a name",
  },
];

const CONTAINER_NAME: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="radiogroup"><label><input type="radio" name="r"> one</label></div>',
    name: "radiogroup without a name",
    why: "ARIA 1.2 lists the name as required but sets no author must",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="l"><template shadowrootmode="open"><span></span></template></div><div id="a" role="region" aria-labelledby="l">x</div>',
    name: "region labelled by a shadow host with no text",
    why: "the label may come from shadow content pomitka can't read for sure",
  },
];

const EMPTY_HEADING: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<h2 id="a" aria-labelledby="e">Billing</h2><span id="e"></span>',
    name: "heading with text and an empty labelledby target",
    why: "an empty aria-labelledby result falls back to the heading text",
  },
];

const AUTOCOMPLETE: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<input id="a" aria-label="search" autocomplete="off">',
    name: "autocomplete off",
    why: "HTML: off is a valid autofill switch",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" aria-label="search" autocomplete="on">',
    name: "autocomplete on",
    why: "HTML: on is a valid autofill switch",
  },
];

const LANG_VALID: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<p id="a" lang="zzz">text</p>',
    name: "well-formed three-letter code missing from the registry copy",
    why: "the code may be newer than pomitka's copy of the registry",
  },
  {
    expect: { "#a": "certain" },
    html: '<span id="a" lang="english" aria-label="hello"></span>',
    name: "invalid lang on an element named only by aria-label",
    why: "ACT de46e4: aria-label text is in the language of the element",
  },
];

const LINK_IN_TEXT: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000;font:16px sans-serif">read the <a id="a" href="#x" style="color:#000;text-decoration:none;font-size:24px">guide</a> before you start</p>',
    name: "link set apart by a larger font size",
    why: "WCAG F73 accepts a visual cue other than colour",
  },
];

const LIST: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<ul id="a"><li>one</li><script>void 0</script><template><li>two</li></template></ul>',
    name: "script and template inside a list",
    why: "HTML content model: ul allows li and script-supporting elements",
  },
];

const NESTED: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<button id="a">save <a href="/" aria-hidden="true">help</a></button>',
    name: "hidden link inside a button",
    why: "aria-hidden content is out of the tree but still focusable, so a person should look",
  },
];

const ORIENTATION: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<style>@keyframes pulse { from { opacity: 1 } to { opacity: 0.9 } } @media (orientation: portrait) { #a { transform: rotate(90deg); animation: pulse 1s infinite alternate; } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "portrait rotation on an animated element",
    why: "a running animation may be turning it, so the resting angle is not certain",
  },
];

const ROLE: readonly EdgeCase[] = [
  {
    expect: { "#a": "safe" },
    html: '<div id="a" role="image" aria-label="chart"></div>',
    name: "role image",
    why: "the ARIA 1.3 draft adds image as a synonym of img, so it is not certainly invalid",
  },
];

const SPACING: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="letter-spacing: revert-layer !important; word-spacing: revert-layer !important">rolled back spacing</p>',
    name: "important revert-layer spacing",
    why: "revert-layer hands the value back to earlier layers, so a user style can still win",
  },
];

describe("mutation survivors", () => {
  edgeSuite("mutants", {
    "aria-allowed": ARIA_ALLOWED,
    "aria-children": ARIA_CHILDREN,
    "aria-conflict": ARIA_CONFLICT,
    "aria-keyshortcuts": ARIA_KEYSHORTCUTS,
    "aria-prohibited": ARIA_PROHIBITED,
    autocomplete: AUTOCOMPLETE,
    "container-name": CONTAINER_NAME,
    "empty-heading": EMPTY_HEADING,
    "lang-valid": LANG_VALID,
    "link-in-text": LINK_IN_TEXT,
    list: LIST,
    nested: NESTED,
    "orientation-lock": ORIENTATION,
    role: ROLE,
    spacing: SPACING,
  });
});
