import type { Fixture } from "./invariance";

const CERTAIN_RULES: readonly string[] = [
  "alt-text",
  "aria-activedescendant",
  "aria-allowed",
  "aria-attr",
  "aria-children",
  "aria-conflict",
  "aria-keyshortcuts",
  "aria-owns",
  "aria-parent",
  "aria-prohibited",
  "aria-range",
  "aria-required",
  "aria-value",
  "autocomplete",
  "container-name",
  "contrast",
  "empty-heading",
  "hidden-focus",
  "iframe-tabindex",
  "image-alt",
  "label-in-name",
  "lang-valid",
  "link-in-text",
  "list",
  "name",
  "nested",
  "non-text-contrast",
  "orientation-lock",
  "placeholder-contrast",
  "role",
  "role-allowed",
  "spacing",
  "target",
  "td-headers",
  "toolbar-name",
];

const FIXTURES: readonly Fixture[] = [
  {
    html: '<img id="a" src="/img/94251e110d24a4c2b6e6ce76e7203374" alt="94251e110d24a4c2b6e6ce76e7203374" width="20" height="20">',
    name: "alt-text: alt text",
  },
  {
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="o2"></div><div role="option" id="o2">b</div>',
    name: "aria-activedescendant: active descendant",
  },
  {
    html: '<button id="a" aria-sort="">Sort by year</button>',
    name: "aria-allowed: aria allowed",
  },
  { html: '<div id="a" aria-lable="x"></div>', name: "aria-attr: aria attr" },
  {
    html: '<div id="a" role="list"><a href="/">x</a></div>',
    name: "aria-children: aria children",
  },
  {
    html: '<button id="a" disabled aria-disabled="false">Save</button>',
    name: "aria-conflict: aria conflict",
  },
  {
    html: '<div id="a" role="list" aria-owns="i1"></div><div id="b" role="list" aria-owns="i1"></div><div role="listitem" id="i1">x</div>',
    name: "aria-owns: aria owns",
  },
  {
    html: '<div id="a" role="listitem">x</div>',
    name: "aria-parent: aria parent",
  },
  {
    html: '<a id="a" aria-label="x">y</a>',
    name: "aria-prohibited: aria prohibited",
  },
  {
    html: '<div role="listbox" aria-label="x"><div id="a" role="option" aria-posinset="0">x</div></div>',
    name: "aria-range: aria range",
  },
  {
    html: '<input id="a" role="combobox" aria-label="c">',
    name: "aria-required: aria required",
  },
  {
    html: '<div id="a" aria-live="rude"></div>',
    name: "aria-value: aria value",
  },
  {
    html: '<input id="a" aria-label="x" autocomplete="webauthn">',
    name: "autocomplete: autocomplete",
  },
  {
    html: '<div id="a" role="region">x</div>',
    name: "container-name: container name",
  },
  {
    html: '<input id="t" value="typed value" style="color:#bbb;background:#fff;border:1px solid #000;font:16px sans-serif">',
    name: "contrast: contrast",
  },
  {
    html: '<nav style="position:fixed;top:0;left:0;width:280px;height:200px;transform:translateX(-100%);background:#fff"><p id="a" style="margin:0;color:#ccc;font:16px sans-serif">Menu</p><button type="button" id="b" aria-label="Close" style="width:32px;height:32px;border:0;background:#fff;color:#ccc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></nav>',
    name: "contrast: drawer parked left of the page",
    rules: ["contrast", "non-text-contrast"],
  },
  { html: '<h2 id="a"></h2>', name: "empty-heading: empty heading" },
  {
    html: '<a id="a" href="/" aria-hidden="true">x</a>',
    name: "hidden-focus: hidden focus",
  },
  {
    html: '<iframe id="a" tabindex="-1" srcdoc="<button>go</button>" style="width:200px;height:80px"></iframe>',
    name: "iframe-tabindex: iframe",
  },
  {
    html: '<div id="a" role="img" style="width:20px;height:20px"></div>',
    name: "image-alt: image alt",
  },
  {
    html: '<button id="a" aria-label="Shut">Close</button>',
    name: "label-in-name: label in name",
  },
  {
    html: '<p id="a" lang="123">numbers</p>',
    name: "lang-valid: lang element",
  },
  {
    html: '<p style="color:#000">read the <a id="a" href="#x" style="color:#0000ee;text-decoration:none">guide</a> before you start</p>',
    name: "link-in-text: link",
  },
  { html: '<ol id="a"><p>y</p></ol>', name: "list: list" },
  { html: '<button id="a"></button>', name: "name: name" },
  { html: '<button id="a"><a href="/">x</a></button>', name: "nested: nested" },
  {
    html: '<div style="padding:20px"><input id="a" type="checkbox" aria-label="agree" style="appearance:none;border:1px solid #eee;width:20px;height:20px"></div>',
    name: "non-text-contrast: boundary",
  },
  {
    html: '<style>#a::placeholder { color: #aaa; }</style><input id="a" placeholder="search" style="background:#fff;width:200px;height:32px">',
    name: "placeholder-contrast: placeholder",
  },
  { html: '<div id="a" role="buton">x</div>', name: "role: role" },
  {
    html: '<h3 id="a" role="button" tabindex="0">Section</h3>',
    name: "role-allowed: role allowed",
  },
  {
    html: '<p id="a" style="letter-spacing:-0.5px !IMPORTANT">tight</p>',
    name: "spacing: spacing",
  },
  {
    html: '<table><tr><th id="h">H</th></tr><tr><td id="a" headers="a">x</td></tr></table>',
    name: "td-headers: td headers",
  },
  {
    html: '<div style="background:#fff"><button id="t" disabled style="color:#aaa;background:#fff;border:1px solid #ccc;font:16px sans-serif">Save</button></div>',
    name: "pass: contrast",
  },
  {
    html: '<div id="a" hidden aria-label="x">y</div>',
    name: "pass: aria prohibited",
  },
  {
    html: '<div id="z"></div><div id="z"></div><button id="a">x</button>',
    name: "pass: dup id",
  },
  {
    html: '<table><tr><th scope="col">A</th><th id="a" scope="col">B</th></tr><tr><td>1</td></tr></table>',
    name: "pass: header extra",
  },
  {
    html: '<p id="a" lang="de-DE-1996">Rechtschreibung</p>',
    name: "pass: lang element",
  },
  {
    html: '<style>#a::placeholder { color: #888; font-size: 24px; font-weight: 700; }</style><input id="a" placeholder="search" style="background:#fff;font-size:24px;font-weight:700;width:300px;height:48px">',
    name: "pass: placeholder",
  },
  {
    html: '<button id="a" class="inline-flex items-center gap-2" style="font-family:ui-sans-serif,system-ui,sans-serif,\'Apple Color Emoji\',\'Segoe UI Emoji\',\'Segoe UI Symbol\'"><svg aria-hidden="true" width="16" height="16"></svg><span>Save</span></button>',
    name: "pass: quiet",
  },
  {
    html: '<video id="a" autoplay width="20" height="20"></video>',
    name: "pass: autoplay loop",
  },
  {
    html: '<div id="l">Pass2</div><label for="x" aria-labelledby="l"></label><input id="x">',
    name: "pass: ibm traps",
  },
  {
    html: '<table id="a" role="presentation"><tr><td><img src="logo.png" alt="Shop"></td><td>Welcome</td></tr></table>',
    name: "pass: layout table",
  },
  {
    html: '<input role="combobox" aria-controls="a" aria-expanded="true" aria-label="Pick"><div id="a" role="tree"><div role="treeitem" aria-selected="false">a</div></div>',
    name: "pass: container name",
  },
  {
    html: '<div id="a" contenteditable="true" aria-label="Message">x</div>',
    name: "pass: aria prohibited 2",
  },
  {
    html: '<section style="background:#fff;padding:24px"><a href="/" id="a" aria-label="Acme home" style="display:inline-flex;width:32px;height:32px;color:#eee"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4h16v16H4z"/></svg></a></section>',
    name: "pass: faint logo in a home link",
  },
  {
    html: `<style>body{background:#fff}</style><video muted poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect width='40' height='40'/%3E%3C/svg%3E" style="position:fixed;inset:0;width:100%;height:100%;z-index:-1;object-fit:cover"></video><p id="a" style="color:#fff;font:16px sans-serif;margin:40px">Text on a fixed video</p>`,
    name: "pass: white text over a fixed background video",
  },
  {
    html: '<div style="display:flex;gap:2px;margin:40px 8px"><input id="a" type="checkbox" aria-label="a" style="width:16px;height:16px;margin:0"><input id="b" type="checkbox" aria-label="b" style="width:16px;height:16px;margin:0"></div>',
    name: "target: checkbox row",
  },
  {
    html: '<style>@media (orientation: portrait) { #a { transform: rotate(90deg); } }</style><div id="a" style="width:100vw;height:100vh">app</div>',
    name: "orientation-lock: rotated in portrait",
  },
  {
    html: '<div id="a" role="toolbar"><button>B</button></div><div id="b" role="toolbar"><button>I</button></div>',
    name: "toolbar-name: two unnamed toolbars",
  },
  {
    html: '<button id="a" aria-keyshortcuts="Ctrl+S">Save</button>',
    name: "aria-keyshortcuts: ctrl instead of control",
  },
  {
    html: '<button id="a" aria-keyshortcuts="Control+Shift+S">Save</button>',
    name: "aria-keyshortcuts: valid shortcut",
  },
  {
    name: "act afw4f7 passed example 1",
    src: "act/cases/afw4f7/fd406bedf0bb3bdc4c2a718f49a3dd0f7aaa7556.html",
  },
  {
    name: "act afw4f7 failed example 1",
    src: "act/cases/afw4f7/eaf0a926896f045a498073da42ea6263a4d6d36c.html",
  },
  {
    name: "act 97a4e1 passed example 1",
    src: "act/cases/97a4e1/a4cc71b0434f71f4ea0069c409f73e0207dfb403.html",
  },
  {
    name: "act 23a2a8 inapplicable example 1",
    src: "act/cases/23a2a8/cd3b3a4046451da9b9cc3e166c09d27583a2c30b.html",
  },
  {
    name: "act bc4a75 passed example 1",
    src: "act/cases/bc4a75/5c4aa70ce778897a8f9601621075c0f0c9abdc65.html",
  },
  {
    name: "act 4e8ab6 passed example 1",
    src: "act/cases/4e8ab6/eadf2a087a82575bcdf9f9158e698a576e9627c8.html",
  },
  {
    name: "axe aria-prohibited-attr",
    src: "axe/rules/aria-prohibited-attr/aria-prohibited-attr.html",
  },
  {
    name: "axe aria-valid-attr-value",
    src: "axe/rules/aria-valid-attr-value/aria-valid-attr-value.html",
  },
  { name: "axe aria-roles", src: "axe/rules/aria-roles/aria-roles.html" },
  {
    name: "axe aria-required-parent",
    src: "axe/rules/aria-required-parent/aria-required-parent.html",
  },
  {
    name: "axe label-content-name-mismatch",
    src: "axe/rules/label-content-name-mismatch/label-content-name-mismatch.html",
  },
  {
    name: "axe link-in-text-block",
    src: "axe/rules/link-in-text-block/link-in-text-block.html",
  },
  {
    name: "axe nested-interactive",
    src: "axe/rules/nested-interactive/nested-interactive.html",
  },
  { name: "axe target-size", src: "axe/rules/target-size/target-size.html" },
  {
    name: "axe aria-input-field-name",
    src: "axe/rules/aria-input-field-name/aria-input-field-name.html",
  },
  {
    name: "axe td-headers-attr",
    src: "axe/rules/td-headers-attr/td-headers-attr.html",
  },
  { name: "axe svg-img-alt", src: "axe/rules/svg-img-alt/svg-img-alt.html" },
  {
    name: "axe autocomplete-valid",
    src: "axe/rules/autocomplete-valid/autocomplete-valid.html",
  },
  { name: "axe listitem", src: "axe/rules/listitem/listitem.html" },
  {
    html: '<a id="a" href="/cart" aria-label="Cart" style="display:inline-block;background:#fff"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M2 2h20v4H2zM2 10h20v4H2zM2 18h20v4H2z" fill="#ccc"></path></svg></a>',
    name: "non-text-contrast: icon in a link to the same site",
    rules: ["non-text-contrast"],
  },
  {
    html: '<div style="height:200px;overflow-y:auto"><p style="margin:0;width:110px;font:16px/20px Arial"><a id="a" href="/p" aria-label="Learn about our offer">Compare pricing plans</a></p><div style="height:900px"></div></div>',
    name: "label-in-name: link scrolled out of its own scroller",
    rules: ["label-in-name"],
  },
  {
    html: '<div style="height:200px;overflow-y:auto"><p id="a" style="width:200px;font:16px/16px Arial;line-height:16px!important">Every order over fifty euros ships for free to all the shops in your country this week</p><div style="height:900px"></div></div>',
    name: "spacing: text scrolled out of its own scroller",
    rules: ["spacing"],
  },
];

export { CERTAIN_RULES, FIXTURES };
