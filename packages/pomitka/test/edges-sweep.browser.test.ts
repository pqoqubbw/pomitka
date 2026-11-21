import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase, Outcome } from "./edges";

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

describe("sweep edges", () => {
  edgeSuite("sweep", {
    "aria-allowed": ARIA_ALLOWED,
    "aria-children": ARIA_CHILDREN,
    "aria-parent": ARIA_PARENT,
    "aria-prohibited": ARIA_PROHIBITED,
    list: LIST,
    nested: NESTED,
  });
});
