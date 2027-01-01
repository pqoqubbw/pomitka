import type { EdgeCase, Outcome } from "../edges";

const edge = (
  name: string,
  html: string,
  expect: Record<string, Outcome>,
  why: string
): EdgeCase => ({ expect, html, name, why });

const NESTED: EdgeCase[] = [
  edge(
    "sweep spotify: button inside a link",
    '<ul><li><a id="a" href="https://example.com/offer"><button type="button">Try 3 months for $0</button></a></li></ul>',
    { "#a": "review" },
    "ARIA 1.2 link has no presentational children; only the HTML content model forbids it"
  ),
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<ul><li id="tile"></li></ul>',
    name: "sweep google: link inside a link built by script",
    setup: (root) => {
      const outer = document.createElement("a");
      const inner = document.createElement("a");

      outer.id = "a";
      outer.href = "/search?q=story";
      outer.innerHTML = "<span><h2>Story headline</h2></span>";
      inner.id = "b";
      inner.href = "https://example.com/article";
      inner.textContent = "Read article";
      outer.append(inner);
      root.querySelector("#tile")?.append(outer);
    },
    why: "outer role link; ARIA 1.2 link children are not presentational, so only the HTML content model is broken",
  },
  edge(
    "sweep bing: button role link wrapping a focusable a",
    '<button id="a" role="link" tabindex="-1"><a aria-label="More options" tabindex="0">More options</a></button>',
    { "#a": "review" },
    "outer role is link, ARIA 1.2 link children are not presentational"
  ),
  edge(
    "tabindex 0 inside a link",
    '<a id="a" href="/">go <span tabindex="0">x</span></a>',
    { "#a": "review" },
    "outer role link"
  ),
  edge(
    "link role button with a button inside",
    '<a id="a" href="/" role="button">go <button>x</button></a>',
    { "#a": "certain" },
    "ARIA 1.2 button has presentational children, ACT 307n5z"
  ),
  edge(
    "button with a link inside",
    '<button id="a">go <a href="/b">x</a></button>',
    { "#a": "certain" },
    "ARIA 1.2 button has presentational children, ACT 307n5z"
  ),
  edge(
    "role tab with a link inside",
    '<div role="tablist"><div id="a" role="tab" tabindex="0">go <a href="/b">x</a></div></div>',
    { "#a": "certain" },
    "ARIA 1.2 tab has presentational children"
  ),
  edge(
    "role checkbox with a link inside",
    '<p id="a" role="checkbox" aria-checked="false" tabindex="0">agree to <a href="/terms">terms</a></p>',
    { "#a": "certain" },
    "ARIA 1.2 checkbox has presentational children"
  ),
  edge(
    "role menuitem with a button inside",
    '<div role="menu"><a id="a" href="/" role="menuitem">go <button>x</button></a></div>',
    { "#a": "review" },
    "ARIA 1.2 menuitem has no presentational children"
  ),
  edge(
    "button role menuitem with a link inside",
    '<div role="menu"><button id="a" role="menuitem">go <a href="/b">x</a></button></div>',
    { "#a": "review" },
    "outer role is menuitem, not one with presentational children"
  ),
  edge(
    "button role switch with a link inside",
    '<button id="a" role="switch" aria-checked="false">go <a href="/b">x</a></button>',
    { "#a": "certain" },
    "ARIA 1.2 switch has presentational children"
  ),
];

const ACT_5C01EA =
  "ACT 5c01ea: 'assessing the value of the attribute is out of scope', so a false value still counts, but its failed examples (aria-sort=\"\" on button, aria-orientation on audio) have no false value";

const ARIA_ALLOWED: EdgeCase[] = [
  edge(
    "the same false state through a menu (vuetifyjs.com, react-bootstrap.github.io)",
    '<div><a id="z" href="#" hidden aria-selected="false">x</a><a id="a" href="#" aria-selected="false">x</a><a id="b" href="#" aria-selected="false">x</a><a id="c" href="#" aria-selected="true">x</a><a id="d" href="#" aria-expanded="false" role="button" aria-selected="false">x</a></div><div><a id="e" href="#" aria-selected="false">x</a><a id="f" href="#" aria-selected="false">x</a></div>',
    {
      "#a": "review",
      "#b": "none",
      "#c": "certain",
      "#d": "review",
      "#e": "review",
      "#f": "none",
      "#z": "none",
    },
    "one question per role and parent is enough, on the first item people see, but every sure failure is reported"
  ),
  edge(
    "the same false state on every day of a calendar (primevue.dev)",
    '<table><tr><td><span id="a" aria-selected="false">1</span></td><td><span id="b" aria-selected="false">2</span></td></tr><tr><td><span id="c" aria-selected="false">8</span></td><td><span id="d" aria-selected="true">9</span></td></tr></table>',
    { "#a": "review", "#b": "none", "#c": "none", "#d": "certain" },
    "one question per table"
  ),
  edge(
    "the state moved to the first item",
    '<div><a id="a" href="#" aria-selected="true">x</a><a id="b" href="#" aria-selected="false">x</a></div>',
    { "#a": "certain", "#b": "none" },
    "the sure failure already shows the attribute, and the answer is the same whichever item was selected first"
  ),
  edge(
    "expanded state on tags that are generic where they stand (sura.co)",
    '<section id="a" aria-expanded="true"><button>Open</button></section><article><header id="b" aria-expanded="true">x</header><footer id="c" aria-selected="true">x</footer></article><div><section id="d" aria-expanded="false">x</section></div>',
    { "#a": "certain", "#b": "certain", "#c": "certain", "#d": "review" },
    "ARIA in HTML: a section without a name and a header or footer inside sectioning content are generic, and ARIA 1.2 gives generic only global attributes"
  ),
  edge(
    "expanded state on tags that are landmarks",
    '<section id="a" aria-label="Plans" aria-expanded="true">x</section><section id="b" title="Plans" aria-expanded="true">x</section><header id="c" aria-expanded="true">x</header><footer id="d" aria-expanded="true">x</footer><aside id="e" aria-expanded="true">x</aside><form id="f" aria-expanded="true"></form>',
    {
      "#a": "none",
      "#b": "none",
      "#c": "none",
      "#d": "none",
      "#e": "none",
      "#f": "none",
    },
    "older ARIA versions let landmarks take aria-expanded"
  ),
  {
    expect: {
      "#a": "certain",
      "#b": "certain",
      "#c": "none",
      "#d": "none",
      "#e": "review",
    },
    html: '<table><tr id="a" aria-expanded="true"><td>x</td></tr></table><div role="grid" aria-label="g"><div role="row" id="b" aria-level="1" aria-selected="true"><div role="gridcell">x</div></div></div><div role="treegrid" aria-label="t"><div role="row" id="c" aria-expanded="true" aria-level="1"><div role="gridcell">x</div></div></div><table role="grid" aria-label="u"><tr id="d" aria-selected="true" aria-rowindex="2"><td>x</td></tr></table><table><tr id="e" aria-expanded="false"><td>x</td></tr></table>',
    name: "row states outside a treegrid",
    why: "WAI-ARIA 1.2 row: authors MUST NOT set aria-expanded, aria-posinset, aria-setsize and aria-level on a row of a table or grid",
  },
  edge(
    "sweep rakuten: aria-pressed false on a link",
    '<a id="a" href="/item" aria-pressed="false">Add to favourites</a>',
    { "#a": "review" },
    `ARIA 1.2 link does not support aria-pressed; ${ACT_5C01EA}`
  ),
  edge(
    "sweep baidu: aria-pressed false on a div",
    '<div id="a" aria-pressed="false">x</div>',
    { "#a": "review" },
    `generic supports no aria-pressed; ${ACT_5C01EA}`
  ),
  edge(
    "sweep kottke: aria-expanded false on i",
    '<i id="a" aria-expanded="false">x</i>',
    { "#a": "review" },
    `generic supports no aria-expanded; ${ACT_5C01EA}`
  ),
  edge(
    "false in upper case with spaces",
    '<div id="a" aria-checked=" FALSE ">x</div>',
    { "#a": "review" },
    "ARIA 1.2 tokens are trimmed and ASCII case-insensitive"
  ),
  edge(
    "true and false together",
    '<a id="a" href="/" aria-pressed="false" aria-checked="true">x</a>',
    { "#a": "certain" },
    "aria-checked=true on a link is ACT 5c01ea failed, as in its failed example 1"
  ),
  edge(
    "empty value stays certain",
    '<button id="a" aria-sort="">Sort by year</button>',
    { "#a": "certain" },
    "ACT 5c01ea failed example 1"
  ),
  edge(
    "false on a supported role",
    '<div id="a" role="button" aria-pressed="false" tabindex="0">x</div>',
    { "#a": "none" },
    "ACT 5c01ea passed example 2"
  ),
  edge(
    "false on a native text field",
    '<input id="a" aria-label="q" aria-pressed="false">',
    { "#a": "none" },
    "native fields keep their ARIA in HTML leeway, a false value adds nothing"
  ),
  edge(
    "false under aria-hidden",
    '<div aria-hidden="true"><a id="a" href="/" aria-pressed="false">x</a></div>',
    { "#a": "none" },
    "ACT 5c01ea applies only to elements in the accessibility tree"
  ),
  edge(
    "editing host with textbox states",
    '<div id="a" contenteditable="true" aria-multiline="true" aria-placeholder="Write a reply">x</div><div id="b" contenteditable="PLAINTEXT-ONLY" aria-multiline="true">y</div>',
    { "#a": "safe", "#b": "safe" },
    "HTML-AAM exposes an editing host without a role as an editable text field, so ARIA 1.2 textbox states are not clearly unsupported"
  ),
];

const PROHIBITED_WHY =
  "ARIA 1.2 generic prohibits aria-label and aria-labelledby; 5.2.5: authors MUST NOT specify a prohibited property";

const ARIA_PROHIBITED: EdgeCase[] = [
  edge(
    "sweep 404media: a without href, tabindex 0, aria-label",
    '<a id="a" tabindex="0" aria-label="Search"><svg width="16" height="16"></svg></a>',
    { "#a": "certain" },
    `a without href is generic (HTML-AAM, ARIA in HTML); ${PROHIBITED_WHY}`
  ),
  edge(
    "span with tabindex 0 and aria-labelledby",
    '<span id="t">Menu</span><span id="a" tabindex="0" aria-labelledby="t">=</span>',
    { "#a": "certain" },
    PROHIBITED_WHY
  ),
  edge(
    "focusable a with a role",
    '<a id="a" tabindex="0" role="button" aria-label="Search">x</a>',
    { "#a": "none" },
    "button allows a name"
  ),
  edge(
    "a with href and aria-label",
    '<a id="a" href="/search" aria-label="Search">x</a>',
    { "#a": "none" },
    "link allows a name"
  ),
  edge(
    "contenteditable host with aria-label",
    '<div id="a" contenteditable="true" aria-label="Message">x</div>',
    { "#a": "none" },
    "editing hosts are exposed as text fields by browsers; HTML-AAM leaves the role open"
  ),
  edge(
    "focusable generic inside a link",
    '<a href="/x">go <span id="a" tabindex="0" aria-label="more">+</span></a>',
    { "#a": "none" },
    "existing exemption: name from content inside a named ancestor"
  ),
  edge(
    "focusable a with role none",
    '<a id="a" tabindex="0" role="none" aria-label="Search">x</a>',
    { "#a": "certain" },
    "ARIA 1.2 presentational conflict: focusable, so role none is ignored and the implicit generic stays"
  ),
];

const TAB_IN_LI =
  '<ul role="tablist"><li id="b" class="nav__item"><button id="a" type="button" role="tab" aria-selected="true" aria-label="Arts">Arts</button></li></ul>';

const ARIA_PARENT: EdgeCase[] = [
  edge(
    "sweep lemonde: tab inside li of a ul re-roled to tablist",
    TAB_IN_LI,
    { "#a": "none", ul: "none" },
    "ACT ff89c9 checks the accessibility tree parent; HTML-AAM and browsers drop an li whose list is re-roled, so the tab's parent is the tablist"
  ),
  edge(
    "tab inside li of a plain list",
    '<ul><li><button id="a" role="tab">x</button></li></ul>',
    { "#a": "certain" },
    "the parent is listitem or list either way, never tablist (ACT ff89c9)"
  ),
  edge(
    "tab inside li of a presentational list in a tablist",
    '<div role="tablist"><ul role="presentation"><li><button id="a" role="tab">x</button></li></ul></div>',
    { "#a": "none" },
    "ARIA 1.2: the li inherits presentation from its list, the tab's parent is the tablist"
  ),
  edge(
    "tab inside li with role none",
    '<ul role="tablist"><li role="none"><button id="a" role="tab">x</button></li></ul>',
    { "#a": "none" },
    "explicit none removes the li (ACT ff89c9 passed example 3)"
  ),
  edge(
    "sweep nike: summary menuitem with no menu",
    '<nav><ul><li><details><summary id="a" role="menuitem" tabindex="0" aria-haspopup="menu" aria-label="Help menu">Help</summary><div>links</div></details></li></ul></nav>',
    { "#a": "review" },
    "ARIA 1.2 lists group as a context for menuitem; only the ARIA 1.3 draft says group → menu, so review"
  ),
  edge(
    "menuitem inside a group inside a menu",
    '<div role="menu"><div role="group" aria-label="g"><div id="a" role="menuitem" tabindex="-1">x</div></div></div>',
    { "#a": "none" },
    "group → menu"
  ),
  edge(
    "option inside a group outside a listbox",
    '<div role="group" aria-label="g"><div id="a" role="option">x</div></div>',
    { "#a": "review" },
    "ARIA 1.2 lists group alone; group → listbox is the ARIA 1.3 draft"
  ),
  edge(
    "option inside a group inside a listbox",
    '<div role="listbox" aria-label="l"><div role="group" aria-label="g"><div id="a" role="option" aria-selected="false">x</div></div></div>',
    { "#a": "none" },
    "group → listbox"
  ),
  edge(
    "treeitem inside a nested group",
    '<ul role="tree" aria-label="t"><li role="treeitem" aria-expanded="true">a<ul role="group"><li id="a" role="treeitem">b</li></ul></li></ul>',
    { "#a": "none" },
    "nested tree groups sit inside a treeitem, left alone"
  ),
];

const ARIA_CHILDREN: EdgeCase[] = [
  edge(
    "sweep lemonde: tablist ul with li wrappers around tabs",
    TAB_IN_LI.replace('<ul role="tablist">', '<ul id="c" role="tablist">'),
    { "#c": "none" },
    "the li holds an allowed tab, so its text is the tab's; browsers drop the li (ACT bc4a75 checks the accessibility tree)"
  ),
  edge(
    "menubar ul with li wrappers around menuitems",
    '<ul id="c" role="menubar"><li><a role="menuitem" href="/a">A</a></li><li><a role="menuitem" href="/b">B</a></li></ul>',
    { "#c": "none" },
    "Bootstrap-style menubar; each li holds an allowed menuitem"
  ),
  edge(
    "li with bare text in a tablist",
    '<ul id="c" role="tablist"><li><button role="tab">A</button></li><li>Divider text</li></ul>',
    { "#c": "review" },
    "an li that holds no tab but text may be a heading or a divider"
  ),
];

const LIST: EdgeCase[] = [
  edge(
    "li inside a ul re-roled to tablist",
    TAB_IN_LI,
    { "#b": "none" },
    "HTML-AAM maps an li whose list is not a list role to generic; axe listitem is wrong here"
  ),
];

const MISSING_ID =
  "ARIA 1.3 draft: user agents MAY ignore a missing id; ACT in6db8 is deprecated, so review only";

const ARIA_REF: EdgeCase[] = [
  edge(
    "sweep trigger.dev: selected radix tab controls a missing panel",
    '<div role="tablist"><button id="a" type="button" role="tab" aria-selected="true" aria-controls="radix-:r1:-content-a" data-state="active">A</button></div>',
    { "#a": "review" },
    MISSING_ID
  ),
  edge(
    "inactive radix tab controls an unmounted panel",
    '<div role="tablist"><button id="a" type="button" role="tab" aria-selected="false" aria-controls="radix-:r1:-content-b" data-state="inactive" tabindex="-1">B</button></div>',
    { "#a": "none" },
    "Radix unmounts inactive panels"
  ),
  edge(
    "collapsed trigger controls an unmounted popup",
    '<button id="a" type="button" aria-expanded="false" aria-controls="radix-:r2:" aria-haspopup="menu">Menu</button>',
    { "#a": "none" },
    "Radix and Headless UI mount popups only while open"
  ),
  edge(
    "tsc.ca quick shop button whose overlay mounts on click",
    '<button id="a" type="button" aria-haspopup="true" aria-controls="overlay">Quick shop</button><button id="b" type="button" aria-haspopup="true" aria-expanded="true" aria-controls="overlay">Quick shop</button><button id="c" type="button" aria-haspopup="false" aria-controls="overlay">Quick shop</button>',
    { "#a": "none", "#b": "review", "#c": "review" },
    "a popup that is not in the page is closed, unless the button says it is open"
  ),
  edge(
    "expanded trigger controls a missing popup",
    '<button id="a" type="button" aria-expanded="true" aria-controls="menu-1">Menu</button>',
    { "#a": "review" },
    MISSING_ID
  ),
  edge(
    "controls an existing element",
    '<button id="a" type="button" aria-expanded="true" aria-controls="p">Menu</button><div id="p">x</div>',
    { "#a": "none" },
    "the id exists"
  ),
  edge(
    "describedby with one missing token",
    '<input id="a" aria-label="Email" aria-describedby="hint gone"><p id="hint">We never share it</p>',
    { "#a": "none" },
    "shadcn FormControl always points at a description that may not render; a dangling description changes nothing for users"
  ),
  edge(
    "generated id into the page from a shadow root",
    '<p id=":r1:">We never share it</p><edge-ref-host id="h"><template shadowrootmode="open"><input id="a" aria-label="q" aria-describedby=":r1:"></template></edge-ref-host>',
    { "#h >>> #a": "review" },
    "React's useId makes ids with colons, which need escaping in a selector"
  ),
  edge(
    "describedby into the page from a shadow root",
    '<p id="outer-hint">We never share it</p><edge-ref-host id="h"><template shadowrootmode="open"><input id="a" aria-label="q" aria-describedby="outer-hint"></template></edge-ref-host>',
    { "#h >>> #a": "review" },
    "the description exists but ids do not cross shadow roots, so it is lost"
  ),
  edge(
    "errormessage while valid",
    '<input id="a" aria-label="Email" aria-errormessage="err">',
    { "#a": "none" },
    "pre-wired error messages are legal while aria-invalid is not true"
  ),
  edge(
    "errormessage while invalid",
    '<input id="a" aria-label="Email" aria-invalid="true" aria-errormessage="err">',
    { "#a": "review" },
    MISSING_ID
  ),
  edge(
    "details and flowto",
    '<div id="a" role="region" aria-label="r" aria-details="d1" aria-flowto="n1">x</div>',
    { "#a": "review" },
    MISSING_ID
  ),
  edge(
    "labelledby missing on an unnamed button",
    '<button id="a" aria-labelledby=":r0:"></button>',
    { "#a": "none" },
    "the name rule already reports the missing name; no double finding"
  ),
  edge(
    "labelledby missing on a named button",
    '<button id="a" aria-labelledby="t gone"></button><span id="t">Save</span>',
    { "#a": "review" },
    MISSING_ID
  ),
  edge(
    "id in another shadow tree",
    '<edge-ref-host id="h"><template shadowrootmode="open"><p id="inside">x</p></template></edge-ref-host><input id="a" aria-label="q" aria-details="inside">',
    { "#a": "review" },
    "ids resolve only in the element's own tree"
  ),
  edge(
    "missing id under aria-hidden",
    '<div aria-hidden="true"><input id="a" aria-label="q" aria-details="gone"></div>',
    { "#a": "none" },
    "not in the accessibility tree"
  ),
  edge(
    "whitespace only reference",
    '<input id="a" aria-label="q" aria-describedby="   ">',
    { "#a": "none" },
    "no ids listed"
  ),
];

const HIDDEN_FOCUS: EdgeCase[] = [
  edge(
    "sweep rakuten: many controls behind an open aria-modal dialog",
    `<div id="d" role="dialog" aria-modal="true" aria-label="Sign in"><button>Close</button></div><div aria-hidden="true">${'<a href="/x">x</a><button>b</button>'.repeat(20)}</div>`,
    {
      "#d": "none",
      "div[aria-hidden] a": "review",
      "div[aria-hidden] button": "none",
    },
    "one review on the first focusable element behind the dialog, with the count in its evidence"
  ),
  edge(
    "closed aria-modal dialog",
    '<div id="d" role="dialog" aria-modal="true" aria-label="d" style="display:none"><button>x</button></div><div aria-hidden="true"><button id="a">x</button></div>',
    { "#a": "certain" },
    "ACT 6cfa84 failed example: nothing keeps focus away"
  ),
  edge(
    "aria-modal dialog with nothing hidden behind it",
    '<div id="d" role="dialog" aria-modal="true" aria-label="d"><button>x</button></div><button>outside</button>',
    { "#d": "none" },
    "nothing to report"
  ),
  edge(
    "focusable inside the aria-modal dialog under aria-hidden",
    '<div id="d" role="dialog" aria-modal="true" aria-label="d"><div aria-hidden="true"><button id="a">x</button></div></div>',
    { "#a": "certain", "#d": "none" },
    "inside the dialog nothing traps focus away from it, ACT 6cfa84"
  ),
];

const NAME: EdgeCase[] = [
  edge(
    "sweep figma: invisible link named by its child text",
    '<div style="opacity:0"><a id="a" href="/x"><span>Explore design tools</span></a></div>',
    { "#a": "none" },
    "it has a name, so nothing is missing"
  ),
  edge(
    "sweep relume: invisible link named by aria-label",
    '<div style="opacity:0"><a id="a" href="/y" aria-label="Open live site"></a></div>',
    { "#a": "none" },
    "it has a name"
  ),
  edge(
    "invisible link with no name",
    '<div style="opacity:0"><a id="a" href="/z"></a></div>',
    { "#a": "review" },
    "invisible and unnamed: it may sit on top of a visible control"
  ),
  edge(
    "invisible button named by title",
    '<button id="a" style="opacity:0" title="Upload"></button>',
    { "#a": "none" },
    "title gives the name"
  ),
];

const ALT_TEXT: EdgeCase[] = [
  edge(
    "sweep spiegel: lazy placeholder with empty alt and a title",
    `<img id="a" class="lazyload" width="80" height="60" alt="" title="Headline of the story" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 872 581' width='872' height='581' %3E%3C/svg%3E" data-src="https://example.com/story.jpg">`,
    { "#a": "none" },
    "a placeholder swapped on load; the rule rechecks when src changes"
  ),
  edge(
    "loaded image with empty alt and a title",
    `<img id="a" width="20" height="20" alt="" title="Headline" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">`,
    { "#a": "review" },
    "the title still names it"
  ),
  edge(
    "placeholder labeled with aria-label",
    `<img id="a" width="20" height="20" alt="" aria-label="Logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" data-src="/logo.png">`,
    { "#a": "review" },
    "empty alt with aria-label stays a contradiction, placeholder or not"
  ),
  edge(
    "aria-hidden image with a title",
    `<img id="a" width="20" height="20" alt="" title="Headline" aria-hidden="true" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">`,
    { "#a": "none" },
    "hidden from assistive tech"
  ),
];

const SUITES = {
  sweep: {
    "alt-text": ALT_TEXT,
    "aria-allowed": ARIA_ALLOWED,
    "aria-children": ARIA_CHILDREN,
    "aria-parent": ARIA_PARENT,
    "aria-prohibited": ARIA_PROHIBITED,
    "aria-ref": ARIA_REF,
    "hidden-focus": HIDDEN_FOCUS,
    list: LIST,
    name: NAME,
    nested: NESTED,
  },
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

export { SUITES };
