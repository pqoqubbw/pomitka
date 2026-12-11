import type { EdgeCase, Outcome } from "../edges";

type LangState = {
  slug: string;
  value: string | null;
  xml?: string;
  outcome: Outcome;
  why: string;
};

const PORTRAIT = { height: 896, width: 414 };

const NARROW = { height: 640, width: 320 };

const SMALL = "width:16px;height:16px;border:0;padding:0;background:#ddd";

const ROW = "display:flex;gap:2px;margin:40px 8px";

const pair = (style: string, tag = "button"): string =>
  `<div style="${ROW}"><${tag} id="a" style="${style}"></${tag}><${tag} id="b" style="${style}"></${tag}></div>`;

const LANG_STATES: readonly LangState[] = [
  {
    outcome: "review",
    slug: "xml-mismatch",
    value: "en",
    why: "ACT 5b7ae0 is deprecated: xml:lang does nothing in html, so a mismatch is review",
    xml: "fr",
  },
  {
    outcome: "none",
    slug: "xml-same-primary",
    value: "en-US",
    why: "ACT 5b7ae0 passed example: same primary subtag, case-insensitive",
    xml: "EN-gb",
  },
  {
    outcome: "certain",
    slug: "missing",
    value: null,
    why: "WCAG 3.1.1, ACT b5c3f8 failed example 1: no lang on html",
  },
  {
    outcome: "certain",
    slug: "empty",
    value: "",
    why: "ACT b5c3f8 failed example 2: empty lang",
  },
  {
    outcome: "certain",
    slug: "blank",
    value: "   ",
    why: "ACT b5c3f8: lang of only whitespace is empty",
  },
  {
    outcome: "none",
    slug: "en",
    value: "en",
    why: "ACT bf051a passed example: registered primary subtag",
  },
  {
    outcome: "none",
    slug: "mixed-case",
    value: "EN-us",
    why: "BCP 47 2.1.1: tags are case-insensitive",
  },
  {
    outcome: "none",
    slug: "three-letter",
    value: "yue",
    why: "BCP 47: yue is a registered three-letter primary subtag",
  },
  {
    outcome: "none",
    slug: "script-region",
    value: "zh-Hant-TW",
    why: "BCP 47 language-script-region",
  },
  {
    outcome: "certain",
    slug: "underscore",
    value: "en_US",
    why: "BCP 47 2.1: subtags are separated by hyphens, en_US is not well-formed",
  },
  {
    outcome: "certain",
    slug: "unregistered",
    value: "xx",
    why: "ACT bf051a failed example: primary subtag not in the IANA registry",
  },
  {
    outcome: "certain",
    slug: "word",
    value: "english",
    why: "ACT bf051a: a language name is not a language tag",
  },
  {
    outcome: "certain",
    slug: "trailing-hyphen",
    value: "en-",
    why: "BCP 47 2.1: an empty subtag is not well-formed",
  },
  {
    outcome: "certain",
    slug: "iso-639-2",
    value: "eng",
    why: "ACT bf051a: eng is not in the IANA subtag registry, BCP 47 4.1 requires the shortest code en",
  },
  {
    outcome: "certain",
    slug: "digits",
    value: "123",
    why: "BCP 47: primary subtag must be letters",
  },
  {
    outcome: "review",
    slug: "unknown-three",
    value: "zzz",
    why: "a well-formed three-letter code pomitka's registry copy does not list may be newer than the copy",
  },
];

const LANG_ELEMENT: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<p id="a" lang="fr">bonjour tout le monde</p>',
    name: "valid french part",
    why: "ACT de46e4 passed example 1",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" lang="english">hello world</p>',
    name: "language name",
    why: "ACT de46e4 failed example: not a valid primary subtag",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" lang="">no language</p>',
    name: "empty lang on a part",
    why: "HTML lang: empty string means unknown language, ACT de46e4 inapplicable",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" lang="en_GB">colour</p>',
    name: "underscore separator",
    why: "BCP 47 2.1: hyphen separator",
  },
  {
    expect: { "#a": "certain" },
    html: '<span id="a" lang="xx">text</span>',
    name: "unregistered subtag",
    why: "ACT de46e4: primary subtag not in registry",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" lang="eng">english text</p>',
    name: "iso 639-2 code where a two-letter exists",
    why: "ACT de46e4: eng is not in the IANA registry, BCP 47 4.1",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" lang="xx"></div>',
    name: "invalid lang on an empty element",
    why: "ACT de46e4 applicability: needs a text node descendant, inapplicable example",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" lang="xx"><p lang="en">all text has its own lang</p></div>',
    name: "invalid lang overridden by every child",
    why: "ACT de46e4 inapplicable: no text node has this element as closest lang ancestor",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" lang="xx" hidden>hidden text</p>',
    name: "invalid lang on hidden text",
    why: "ACT de46e4 inapplicable: text is neither visible nor in the accessibility tree",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" lang="de-DE-1996">Rechtschreibung</p>',
    name: "variant subtag",
    why: "BCP 47 language-region-variant",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" lang="en-US-x-twain">howdy</p>',
    name: "private use extension",
    why: "BCP 47 privateuse after a valid primary subtag",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" lang="qaa">constructed</p>',
    name: "reserved private-use primary",
    why: "BCP 47 qaa..qtz is valid for private use",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" lang="123">numbers</p>',
    name: "digits only",
    why: "BCP 47 primary subtag is alphabetic",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" xml:lang="xx">text</p>',
    name: "xml:lang only in html",
    why: "xml:lang has no effect in HTML documents, lang is absent",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" lang="ar" dir="rtl">مرحبا بالعالم</p>',
    name: "rtl arabic part",
    why: "valid primary subtag ar",
  },
];

const ZOOM: readonly EdgeCase[] = [
  {
    expect: { html: "certain" },
    html: '<meta name="viewport" content="width=device-width, user-scalable=no">',
    name: "user-scalable no",
    why: "ACT b4f0c3 failed example 1",
  },
  {
    expect: { html: "certain" },
    html: '<meta name="viewport" content="width=device-width, user-scalable=0">',
    name: "user-scalable 0",
    why: "ACT b4f0c3: 0 is treated as no",
  },
  {
    expect: { html: "certain" },
    html: '<meta name="viewport" content="width=device-width, maximum-scale=1">',
    name: "maximum-scale 1",
    why: "ACT b4f0c3 failed example: maximum-scale below 2",
  },
  {
    expect: { html: "certain" },
    html: '<meta name="viewport" content="maximum-scale=1.5, user-scalable=yes">',
    name: "maximum-scale 1.5 with user-scalable yes",
    why: "ACT b4f0c3: maximum-scale under 2 fails regardless of user-scalable",
  },
  {
    expect: { html: "certain" },
    html: '<meta name="VIEWPORT" content="USER-SCALABLE=NO">',
    name: "uppercase name and value",
    why: "HTML name and viewport keys are ASCII case-insensitive",
  },
  {
    expect: { html: "none" },
    html: '<meta name="viewport" content="width=device-width, initial-scale=1">',
    name: "standard viewport",
    why: "ACT b4f0c3 passed example",
  },
  {
    expect: { html: "none" },
    html: '<meta name="viewport" content="width=device-width, maximum-scale=2">',
    name: "maximum-scale exactly 2",
    why: "ACT b4f0c3 passed: 2 or more allows 200%",
  },
  {
    expect: { html: "none" },
    html: '<meta name="viewport" content="user-scalable=yes, maximum-scale=5">',
    name: "user-scalable yes",
    why: "ACT b4f0c3 passed example",
  },
  {
    expect: { html: "none" },
    html: '<meta name="viewport" content="maximum-scale=-1">',
    name: "negative maximum-scale",
    why: "invalid value is ignored by the viewport parser",
  },
  {
    expect: { html: "none" },
    html: '<meta name="description" content="user-scalable=no">',
    name: "not a viewport meta",
    why: "ACT b4f0c3 applicability: name=viewport only",
  },
  {
    expect: { html: "none" },
    html: '<template><meta name="viewport" content="user-scalable=no"></template>',
    name: "viewport inside template",
    why: "template content is not in the document",
  },
  {
    expect: { html: "any" },
    html: '<meta name="viewport" content="width=device-width; user-scalable=no">',
    name: "semicolon separator",
    why: "Chrome and Safari accept ; as a separator with a warning",
  },
  {
    expect: { html: "any" },
    html: '<meta name="viewport" content="width=device-width, user-scalable=false">',
    name: "user-scalable false keyword",
    why: "viewport parser: unknown keyword parses as number 0, so zoom is off (Chrome ParseViewportValueAsUserZoom)",
  },
  {
    expect: { html: "any" },
    html: '<meta name="viewport" content="width=device-width, maximum-scale=yes">',
    name: "maximum-scale yes keyword",
    why: "viewport parser maps yes to 1 for scale values, which is below 2",
  },
  {
    expect: { html: "any" },
    html: '<meta name="viewport" content="user-scalable=no"><meta name="viewport" content="width=device-width">',
    name: "blocking meta followed by a clean one",
    why: "ACT b4f0c3 applies per meta element, so the first one fails",
  },
];

const REFRESH: readonly EdgeCase[] = [
  {
    expect: { html: "certain" },
    html: '<meta http-equiv="refresh" content="72000">',
    name: "reload at exactly 20 hours",
    why: "ACT bc659a: the exception is more than 20 hours",
  },
  {
    expect: { html: "certain" },
    html: '<meta http-equiv="refresh" content="72000; url=/next">',
    name: "redirect within 20 hours",
    why: "ACT bc659a failed example: delayed redirect",
  },
  {
    expect: { html: "certain" },
    html: '<meta http-equiv="Refresh" content="  72000 , URL=\'/x\'">',
    name: "comma separator, quoted url, whitespace",
    why: "HTML refresh parsing allows comma and quotes",
  },
  {
    expect: { html: "certain" },
    html: '<meta http-equiv="refresh" content="72000.9">',
    name: "fractional delay",
    why: "HTML refresh parsing truncates the fraction",
  },
  {
    expect: { html: "none" },
    html: '<meta http-equiv="refresh" content="72001">',
    name: "more than 20 hours",
    why: "WCAG 2.2.1 20 hour exception, ACT bc659a passed example",
  },
  {
    expect: { html: "certain" },
    html: '<meta http-equiv="refresh" content="72001; url=/x">',
    level: "aaa",
    name: "long redirect at aaa",
    why: "WCAG 2.2.4 and 3.2.5 have no 20 hour exception",
  },
  {
    expect: { html: "none" },
    html: '<meta http-equiv="refresh" content="72000x">',
    name: "garbage after delay",
    why: "HTML refresh parsing: invalid content is ignored, ACT bc659a inapplicable",
  },
  {
    expect: { html: "none" },
    html: '<meta http-equiv="refresh" content="soon">',
    name: "no digits",
    why: "HTML refresh parsing returns early",
  },
  {
    expect: { html: "none" },
    html: '<meta http-equiv="refresh" content="">',
    name: "empty content",
    why: "ACT bc659a inapplicable",
  },
  {
    expect: { html: "none" },
    html: '<meta name="refresh" content="72000">',
    name: "name instead of http-equiv",
    why: "only http-equiv triggers a refresh",
  },
  {
    expect: { html: "none" },
    html: '<template><meta http-equiv="refresh" content="72000"></template>',
    name: "refresh inside template",
    why: "template content is not in the document",
  },
  {
    expect: { html: "certain" },
    html: '<meta http-equiv="refresh" content="later"><meta http-equiv="refresh" content="72000">',
    name: "first meta invalid, second valid",
    why: "ACT bc659a: the first valid refresh applies",
  },
  {
    expect: { html: "none" },
    html: '<meta http-equiv="refresh" content="72001"><meta http-equiv="refresh" content="72000">',
    name: "first valid meta is long enough",
    why: "ACT bc659a: only the first valid refresh counts",
  },
  {
    expect: { html: "none" },
    html: '<meta http-equiv="refresh " content="72000">',
    name: "http-equiv with trailing space",
    why: "http-equiv keyword must match exactly",
  },
];

const ORIENTATION: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(90deg); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "full screen rotated in active portrait query",
    why: "ACT b33eff failed example 1",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>@media (orientation: portrait) { #a { rotate: 0.25turn; } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "rotate property in turns",
    why: "ACT b33eff: any quarter turn conditioned on orientation",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(100grad); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "rotate in grad",
    why: "100grad is 90deg",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>@media (orientation: portrait) { #a { transform: matrix(0, 1, -1, 0, 0, 0); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "matrix rotation",
    why: "matrix(0,1,-1,0) is a 90deg rotation",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>@media (orientation: portrait) { .portrait\\:rotate-90 { --tw-rotate: 90deg; transform: rotate(var(--tw-rotate)); } }</style><div id="a" class="portrait:rotate-90" style="width:100vw;height:100vh">app</div>',
    name: "tailwind v3 portrait variant with a variable",
    why: "ACT b33eff: computed rotation is 90deg",
  },
  {
    expect: { "#a": "review" },
    html: '<style>@media (orientation: landscape) { #a { transform: rotate(90deg); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "rotation in the inactive orientation",
    why: "rule design: a lock in the other orientation needs the device turned",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="width:100vw;height:100vh;transform:rotate(90deg)">app</div>',
    name: "rotation not conditioned on orientation",
    why: "ACT b33eff inapplicable: not in an orientation media query",
  },
  {
    expect: { "#a": "none" },
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(180deg); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "half turn",
    why: "ACT b33eff passed: 180deg keeps the orientation",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a { transform: rotate(90deg); } @media (orientation: portrait) { #a { transform: rotate(90deg); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "same rotation in both orientations",
    why: "ACT b33eff passed: rotation does not depend on orientation",
  },
  {
    expect: { "#a": "safe" },
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(90deg); } }</style><button id="a" style="width:24px;height:24px">v</button>',
    name: "small chevron turned in portrait",
    why: "a small icon turning is not a content lock, review acceptable",
  },
  {
    expect: { "#a": "none" },
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(90deg); } }</style><div id="a" style="display:none;width:100vw;height:100vh">menu</div>',
    name: "hidden full screen element",
    why: "ACT b33eff applicability: element must be visible",
  },
  {
    expect: { "#a": "any" },
    html: '<style>@media (max-aspect-ratio: 1/1) { #a { transform: rotate(90deg); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "aspect-ratio query instead of orientation",
    why: "WCAG 1.3.4: max-aspect-ratio 1/1 is the portrait condition by another name",
  },
  {
    expect: { "#a": "none" },
    html: '<style>@keyframes spin { to { transform: rotate(360deg); } } #a { animation: spin 1s linear infinite; }</style><div id="a" style="width:24px;height:24px">o</div>',
    name: "spinner animation",
    why: "not conditioned on orientation",
  },
  {
    expect: { body: "review" },
    html: '<script type="text/plain">screen.orientation.lock("landscape")</script><p>game</p>',
    name: "orientation lock call in a script",
    why: "rule design: api lock may be essential, check by hand",
  },
];

const REFLOW: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<div id="a" style="width:600px">wide content</div>',
    name: "fixed width block",
    why: "WCAG 1.4.10: two-dimensional scroll at 320px",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" style="display:flex;min-width:700px"><span>one</span><span>two</span></div>',
    name: "flex row with min-width",
    why: "WCAG 1.4.10",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" style="width:60rem">rem width</div>',
    name: "rem width",
    why: "WCAG 1.4.10, 60rem is 960px",
  },
  {
    expect: { "#a": "review" },
    html: '<p id="a">Pneumonoultramicroscopicsilicovolcanoconiosisxxxxxxxxxxxxxxxx</p>',
    name: "long unbreakable word in text",
    why: "Understanding 1.4.10: long words that force sideways scroll fail",
  },
  {
    expect: { "#a": "safe" },
    html: '<p id="a">https://example.com/a/very/long/unbroken/address/that/does/not/wrap/anywhere/at/all/and/keeps/going</p>',
    name: "long url in text",
    why: "firefox breaks urls after slashes and doesn't scroll, the others do; never certain",
  },
  {
    expect: { "#a": "review" },
    html: '<nav id="a" style="position:absolute;top:0;left:0;width:280px;transform:translateX(300px)">drawer</nav>',
    name: "off-canvas drawer translated right",
    why: "WCAG 1.4.10: it adds horizontal scroll at 320px",
  },
  {
    expect: { "#a": "none" },
    html: '<pre id="a" style="width:900px">const x = 1</pre>',
    name: "preformatted code",
    why: "Understanding 1.4.10 exception: code needs two-dimensional layout",
  },
  {
    expect: { "#a": "none" },
    html: '<table id="a" style="width:900px"><tr><td>a</td><td>b</td></tr></table>',
    name: "data table",
    why: "Understanding 1.4.10 exception: data tables",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="overflow-x:auto"><div id="a" style="width:800px">inside a scroller</div></div>',
    name: "wide content in its own scroller",
    why: "Understanding 1.4.10: the page itself does not scroll sideways",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="max-width:100%;overflow-wrap:anywhere">https://example.com/a/very/long/unbroken/address/that/does/wrap</p>',
    name: "long url with overflow-wrap",
    why: "fits at 320px",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="display:none;width:900px">hidden</div>',
    name: "hidden wide block",
    why: "not rendered",
  },
  {
    expect: { "#a": "none" },
    html: '<a id="a" href="#main" style="position:absolute;left:-9999px">skip</a>',
    name: "skip link moved off to the left",
    why: "content left of the origin does not scroll",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" class="grid grid-cols-1 gap-4" style="display:grid;grid-template-columns:minmax(0,1fr);gap:16px"><div>card</div><div>card</div></div>',
    name: "tailwind single column grid",
    why: "fits at 320px",
  },
  {
    expect: { "#a": "none" },
    html: '<img id="a" alt="map" style="width:800px;height:10px">',
    name: "wide image",
    why: "Understanding 1.4.10 exception: images and maps",
  },
  {
    expect: { "#a": "safe" },
    html: '<div id="a" aria-hidden="true" style="position:absolute;top:0;left:200px;width:300px;height:10px;background:#eee"></div>',
    name: "decorative blob past the edge",
    why: "no content needs scrolling, review acceptable",
  },
];

const SPACING: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<p id="a" style="letter-spacing:0.1em !important">some text</p>',
    name: "letter-spacing 0.1em important",
    why: "ACT 24afc2 failed example 1",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" style="font-size:16px;letter-spacing:1px !important">some text</p>',
    name: "letter-spacing 1px at 16px",
    why: "WCAG 1.4.12: 0.0625 is below 0.12",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" style="word-spacing:0.1em !important">some text here</p>',
    name: "word-spacing 0.1em important",
    why: "ACT 9e45ec failed example",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" style="width:120px;line-height:1 !important">this text wraps over several lines in a narrow box</p>',
    name: "line-height 1 on wrapping text",
    why: "ACT 78fd32 failed example",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" style="font-size:16px;width:120px;line-height:20px !important">this text wraps over several lines in a narrow box</p>',
    name: "line-height 20px at 16px",
    why: "WCAG 1.4.12: 1.25 is below 1.5",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" style="letter-spacing:-0.5px !IMPORTANT">tight</p>',
    name: "negative letter-spacing, uppercase important",
    why: "WCAG 1.4.12",
  },
  {
    expect: { "#a": "certain" },
    html: '<p id="a" style="font-size:16px;letter-spacing:0.05rem !important">rem text</p>',
    name: "rem letter-spacing",
    why: "0.05rem at 16px is 0.05",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="letter-spacing:0.12em !important">some text</p>',
    name: "letter-spacing exactly 0.12em",
    why: "ACT 24afc2 passed example",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="letter-spacing:0.1em">some text</p>',
    name: "not important",
    why: "ACT 24afc2 passed example: users can override",
  },
  {
    expect: { "#a": "none" },
    html: '<style>.t { letter-spacing: 0 !important; }</style><p id="a" class="t">some text</p>',
    name: "important in a stylesheet",
    why: "ACT 24afc2 applicability: style attribute only",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div id="a" style="letter-spacing:0.1em !important"><p id="b">only child text</p></div>',
    name: "parent without own text",
    why: "ACT 24afc2 inapplicable: no text node child; child value is inherited and overridable",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="line-height:1 !important">one short line</p>',
    name: "line-height 1 on a single line",
    why: "ACT 78fd32 inapplicable: text does not wrap",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" hidden style="letter-spacing:0 !important">hidden</p>',
    name: "hidden text",
    why: "ACT 24afc2 inapplicable: not visible",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" dir="rtl" lang="ar" style="letter-spacing:0 !important">مرحبا بالعالم</p>',
    name: "arabic letter-spacing",
    why: "Understanding 1.4.12: letter-spacing does not apply to Arabic script",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="font-size:16px;letter-spacing:1vw !important">vw text</p>',
    name: "vw letter-spacing that is large enough",
    why: "1vw at 414px is 4.14px, 0.26 of 16px",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" class="tracking-tight" style="letter-spacing:-0.025em">tailwind tracking</p>',
    name: "tailwind tracking without important",
    why: "users can override",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="font-size:16px;letter-spacing:0.05em"><p id="a" style="font-size:32px;letter-spacing:inherit !important">big text</p></div>',
    name: "inherit important from a smaller parent",
    why: "ACT 24afc2 inapplicable example 8: inherit !important declares no spacing of its own",
  },
  {
    expect: { "#a": "certain" },
    html: '<div style="zoom:2"><p id="a" style="letter-spacing:0.05em !important">zoomed</p></div>',
    name: "css zoom does not change the ratio",
    why: "WCAG 1.4.12 ratio is relative to font size",
  },
];

const JUSTIFIED: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<p id="a" style="text-align:justify;width:160px">justified text runs over several lines in this narrow box so the gaps between words stretch</p>',
    level: "aaa",
    name: "justified paragraph",
    why: "WCAG 1.4.8, F88; rule design: review",
  },
  {
    expect: { "#a": "review" },
    html: '<ul><li id="a" style="text-align:justify;width:160px">a list item that is justified and long enough to wrap over three lines or more</li></ul>',
    level: "aaa",
    name: "justified list item",
    why: "WCAG 1.4.8",
  },
  {
    expect: { "#a": "none", "#b": "review" },
    html: '<div id="a" style="text-align:justify;width:160px"><p id="b">inherited justify from the parent block runs over several lines in this box</p></div>',
    level: "aaa",
    name: "inherited justify",
    why: "WCAG 1.4.8; reported once on the block with the text",
  },
  {
    expect: { "#a": "review" },
    html: '<p id="a" dir="rtl" lang="ar" style="text-align:justify;width:120px">هذا نص طويل مضبوط من الجانبين يمتد على عدة أسطر في هذا الصندوق الضيق</p>',
    level: "aaa",
    name: "rtl justified",
    why: "WCAG 1.4.8 applies to all scripts",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="text-align:justify;width:160px">short</p>',
    level: "aaa",
    name: "one line",
    why: "no rivers in a single line",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="text-align:justify;width:160px;display:none">justified text runs over several lines in this narrow box so the gaps stretch</p>',
    level: "aaa",
    name: "hidden",
    why: "not visible",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="text-align:justify;width:160px">justified text runs over several lines in this narrow box so the gaps between words stretch</p>',
    name: "at aa level",
    why: "1.4.8 is AAA",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="text-align:left;width:160px">left aligned text runs over several lines in this narrow box without stretching</p>',
    level: "aaa",
    name: "left aligned",
    why: "WCAG 1.4.8 passes",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="text-align:start;width:160px" class="text-start">tailwind text-start runs over several lines in this narrow box without stretch</p>',
    level: "aaa",
    name: "tailwind text-start",
    why: "WCAG 1.4.8 passes",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="text-align:justify;width:160px"><img alt="" style="width:10px;height:10px"></div>',
    level: "aaa",
    name: "justify without text",
    why: "nothing to read",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="text-align:justify;width:160px;text-align-last:auto">supercalifragilisticexpialidocious</p>',
    level: "aaa",
    name: "one long word",
    why: "single line",
  },
];

const LINK: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<p style="color:#fff;background:#069;font:15px sans-serif"><a id="a" href="#1" style="color:#9cc754;text-decoration:none">1</a>, <a href="#2" style="color:#9cc754;text-decoration:none">2</a>, <a href="#10" style="color:#9cc754;text-decoration:none">10</a> years ago.</p>',
    name: "metafilter on-this-day digit links",
    why: "WCAG 1.4.1 F73: digit links beside words, 1.96:1 and no underline",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#fff;background:#069;font:12px sans-serif"><a id="a" href="#c" style="color:#9cc754;text-decoration:none">Classic Theme</a>.</p>',
    name: "link alone in a paragraph",
    why: "no surrounding text to tell it apart from",
  },
  {
    expect: { "#a": "certain" },
    html: '<p style="color:#000">read the <a id="a" href="#x" style="color:#0000ee;text-decoration:none">guide</a> before you start</p>',
    name: "blue link in black text, no underline",
    why: "WCAG 1.4.1 F73: 2.23:1 against the text and no other cue",
  },
  {
    expect: { "#a": "certain" },
    html: '<p style="color:#202122;background:#fff">see the <a id="a" href="#x" style="color:#0645ad;text-decoration:none">article</a> on history</p>',
    name: "wiki-style link colours",
    why: "WCAG 1.4.1 F73: 1.89:1",
  },
  {
    expect: { "#a": "certain" },
    html: '<p dir="rtl" lang="ar" style="color:#000">اقرأ <a id="a" href="#x" style="color:#0000ee;text-decoration:none">الدليل</a> قبل البدء</p>',
    name: "rtl paragraph",
    why: "WCAG 1.4.1 F73",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000">read the <a id="a" href="#x" style="color:#0000ee">guide</a> before you start</p>',
    name: "underlined link",
    why: "G183 not needed: underline is a non-colour cue",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000">read the <a id="a" href="#x" style="color:#0000ee;text-decoration:none;font-weight:700">guide</a> before you start</p>',
    name: "bold link",
    why: "WCAG 1.4.1: weight is a non-colour cue",
  },
  {
    expect: { "#a": "none" },
    html: '<nav><a id="a" href="#x" style="color:#0000ee;text-decoration:none">home</a> about</nav>',
    name: "link in navigation",
    why: "F73 applies to links in text; nav context identifies links",
  },
  {
    expect: { "#a": "none" },
    html: '<p><a id="a" href="#x" style="color:#0000ee;text-decoration:none">read more</a></p>',
    name: "link alone in a block",
    why: "F73 applicability: not surrounded by text",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000">read the <a id="a" href="#x" style="color:#0000ee;text-decoration:none;border-bottom:1px solid currentColor">guide</a> before you start</p>',
    name: "border-bottom cue",
    why: "WCAG 1.4.1: border is a non-colour cue",
  },
  {
    expect: { "#a": "safe" },
    html: '<p style="color:#0f172a">read the <a id="a" href="#x" style="color:#2563eb;text-decoration:none">guide</a> before you start</p>',
    name: "tailwind blue-600 on slate-900, 3.45:1",
    why: "G183: 3:1 met; hover cue can't be checked statically",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000">contact: <a id="a" href="mailto:x@y.z" style="color:#0000ee;text-decoration:none">x@y.z</a></p>',
    name: "value after a label colon",
    why: "rule design: a label: value pair is not running text",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000;text-decoration:underline">read the <a id="a" href="#x" style="color:#0000ee">guide</a> today</p>',
    name: "underline from the paragraph",
    why: "the whole text is underlined, link is not distinguished by colour alone but neither is it a colour-only cue failure",
  },
  {
    expect: { "#a": "certain" },
    html: '<p style="color:#000">read the <a id="a" href="#x" style="color:#0000ee;text-decoration-line:underline;text-decoration-color:transparent">guide</a> before you start</p>',
    name: "transparent underline",
    why: "WCAG 1.4.1 F73: the underline is invisible, colour is the only cue",
  },
  {
    expect: { "#a": "certain" },
    html: '<p style="color:#000;background:#fff">read the <a id="a" href="#x" style="color:#0000ee;text-decoration:none;background:#fff">guide</a> before you start</p>',
    name: "background equal to the paragraph",
    why: "WCAG 1.4.1 F73: an invisible background is no cue",
  },
  {
    expect: { "#a": "certain" },
    html: '<p style="color:#000">read the <a id="a" href="#x" style="color:#0000ee;text-decoration:none;display:inline-block">guide</a> before you start</p>',
    name: "inline-block link in text",
    why: "WCAG 1.4.1 F73: display does not add a cue",
  },
  {
    expect: { "#a": "certain" },
    html: '<p style="color:#000">read the <span><a id="a" href="#x" style="color:#0000ee;text-decoration:none">guide</a></span> before you start</p>',
    name: "link wrapped in a span",
    why: "WCAG 1.4.1 F73: wrapper span is common in react",
  },
  {
    expect: { "#a": "certain" },
    html: '<p style="color:#000"><span>read the</span> <a id="a" href="#x" style="color:#0000ee;text-decoration:none">guide</a> <span>before you start</span></p>',
    name: "surrounding text in sibling spans",
    why: "WCAG 1.4.1 F73: i18n markup splits the sentence into spans",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000">read the <a id="a" href="#x" style="color:#0000ee;text-decoration:none;display:none">guide</a> today</p>',
    name: "hidden link",
    why: "not visible",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000">see <a id="a" href="#x" style="color:#0000ee;text-decoration:none"><img alt="logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="10" height="10"></a> here</p>',
    name: "image-only link",
    why: "no link text to compare",
  },
];

const BOUNDARY: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<div style="background:#fff;padding:20px"><input id="a" aria-label="name" style="border:1px solid #eee;background:#fff;width:200px;height:32px"></div>',
    name: "faint border, no label",
    why: "WCAG 1.4.11: 1.16:1 boundary; rule design: review",
  },
  {
    expect: { "#a": "review" },
    html: '<div style="background:#fff;padding:20px"><input id="a" aria-label="email" style="border:0;background:#f4f4f5;width:200px;height:32px"></div>',
    name: "faint fill only",
    why: "WCAG 1.4.11: 1.10:1",
  },
  {
    expect: { "#a": "review" },
    html: '<div style="background:#fff;padding:20px"><input id="a" aria-label="search" style="border:0;outline:0;background:#fff;box-shadow:0 0 0 1px #d1d5db;width:200px;height:32px"></div>',
    name: "tailwind ring-gray-300",
    why: "WCAG 1.4.11: 1.47:1",
  },
  {
    expect: { "#a": "review" },
    html: '<div style="background:#111;padding:20px"><input id="a" aria-label="code" style="border:1px solid #333;background:#111;color:#fff;width:200px;height:32px"></div>',
    name: "dark field, dark border",
    why: "WCAG 1.4.11: 1.49:1",
  },
  {
    expect: { "#a": "review" },
    html: '<div style="background:#fff;padding:20px"><div style="border:1px solid #ccc;width:210px"><input id="a" aria-label="query" style="border:0;background:transparent;width:200px;height:32px"></div></div>',
    name: "wrapper with faint border",
    why: "WCAG 1.4.11: boundary drawn by a wrapper, 1.61:1",
  },
  {
    expect: { "#a": "review" },
    html: '<div style="background:#fff;padding:20px"><input id="a" aria-label="name" style="border:0;outline:0;background:#fff;width:200px;height:32px"></div>',
    name: "no boundary at all",
    why: "WCAG 1.4.11: nothing identifies the field; worse than a faint border",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="background:#fff;padding:20px"><input id="a" aria-label="name" style="border:1px solid #767676;width:200px;height:32px"></div>',
    name: "4.54:1 border",
    why: "WCAG 1.4.11 passes",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="background:#fff;padding:20px"><input id="a" aria-label="name" style="border:0;border-bottom:1px solid rgba(0,0,0,0.42);width:200px;height:32px"></div>',
    name: "mui standard underline",
    why: "WCAG 1.4.11: 0.42 black on white is 3.03:1",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="padding:20px"><label for="a">name</label><input id="a" style="border:1px solid #eee;width:200px;height:32px"></div>',
    name: "visible label",
    why: "Understanding 1.4.11: label identifies the field",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="padding:20px"><input id="a" placeholder="search" style="border:1px solid #e4e4e7;border-radius:6px;width:200px;height:36px"></div>',
    name: "shadcn input with placeholder",
    why: "Understanding 1.4.11: placeholder text identifies the field",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="padding:20px"><input id="a" aria-label="name"></div>',
    name: "user agent default input",
    why: "Understanding 1.4.11 exception: appearance set by the user agent",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="padding:20px"><input id="a" disabled aria-label="name" style="border:1px solid #eee;width:200px;height:32px"></div>',
    name: "disabled",
    why: "Understanding 1.4.11: inactive components are exempt",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="padding:20px"><input id="a" hidden aria-label="name" style="border:1px solid #eee;width:200px;height:32px"></div>',
    name: "hidden",
    why: "not visible",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="padding:20px"><input id="a" type="checkbox" aria-label="agree" style="appearance:none;border:1px solid #eee;width:20px;height:20px"></div>',
    name: "checkbox is not a text field",
    why: "rule scope: text fields",
  },
  {
    expect: { "#a": "review" },
    html: '<div style="padding:20px"><label for="a" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">name</label><input id="a" style="border:1px solid #eee;width:200px;height:32px"></div>',
    name: "sr-only label",
    why: "WCAG 1.4.11: label is not visible",
  },
  {
    expect: { "#a": "review", "#b": "safe" },
    html: '<div style="padding:20px"><input id="a" aria-label="a" style="border:1px solid #eee;width:200px;height:32px"><br><input id="b" aria-label="b" style="border:1px solid #eee;width:200px;height:32px"></div>',
    name: "two identical faint fields",
    why: "rule design: one finding per look",
  },
];

const PLACEHOLDER: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<style>#a::placeholder { color: #aaa; }</style><form aria-label="Switch"><input name="role" aria-label="Role"><input id="a" name="docs_url" aria-label="Docs URL" placeholder="https://docs.example.com" style="background:#fff;width:200px;height:32px"></form>',
    name: "mintlify.com signup form with a field named role",
    why: "nothing reads form.role, so the form is not clobbered; 2.32:1",
  },
  {
    expect: { "#a": "review" },
    html: '<style>#a::placeholder { color: #aaa; }</style><form aria-label="Switch"><input name="lang" aria-label="Language"><input id="a" aria-label="Docs URL" placeholder="https://docs.example.com" style="background:#fff;width:200px;height:32px"></form>',
    name: "form with a field named lang",
    why: "form.lang is read, so the form is clobbered",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>#a::placeholder { color: #aaa; }</style><div style="position:relative;width:200px"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style="position:absolute;left:10px;top:9px;pointer-events:none"><circle cx="7" cy="7" r="5" fill="none" stroke="#333" stroke-width="1.5"/></svg><input id="a" aria-label="Search" placeholder="Search roadmap" style="box-sizing:border-box;width:200px;height:32px;padding:0 10px 0 32px;border:1px solid #ddd;background:#fff"></div>',
    name: "mintlify.com search field with its icon in the left padding",
    why: "the icon sits before the placeholder text, 2.32:1",
  },
  {
    expect: { "#a": "review" },
    html: '<style>#a::placeholder { color: #aaa; }</style><div style="position:relative;width:200px"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style="position:absolute;left:40px;top:9px;pointer-events:none"><circle cx="7" cy="7" r="5" fill="none" stroke="#333" stroke-width="1.5"/></svg><input id="a" aria-label="Search" placeholder="Search roadmap" style="box-sizing:border-box;width:200px;height:32px;padding:0 10px 0 32px;border:1px solid #ddd;background:#fff"></div>',
    name: "search field with an icon over the placeholder text",
    why: "the icon sits on the text",
  },
  {
    expect: { "#a": "review" },
    html: '<style>#a::placeholder { color: #aaa; }</style><div style="position:relative;width:200px"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style="position:absolute;left:10px;top:9px;pointer-events:none"><circle cx="7" cy="7" r="5" fill="none" stroke="#333" stroke-width="1.5"/></svg><input id="a" dir="auto" aria-label="Search" placeholder="ابحث في خريطة الطريق" style="box-sizing:border-box;width:200px;height:32px;padding:0 10px 0 32px;border:1px solid #ddd;background:#fff"></div>',
    name: "right-to-left placeholder that may run into the icon padding",
    why: "right-to-left text can overflow into the left padding",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" placeholder="search" style="background:#fff;width:200px;height:32px">',
    name: "light grey placeholder",
    why: "WCAG 1.4.3: 2.32:1",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>#a::placeholder { color: #aaa; }</style><textarea id="a" placeholder="message" style="background:#fff;width:200px;height:60px"></textarea>',
    name: "textarea",
    why: "WCAG 1.4.3: 2.32:1",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>#a::placeholder { color: #444; }</style><input id="a" placeholder="search" style="background:#111;color:#fff;width:200px;height:32px">',
    name: "dark field",
    why: "WCAG 1.4.3: 1.94:1",
  },
  {
    expect: { "#a": "certain" },
    html: '<div style="background:#eee;padding:10px"><style>#a::placeholder { color: #999; }</style><input id="a" placeholder="search" style="background:transparent;border:1px solid #000;width:200px;height:32px"></div>',
    name: "transparent field on grey",
    why: "WCAG 1.4.3: 2.46:1",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" readonly placeholder="search" style="background:#fff;width:200px;height:32px">',
    name: "readonly field",
    why: "WCAG 1.4.3: readonly is not inactive",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::placeholder { color: #757575; }</style><input id="a" placeholder="search" style="background:#fff;width:200px;height:32px">',
    name: "4.61:1",
    why: "WCAG 1.4.3 passes",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" placeholder="search" style="width:200px;height:32px">',
    name: "user agent placeholder colour",
    why: "Chrome default #757575 on white, 4.61:1",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::placeholder { color: #71717a; }</style><input id="a" class="placeholder:text-muted-foreground" placeholder="search" style="background:#fff;width:200px;height:36px">',
    name: "shadcn muted-foreground",
    why: "WCAG 1.4.3: 4.83:1",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" disabled placeholder="search" style="background:#fff;width:200px;height:32px">',
    name: "disabled",
    why: "WCAG 1.4.3 incidental exception: inactive component",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" value="typed" placeholder="search" style="background:#fff;width:200px;height:32px">',
    name: "placeholder not shown",
    why: "no placeholder text on screen",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::placeholder { color: #888; font-size: 24px; font-weight: 700; }</style><input id="a" placeholder="search" style="background:#fff;font-size:24px;font-weight:700;width:300px;height:48px">',
    name: "large bold placeholder at 3.54:1",
    why: "WCAG 1.4.3: large text needs 3:1",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" placeholder="search" style="display:none">',
    name: "hidden field",
    why: "not visible",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" placeholder="search" style="width:0;height:0;padding:0;border:0">',
    name: "zero size field",
    why: "not visible",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" type="date" placeholder="when" style="width:200px;height:32px">',
    name: "date input ignores placeholder",
    why: "placeholder is not rendered on date inputs",
  },
  {
    expect: { "#a": "certain" },
    html: '<style>#a::placeholder { color: #777; opacity: 0.5; }</style><input id="a" placeholder="search" style="background:#fff;width:200px;height:32px">',
    name: "placeholder with opacity",
    why: "WCAG 1.4.3: #777 at 50% on white is about #bbb, under 2:1",
  },
  {
    expect: { "#a": "safe" },
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" placeholder="search" style="position:absolute;left:-9999px;width:200px;height:32px">',
    name: "field moved off screen",
    why: "not visible",
  },
];

const TARGET: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: pair(SMALL),
    name: "two 16px buttons 2px apart",
    why: "WCAG 2.5.8: undersized and circles overlap",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: `<div style="display:flex;gap:7px;margin:40px 8px"><button id="a" style="${SMALL}"></button><button id="b" style="${SMALL}"></button></div>`,
    name: "16px buttons 23px apart centre to centre",
    why: "WCAG 2.5.8 spacing exception fails at 23px",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div style="display:flex;gap:8px;margin:40px 8px"><button id="a" style="${SMALL}"></button><button id="b" style="${SMALL}"></button></div>`,
    name: "16px buttons 24px apart centre to centre",
    why: "WCAG 2.5.8 spacing exception: circles only touch",
  },
  {
    expect: { "#a": "none" },
    html: `<div style="margin:100px 8px"><button id="a" style="${SMALL}"></button></div>`,
    name: "isolated 16px button",
    why: "WCAG 2.5.8 spacing exception",
  },
  {
    expect: { "#a": "certain", "#b": "none" },
    html: `<div style="${ROW}"><button id="a" style="${SMALL}"></button><button id="b" style="width:40px;height:40px;border:0;background:#ddd"></button></div>`,
    name: "small button next to a large one",
    why: "WCAG 2.5.8: the circle of the small one intersects the large target",
  },
  {
    expect: { "#a": "review", "#c": "none" },
    html: `<div style="${ROW}"><input id="c" role="combobox" aria-expanded="false" aria-controls="l" aria-label="State" style="width:160px;height:30px;box-sizing:border-box;border:1px solid #555;margin:0"><button id="a" tabindex="-1" aria-label="States" style="width:19px;height:30px;border:1px solid #555;margin:0;background:#fff"></button></div><ul id="l" role="listbox" aria-label="States" hidden></ul>`,
    name: "19px toggle beside the combobox it opens",
    why: "WCAG 2.5.8 equivalent exception: a click on the combobox may open the same listbox (APG combobox examples)",
  },
  {
    expect: { "#a": "certain", "#c": "none" },
    html: `<div style="${ROW}"><input id="c" aria-label="Search" style="width:160px;height:30px;box-sizing:border-box;border:1px solid #555;margin:0"><button id="a" aria-label="Clear" style="width:19px;height:30px;border:1px solid #555;margin:0;background:#fff"></button></div>`,
    name: "19px button beside a plain text field",
    why: "WCAG 2.5.8: a text field is no equivalent for a clear button, and its circle meets the field",
  },
  {
    expect: { "#a": "review", "#c": "none" },
    html: `<div style="${ROW}"><input id="c" role="combobox" aria-expanded="false" aria-controls="l" aria-label="State" style="width:160px;height:30px;box-sizing:border-box;border:1px solid #555;margin:0"><button id="a" aria-label="States" aria-controls="l" style="width:19px;height:30px;border:1px solid #555;margin:0;background:#fff"></button></div><ul id="l" role="listbox" aria-label="States" hidden></ul>`,
    name: "19px button that controls the combobox's listbox",
    why: "WCAG 2.5.8 equivalent exception: both open the same listbox",
  },
  {
    expect: { "#a": "certain", "#c": "none" },
    html: `<div style="${ROW}"><input id="c" role="combobox" aria-expanded="false" aria-controls="l" aria-label="State" style="width:160px;height:30px;box-sizing:border-box;border:1px solid #555;margin:0"><button id="a" aria-label="Clear" style="width:19px;height:30px;border:1px solid #555;margin:0;background:#fff"></button></div><ul id="l" role="listbox" aria-label="States" hidden></ul>`,
    name: "19px clear button beside a combobox",
    why: "WCAG 2.5.8: clearing the field is not something the combobox does, and the circle meets the field",
  },
  {
    expect: { "#a": "certain", "#c": "none" },
    html: `<div style="${ROW}"><input id="c" role="combobox" aria-expanded="true" aria-controls="l" aria-label="Country" style="width:160px;height:30px;box-sizing:border-box;border:1px solid #555;margin:0"><button id="a" tabindex="-1" aria-label="Clear" title="Clear" style="width:19px;height:30px;border:1px solid #555;margin:0;background:#fff"></button></div><ul id="l" role="listbox" aria-label="Countries"><li role="option" aria-selected="false">Norway</li></ul>`,
    name: "19px clear indicator out of the tab order beside a combobox (MUI)",
    why: "WCAG 2.5.8: tabindex -1 only keeps it out of the tab order, it still clears the field, which the combobox does not do",
  },
  {
    expect: { "#a": "review", "#c": "none" },
    html: `<div style="${ROW}"><input id="c" role="combobox" aria-haspopup="dialog" aria-expanded="false" aria-controls="d" aria-label="Date" style="width:160px;height:30px;box-sizing:border-box;border:1px solid #555;margin:0"><button id="a" tabindex="-1" aria-label="Choose Date" style="width:19px;height:30px;border:1px solid #555;margin:0;background:#fff"></button></div><div id="d" role="dialog" aria-modal="true" aria-label="Choose Date" hidden></div>`,
    name: "19px button named like the dialog the combobox opens (APG date picker)",
    why: "WCAG 2.5.8 equivalent exception: the button carries the name of the combobox's popup, so a click on the combobox may open the same dialog",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: pair("width:24px;height:24px;border:0;padding:0;background:#ddd"),
    name: "24px buttons touching",
    why: "WCAG 2.5.8 size requirement met",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<p style="width:300px">read the <a id="a" href="#x">terms</a> and the <a id="b" href="#y">privacy</a> policy before you sign up for an account today.</p>',
    name: "links in a sentence",
    why: "WCAG 2.5.8 inline exception",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: pair(`${SMALL}" disabled="`),
    name: "disabled small buttons",
    why: "disabled controls are not operable targets",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div style="margin:40px 8px"><input id="a" type="checkbox" aria-label="a"><input id="b" type="checkbox" aria-label="b"></div>',
    name: "default checkboxes side by side",
    why: "WCAG 2.5.8 user agent exception",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="display:flex;gap:2px;margin:40px 8px"><input id="a" type="checkbox" aria-label="a" style="width:16px;height:16px;margin:0"><input id="b" type="checkbox" aria-label="b" style="width:16px;height:16px;margin:0"></div>',
    name: "author-sized 16px checkboxes",
    why: "WCAG 2.5.8: user agent exception needs size not modified by the author",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="display:flex;gap:2px;margin:40px 8px"><input id="a" type="checkbox" aria-label="a" style="appearance:none;width:16px;height:16px;margin:0;border:1px solid #333"><input id="b" type="checkbox" aria-label="b" style="appearance:none;width:16px;height:16px;margin:0;border:1px solid #333"></div>',
    name: "tailwind forms checkboxes",
    why: "WCAG 2.5.8: styled by the author",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div style="margin:40px 8px"><input id="a" type="range" aria-label="a"><br><input id="b" type="range" aria-label="b"></div>',
    name: "default range sliders stacked",
    why: "WCAG 2.5.8 user agent exception",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div aria-hidden="true">${pair(SMALL)}</div>`,
    name: "aria-hidden buttons",
    why: "not exposed targets",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div style="display:none">${pair(SMALL)}</div>`,
    name: "hidden buttons",
    why: "not rendered",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div style="visibility:hidden">${pair(SMALL)}</div>`,
    name: "visibility hidden buttons",
    why: "not visible",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: pair("width:0;height:0;border:0;padding:0"),
    name: "zero size buttons",
    why: "nothing to hit",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div style="position:absolute;left:-9999px">${pair(SMALL)}</div>`,
    name: "off-screen buttons",
    why: "not visible",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="transform:scale(0.5);transform-origin:0 0;display:flex;gap:4px;margin:40px 8px"><button id="a" style="width:32px;height:32px;border:0;background:#ddd"></button><button id="b" style="width:32px;height:32px;border:0;background:#ddd"></button></div>',
    name: "transform scale halves 32px buttons",
    why: "WCAG 2.5.8 measures the rendered size, 16px",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="zoom:0.5;display:flex;gap:4px;margin:80px 16px"><button id="a" style="width:32px;height:32px;border:0;background:#ddd"></button><button id="b" style="width:32px;height:32px;border:0;background:#ddd"></button></div>',
    name: "css zoom halves 32px buttons",
    why: "WCAG 2.5.8 measures the rendered size, 16px",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: pair("width:1rem;height:1rem;border:0;padding:0;background:#ddd"),
    name: "rem sized buttons",
    why: "1rem is 16px",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: pair("width:4vw;height:4vw;border:0;padding:0;background:#ddd"),
    name: "vw sized buttons",
    why: "4vw is 16.6px at 414px",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<ul style="list-style:none;padding:0;margin:40px 8px;font:12px/14px sans-serif"><li><a id="a" href="#1" style="display:inline-block">about</a></li><li><a id="b" href="#2" style="display:inline-block">careers</a></li></ul>',
    name: "footer list of small links",
    why: "WCAG 2.5.8: a list is not a sentence, inline exception does not apply",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: `<div dir="rtl" style="${ROW}"><button id="a" style="${SMALL}"></button><button id="b" style="${SMALL}"></button></div>`,
    name: "rtl toolbar",
    why: "WCAG 2.5.8",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div role="tablist" style="display:flex;gap:2px;margin:40px 8px"><button role="tab" id="a" style="width:20px;height:20px;border:0;background:#ddd"></button><button role="tab" id="b" style="width:20px;height:20px;border:0;background:#ddd"></button></div>',
    name: "radix tabs 20px",
    why: "WCAG 2.5.8",
  },
  {
    expect: { "#a": "certain", "#b": "none" },
    html: `<div style="position:relative;margin:40px 8px;width:100px;height:40px"><a id="b" href="#card" style="display:block;width:100px;height:40px;background:#eee"></a><button id="a" style="position:absolute;top:0;right:0;${SMALL}"></button></div>`,
    name: "small button over a large link",
    why: "WCAG 2.5.8: the small target's circle intersects the large one",
  },
  {
    expect: { "#a": "review" },
    html: `<div style="${ROW}"><button id="a" style="width:23.6px;height:23.6px;border:0;padding:0;background:#ddd"></button><button style="${SMALL}"></button></div>`,
    name: "23.6px button",
    why: "rule design: within half a pixel goes to review",
  },
  {
    expect: { "#a": "certain" },
    html: '<div style="margin:100px 8px"><button id="a" style="width:30px;height:30px;border:0;background:#ddd"></button></div>',
    level: "aaa",
    name: "isolated 30px at aaa",
    why: "WCAG 2.5.5 has no spacing exception",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="width:300px">read the <a id="a" href="#x">terms</a> before you sign up for an account today.</p>',
    level: "aaa",
    name: "inline link at aaa",
    why: "WCAG 2.5.5 inline exception",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div style="margin:40px 8px"><input id="a" type="file" aria-label="a"><br><input id="b" type="file" aria-label="b"></div>',
    name: "default file inputs stacked",
    why: "WCAG 2.5.8 user agent exception: the browser sets the size of an unstyled file input",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="margin:40px 8px"><input id="a" type="file" aria-label="a" style="height:14px;width:120px"><br><input id="b" type="file" aria-label="b" style="height:14px;width:120px"></div>',
    name: "author-sized file inputs stacked",
    why: "WCAG 2.5.8: the user agent exception needs a size the author did not modify",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<div style="margin:40px 8px;width:110px;line-height:50px"><a id="a" href="#z">z</a>.<a id="b" href="#v">v</a></div>',
    name: "one-letter links around a period",
    why: "WCAG 2.5.8 inline exception: a target constrained by the line-height of non-target text; one character is a judgement call",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="margin:40px 8px"><div><a id="a" href="#2">Link 2</a></div><div><a id="b" href="#3">Link 3</a></div></div>',
    name: "default links alone on stacked lines",
    why: "WCAG 2.5.8: not in a sentence, and the user agent exception covers browser-drawn controls, not link text",
  },
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<div style="margin:40px 8px"><button id="a">+</button> <button id="b" style="margin-left:-10px">Adjacent Target</button></div>',
    name: "default buttons in every engine",
    why: "IBM button_examples: an unstyled button looks like a browser control in WebKit too, where its border is none; rule design sends it to review",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<div style="margin:40px 8px"><input type="button" id="a" value="+" style="margin:0"><input type="button" id="b" value="-" style="margin:0"></div>',
    name: "default input buttons side by side",
    why: "an unstyled input of type button looks like a browser control, like a button element; rule design sends it to review",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<div style="display:flex;gap:2px;margin:40px 8px"><button id="a"></button><button id="b"></button></div>',
    name: "empty default buttons",
    why: "a button keeps the browser look even when its size matches an empty probe; rule design sends it to review, the user agent exception covers only inputs",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div style="margin:40px 8px"><input id="a" type="password" aria-label="a"><br><input id="b" type="password" aria-label="b"></div>',
    name: "default password inputs stacked",
    why: "WCAG 2.5.8 user agent exception: the browser sets the size of an unstyled password field",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="transform:scale(0.75);transform-origin:0 0;display:flex;gap:2px;margin:40px 8px"><input id="a" type="checkbox" aria-label="a"><input id="b" type="checkbox" aria-label="b"></div>',
    name: "default checkboxes scaled down",
    why: "WCAG 2.5.8: a transform is an author change to the size, so the user agent exception no longer applies",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="display:flex;gap:2px;margin:40px 8px"><input id="a" type="checkbox" aria-label="a" style="appearance:none;width:13px;height:13px;margin:0;border:1px solid #555"><input id="b" type="checkbox" aria-label="b" style="appearance:none;width:13px;height:13px;margin:0;border:1px solid #555"></div>',
    name: "custom checkboxes at the default size",
    why: "WCAG 2.5.8: appearance none means the author draws the control, so the user agent exception does not apply even at the browser's size",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: pair("width:16px;height:16px;padding:0;border:2px ridge #ccc"),
    name: "ridge border buttons",
    why: "rule design: a ridge border keeps the browser control look, so it goes to review like outset",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div style="position:relative;width:100px;height:40px;overflow:hidden;margin:40px 8px"><div style="position:absolute;top:60px;display:flex;gap:2px"><button id="a" style="${SMALL}"></button><button id="b" style="${SMALL}"></button></div></div>`,
    name: "buttons clipped away by overflow hidden",
    why: "overflow hidden cuts them off, nothing on screen to hit",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="width:300px">read the <a id="a" href="#x" style="display:inline-block">terms</a> before you sign up for an account today.</p>',
    level: "aaa",
    name: "inline-block link in a sentence at aaa",
    why: "WCAG 2.5.5 inline exception: an inline-block link still sits in the sentence",
  },
  {
    expect: { "#b": "none", "#t": "none" },
    html: `<div style="width:600px;margin:40px 8px;font:16px/24px monospace"><h3 style="display:inline;font-size:16px;margin:0"><a id="t" href="/issues/1">Docs: permanentRedirect says it defaults to push in actions replace</a></h3><span style="padding-right:4px"></span><span style="font-size:14px;line-height:21px"><button id="b" style="display:inline-block;width:90px;height:22px;padding:0;border:0;background:#ddd;font:12px/18px monospace">Redirects</button></span></div>`,
    name: "github issues: label after a wrapped title",
    why: "WCAG 2.5.8: the label's circle meets neither line of the wrapped title, only the empty corner of its bounding rect",
  },
  {
    expect: { "#b": "certain", "#t": "review" },
    html: `<div style="width:600px;margin:40px 8px;font:16px/24px monospace"><div><a id="t" href="/issues/1">Docs: permanentRedirect says it defaults to push in actions replace</a></div><div style="line-height:12px"><a id="b" href="/labels/redirects" style="font-size:12px">Redirects</a></div></div>`,
    name: "github issues: a link right under the second line of a wrapped title",
    why: "WCAG 2.5.8: the small link's circle meets the second line of the title; the title itself wraps, and WCAG measures a wrapped target as if it sat on one line, so it goes to review",
  },
  {
    expect: { "#a": "certain" },
    html: `<div style="${ROW}"><a id="a" href="/docs" aria-label="Docs" style="${SMALL};display:block"></a><button style="${SMALL}"></button></div><div style="width:600px;margin:40px 8px;font:16px/24px monospace"><a href="/docs">Read the guide on how permanentRedirect behaves inside server actions replace</a></div>`,
    name: "small icon link whose only twin is a wrapped text link",
    why: "WCAG 2.5.8 equivalent exception needs a target that meets 24 px; each line of the wrapped link is under 24 px tall, so it is no equivalent",
  },
  {
    expect: { "#a": "none", "#b": "review", "#c": "review" },
    html: '<div style="margin:40px 8px;font:14px/21px sans-serif"><span><a id="a" href="/vercel/next.js/commit/abc">Format all READMEs (</a><a id="b" href="/vercel/next.js/pull/4540">#4540</a><a id="c" href="/vercel/next.js/commit/abc">)</a></span></div>',
    name: "github repo home: commit message split into links",
    why: "WCAG 2.5.8 inline exception: the three links run into each other as one piece of link text, whether that counts as a sentence is a judgement call",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="margin:40px 8px"><a id="a" href="/x" style="display:inline-block;width:16px;height:16px;background:#ddd"></a><a id="b" href="/y" style="display:inline-block;width:16px;height:16px;background:#ddd"></a></div>',
    name: "abutting inline-block icon links",
    why: "WCAG 2.5.8: icon links are not a run of link text, and their circles overlap",
  },
  {
    expect: {
      "#a": "certain",
      "#b": "certain",
      "#c": "certain",
      "#d": "certain",
    },
    html: '<div style="display:flex;flex-direction:column;gap:6px;margin:40px 8px;font:14px/16.1px sans-serif"><a id="a" href="https://github.com/orgs/community/discussions">Ask the GitHub community</a><a id="b" href="https://support.github.com">Contact support</a><a id="c" href="https://services.github.com">Expert services</a><a id="d" href="https://github.blog">Blog</a></div>',
    name: "docs.github.com: stacked support links",
    why: "WCAG 2.5.8: a stack of links on their own lines is not inline (w3c/wcag#4540), and 16px links at a 22px pitch overlap",
  },
  {
    expect: { "#up": "certain" },
    html: '<table style="border-collapse:collapse;margin:40px 8px;font:13.33px Verdana,sans-serif"><tr><td style="vertical-align:top;padding:0"><center><a id="up" href="vote?id=1&amp;how=up"><div style="width:10px;height:10px;margin:3px 2px 6px;background:#999"></div></a></center></td><td style="padding:0"><span><a href="https://example.com/story">Stop the STOP CSAM Act</a><span> (<a href="from?site=example.com"><span>example.com</span></a>)</span></span></td></tr></table>',
    name: "hacker news: vote arrow beside the title",
    why: "WCAG 2.5.8: the arrow's circle meets the title link in the next cell, and the arrow is in no sentence",
  },
  {
    expect: { "#e": "certain", "#t": "certain", "#v": "certain" },
    html: '<style>.vte li { display: inline } .vte li:not(:last-child)::after { content: " · " }</style><div style="margin:40px 8px;font:12px/16px sans-serif"><ul class="vte" style="display:inline;margin:0;padding:0"><li><a id="v" href="/wiki/Template:Accessibility"><abbr>v</abbr></a></li><li><a id="t" href="/wiki/Template_talk:Accessibility"><abbr>t</abbr></a></li><li><a id="e" href="/wiki/Special:EditPage/Template:Accessibility"><abbr>e</abbr></a></li></ul></div>',
    name: "wikipedia: v t e links",
    why: "WCAG 2.5.8: separators drawn by CSS are no sentence, and the one-letter links' circles overlap",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="margin:40px 8px;font:14px/16px sans-serif"><div><a id="a" href="/c/1">Fix the cache</a><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">Show description for 3191584</span></div><div><a id="b" href="/c/2">Add the docs</a><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">Show description for 2b1e4c0</span></div></div>',
    name: "github commits: titles with screen reader text only",
    why: "WCAG 2.5.8: visually hidden text sets no line height and makes no sentence, so the stacked links overlap",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="margin:40px 8px;font:14px/16px sans-serif"><div><a id="a" href="/docs/start">Getting started</a> <span aria-hidden="true" style="font-family:monospace">chevron_right</span> <span style="display:none">new</span><span style="visibility:hidden">beta</span></div><div><a id="b" href="/docs/install">Installation</a> <span aria-hidden="true" style="font-family:monospace">chevron_right</span></div></div>',
    name: "docs nav links beside icon ligature text",
    why: "WCAG 2.5.8: aria-hidden icon text, display none and visibility hidden text are no sentence, so the stacked links overlap",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<ul style="list-style:none;margin:40px 8px;padding:0;font:14px/16px sans-serif"><li><a id="a" href="/s/1">Section one</a><p style="margin:0;position:absolute;left:-9999px">Summary of section one</p></li><li><a id="b" href="/s/2">Section two</a><div style="float:right;width:0;height:0;overflow:hidden">two</div></li></ul>',
    name: "toc links with off-screen and collapsed summaries",
    why: "WCAG 2.5.8: text that is not on the link's line and not in its sentence does not constrain it",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<div style="margin:40px 8px;font:14px/18px sans-serif"><a id="a" href="/wiki/Paris">Paris</a><br><a id="b" href="/wiki/Lyon">Lyon</a><br>(two largest cities)</div>',
    name: "wikipedia infobox: links on lines of their own above a note",
    why: "WCAG 2.5.8 inline exception: the note shares the block but not the line, whether the links are in its sentence is a judgement call",
  },
  {
    expect: { "#comments": "none", "#tag": "certain" },
    html: '<div style="margin:40px 8px;font:16px/23.2px sans-serif"><div style="padding-left:30px;line-height:16px"><a id="tag" href="/t/freebsd" style="font-size:10.56px">freebsd</a></div><div><a id="comments" href="/s/rl3x84">no comments</a> <details style="display:inline-block"><summary>caches</summary><ul style="margin:0"><li><a href="https://web.archive.org/">Archive.org</a></li></ul></details> via <a href="/~eduard">eduard</a> <time>32 minutes ago</time></div></div>',
    name: "lobsters: tag above a byline with a cache menu",
    why: "WCAG 2.5.8: the byline link shares its line with text, so the inline exception applies; a block inside the inline-block menu does not break that line. The tag's line holds only links, and its circle meets the byline link's circle",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<div style="margin:40px 8px;width:400px;font:14px/21px sans-serif"><div style="display:flex;align-items:center;gap:4px"><a id="a" href="/mintlify/mint" style="display:flex;align-items:center;gap:4px;line-height:20px"><svg width="16" height="16" aria-hidden="true"></svg>mintlify/mint</a><span>· 15h ago</span></div><div style="display:flex;align-items:center;gap:4px"><a id="b" href="/mintlify/docs" style="display:flex;align-items:center;gap:4px;line-height:20px"><svg width="16" height="16" aria-hidden="true"></svg>mintlify/docs</a><span>· 2d ago</span></div></div>',
    name: "github feed: flex repo link beside the time",
    why: "WCAG 2.5.8 inline exception: the link is no taller than the text on its line, whether that text constrains it is a judgement call",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="margin:40px 8px;width:400px;font:14px/21px sans-serif"><div style="display:flex;align-items:center;gap:4px"><a id="a" href="/mintlify/mint" style="display:flex;align-items:center;gap:4px;line-height:20px"><svg width="16" height="16" aria-hidden="true"></svg>mintlify/mint</a><a href="/mintlify/mint/stars">15 stars</a></div><div style="display:flex;align-items:center;gap:4px"><a id="b" href="/mintlify/docs" style="display:flex;align-items:center;gap:4px;line-height:20px"><svg width="16" height="16" aria-hidden="true"></svg>mintlify/docs</a><a href="/mintlify/docs/stars">2 stars</a></div></div>',
    name: "github feed: flex repo link beside another link",
    why: "WCAG 2.5.8: a row of links only has no non-target text, so the stacked links overlap",
  },
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div style="margin:40px 8px;width:400px;font:14px/21px sans-serif"><div style="display:flex;align-items:center;gap:4px;height:21px"><a id="a" href="/mintlify/mint" style="display:flex;align-items:center;gap:4px;line-height:20px"><svg width="16" height="16" aria-hidden="true"></svg>mintlify/mint</a><span style="font-size:11px;line-height:13px">· 15h ago</span></div><div style="display:flex;align-items:center;gap:4px;height:21px"><a id="b" href="/mintlify/docs" style="display:flex;align-items:center;gap:4px;line-height:20px"><svg width="16" height="16" aria-hidden="true"></svg>mintlify/docs</a><span style="font-size:11px;line-height:13px">· 2d ago</span></div></div>',
    name: "github feed: flex repo link taller than the text beside it",
    why: "WCAG 2.5.8: the 13 px line of the text cannot be what limits a 20 px link, so the stacked links overlap",
  },
  {
    expect: { "#a": "certain" },
    html: `<div style="${ROW}"><a href="/item?id=2" style="${SMALL};display:block"></a><a id="a" href="/item?id=2" style="${SMALL};display:block"></a><button style="${SMALL}"></button></div>`,
    name: "hacker news: same-place link does not hide another neighbour",
    why: "WCAG 2.5.8: links to the same page count as one target, but the button on the other side is a separate target whose circle overlaps",
  },
];

const IFRAME: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<iframe id="a" tabindex="-1" srcdoc="<button>go</button>" style="width:200px;height:80px"></iframe>',
    name: "frame with a button",
    why: "ACT akn7bn failed example 1",
  },
  {
    expect: { "#a": "certain" },
    html: '<iframe id="a" tabindex="-1" srcdoc="<a href=&quot;#x&quot;>link</a>" style="width:200px;height:80px"></iframe>',
    name: "frame with a link",
    why: "ACT akn7bn",
  },
  {
    expect: { "#a": "certain" },
    html: '<iframe id="a" tabindex=" -01" srcdoc="<div tabindex=0>x</div>" style="width:200px;height:80px"></iframe>',
    name: "padded tabindex -01",
    why: "HTML integer parsing: -01 is -1",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" tabindex="-1" srcdoc="<p>just text</p>" style="width:200px;height:80px"></iframe>',
    name: "frame without focusable content",
    why: "ACT akn7bn passed example",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" tabindex="-1" srcdoc="<button disabled>go</button>" style="width:200px;height:80px"></iframe>',
    name: "frame with only a disabled button",
    why: "ACT akn7bn: nothing tabbable",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" tabindex="-1" srcdoc="<button tabindex=-1>go</button>" style="width:200px;height:80px"></iframe>',
    name: "frame content already out of tab order",
    why: "ACT akn7bn passed: nothing in sequential navigation",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" tabindex="-1" srcdoc="<button style=display:none>go</button>" style="width:200px;height:80px"></iframe>',
    name: "frame with a hidden button",
    why: "ACT akn7bn: nothing tabbable",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" tabindex="0" srcdoc="<button>go</button>" style="width:200px;height:80px"></iframe>',
    name: "tabindex 0",
    why: "ACT akn7bn inapplicable",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" srcdoc="<button>go</button>" style="width:200px;height:80px"></iframe>',
    name: "no tabindex",
    why: "ACT akn7bn inapplicable",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" tabindex="-0" srcdoc="<button>go</button>" style="width:200px;height:80px"></iframe>',
    name: "tabindex -0",
    why: "-0 is 0, not negative",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" tabindex="-1" srcdoc="<button>go</button>" style="display:none"></iframe>',
    name: "hidden frame",
    why: "ACT akn7bn inapplicable: not visible",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" tabindex="-1" srcdoc="<button>go</button>" style="width:0;height:0;border:0"></iframe>',
    name: "zero size frame",
    why: "ACT akn7bn inapplicable: not visible",
  },
  {
    expect: { "#a": "none" },
    html: '<div inert><iframe id="a" tabindex="-1" srcdoc="<button>go</button>" style="width:200px;height:80px"></iframe></div>',
    name: "inert frame",
    why: "inert content is not operable at all",
  },
  {
    expect: { "#a": "review" },
    html: '<iframe id="a" tabindex="-1" sandbox="" srcdoc="<button>go</button>" style="width:200px;height:80px"></iframe>',
    name: "sandboxed frame",
    why: "rule design: content unreadable, review",
  },
];

const POSITIVE: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<button id="a" tabindex="1">first</button>',
    name: "button tabindex 1",
    why: "WCAG 2.4.3 F44; rule design: review",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" tabindex="5">panel</div>',
    name: "div tabindex 5",
    why: "WCAG 2.4.3 F44",
  },
  {
    expect: { "#a": "review" },
    html: '<a id="a" tabindex="+2">anchor without href</a>',
    name: "plus sign",
    why: "HTML integer parsing accepts +2",
  },
  {
    expect: { "#a": "review" },
    html: '<button id="a" tabindex=" 3 ">padded</button>',
    name: "whitespace around",
    why: "HTML integer parsing skips leading whitespace",
  },
  {
    expect: { "#a": "review" },
    html: '<button id="a" tabindex="2abc">junk suffix</button>',
    name: "trailing junk",
    why: "HTML integer parsing stops at junk, value 2",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" tabindex="0">zero</button>',
    name: "tabindex 0",
    why: "natural order",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" tabindex="-1">programmatic</div>',
    name: "tabindex -1",
    why: "not in tab order",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" tabindex="abc">invalid</div>',
    name: "invalid value",
    why: "ignored by the browser",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" tabindex="2" disabled>off</button>',
    name: "disabled",
    why: "not focusable",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" tabindex="2" style="display:none">gone</button>',
    name: "display none",
    why: "not focusable",
  },
  {
    expect: { "#a": "none" },
    html: '<div inert><button id="a" tabindex="2">inert</button></div>',
    name: "inert",
    why: "not focusable",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" type="hidden" tabindex="2">',
    name: "hidden input",
    why: "not focusable",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" tabindex="-1" role="presentation" class="MuiDialog-container">mui</div>',
    name: "mui dialog container",
    why: "tabindex -1",
  },
  {
    expect: { "#a": "none" },
    html: '<span id="a" tabindex="0" data-radix-focus-guard="" style="outline:none;opacity:0;position:fixed;pointer-events:none"></span>',
    name: "radix focus guard",
    why: "tabindex 0",
  },
];

const SCROLLER: readonly EdgeCase[] = [
  {
    expect: { "#a": "safe" },
    html: '<div id="a" style="height:60px;overflow:auto"><p style="height:300px">long text</p></div>',
    name: "scroller with only text",
    why: "Chromium 130+ makes such scrollers keyboard focusable; Safari would need review",
  },
  {
    expect: { "#a": "safe" },
    html: '<div id="a" style="width:100px;overflow-x:scroll"><p style="width:400px">wide text</p></div>',
    name: "horizontal scroller",
    why: "as above",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" tabindex="0" role="region" aria-label="log" style="height:60px;overflow:auto"><p style="height:300px">long text</p></div>',
    name: "focusable region",
    why: "WCAG 2.1.1 passes, ACT 0ssw9k passed example",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="height:60px;overflow:auto"><p style="height:300px"><a href="#x">link</a> text</p></div>',
    name: "contains a link",
    why: "ACT 0ssw9k passed: focusable descendant",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="height:60px;overflow:hidden"><p style="height:300px">clipped</p></div>',
    name: "overflow hidden",
    why: "ACT 0ssw9k inapplicable: not a scroll container users can scroll",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="height:60px;overflow:auto"><p>fits</p></div>',
    name: "no overflow",
    why: "nothing to scroll",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="height:60px;overflow:auto;display:none"><p style="height:300px">x</p></div>',
    name: "hidden",
    why: "not rendered",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="listbox" aria-label="pick" style="height:60px;overflow:auto"><div role="option" style="height:300px">one</div></div>',
    name: "listbox widget",
    why: "widget keyboard handling owns scrolling",
  },
  {
    expect: { "#a": "none" },
    html: '<textarea id="a" style="height:40px">a\nb\nc\nd\ne\nf</textarea>',
    name: "textarea",
    why: "native control",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" data-radix-scroll-area-viewport="" style="height:60px;overflow:scroll"><div style="height:300px"><button>action</button></div></div>',
    name: "radix scroll area with a button",
    why: "focusable descendant",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" aria-hidden="true" style="height:60px;overflow:auto"><p style="height:300px">decor</p></div>',
    name: "aria-hidden scroller",
    why: "not exposed",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="height:60px;overflow:auto"><div style="height:300px"></div></div>',
    name: "empty overflow",
    why: "no content to reach",
  },
];

const VIDEO: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<video id="a" controls src="/missing-edge.mp4"></video>',
    name: "controls without track",
    why: "ACT eac66b; rule design: review for burned-in captions",
  },
  {
    expect: { "#a": "review" },
    html: '<video id="a" autoplay src="/missing-edge.mp4"></video>',
    name: "autoplay without track",
    why: "ACT eac66b",
  },
  {
    expect: { "#a": "review" },
    html: '<video id="a" controls src="/missing-edge.mp4"><track kind="descriptions" src="/d.vtt"></video>',
    name: "only a descriptions track",
    why: "descriptions are not captions",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" controls src="/missing-edge.mp4"><track kind="captions" src="/c.vtt" srclang="en"></video>',
    name: "captions track",
    why: "WCAG 1.2.2 G93",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" controls src="/missing-edge.mp4"><track kind="CAPTIONS" src="/c.vtt"></video>',
    name: "uppercase kind",
    why: "kind is an enumerated attribute, case-insensitive",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" controls src="/missing-edge.mp4"><track src="/s.vtt" srclang="en"></video>',
    name: "track without kind defaults to subtitles",
    why: "HTML track kind missing value default is subtitles",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" autoplay muted loop playsinline src="/missing-edge.mp4"></video>',
    name: "background video",
    why: "no controls, muted: no audio to caption",
  },
  {
    expect: { "#a": "review" },
    html: '<video id="a" controls muted src="/missing-edge.mp4"></video>',
    name: "muted video with controls",
    why: "ACT eac66b: muted only sets the initial state, the user can unmute the audio",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" src="/missing-edge.mp4"></video>',
    name: "no controls no autoplay",
    why: "cannot be played by the user",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" controls src="/missing-edge.mp4" style="display:none"></video>',
    name: "hidden video",
    why: "ACT eac66b applicability: visible video only",
  },
];

const RULES_TABLE: Record<string, readonly EdgeCase[]> = {
  "field-boundary": BOUNDARY,
  "iframe-tabindex": IFRAME,
  "justified-text": JUSTIFIED,
  "lang-valid": LANG_ELEMENT,
  "link-in-text": LINK,
  "meta-refresh": REFRESH,
  "orientation-lock": ORIENTATION,
  "placeholder-contrast": PLACEHOLDER,
  "positive-tabindex": POSITIVE,
  spacing: SPACING,
  target: TARGET,
  "unreachable-scroller": SCROLLER,
  "video-captions": VIDEO,
  zoom: ZOOM,
};

const TITLE: Readonly<Record<string, readonly EdgeCase[]>> = {
  title: [
    {
      expect: { html: "certain" },
      html: "<p>no title anywhere</p>",
      name: "no title element",
      why: "WCAG 2.4.2, ACT 2779a5 failed example 1",
    },
    {
      expect: { html: "certain" },
      html: "<title>   </title><p>x</p>",
      name: "whitespace title",
      why: "ACT 2779a5 failed: title is empty",
    },
    {
      expect: { html: "none" },
      html: "<title>dashboard</title><p>x</p>",
      name: "title element outside head",
      why: "document.title reads the first title element anywhere in the document",
    },
    {
      expect: { html: "certain" },
      html: "<title></title><title>dashboard</title>",
      name: "first title empty, second filled",
      why: "ACT 2779a5 failed example: only the first title counts",
    },
    {
      expect: { html: "certain" },
      html: "<svg><title>icon</title></svg>",
      name: "svg title only",
      why: "ACT 2779a5: an SVG title is not the HTML title",
    },
    {
      expect: { html: "certain" },
      html: "<template><title>later</title></template>",
      name: "title in template",
      why: "template content is not in the document",
    },
  ],
};

const SUITES = {
  page: RULES_TABLE,
  "page-reflow": { reflow: REFLOW },
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

export { LANG_STATES, NARROW, PORTRAIT, SUITES, TITLE };
