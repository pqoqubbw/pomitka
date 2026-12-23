import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const TAB =
  "border:0;background:none;padding:4px;font:inherit;color:#111;border-bottom:2px solid ";

const ALT_TEXT: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<img id="a" alt="" title="Team photo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" data-lazy-srcset="team.jpg 1x, team-2x.jpg 2x">',
    name: "lazy image placeholder with a title and empty alt",
    why: "a lazy loader swaps the real image in later, so the placeholder is not judged yet",
  },
  {
    expect: { "#a": "review" },
    html: '<img src="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACw=" width="10" height="10"><img id="a" alt="" aria-label="Acme logo" src="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACw=" width="10" height="10">',
    name: "empty alt with a name after an image with no alt",
    why: "an image with no alt is another rule's case and must not stop this one",
  },
];

const ARIA_ALLOWED: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<form id="a" class="header-search" action="/search" aria-autocomplete="list"><input type="search" name="q" aria-label="Search"></form>',
    name: "header search form with aria-autocomplete",
    why: "an unnamed form maps to form or generic depending on the spec, so no role to judge against",
  },
  {
    expect: { "#a": "none" },
    html: '<aside id="a" aria-pressed="true">x</aside>',
    name: "unsupported attribute on aside",
    why: "aside maps to complementary or generic depending on the spec, so no role to judge against",
  },
  {
    expect: { "#a": "certain" },
    html: '<video id="a" controls aria-pressed="true"></video>',
    name: "aria-pressed on a video with controls",
    why: "ARIA in HTML: video has no role, so only global aria attributes are allowed",
  },
  {
    expect: { "#a": "review" },
    html: '<textarea id="a" aria-label="note" aria-pressed="true"></textarea>',
    name: "aria-pressed on a textarea",
    why: "ARIA in HTML allows some extra attributes on native form fields",
  },
];

const ARIA_CHILDREN: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<div id="a" role="list"><input role="combobox" aria-expanded="false" aria-label="city"></div>',
    name: "focusable combobox straight inside a list",
    why: "ARIA 1.2: list owns only listitem children",
  },
  {
    expect: { "#a": "review" },
    html: '<ul id="a" role="menu" aria-label="Produce"><li>Fruits</li><li role="menuitem" tabindex="0">Apple</li></ul>',
    name: "plain li with text beside menu items",
    why: "the li may be a heading or a divider, so a person should look",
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
  {
    expect: { "#a": "certain" },
    html: '<select id="a" aria-label="size" required aria-required="false"><option>S</option></select>',
    name: "required select with aria-required false",
    why: "ARIA in HTML: aria-required=false must not be used with required",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="email" aria-label="email" readonly aria-readonly="false">',
    name: "readonly email field with aria-readonly false",
    why: "ARIA in HTML: aria-readonly=false must not be used with readonly",
  },
  {
    expect: { "#a": "certain" },
    html: '<select multiple aria-label="sizes"><option>S</option><option id="a" disabled aria-disabled="false">XL</option></select>',
    name: "disabled option with aria-disabled false in a list box",
    why: "ARIA in HTML: aria-disabled=false must not be used with disabled",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="radio" name="plan" aria-label="pro" aria-checked="true">',
    name: "aria-checked on a radio button",
    why: "ARIA in HTML: authors must not use aria-checked on input type=radio",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="week" aria-label="week" min="2025-W01" aria-valuemin="1">',
    name: "aria-valuemin next to min on a week field",
    why: "ARIA in HTML: aria-valuemin must not be used with min",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="date" aria-label="due" readonly aria-readonly="false">',
    name: "readonly date field with aria-readonly false",
    why: "ARIA in HTML: aria-readonly=false must not be used with readonly",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" aria-label="name" disabled aria-disabled="false">',
    name: "disabled text field with aria-disabled false",
    why: "ARIA in HTML: aria-disabled=false must not be used with disabled",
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
  {
    expect: { "#a": "certain" },
    html: '<button id="a" aria-keyshortcuts="Ctl+S">Save</button>',
    name: "keyboard label ctl instead of Control",
    why: "ARIA 1.2 MUST: modifiers use the UI Events key names, and Ctl is not one",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" aria-keyshortcuts="Fn+F11">Full screen</button>',
    name: "fn modifier on a laptop shortcut",
    why: "Fn is a UI Events modifier key name",
  },
  {
    expect: { "#a": "certain" },
    html: '<button id="a" aria-keyshortcuts="Home+Control">Top</button>',
    name: "Home before its modifier",
    why: "ARIA 1.2 MUST: modifiers come first",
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
  {
    expect: { "#a": "none" },
    html: '<p>Results for <mark id="a" aria-label="search term">pomitka</mark></p>',
    name: "aria-label on a search highlight mark",
    why: "the ARIA 1.3 draft gives mark its own role, so prohibited names on it are not certain",
  },
  {
    expect: { "#a": "none" },
    html: '<p>Updated <time id="a" datetime="2025-01-01" aria-label="1 January 2025">Jan 1</time></p>',
    name: "aria-label on a time element",
    why: "the ARIA 1.3 draft gives time its own role, so a name on it is not certainly prohibited",
  },
];

const ARIA_OWNS: readonly EdgeCase[] = [
  {
    expect: { "#a": "none", "#b": "certain" },
    html: '<div id="a" role="listbox" aria-label="results" aria-owns="later"></div><div role="list" aria-owns="item"></div><div id="b" role="list" aria-owns="item"></div><div id="item" role="listitem">x</div>',
    name: "owner pointing at an id that is not rendered yet",
    why: "a missing target is no second owner, while two lists owning one item break ARIA 1.2",
  },
];

const ARIA_REQUIRED: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<h3 id="a" role="heading">Shipping</h3>',
    name: "h3 with a redundant heading role",
    why: "the native h3 supplies the level that role heading needs",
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
    name: "region labeled by a shadow host with no text",
    why: "the label may come from shadow content pomitka can't read for sure",
  },
  {
    expect: { "#a": "none" },
    html: '<input role="combobox" aria-controls="a" aria-expanded="true" aria-label="Pick a folder"><div id="a" role="treegrid"><div role="row"><div role="gridcell">Docs</div></div></div>',
    name: "treegrid popup of a combobox",
    why: "a popup takes its name from the combobox that opens it",
  },
];

const CONTRAST: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<div style="position:relative;width:300px;height:80px;background:#fff"><input aria-label="search" value="Search the docs" style="position:absolute;left:0;top:0;width:300px;height:80px;padding:0;border:0;background:#fff;color:#000;font:40px sans-serif;outline:none"><div style="position:absolute;left:0;top:0;width:300px;height:80px;background:rgba(255,255,255,0.6);backdrop-filter:blur(8px)"><p id="a" style="margin:0;color:#767676;font:16px sans-serif">Press / to search</p></div></div>',
    name: "hint on a frosted layer over a search field",
    why: "the field text blurs through the layer, so the backdrop under the hint is not one color",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="email" value="ada@example.com" aria-label="Email" style="background:#fff;color:#bbb;font:16px sans-serif;border:1px solid #111">',
    name: "typed address in a pale color in an email field",
    why: "the value of a text field is text, 1.9:1",
  },
  {
    expect: { "#a": "none" },
    html: '<select multiple size="2" aria-label="Size" style="background:#fff;font:16px sans-serif"><option id="a" style="color:#ddd">Small</option><option>Large</option></select>',
    name: "pale option in a list box",
    why: "browsers draw options their own way, so their styles prove nothing",
  },
];

const EMPTY_HEADING: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<h2 id="a" aria-labelledby="e">Billing</h2><span id="e"></span>',
    name: "heading with text and an empty labelledby target",
    why: "an empty aria-labelledby result falls back to the heading text",
  },
  {
    expect: { "#a": "certain" },
    html: '<h2 id="a">&nbsp;</h2>',
    name: "heading holding only a no-break space",
    why: "ACT ffd0e9: whitespace, no-break space included, is no accessible name",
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
  {
    expect: { "#a": "certain" },
    html: '<a id="a" href="/" lang="english" title="Home"><svg width="16" height="16" aria-hidden="true"></svg></a>',
    name: "invalid lang on an icon link named by its title",
    why: "ACT de46e4: the title text is in the language of the element",
  },
];

const LINK_IN_TEXT: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain", "#h >>> #b": "none" },
    html: '<div id="h"><template shadowrootmode="open"><style>a { color: #0057b8; text-decoration: none }</style><a id="b" href="/docs">Docs</a></template></div><p style="color: #111; font: 16px sans-serif">Read <a id="a" href="#8" style="color: #0057b8; text-decoration: none">the docs</a> today.</p>',
    name: "header link at the top of a shadow root before a body link",
    why: "a link with no block around it in its shadow root has no text to compare, and the body link still fails WCAG F73",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#000;font:16px sans-serif">read the <a id="a" href="#x" style="color:#000;text-decoration:none;font-size:24px">guide</a> before you start</p>',
    name: "link set apart by a larger font size",
    why: "WCAG F73 accepts a visual cue other than color",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#111;font:16px sans-serif">Read <a id="a" href="#x" style="color:#0057b8;text-decoration:none;font-stretch:condensed">the docs</a> today.</p>',
    name: "link set apart by a narrower font",
    why: "WCAG F73 accepts a visual cue other than color",
  },
  {
    expect: { "#a": "none" },
    html: '<p style="color:#111;font:16px sans-serif">Read the docs <a id="a" href="#x" style="color:#0057b8;text-decoration:none">&rarr;</a> today.</p>',
    name: "arrow link beside words",
    why: "an arrow is a shape, not words that blend into the sentence",
  },
];

const LIST: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<ul id="a"><li>one</li><script>void 0</script><template><li>two</li></template></ul>',
    name: "script and template inside a list",
    why: "HTML content model: ul allows li and script-supporting elements",
  },
  {
    expect: { "#a": "review" },
    html: '<div role="list"><div><span><li id="a">Apple</li></span></div></div>',
    name: "item in wrappers inside a div with role list",
    why: "a list lies above the wrappers, so the item may still belong to it",
  },
];

const NAME: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<img id="a" usemap="#twins" alt="Floor plan" width="40" height="40" src="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACw="><map name="twins"><area shape="rect" coords="0,0,10,10" href="/level-1" alt="Level 1"><area shape="rect" coords="10,0,20,10" href="/level-1"></map>',
    name: "area with no alt beside a named area with the same address",
    why: "only an empty alt marks a repeated area as redundant, a missing one leaves the link without a name",
  },
  {
    expect: { "#a": "none" },
    html: '<img id="a" usemap="floors" alt="Floor plan" width="40" height="40" src="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACw="><map name="floors"><area shape="rect" coords="0,0,10,10" href="/level-1"></map>',
    name: "image with a usemap missing its hash",
    why: "HTML parses usemap as a hash-name reference, so without # the image is not an image map",
  },
  {
    expect: { "#a": "none" },
    html: '<img id="a" usemap="#" alt="Floor plan" width="40" height="40" src="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACw="><map name="floors"><area shape="rect" coords="0,0,10,10" href="/level-1"></map>',
    name: "image with an empty usemap fragment",
    why: "usemap=# names no map, so the image is not an image map",
  },
  {
    expect: { "#a": "none" },
    html: '<iframe id="a" width="1" height="1" style="border: 0" src="about:blank"></iframe>',
    name: "one pixel tracking frame without a title",
    why: "a frame this small shows nothing, so a missing title is not certain",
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

const NON_TEXT_CONTRAST: readonly EdgeCase[] = [
  {
    expect: { "#a": "none", "#t": "none" },
    html: '<style>.tab:focus{outline:none;box-shadow:inset 0 0 0 2px #e4e4e7}</style><div role="tablist" style="display:flex"><button class="tab" role="tab" id="t" aria-selected="true" style="border:0;border-bottom:2px solid #2563eb;background:none;padding:8px;font:inherit;color:#111">Account</button><button class="tab" role="tab" id="a" aria-selected="false" tabindex="-1" style="border:0;border-bottom:2px solid transparent;background:none;padding:8px;font:inherit;color:#111">Password</button><button class="tab" role="tab" aria-selected="false" tabindex="-1" style="border:0;border-bottom:2px solid transparent;background:none;padding:8px;font:inherit;color:#111">Billing</button></div>',
    name: "tabs with manual activation and focus on an unselected tab",
    setup: (root) => root.querySelector<HTMLElement>("#a")?.focus(),
    why: "a focus ring on an unselected tab marks focus, not selection, and the selected tab's line is 5.2:1",
  },
  {
    expect: { "#a": "review" },
    html: '<div role="tablist" aria-label="files"><button id="a" role="tab" aria-selected="true" style="border: 0; border-top: 2px solid #ddd; background: #fff">Files</button><button role="tab" aria-selected="false" style="border: 0; background: #fff">Settings</button></div>',
    name: "selected tab marked by a faint top border",
    why: "the top border is the only mark of the selected tab, and it is under 3:1",
  },
  {
    expect: { "#a": "review" },
    html: '<div role="tablist" aria-label="settings" aria-orientation="vertical" style="display: flex; flex-direction: column; width: 160px"><button id="a" role="tab" aria-selected="true" style="border: 0; border-right: 2px solid #ddd; background: #fff">Profile</button><button role="tab" aria-selected="false" style="border: 0; background: #fff">Billing</button></div>',
    name: "selected vertical tab marked by a faint right border",
    why: "the right border is the only mark of the selected tab, and it is under 3:1",
  },
  {
    expect: { "#a": "review" },
    html: '<button id="a" role="checkbox" aria-checked="true" aria-label="A" style="width: 16px; height: 16px; padding: 0; border: 1px solid #ccc; background: #fff"><svg width="14" height="14" viewBox="0 0 14 14" style="display: block; background: #2563eb"><path d="M3 7l3 3 5-6" stroke="#fff" fill="none"></path></svg></button>',
    name: "checked checkbox filled by its svg",
    why: "the svg may draw the edge the faint border lacks, so a person should look",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" aria-label="Chart" style="width: 48px; height: 24px; padding: 0; border: 0; background: #fff"><object type="image/svg+xml" width="20" height="20"></object><svg width="20" height="20" viewBox="0 0 20 20"><path d="M2 2h16v16H2z" fill="#ddd"></path></svg></button>',
    name: "button with an embedded drawing beside a faint icon",
    why: "the embedded drawing may identify the button, and the page cannot read it",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" aria-label="More" style="width: 24px; height: 24px; padding: 0; border: 0; background: #fff"><svg width="3" height="3" viewBox="0 0 3 3"><path d="M0 0h3v3H0z" fill="#ddd"></path></svg></button>',
    name: "button whose only drawing is a three pixel dot",
    why: "a drawing this small is a detail, not the icon that identifies the button",
  },
  {
    expect: { "#a": "certain", "#b": "none" },
    html: '<div role="radiogroup" aria-label="Theme" style="display: inline-flex; background: #fff"><button id="a" role="radio" aria-checked="false" aria-label="Light" style="width: 32px; height: 32px; border: 0; background: none; color: #ddd"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 2h12v12H2z" fill="currentColor"></path></svg></button><button id="b" role="radio" aria-checked="true" aria-label="Dark" style="width: 32px; height: 32px; border: 0; background: #333; color: #fff"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 2h12v12H2z" fill="currentColor"></path></svg></button></div>',
    name: "unselected icon segment with a faint icon",
    why: "the icon alone identifies the segment, and it is 1.36:1 on the group",
  },
  {
    expect: { "#a": "none" },
    html: `<div role="tablist" style="display:flex;background:#fff"><button role="tab" id="a" aria-selected="true" style="${TAB}#ddd">A</button>${`<button role="tab" aria-selected="false" style="${TAB}transparent">B</button>`.repeat(24)}</div>`,
    name: "faint selected mark among 25 tabs",
    why: "a strip this long is left out, because comparing every tab costs too much",
  },
];

const ORIENTATION: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<style>@keyframes pulse { from { opacity: 1 } to { opacity: 0.9 } } @media (orientation: portrait) { #a { transform: rotate(90deg); animation: pulse 1s infinite alternate; } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "portrait rotation on an animated element",
    why: "a running animation may be turning it, so the resting angle is not certain",
  },
  {
    expect: { "#a": "review" },
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(90deg) rotateX(20deg); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "portrait rotation with a 3d tilt",
    why: "a tilt out of the screen plane makes the turned angle uncertain",
  },
  {
    expect: { "#a": "review" },
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(90deg); rotate: x 30deg; } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "portrait rotation with a rotate property around x",
    why: "the rotate property adds a 3d turn, so the angle is not certain",
  },
  {
    expect: { "#a": "review" },
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(90deg); } } @media (orientation: landscape) { #a { transform: inherit; } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "landscape transform set to inherit",
    why: "an inherited transform can't be read from the rule alone",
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

const ROLE_ALLOWED: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<input id="a" type="url" role="searchbox" aria-label="site">',
    name: "searchbox role on a url field",
    why: "ARIA in HTML allows no role on a url field, but axe and older drafts allow some",
  },
  {
    expect: { "#a": "review" },
    html: '<table role="grid" aria-label="May 2025"><tr><td id="a" role="button" tabindex="0">1</td></tr></table>',
    name: "button role on a date grid cell",
    why: "ARIA in HTML allows only gridcell on td in a grid, and that row has changed between versions",
  },
];

const TARGET: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<div style="display: flex"><textarea id="a" aria-label="note" style="width: 16px; height: 16px; padding: 0; margin: 0; border: 1px solid #000; resize: none"></textarea><button style="width: 16px; height: 16px; padding: 0; margin: 0">x</button></div>',
    name: "tiny textarea right next to a button",
    why: "WCAG 2.5.8: a 16 px target with a neighbor closer than 24 px",
  },
];

const TD_HEADERS: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<table role="treegrid" aria-label="files"><tr><th id="n">Name</th></tr><tr><td id="a" headers="name">a.txt</td></tr></table>',
    name: "headers pointing at a missing id in a treegrid table",
    why: "WCAG H43: headers must name header cells of the same table",
  },
];

const SPACING: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="letter-spacing: revert-layer !important; word-spacing: revert-layer !important">rolled back spacing</p>',
    name: "important revert-layer spacing",
    why: "revert-layer hands the value back to earlier layers, so a user style can still win",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" style="line-height: normal !important">Price 9.99<sup>*</sup></p>',
    name: "important normal line height on text with a superscript",
    why: "a superscript moves the line box tops, so their gap is not the line height",
  },
];

describe("mutation survivors", () => {
  edgeSuite("mutants", {
    "alt-text": ALT_TEXT,
    "aria-allowed": ARIA_ALLOWED,
    "aria-children": ARIA_CHILDREN,
    "aria-conflict": ARIA_CONFLICT,
    "aria-keyshortcuts": ARIA_KEYSHORTCUTS,
    "aria-owns": ARIA_OWNS,
    "aria-prohibited": ARIA_PROHIBITED,
    "aria-required": ARIA_REQUIRED,
    autocomplete: AUTOCOMPLETE,
    "container-name": CONTAINER_NAME,
    contrast: CONTRAST,
    "empty-heading": EMPTY_HEADING,
    "lang-valid": LANG_VALID,
    "link-in-text": LINK_IN_TEXT,
    list: LIST,
    name: NAME,
    nested: NESTED,
    "non-text-contrast": NON_TEXT_CONTRAST,
    "orientation-lock": ORIENTATION,
    role: ROLE,
    "role-allowed": ROLE_ALLOWED,
    spacing: SPACING,
    target: TARGET,
    "td-headers": TD_HEADERS,
  });
});
