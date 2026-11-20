import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const GIF = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

const img = (attrs: string): string =>
  `<img id="a" src="${GIF}" width="20" height="20" ${attrs}>`;

const EMPTY_HEADING: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<h2 id="a"></h2>',
    name: "empty h2",
    why: "ACT ffd0e9 failed example; ARIA 1.2 heading requires a name",
  },
  {
    expect: { "#a": "certain" },
    html: '<div id="a" role="heading" aria-level="2"></div>',
    name: "empty role heading",
    why: "ACT ffd0e9",
  },
  {
    expect: { "#a": "certain" },
    html: '<h3 id="a"><span aria-hidden="true">Title</span></h3>',
    name: "heading text hidden from assistive tech",
    why: "ACT ffd0e9 failed example: aria-hidden content gives no name",
  },
  {
    expect: { "#a": "none" },
    html: '<h2 id="a">Settings</h2>',
    name: "heading with text",
    why: "has a name",
  },
  {
    expect: { "#a": "none" },
    html: `<h2 id="a"><img src="${GIF}" alt="Company logo" width="20" height="20"></h2>`,
    name: "heading with an image alt",
    why: "name from the image alt",
  },
  {
    expect: { "#a": "none" },
    html: '<h2 id="a" aria-label="Billing"></h2>',
    name: "heading named by aria-label",
    why: "has a name",
  },
  {
    expect: { "#a": "none" },
    html: '<h2 id="a" hidden></h2>',
    name: "hidden empty heading",
    why: "not in the accessibility tree",
  },
  {
    expect: { "#a": "none" },
    html: '<div aria-busy="true"><h2 id="a"></h2></div>',
    name: "empty heading while loading",
    why: "skeleton under aria-busy, filled later",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::before{content:"Intro"}</style><h2 id="a"></h2>',
    name: "heading text from ::before",
    why: "generated content gives the name",
  },
  {
    expect: { "#a": "none" },
    html: '<h2 id="a" role="none"></h2>',
    name: "presentational h2",
    why: "role none removes the heading role",
  },
  {
    expect: { "#a": "safe" },
    html: '<h2 id="a"><x-title-el></x-title-el></h2>',
    name: "heading with an unknown custom element",
    why: "content may render later",
  },
];

const IBM_TRAPS: Record<string, readonly EdgeCase[]> = {
  contrast: [
    {
      expect: { "#h": "none" },
      html: '<label for="f">Name</label><input id="f" disabled aria-describedby="h"><p id="h" style="color:#c6c6c6;background:#fff;font:16px sans-serif">Helper text</p>',
      name: "helper text of a disabled field",
      why: "WCAG 1.4.3 exempts text that is part of an inactive component",
    },
  ],
  "empty-heading": [
    {
      expect: { "#a": "none" },
      html: '<div style="height:3000px"></div><h2 id="a" style="content-visibility:auto"><a href="#x">Test 333</a></h2>',
      name: "heading with a link under content-visibility auto",
      why: "CSS Containment 2: skipped content stays available to assistive tech",
    },
  ],
  name: [
    {
      expect: { "#x": "none" },
      html: '<div id="l">Pass2</div><label for="x" aria-labelledby="l"></label><input id="x">',
      name: "label named by aria-labelledby",
      why: "HTML-AAM: the input takes the label's accessible name",
    },
  ],
  target: [
    {
      expect: { "#a": "none", "#b": "none" },
      html: '<input id="a" type="text" aria-label="a"><input id="b" type="email" aria-label="b">',
      name: "default text inputs side by side",
      why: "WCAG 2.5.8 user agent exception: size set by the browser",
    },
    {
      expect: { "#a": "certain", "#b": "certain" },
      html: '<input id="a" type="text" aria-label="a" style="height:14px;width:60px;padding:0;margin:0;display:block"><input id="b" type="text" aria-label="b" style="height:14px;width:60px;padding:0;margin:0;display:block">',
      name: "author-shrunk text inputs stacked",
      why: "the author set the size, so the exception does not apply",
    },
  ],
};

const ALT_TEXT: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: `<img id="a" src="/img/nyhavn" alt="Nyhavn" width="20" height="20">`,
    name: "alt equal to an extensionless file name",
    why: "ACT 9eb3f6 passed example 1: the file name is descriptive",
  },
  {
    expect: { "#a": "certain" },
    html: `<img id="a" src="/img/94251e110d24a4c2b6e6ce76e7203374" alt="94251e110d24a4c2b6e6ce76e7203374" width="20" height="20">`,
    name: "alt is a hash file name",
    why: "ACT 9eb3f6 failed example 2",
  },
  {
    expect: { "#a": "none" },
    html: `<img id="a" src="/img/94251e110d24a4c2b6e6ce76e7203374" alt="94251e110d24a4c2b6e6ce76e7203374" aria-label="Nyhavn" width="20" height="20">`,
    name: "hash alt overridden by aria-label",
    why: "ACT 9eb3f6 inapplicable example 4: alt is not the name",
  },
  {
    expect: { "#a": "review" },
    html: img('alt="hero-banner.png"'),
    name: "alt is a file name with an extension",
    why: "WCAG F30: a file name is not a text alternative",
  },
  {
    expect: { "#a": "certain" },
    html: img('alt="IMG_2041"'),
    name: "alt is a camera file name",
    why: "WCAG F30",
  },
  {
    expect: { "#a": "none" },
    html: img('alt="Golden retriever on a beach"'),
    name: "descriptive alt",
    why: "a real description",
  },
  {
    expect: { "#a": "none" },
    html: `<img id="a" src="/photos/golden-retriever.jpg" alt="golden retriever" width="20" height="20">`,
    name: "alt matches the file name words without extension",
    why: "a short description that happens to match the file name is not F30",
  },
  {
    expect: { "#a": "none" },
    html: img('alt="Version 2.0 release notes"'),
    name: "alt with a version number",
    why: "not an image file name",
  },
  {
    expect: { "#a": "review" },
    html: img('alt="Logo" role="presentation"'),
    name: "alt text hidden by role presentation",
    why: "ACT 46ca7f passed example 5: the author marked it decorative; only a person can tell",
  },
  {
    expect: { "#a": "certain" },
    html: img('alt="" aria-label="Logo"'),
    name: "decorative alt with aria-label",
    why: 'ARIA in HTML: img alt="" allows no aria naming; ACT 46ca7f',
  },
  {
    expect: { "#a": "safe" },
    html: img('alt="" title="Logo"'),
    name: "decorative alt with title",
    why: "HTML-AAM gives it a name from title; review only",
  },
  {
    expect: { "#a": "none" },
    html: img('alt=""'),
    name: "plain decorative image",
    why: "valid decorative marking",
  },
  {
    expect: { "#a": "none" },
    html: img('alt="" role="presentation"'),
    name: "decorative image with role presentation",
    why: "consistent marking",
  },
  {
    expect: { "#a": "none" },
    html: img('alt="hero.png" aria-hidden="true"'),
    name: "file name alt on a hidden image",
    why: "not exposed",
  },
  {
    expect: { "#a": "none" },
    html: img(""),
    name: "no alt at all",
    why: "image-alt covers it, not this rule",
  },
];

const ARIA_CONFLICT: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="checkbox" aria-checked="true" aria-label="x">',
    name: "aria-checked on a native checkbox",
    why: "ARIA in HTML: authors MUST NOT use aria-checked where checkedness can be in opposition",
  },
  {
    expect: { "#a": "certain" },
    html: '<button id="a" disabled aria-disabled="false">Save</button>',
    name: "aria-disabled false on a disabled button",
    why: "ARIA in HTML MUST NOT",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" required aria-required="false" aria-label="x">',
    name: "aria-required false on a required field",
    why: "ARIA in HTML MUST NOT",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" placeholder="Search" aria-placeholder="Find" aria-label="x">',
    name: "aria-placeholder with placeholder",
    why: "ARIA in HTML MUST NOT",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="range" min="0" max="10" aria-valuemax="10" aria-label="x">',
    name: "aria-valuemax with max on a range input",
    why: "ARIA in HTML MUST NOT",
  },
  {
    expect: { "#a": "certain" },
    html: '<table><tr><td id="a" colspan="2" aria-colspan="3">x</td></tr></table>',
    name: "aria-colspan differs from colspan",
    why: "ARIA in HTML MUST NOT when the values differ",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><td id="a" colspan="2" aria-colspan="2">x</td></tr></table>',
    name: "aria-colspan equal to colspan",
    why: "only differing values are forbidden",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" type="range" min="0" max="10" aria-valuenow="5" aria-label="x">',
    name: "aria-valuenow on a range input (Base UI)",
    why: "only min and max conflict",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" disabled aria-disabled="true">Save</button>',
    name: "aria-disabled true on a disabled button",
    why: "both agree",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="checkbox" aria-checked="true" tabindex="0">x</div>',
    name: "aria-checked on a custom checkbox",
    why: "no native state",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" aria-required="false" aria-label="x">',
    name: "aria-required false without required",
    why: "no native attribute",
  },
];

const ARIA_RANGE: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<ul role="listbox" aria-label="x"><li id="a" role="option" aria-posinset="5" aria-setsize="3">x</li></ul>',
    name: "posinset larger than setsize",
    why: "ARIA 1.2 aria-posinset: authors MUST keep it ≤ aria-setsize",
  },
  {
    expect: { "#a": "certain" },
    html: '<div role="listbox" aria-label="x"><div id="a" role="option" aria-posinset="0">x</div></div>',
    name: "posinset zero",
    why: "ARIA 1.2: aria-posinset ≥ 1",
  },
  {
    expect: { "#a": "certain" },
    html: '<div role="grid" aria-label="x"><div role="row"><div id="a" role="gridcell" aria-colindex="0">x</div></div></div>',
    name: "colindex zero",
    why: "ARIA 1.2: aria-colindex ≥ 1",
  },
  {
    expect: { "#a": "none" },
    html: '<div role="listbox" aria-label="x"><div id="a" role="option" aria-posinset="5" aria-setsize="-1">x</div></div>',
    name: "unknown set size",
    why: "ARIA 1.2: -1 means the size is unknown",
  },
  {
    expect: { "#a": "none" },
    html: '<div role="listbox" aria-label="x"><div id="a" role="option" aria-posinset="+2" aria-setsize="4">x</div></div>',
    name: "plus sign integer",
    why: "HTML integer parsing accepts a leading +",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="heading" aria-level="0">Title</div>',
    name: "aria-level zero",
    why: "descriptive constraint, browsers clamp",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="slider" tabindex="0" aria-label="x" aria-valuemin="10" aria-valuemax="0" aria-valuenow="5"></div>',
    name: "valuemin above valuemax",
    why: "ARIA 1.2 SHOULD",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="slider" tabindex="0" aria-label="x" aria-valuemin="0" aria-valuemax="10" aria-valuenow="5"></div>',
    name: "valid slider",
    why: "inside the range",
  },
];

const ARIA_OWNS: readonly EdgeCase[] = [
  {
    expect: { "#a": "none", "#b": "certain", "#i1": "none" },
    html: '<div id="a" role="list" aria-owns="i1"></div><div id="b" role="list" aria-owns="i1"></div><div role="listitem" id="i1">x</div>',
    name: "two rendered owners of one id",
    why: "ARIA 1.2 aria-owns MUST: an id in more than one aria-owns; reported on the second owner",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="list" aria-owns="i1 i1"></div><div role="listitem" id="i1">x</div>',
    name: "one owner lists the id twice",
    why: "still one owner",
  },
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<div id="a" role="list" aria-owns="i1"></div><div id="b" hidden role="list" aria-owns="i1"></div><div id="i1" role="listitem">x</div>',
    name: "second owner hidden",
    why: "the MUST says at any time, but a hidden duplicate is often a responsive twin",
  },
  {
    expect: { "#a": "none", "#o": "review" },
    html: '<div id="a" role="group"><div id="o" role="group" aria-owns="a"></div></div>',
    name: "owns its ancestor",
    why: "no author MUST in ARIA 1.2; Core-AAM loop handling",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<div id="a" aria-owns="b"></div><div id="b" aria-owns="a"></div>',
    name: "two-element cycle",
    why: "no author MUST in ARIA 1.2; loop handling is up to browsers",
  },
  {
    expect: { "#a": "review", "#b": "review", "#c": "review" },
    html: '<div id="a" aria-owns="b"></div><div id="b" aria-owns="c"></div><div id="c" aria-owns="a"></div>',
    name: "three-element cycle",
    why: "longer loops are still loops",
  },
  {
    expect: { "#s": "review" },
    html: '<div aria-owns="s" id="s"></div>',
    name: "owns itself",
    why: "no author MUST, but meaningless",
  },
  {
    expect: { "#h1 >>> #o": "none", "#h2 >>> #o": "none" },
    html: '<div id="h1"><template shadowrootmode="open"><div id="o" role="list" aria-owns="x"></div><div id="x" role="listitem">a</div></template></div><div id="h2"><template shadowrootmode="open"><div id="o" role="list" aria-owns="x"></div><div id="x" role="listitem">b</div></template></div>',
    name: "same id string in two shadow roots",
    why: "ids are scoped per tree, so each owner owns its own #x",
  },
  {
    expect: { "#o": "none" },
    html: '<div id="h"><template shadowrootmode="open"><div id="x" role="listitem">a</div></template></div><div id="o" role="list" aria-owns="x"></div><div id="p" role="list" aria-owns="x"></div>',
    name: "owners in the document, target only inside a shadow root",
    why: "aria-owns does not cross into shadow roots, nothing is owned",
  },
  {
    expect: { "#h >>> #b": "safe" },
    html: '<div id="h"><template shadowrootmode="open"><div id="a" role="list" aria-owns="x"></div><div id="b" role="list" aria-owns="x"></div><div id="x" role="listitem">a</div></template></div>',
    name: "duplicate owners inside one shadow root",
    why: "a true duplicate, but the engine keeps shadow findings at review",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div id="a" role="list" aria-owns="i1"></div><div id="b" role="list" aria-owns="i1"></div><div role="listitem" id="i1">x</div><div role="listitem" id="i1">y</div>',
    name: "owned id is itself duplicated",
    why: "ambiguous id, left to dup-id",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div id="a" role="list" aria-owns="gone"></div><div id="b" role="list" aria-owns="gone"></div>',
    name: "two owners of a missing id",
    why: "nothing is owned, so there is no second owner",
  },
  {
    expect: { "#d": "review", "#m": "none" },
    html: '<style>@media (min-width: 1px){.mobile{display:none}}</style><div id="d" role="combobox" aria-expanded="true" aria-owns="lb"><input aria-label="City"></div><div id="m" class="mobile" role="combobox" aria-expanded="true" aria-owns="lb"><input aria-label="City"></div><ul id="lb" role="listbox"><li role="option">Kyiv</li></ul>',
    name: "responsive desktop and mobile comboboxes, one display:none",
    why: "only one owner is rendered now",
  },
  {
    expect: { "#d": "review", "#m": "none" },
    html: '<div id="d" role="list" aria-owns="i1"></div><div aria-hidden="true"><div id="m" role="list" aria-owns="i1"></div></div><div role="listitem" id="i1">x</div>',
    name: "second owner under aria-hidden",
    why: "the other owner is hidden from assistive tech now",
  },
  {
    expect: { "#q": "none", "#w": "none" },
    html: '<div id="w" role="combobox" aria-expanded="true" aria-owns="lb"><input id="q" aria-autocomplete="list" aria-controls="lb" aria-label="Country"></div><ul id="lb" role="listbox"><li role="option" id="o1">Ukraine</li></ul>',
    name: "mui v4 autocomplete: wrapper owns, input controls",
    why: "aria-controls is not ownership",
  },
  {
    expect: { "#q": "certain", "#w": "none" },
    html: '<div id="w" role="combobox" aria-expanded="true" aria-owns="lb"><input id="q" aria-autocomplete="list" aria-owns="lb" aria-label="Country"></div><ul id="lb" role="listbox"><li role="option">Ukraine</li></ul>',
    name: "wrapper and input both own the listbox",
    why: "two rendered owners, a real violation",
  },
  {
    expect: { "#t": "none" },
    html: '<div role="tree"><div id="t" role="treeitem" aria-expanded="true" aria-owns="g">Root</div></div><div id="g" role="group"><div role="treeitem">Leaf</div></div>',
    name: "tree item owns its group",
    why: "single owner",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="list" aria-owns="i1"><div role="listitem" id="i1">x</div></div>',
    name: "owns its own dom child",
    why: "SHOULD NOT only; harmless",
  },
];

describe("ibm traps", () => {
  edgeSuite("ibm-traps", IBM_TRAPS);
});

describe("new rule edges", () => {
  edgeSuite("rules", {
    "alt-text": ALT_TEXT,
    "aria-conflict": ARIA_CONFLICT,
    "aria-owns": ARIA_OWNS,
    "aria-range": ARIA_RANGE,
    "empty-heading": EMPTY_HEADING,
  });
});
