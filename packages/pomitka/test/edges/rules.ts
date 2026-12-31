import "../edge-elements";
import type { EdgeCase, Outcome } from "../edges";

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
    expect: { "#a": "review", "#b": "none" },
    html: '<style>.fa-table::before{content:"\\f0ce"}</style><h3 id="a"><i class="fa-table"></i></h3><h3 id="b"><i class="fa-table"></i> Tables</h3>',
    name: "typora.io heading with only an icon font character",
    why: "the name is one private use character, which screen readers can't read",
  },
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<h3 id="a">\uE001</h3><h3 id="b">\uE001 Tables</h3>',
    name: "heading that writes the icon font character itself",
    why: "the name is one private use character",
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
  {
    expect: { "#a": "none" },
    html: '<div inert><h2 id="a"></h2></div>',
    name: "empty heading inside inert",
    why: "HTML inert takes it out of the accessibility tree; ACT ffd0e9 applies only to headings in it",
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
    {
      expect: { "#a": "review" },
      html: '<h2 id="a"><span style="display:inline-block;opacity:0;visibility:hidden">What</span> <span style="display:inline-block;opacity:0;visibility:hidden">we do</span></h2>',
      name: "heading whose words wait for a scroll animation",
      why: "the heading has text, and whether a script shows it can't be known",
    },
    {
      expect: { "#a": "review", "#b": "certain", "#c": "none" },
      html: '<h2 id="a"><img data-src="/a.png" alt="Guide" style="visibility:hidden"></h2><h2 id="b"><img data-src="/a.png" alt="" style="visibility:hidden"></h2><h2 id="c"><img data-src="/a.png" alt="Guide"></h2>',
      name: "heading named by a lazy image that stays hidden until it loads (brocabrac.fr)",
      why: "the image names the heading once a script shows it, and one without alt text never does",
    },
    {
      expect: { "#a": "certain", "#b": "certain" },
      html: '<h2 id="a"><span style="display:none">Old title</span></h2><h2 id="b"><span aria-hidden="true" style="visibility:hidden">x</span></h2>',
      name: "headings with only undisplayed or aria-hidden text",
      why: "WAI-ARIA 1.2: nothing in the heading is exposed",
    },
  ],
  name: [
    {
      expect: { "#x": "none" },
      html: '<div id="l">Pass2</div><label for="x" aria-labelledby="l"></label><input id="x">',
      name: "label named by aria-labelledby",
      why: "HTML-AAM: the input takes the label's accessible name",
    },
    {
      expect: { "#a": "review", "#b": "review" },
      html: '<a id="a" href="/x"><span style="visibility:hidden">Read more</span></a><button id="b" style="width:90px;height:30px"><span style="opacity:0;visibility:hidden">Send</span></button>',
      name: "link and button whose words are hidden with visibility",
      why: "the text is there, and whether a script shows it can't be known",
    },
    {
      expect: { "#a": "certain" },
      html: '<button id="a" style="position:relative;width:30px;height:30px"><svg viewBox="0 0 9 9" width="16" height="16"><path d="M0 0h9v9z"/></svg><span style="position:absolute;top:100%;visibility:hidden">Copy link</span></button>',
      name: "icon button with a hidden tooltip inside",
      why: "ACT 97a4e1: the tooltip shows only on hover, so the button has no name at rest",
    },
    {
      expect: { "#a": "certain", "#b": "certain" },
      html: '<a id="a" href="/x" style="display:inline-block;width:20px;height:20px"><span style="display:none">Read more</span></a><button id="b"><span aria-hidden="true" style="visibility:hidden">x</span></button>',
      name: "link and button with only undisplayed or aria-hidden text",
      why: "ACT c487ae and 97a4e1: nothing inside gives them a name",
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
    {
      expect: { "#t": "review" },
      html: '<div style="position:relative;display:inline-block;font:14px sans-serif"><a href="/prefs" style="display:inline-block;padding:10px 18px 10px 8px">EN</a><button id="t" aria-label="Expand to change language" aria-expanded="false" style="position:absolute;right:6px;top:22px;width:8px;height:4px;padding:0;border:0;background:#000"></button></div>',
      name: "tiny disclosure button beside a large link",
      why: "2.5.8 equivalent exception: the large link may reach the same menu, which pomitka can't prove",
    },
    {
      expect: { "#t": "certain" },
      html: '<div style="position:relative;display:inline-block;font:14px sans-serif"><a href="/prefs" style="display:inline-block;padding:10px 18px 10px 8px">EN</a><button id="t" aria-label="remove" style="position:absolute;right:6px;top:22px;width:8px;height:4px;padding:0;border:0;background:#000"></button></div>',
      name: "tiny plain button beside a large link",
      why: "not a disclosure, so nothing suggests the link does the same thing",
    },
    {
      expect: { "#t": "certain" },
      html: '<div><button id="t" aria-label="remove" style="display:block;width:10px;height:10px;padding:0;margin:0;border:0;background:#000"></button><button aria-label="add" style="display:block;width:10px;height:10px;padding:0;margin:0;border:0;background:#000"></button></div>',
      name: "tiny button beside another tiny button",
      why: "no large sibling to stand in for it, and the spacing circles intersect",
    },
    {
      expect: { "#a": "none", "#b": "none" },
      html: '<div role="link" tabindex="0" style="width:300px;font:14px/21px sans-serif"><p style="margin:0">Use ready-made widgets that handle <a id="a" href="/auth">authentication</a> and <a id="b" href="/assets">asset selection</a>, so people never leave the app.</p></div>',
      name: "frontify.dev links in a sentence of a card that is a link too",
      why: "2.5.8 inline exception: the target is in a sentence, whatever the sentence sits in",
    },
    {
      expect: { "#a": "certain", "#b": "certain", "#c": "review" },
      html: '<style>.d{display:block;width:8px;height:8px;margin:0 0 8px;padding:0;border:0;background:#777}.o{position:fixed;inset:0;z-index:9;opacity:0;background:rgba(0,0,0,.1);pointer-events:none}</style><button id="a" class="d" aria-label="Slide 1"></button><button id="b" class="d" aria-label="Slide 2"></button><div class="o"></div><div style="position:relative;width:100px;height:40px;margin-top:40px"><button id="c" class="d" aria-label="Slide 3" style="position:absolute;top:0;left:0"></button><button class="d" aria-label="Slide 4" style="position:absolute;top:12px;left:0;height:24px;width:24px"></button><div style="position:absolute;inset:0;background:rgba(0,0,0,.1)"></div></div>',
      name: "airwallex.com slide dots under a closed backdrop that lets taps through",
      why: "a layer with pointer-events none takes no part of the target away",
    },
    {
      expect: { "#a": "certain", "#b": "certain", "#c": "review" },
      html: '<style>.w{position:relative;width:300px;height:60px;margin-bottom:20px}.w>i{position:absolute;inset:0;background:#def}.r{position:absolute;bottom:4px;left:20px;display:flex;gap:8px}.d{position:relative;width:8px;height:8px;padding:0;border:0;background:#777}</style><div class="w"><i></i><i style="opacity:.5"></i><div class="r"><button id="a" class="d" aria-label="Slide 1"></button><button id="b" class="d" aria-label="Slide 2"></button></div></div><div class="w"><i style="z-index:1;opacity:.5"></i><div class="r"><button id="c" class="d" aria-label="Slide 3"></button><button class="d" aria-label="Slide 4"></button></div></div>',
      name: "airwallex.com slide dots over the pictures of the carousel",
      why: "a positioned layer earlier in the page paints under the dots, unless its z-index lifts it",
    },
    {
      expect: {
        "#a": "certain",
        "#b": "certain",
        "#c": "none",
        "#d": "none",
        "#e": "certain",
        "#f": "certain",
      },
      html: '<style>.w{height:20px;overflow:hidden}.l{position:absolute;top:100px;left:0}.l a{display:block;width:60px;height:12px;margin-bottom:6px;font:12px/12px sans-serif}</style><div style="position:relative;height:160px"><div class="w"><div class="l"><a id="a" href="/security">Security</a><a id="b" href="/legal">Legal</a></div></div></div><div class="w" style="position:relative"><div class="l"><a id="c" href="/people">People</a><a id="d" href="/jobs">Jobs</a></div></div><div class="w"><div class="l" style="position:fixed;top:300px;left:300px"><a id="e" href="/about">About</a><a id="f" href="/press">Press</a></div></div>',
      name: "valvesoftware.com footer links outside the wrapper that hides its overflow",
      why: "a box clips a positioned element only when it holds its containing block",
    },
    {
      expect: { "#a": "none", "#b": "none" },
      html: '<style>.l a{display:block;width:60px;height:12px;margin-bottom:6px;font:12px/12px sans-serif}</style><div style="height:0;overflow:hidden;content-visibility:auto"><div class="l" style="position:absolute"><a id="a" href="/about">About</a><a id="b" href="/press">Press</a></div></div>',
      name: "links in a closed box with content-visibility auto",
      why: "content-visibility applies paint containment, so the box holds and clips positioned descendants",
    },
    {
      expect: { "#a": "certain", "#b": "certain" },
      html: '<div style="display:flex;flex-direction:column;gap:4px;width:200px;font:12px/12px sans-serif">Company<a id="a" href="/about">About</a><a id="b" href="/press">Press</a></div>',
      name: "footer links stacked under a word in a flex column",
      why: "the word is on a line of its own, so the links are in no sentence",
    },
    {
      expect: { "#a": "certain", "#b": "certain" },
      html: '<div role="tablist"><div role="tab" tabindex="0" style="width:300px;height:36px;font:14px/20px sans-serif">notes.md <button id="a" aria-label="Pin" style="width:14px;height:14px;padding:0;border:0"></button><button id="b" aria-label="Close" style="width:14px;height:14px;padding:0;border:0"></button></div></div>',
      name: "icon buttons after the label of an editor tab",
      why: "the label belongs to the tab, it is no sentence around the buttons",
    },
    {
      expect: { "#a": "certain" },
      html: '<div role="button" tabindex="0" style="position:relative;width:360px;height:100px"><button id="a" aria-label="Save" style="position:absolute;top:40px;left:40px;width:18px;height:18px;padding:0;border:0"></button></div>',
      level: "aaa",
      name: "small button inside a larger one at AAA",
      why: "2.5.5 asks for 44 px and has no spacing exception",
    },
    {
      expect: { "#a": "none" },
      html: '<div role="menu"><div role="menuitem" tabindex="0" style="width:240px;height:36px">Dark mode <span id="a" role="switch" aria-checked="false" aria-label="Dark mode" style="display:inline-block;width:32px;height:18px"></span></div></div>',
      name: "switch inside the menu item it belongs to",
      why: "the item and the switch do the same thing",
    },
    {
      expect: { "#a": "review", "#b": "review" },
      html: '<div role="link" tabindex="0" style="width:400px;height:36px"><span id="a" role="checkbox" tabindex="0" aria-checked="false" aria-label="Star" style="display:inline-block;width:14px;height:14px"></span> Hello from Anna</div><div role="tablist" style="margin-top:40px"><div role="tab" tabindex="0" style="width:300px;height:36px">Notes <span id="b" role="switch" tabindex="0" aria-checked="false" aria-label="Mute" style="display:inline-block;width:14px;height:14px"></span></div></div>',
      name: "star in a mail row that is a link",
      why: "the row opens the mail and the star does something else",
    },
    {
      expect: { "#a": "none" },
      html: '<a href="?color=red" style="display:block;width:300px;height:36px"><input id="a" type="checkbox" tabindex="-1" aria-label="Red" style="appearance:none;width:14px;height:14px;pointer-events:none"> Red (12)</a>',
      name: "check mark of a shop filter that is a link",
      why: "the mark takes no taps, the link does",
    },
    {
      expect: { "#a": "review", "#b": "review" },
      html: '<style>.d{display:block;width:8px;height:8px;margin:0 0 8px;padding:0;border:0;background:#777}</style><button id="a" class="d" aria-label="Slide 1"></button><button id="b" class="d" aria-label="Slide 2"></button><div style="position:fixed;inset:0;pointer-events:none;background:rgba(0,0,0,.1)"><div style="position:absolute;inset:0;pointer-events:auto"></div></div>',
      name: "slide dots under a backdrop whose empty child takes the taps",
      why: "the backdrop lets taps through, the box inside it does not",
    },
    {
      expect: {
        "#a": "review",
        "#b": "review",
        "#c": "none",
        "#d": "none",
        "#e": "none",
      },
      html: '<a href="/comments" style="display:inline-block;margin-bottom:40px"><button id="e" aria-label="Comments" style="width:24px;height:20px;padding:0;border:0;background:#eee"></button> 12</a><div role="link" tabindex="0" style="width:290px;height:160px"><p>Static sprite</p><a id="a" href="/tool" style="display:block;width:178px;height:19px">Sprite generator</a></div><a href="/video" style="display:block;position:relative;width:300px;height:200px;margin-top:40px"><button id="b" aria-label="Save" style="position:absolute;top:40px;left:40px;width:16px;height:16px;padding:0;border:0;background:#eee"></button><button id="c" aria-label="Share" style="position:absolute;top:40px;left:120px;width:24px;height:24px;padding:0;border:0;background:#eee"></button></a><div tabindex="0" role="region" aria-label="Table" style="overflow:auto;width:200px;height:100px;margin-top:40px"><a id="d" href="/row" style="display:block;width:178px;height:19px">Row</a><div style="height:300px"></div></div>',
      name: "ludo.ai small targets inside a card that is a target",
      why: "W3C Understanding 2.5.8 figure 9: the circle meets the large target, unless both do the same thing; a scroll region is not a target, and a link that wraps a button closely is one control with it",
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
    expect: { "#a": "certain" },
    html: `<img id="a" src="/gallery/2c4dcdc1-2e96-4798-8ce5-d20414fcb97f.jpeg" alt="2c4dcdc1-2e96-4798-8ce5-d20414fcb97f.jpeg" width="20" height="20">`,
    name: "alt is a generated file name with an extension",
    why: "bern-ost.ch: a random id says nothing about the picture, WCAG F30",
  },
  {
    expect: { "#a": "none" },
    html: `<img id="a" src="/gallery/50%-off.jpeg" alt="2c4dcdc1-2e96-4798-8ce5-d20414fcb97f" width="20" height="20">`,
    name: "random id as alt with a stray percent sign in the file name",
    why: "the file name cannot be decoded and differs from the alt",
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
    expect: { "#a": "certain" },
    html: img('alt="Screenshot 2026-03-04 at 10.15.42"'),
    name: "alt is a default screenshot name",
    why: "WCAG F30: the whole alt is the name the OS gave the file",
  },
  {
    expect: { "#a": "none" },
    html: img('alt="Screenshot 2: the export dialog with format options"'),
    name: "alt starts like a camera name but describes the image",
    why: "only an alt that is nothing but a file name fails F30",
  },
  {
    expect: { "#a": "none" },
    html: img('alt="IMG 3 of 10: the harbour at dawn"'),
    name: "gallery position before a description",
    why: "the alt describes the image",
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
    expect: { "#a": "review" },
    html: img('alt="" aria-label="Logo"'),
    name: "decorative alt with aria-label",
    why: "ARIA in HTML: an img with empty alt and a name from another img naming method allows global aria-*; ACT 46ca7f maps to no WCAG criterion",
  },
  {
    expect: { "#a": "review" },
    html: '<img id="a" src="/img/w3c" alt="" aria-labelledby="l" width="20" height="20"><span hidden id="l">W3C logo</span>',
    name: "decorative alt with aria-labelledby to hidden text",
    why: "IBM act_decorative_fail2: named by aria-labelledby, so not a 1.1.1 failure",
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
    html: '<form-field id="a" disabled aria-disabled="false"></form-field>',
    name: "aria-disabled false on a disabled form-associated custom element",
    why: "ARIA in HTML MUST NOT; HTML gives form-associated custom elements the disabled attribute",
  },
  {
    expect: { "#a": "none" },
    html: '<plain-box id="a" disabled aria-disabled="false"></plain-box>',
    name: "aria-disabled false on a plain custom element with disabled",
    why: "disabled does nothing on a custom element that is not form-associated, so nothing contradicts it",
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
  {
    expect: { "#a": "none" },
    html: '<a id="a" href="/next" disabled aria-disabled="false">Next</a>',
    name: "disabled on a link",
    why: "HTML disabled applies only to button, input, select, textarea, optgroup, option, fieldset and form-associated custom elements, so a link has no native disabled state to contradict",
  },
  {
    expect: { "#a": "certain" },
    html: '<div id="a" hidden="until-found" aria-hidden="true">x</div>',
    name: "aria-hidden on hidden until-found",
    why: 'ARIA in HTML 4.2: authors MUST NOT use aria-hidden="true" on an element whose hidden attribute is in the Hidden Until Found state',
  },
  {
    expect: { "#a": "certain" },
    html: '<div id="a" hidden="UNTIL-FOUND" aria-hidden="true">x</div>',
    name: "aria-hidden on hidden UNTIL-FOUND",
    why: "HTML hidden is an enumerated attribute, matched ASCII case-insensitively, so this is still Hidden Until Found",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" hidden aria-hidden="true">x</div>',
    name: "aria-hidden on plain hidden",
    why: "ARIA in HTML 4.2 only says NOT RECOMMENDED for the Hidden state",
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

const ACTIVE_DESCENDANT: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="o2"><div role="option" id="o2">b</div></div>',
    name: "target is a dom descendant",
    why: "ARIA 1.2: an owned element",
  },
  {
    expect: { "#a": "certain" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="o2"></div><div role="option" id="o2">b</div>',
    name: "focusable listbox points outside itself",
    why: "ARIA 1.2 aria-activedescendant MUST: the target is not owned",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-owns="o2" aria-activedescendant="o2"></div><div role="option" id="o2">b</div>',
    name: "target owned through aria-owns",
    why: "aria-owns makes it an owned element",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="tree" tabindex="0" aria-label="Files" aria-activedescendant="leaf"><div role="treeitem" aria-expanded="true" aria-owns="g">Root</div></div><div id="g" role="group"><div role="treeitem" id="leaf">Leaf</div></div>',
    name: "target owned through a descendant's aria-owns",
    why: "ownership is transitive",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" role="combobox" aria-expanded="true" aria-label="City" aria-controls="lb" aria-activedescendant="o1"><div><ul role="listbox" id="lb"><li role="option" id="o1">Kyiv</li></ul></div>',
    name: "combobox controls a portaled listbox",
    why: "ARIA 1.2 combobox/textbox/searchbox aria-controls exception",
  },
  {
    expect: { "#a": "review" },
    html: '<input id="a" role="combobox" aria-expanded="true" aria-haspopup="dialog" aria-label="Date" aria-controls="dlg" aria-activedescendant="c1"><div role="dialog" id="dlg" aria-label="Pick"><div role="grid"><div role="row"><div role="gridcell" id="c1">1</div></div></div></div>',
    name: "combobox controls a dialog that wraps a grid",
    why: "the exception asks for a controlled element that supports aria-activedescendant; dialog does not",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="gone"></div>',
    name: "target id missing",
    why: "a closed popup or virtualised row; missing references are review",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="listbox" aria-label="Fruit" aria-activedescendant="o1"><div role="option" id="o1">a</div></div>',
    name: "not focusable, target owned",
    why: "owned target, nothing wrong",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="listbox" aria-label="Fruit" aria-activedescendant="o9"></div><div role="option" id="o9">z</div>',
    name: "not focusable, no focusable child, target outside",
    why: "the MUST applies only to an element with DOM focus",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant=""></div>',
    name: "empty value",
    why: "empty means no active descendant",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="  "></div>',
    name: "whitespace value",
    why: "empty after trimming",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="a"></div>',
    name: "points at itself",
    why: "no explicit MUST, but meaningless",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="o2"></div><div hidden><div role="option" id="o2">b</div></div>',
    name: "target hidden",
    why: "the popup is probably closed with a stale id",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" hidden role="listbox" tabindex="0" aria-activedescendant="o2"></div><div role="option" id="o2">b</div>',
    name: "element hidden",
    why: "cannot take focus",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="listbox" tabindex="-1" aria-label="Fruit" aria-activedescendant="o2"></div><div role="option" id="o2">b</div>',
    name: "tabindex -1 element points outside",
    why: "focused only from script, if at all",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="listbox" aria-label="Fruit" aria-activedescendant="o2"><input aria-label="Filter"></div><div role="option" id="o2">b</div>',
    name: "not focusable itself, focus goes to a child",
    why: "the element never has DOM focus, so the MUST does not apply",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" contenteditable="true" aria-activedescendant="m1">Hi @</div><ul role="listbox" id="mentions"><li role="option" id="m1">Ann</li></ul>',
    name: "contenteditable without a role",
    why: "editors expose mention popups in different ways",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Post" aria-controls="mentions" aria-activedescendant="m1">Hi @</div><ul role="listbox" id="mentions"><li role="option" id="m1">Ann</li></ul>',
    name: "editor with role textbox and aria-controls",
    why: "textbox exception",
  },
  {
    expect: { "#a": "certain" },
    html: '<button id="a" aria-haspopup="menu" aria-expanded="true" aria-controls="m" aria-activedescendant="i1">Actions</button><div role="menu" id="m" aria-label="Actions"><div role="menuitem" id="i1">Edit</div></div>',
    name: "menu button with aria-activedescendant into its portaled menu",
    why: "button is not combobox/textbox/searchbox, so the exception does not apply",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" role="combobox" aria-expanded="true" aria-label="City" aria-activedescendant="o1"><ul role="listbox" id="lb"><li role="option" id="o1">Kyiv</li></ul>',
    name: "combobox without aria-controls",
    why: "the exception needs aria-controls",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" list="dl" aria-label="City" aria-controls="lb" aria-activedescendant="o1"><datalist id="dl"></datalist><ul role="listbox" id="lb"><li role="option" id="o1">Kyiv</li></ul>',
    name: "input with list is an implicit combobox",
    why: "implicit role counts for the exception",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" type="search" aria-label="Search" aria-controls="lb" aria-activedescendant="o1"><ul role="listbox" id="lb"><li role="option" id="o1">Kyiv</li></ul>',
    name: "search input controls a listbox",
    why: "implicit searchbox counts for the exception",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="combobox" tabindex="0" aria-expanded="true" aria-haspopup="listbox" aria-labelledby="l" aria-controls="menu" aria-activedescendant="item-1"><span id="l">Fruit</span></div><ul id="menu" role="listbox" aria-labelledby="l"><li role="option" id="item-0">Apple</li><li role="option" id="item-1" aria-selected="true">Pear</li></ul>',
    name: "downshift useSelect: div combobox controls a listbox",
    why: "combobox exception",
  },
  {
    expect: { "#a": "none" },
    html: '<div><input id="a" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-label="Fruit" aria-controls="headlessui-combobox-options-:r1:" aria-activedescendant="headlessui-combobox-option-:r2:"></div><div id="headlessui-portal-root"><div><div role="listbox" id="headlessui-combobox-options-:r1:"><div role="option" id="headlessui-combobox-option-:r2:" tabindex="-1">Apple</div></div></div></div>',
    name: "headless ui combobox with options in a portal",
    why: "combobox exception across a portal",
  },
  {
    expect: { "#a": "none" },
    html: '<div data-radix-popper-content-wrapper><div role="dialog" aria-label="Commands"><div cmdk-root><input id="a" cmdk-input role="combobox" aria-autocomplete="list" aria-expanded="true" aria-label="Search" aria-controls=":r5:" aria-activedescendant=":r6:"><div cmdk-list role="listbox" id=":r5:" aria-label="Suggestions"><div cmdk-list-sizer><div cmdk-group role="presentation"><div cmdk-group-items role="group"><div cmdk-item role="option" id=":r6:" aria-selected="true">Calendar</div></div></div></div></div></div></div></div>',
    name: "shadcn command (cmdk) inside a radix popover",
    why: "combobox exception, nested groups",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-label="Animal" aria-controls="react-aria-1" aria-activedescendant="react-aria-1-option-cat"><div data-react-aria-top-layer><div role="presentation"><div role="listbox" id="react-aria-1"><div role="option" id="react-aria-1-option-cat">Cat</div></div></div></div>',
    name: "react aria combobox with a top-layer listbox",
    why: "combobox exception",
  },
  {
    expect: { "#q": "none" },
    html: '<div role="combobox" aria-expanded="true" aria-owns="lb"><input id="q" aria-autocomplete="list" aria-controls="lb" aria-activedescendant="lb-option-0" aria-label="Country"></div><ul id="lb" role="listbox"><li role="option" id="lb-option-0">Ukraine</li></ul>',
    name: "mui v4 autocomplete: input in an owning wrapper",
    why: "input is a textbox with aria-controls",
  },
  {
    expect: { "#a": "review" },
    html: '<input id="a" role="combobox" aria-expanded="false" aria-label="Fruit" aria-controls="lb" aria-activedescendant="stale">',
    name: "closed combobox with a stale id",
    why: "the listbox is unmounted; missing ids are review",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="grid" tabindex="0" aria-label="Rows" aria-rowcount="1000" aria-activedescendant="r5"><div role="row" id="r5" aria-rowindex="5"><div role="gridcell">x</div></div></div>',
    name: "virtualised grid with the active row rendered",
    why: "owned descendant",
  },
  {
    expect: { "#h >>> #a": "none" },
    html: '<div id="h"><template shadowrootmode="open"><div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="o"><div role="option" id="o">a</div></div></template></div><div role="option" id="o">outside</div>',
    name: "shadow listbox with its own option, same id outside",
    why: "ids resolve in the element's own tree",
  },
  {
    expect: { "#h >>> #a": "review" },
    html: '<div id="h"><template shadowrootmode="open"><div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="o"></div></template></div><div role="option" id="o">outside</div>',
    name: "shadow listbox pointing at a document id",
    why: "ids do not cross trees, so the target is missing",
  },
  {
    expect: { "#a": "safe" },
    html: '<div id="a" role="listbox" tabindex="0" aria-label="Fruit" aria-activedescendant="o"></div><div role="option" id="o">one</div><div role="option" id="o">two</div>',
    name: "duplicate target ids",
    why: "the target is ambiguous",
  },
];

const KEY_CASES: readonly (readonly [string, Outcome, string])[] = [
  ["Control+S", "none", "exact modifier name"],
  ["Ctrl+S", "certain", "ARIA 1.2 MUST: modifiers as UI Events key values"],
  ["Cmd+K", "certain", "Meta is the UI Events value"],
  ["Option+Shift+K", "certain", "Alt is the UI Events value"],
  ["Alt", "certain", 'ARIA 1.2: "Alt" is not valid'],
  ["Shift+Control", "certain", "no non-modifier key"],
  ["S+Shift", "certain", "ARIA 1.2 MUST: modifiers come first"],
  ["T+Shift+Alt", "certain", "spec example of an invalid shortcut"],
  ["Control+A+B", "certain", "exactly one non-modifier key"],
  ["Control+", "certain", "empty key"],
  ["Control++", "certain", 'plus is written "Plus"'],
  ["Control+Plus", "none", "spec spelling for plus"],
  ["Shift+%", "review", "shifted character; some layouts type it directly"],
  ["%", "none", "a printable character; valid on some layouts"],
  ["$", "none", "spec lists $ as a valid key"],
  ["Meta+K Control+K", "none", "two valid shortcuts"],
  [
    "control+k",
    "review",
    "UI Events values are case-sensitive, AT likely copes",
  ],
  ["Control+enter", "review", "named key in the wrong case"],
  ["Control+Esc", "review", "Escape is the UI Events value"],
  ["A", "none", "spec example"],
  ["a", "none", "letters are case-insensitive"],
  ["Shift+Space", "none", "spec example"],
  ["Control+Alt+.", "none", "spec example"],
  ["Control+Shift+&#39;", "none", "spec example"],
  ["Alt+Shift+P Control+F", "none", "spec example"],
  ["Meta+C Meta+Shift+C", "none", "spec example"],
  ["  Control+S   Meta+S ", "none", "extra whitespace only separates"],
  ["Control+F12", "none", "function key"],
  ["Control+ArrowRight", "none", "named key"],
  ["AltGraph+E", "none", "AltGraph is a UI Events modifier"],
  ["Mod+B", "review", "Mod is not a key value"],
  ["Super+L", "none", "Super is a legacy UI Events modifier"],
  ["Shift+CapsLock", "review", "CapsLock may act as a modifier"],
  ["", "none", "empty attribute"],
];

const KEYSHORTCUTS: readonly EdgeCase[] = [
  ...KEY_CASES.map(([value, outcome, why]) => ({
    expect: { "#a": outcome },
    html: `<button id="a" aria-keyshortcuts="${value}">Save</button>`,
    name: `aria-keyshortcuts="${value}"`,
    why,
  })),
  {
    expect: { "#a": "none" },
    html: '<button id="a" type="button" aria-keyshortcuts="Meta+K" class="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm">Search<kbd class="ml-auto">⌘K</kbd></button>',
    name: "shadcn command trigger with a kbd hint",
    why: "the visible ⌘ is text, the attribute uses Meta",
  },
  {
    expect: { "#a": "none" },
    html: '<a id="a" href="/search" aria-keyshortcuts="s /">Search</a>',
    name: "github-style single-key shortcuts",
    why: "printable characters",
  },
  {
    expect: { "#h >>> #a": "certain" },
    html: '<div id="h"><template shadowrootmode="open"><button id="a" aria-keyshortcuts="Ctrl+S">Save</button></template></div>',
    name: "inside a shadow root",
    why: "reads only the element's own attribute",
  },
];

const LAYOUT_TABLE: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<table id="a" role="presentation"><tr><th>Name</th><th>Price</th></tr><tr><td>Tea</td><td>3</td></tr></table>',
    name: "presentational table with header cells",
    why: "WCAG F92: role presentation hides header semantics that carry meaning",
  },
  {
    expect: { "#a": "review" },
    html: '<table id="a" role="none"><caption>Prices</caption><tr><td>Tea</td><td>3</td></tr></table>',
    name: "role none table with a caption",
    why: "WCAG F92: the caption names data that is now hidden",
  },
  {
    expect: { "#a": "none" },
    html: '<table id="a" role="presentation" aria-label="Prices"><tr><th>Name</th></tr><tr><td>Tea</td></tr></table>',
    name: "role canceled by a global aria attribute",
    why: "ARIA 1.2 presentational role conflict resolution: aria-label brings the table role back",
  },
  {
    expect: { "#a": "none" },
    html: '<table id="a" role="presentation" tabindex="0"><tr><th>Name</th></tr><tr><td>Tea</td></tr></table>',
    name: "role canceled by focusability",
    why: "ARIA 1.2 conflict resolution: focusable elements keep their implicit role",
  },
  {
    expect: { "#a": "none" },
    html: '<table id="a" role="presentation"><tr><td><img src="logo.png" alt="Shop"></td><td>Welcome</td></tr></table>',
    name: "email layout table with td only",
    why: "a layout table without header cells or caption is the correct use of role presentation",
  },
  {
    expect: { "#a": "none" },
    html: '<table id="a" role="presentation"><caption> </caption><tr><th></th><td>x</td></tr></table>',
    name: "empty th and caption",
    why: "empty header and caption carry no meaning to lose",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<table id="a" role="presentation"><tr><td><table id="b"><tr><th>Name</th></tr><tr><td>Tea</td></tr></table></td></tr></table>',
    name: "data table nested in a layout table",
    why: "the header cells belong to the inner data table, which keeps its role",
  },
  {
    expect: { "#a": "none" },
    html: '<table id="a"><thead><tr><th>Invoice</th><th>Status</th></tr></thead><tbody><tr><td>INV001</td><td>Paid</td></tr></tbody><caption>Recent invoices</caption></table>',
    name: "shadcn table",
    why: "an ordinary data table has no presentational role",
  },
  {
    expect: { "#a": "none" },
    html: '<div aria-hidden="true"><table id="a" role="presentation"><tr><th>Mon</th></tr></table></div>',
    name: "hidden calendar header",
    why: "aria-hidden content is out of the accessibility tree",
  },
];

const SERVER_IMAGE_MAP: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: `<a href="/map">${img('ismap alt="Campus map"')}</a>`,
    name: "ismap inside a link",
    why: "server-side image map: only the mouse can pick a region, WCAG 2.1.1",
  },
  {
    expect: { "#a": "review" },
    html: `<a href="/map"><span>${img('ismap alt=""')}</span></a>`,
    name: "ismap nested deeper in a link",
    why: "the link still sends click coordinates",
  },
  {
    expect: { "#a": "none" },
    html: img('ismap alt="Campus map"'),
    name: "ismap outside a link",
    why: "HTML: ismap does nothing without an a[href] ancestor",
  },
  {
    expect: { "#a": "none" },
    html: `<a>${img('ismap alt="Campus map"')}</a>`,
    name: "ismap inside a placeholder link",
    why: "an a without href is not a link and sends nothing",
  },
  {
    expect: { "#a": "none" },
    html: `<a href="/home">${img('alt="Home"')}</a>`,
    name: "linked logo",
    why: "an ordinary image link has no image map",
  },
  {
    expect: { "#a": "none" },
    html: `<map name="m"><area href="/a" alt="A" coords="0,0,10,10"></map>${img('usemap="#m" alt="Floor plan"')}`,
    name: "client-side image map",
    why: "area links are focusable, so the keyboard reaches each region",
  },
];

const EMPTY_CAPTION: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<table><caption id="a"></caption><tr><th>Name</th></tr><tr><td>Tea</td></tr></table>',
    name: "empty caption",
    why: "the table caption announces nothing, WCAG 1.3.1 (IBM table_caption_empty)",
  },
  {
    expect: { "#a": "review" },
    html: '<table><caption id="a">  <span> </span></caption><tr><td>Tea</td></tr></table>',
    name: "whitespace caption",
    why: "whitespace gives no caption text",
  },
  {
    expect: { "#a": "none" },
    html: '<table><caption id="a">Monthly prices</caption><tr><td>Tea</td></tr></table>',
    name: "caption with text",
    why: "the caption describes the table",
  },
  {
    expect: { "#a": "none" },
    html: `<table><caption id="a"><img src="${GIF}" alt="Prices" width="20" height="20"></caption><tr><td>Tea</td></tr></table>`,
    name: "caption with an image",
    why: "the image alt gives the caption text",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::before{content:"Prices"}</style><table><caption id="a"></caption><tr><td>Tea</td></tr></table>',
    name: "caption text from ::before",
    why: "generated content is the caption text",
  },
  {
    expect: { "#a": "none" },
    html: '<table><caption id="a" hidden></caption><tr><td>Tea</td></tr></table>',
    name: "hidden empty caption",
    why: "not rendered, not announced",
  },
  {
    expect: { "#a": "none" },
    html: '<table role="presentation"><caption id="a"></caption><tr><td>Tea</td></tr></table>',
    name: "empty caption in a layout table",
    why: "the table has no table semantics, nothing is announced",
  },
  {
    expect: { "#a": "none" },
    html: '<table aria-busy="true"><caption id="a"></caption><tr><td>Tea</td></tr></table>',
    name: "caption while the table loads",
    why: "skeleton under aria-busy, filled later",
  },
  {
    expect: { "#a": "none" },
    html: '<table><caption id="a"><x-caption-text></x-caption-text></caption><tr><td>Tea</td></tr></table>',
    name: "caption with an unknown custom element",
    why: "content may render later or from a shadow root",
  },
  {
    expect: { "#a": "none" },
    html: '<table class="w-full caption-bottom text-sm"><caption id="a" class="mt-4 text-sm text-muted-foreground">A list of your recent invoices.</caption><thead><tr><th>Invoice</th></tr></thead><tbody><tr><td>INV001</td></tr></tbody></table>',
    name: "shadcn table caption",
    why: "a filled caption from a design system",
  },
];

const radios = (name: string, extra = ""): string =>
  `<label><input id="r1" type="radio" name="${name}" value="a" ${extra}> Small</label><label><input id="r2" type="radio" name="${name}" value="b" ${extra}> Large</label>`;

const FORM_GROUP: readonly EdgeCase[] = [
  {
    expect: { "#r1": "review", "#r2": "none" },
    html: `<p>Size</p>${radios("size")}`,
    name: "radios sharing a name with no group",
    why: "WCAG H71: related radio buttons need a named group, one finding on the first",
  },
  {
    expect: { "#c1": "review", "#c2": "none" },
    html: '<label><input id="c1" type="checkbox" name="topics" value="a"> News</label><label><input id="c2" type="checkbox" name="topics" value="b"> Offers</label>',
    name: "checkboxes sharing a name with no group",
    why: "WCAG H71: a set of checkboxes answering one question needs a group",
  },
  {
    expect: { "#f": "review", "#r1": "none" },
    html: `<fieldset id="f">${radios("size")}</fieldset>`,
    name: "fieldset without a legend",
    why: "WCAG H71: the fieldset groups the options but gives them no name",
  },
  {
    expect: { "#f": "review" },
    html: '<fieldset id="f"><legend>Plan</legend><legend>Billing</legend><input aria-label="x"></fieldset>',
    name: "fieldset with two legends",
    why: "HTML allows one legend, the second is not the group name",
  },
  {
    expect: { "#f": "none", "#r1": "none" },
    html: `<fieldset id="f"><legend>Size</legend>${radios("size")}</fieldset>`,
    name: "fieldset with a legend",
    why: "WCAG H71 sufficient technique",
  },
  {
    expect: { "#f": "none", "#r1": "none" },
    html: `<fieldset id="f" aria-label="Size">${radios("size")}</fieldset>`,
    name: "fieldset named by aria-label",
    why: "the group has a name",
  },
  {
    expect: { "#g": "none", "#r1": "none" },
    html: `<span id="q">Size</span><div id="g" role="radiogroup" aria-labelledby="q">${radios("size")}</div>`,
    name: "named radiogroup",
    why: "ARIA grouping with a name is the alternative to fieldset",
  },
  {
    expect: { "#g": "none", "#r1": "none" },
    html: `<div id="g" role="radiogroup" class="chakra-radio-group"><div class="chakra-stack">${radios("radio-:r1:", 'class="chakra-radio__input" style="border:0;clip:rect(0,0,0,0);height:1px;width:1px;margin:-1px;padding:0;overflow:hidden;white-space:nowrap;position:absolute"')}</div></div>`,
    name: "chakra radio group without a label",
    why: "the radios are grouped; naming the radiogroup itself is the name rule's job",
  },
  {
    expect: { "#r1": "none" },
    html: '<input id="r1" type="radio" name="only" aria-label="Agree">',
    name: "a single radio",
    why: "no group of options",
  },
  {
    expect: { "#r1": "none" },
    html: '<label><input id="r1" type="radio" name="a"> Yes</label><label><input type="radio" name="b"> No</label>',
    name: "radios with different names",
    why: "different names are different groups of one",
  },
  {
    expect: { "#r1": "none" },
    html: '<form><label><input id="r1" type="radio" name="size"> Small</label></form><form><label><input type="radio" name="size"> Large</label></form>',
    name: "same name in two forms",
    why: "radio groups are scoped by form owner",
  },
  {
    expect: { "#r1": "none" },
    html: '<label><input id="r1" type="checkbox" name="remember"> Remember me</label><input type="hidden" name="remember" value="0">',
    name: "rails checkbox with a hidden twin",
    why: "a hidden input is not an option",
  },
  {
    expect: { "#c1": "none", "#c2": "none" },
    html: '<label><input id="c1" type="checkbox" name="completed" aria-label="Complete Book the flights"></label><label><input id="c2" type="checkbox" name="completed" aria-label="Complete Pack"></label>',
    name: "task list checkboxes with one name and no value",
    why: "without a value every box submits the same, so they cannot be the options of one question",
  },
  {
    expect: { "#r1": "none" },
    html: `<div hidden>${radios("size")}</div>`,
    name: "hidden radios",
    why: "not rendered",
  },
  {
    expect: { "#r1": "none" },
    html: '<table><tr><th>Mon</th><th>Tue</th></tr><tr><td><input id="r1" type="radio" name="day" aria-label="Mon"></td><td><input type="radio" name="day" aria-label="Tue"></td></tr></table>',
    name: "radios in table cells",
    why: "the row and column headers name each option",
  },
  {
    expect: { "#r1": "none" },
    html: '<div role="grid" aria-label="Files"><div role="row"><div role="gridcell"><input id="r1" type="checkbox" name="sel" aria-label="a.txt"></div></div><div role="row"><div role="gridcell"><input type="checkbox" name="sel" aria-label="b.txt"></div></div></div>',
    name: "row selection checkboxes in a grid",
    why: "selection boxes belong to their rows, not to one question",
  },
  {
    expect: { "#f": "none" },
    html: '<div style="position:relative"><input aria-label="Name"><fieldset id="f" aria-hidden="true" style="position:absolute;inset:0;margin:0"><legend style="visibility:hidden;max-width:0.01px"><span>Name</span></legend></fieldset></div>',
    name: "mui notched outline",
    why: "decorative aria-hidden fieldset",
  },
  {
    expect: { "#f": "none" },
    html: '<fieldset id="f" aria-hidden="true"><legend>A</legend><legend>B</legend></fieldset>',
    name: "hidden fieldset with two legends",
    why: "aria-hidden fieldsets are decoration",
  },
  {
    expect: { "#f": "none", "#r1": "none" },
    html: `<fieldset id="f" class="MuiFormControl-root"><legend class="MuiFormLabel-root">Gender</legend><div class="MuiFormGroup-root" role="radiogroup">${radios("gender")}</div></fieldset>`,
    name: "mui form control as fieldset",
    why: "FormControl component=fieldset with FormLabel component=legend",
  },
  {
    expect: { "#f": "none" },
    html: '<fieldset id="f"><input aria-label="Email" type="email"><button>Send</button></fieldset>',
    name: "fieldset without legend and without options",
    why: "fieldset used to disable a block of fields groups no options",
  },
  {
    expect: { "#r1": "none" },
    html: `<div role="radiogroup" aria-required="false" dir="ltr" tabindex="0"><button type="button" role="radio" aria-checked="true" value="default" id="x1">Default</button><input id="r1" type="radio" aria-hidden="true" tabindex="-1" name="density" value="default" style="transform:translateX(-100%);position:absolute;pointer-events:none;opacity:0;margin:0"><button type="button" role="radio" aria-checked="false" value="compact" id="x2">Compact</button><input type="radio" aria-hidden="true" tabindex="-1" name="density" value="compact" style="transform:translateX(-100%);position:absolute;pointer-events:none;opacity:0;margin:0"></div>`,
    name: "radix radio group bubble inputs",
    why: "aria-hidden native inputs mirror the buttons for form submission",
  },
];

const LABEL_FOR: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<label id="a" for="r">Plan</label><div id="r" role="radiogroup"><button type="button" role="radio" aria-checked="true">Free</button></div>',
    name: "label pointing at a radiogroup div",
    why: "HTML: for must name a labelable element; the radiogroup stays unnamed (shadcn FormLabel + RadioGroup)",
  },
  {
    expect: { "#a": "review" },
    html: '<label id="a" for="w">Email</label><div id="w"><input type="email"></div>',
    name: "label pointing at a wrapper div",
    why: "the input inside the wrapper is not labeled",
  },
  {
    expect: { "#a": "review" },
    html: '<label id="a" for="h">Token</label><input type="hidden" id="h" value="x">',
    name: "label pointing at a hidden input",
    why: "HTML: hidden inputs are not labelable",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for="h">Birthday</label><div role="group" aria-labelledby="a"><span role="spinbutton" tabindex="0" aria-label="Month">mm</span></div><input type="hidden" id="h">',
    name: "label pointing at a hidden input that names a group",
    why: "the group takes its name from the label (Chakra UI and Ark UI date input)",
  },
  {
    expect: { "#a": "review" },
    html: '<label id="a" for="h">Birthday</label><div role="group" aria-labelledby="a" hidden><input></div><input type="hidden" id="h">',
    name: "label that names a group nobody sees",
    why: "the visible field stays without a name",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for="x">Name</label><input id="x">',
    name: "label pointing at an input",
    why: "the ordinary pattern",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for="nope">Name</label><input aria-label="Name">',
    name: "label pointing at a missing id",
    why: "a missing target is out of scope for this rule",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for="m">Disk</label><meter id="m" value="0.5"></meter><label for="o">Total</label><output id="o">3</output><label for="p">Upload</label><progress id="p" value="1" max="2"></progress>',
    name: "label pointing at meter, output and progress",
    why: "HTML lists them as labelable",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for="c">Rating</label><x-not-yet-defined id="c"></x-not-yet-defined>',
    name: "label pointing at an undefined custom element",
    why: "it may become a form-associated custom element once defined",
  },
  {
    expect: { "#a": "review" },
    html: '<label id="a" for="f">Name</label><form id="f"><input name="localName" aria-label="Name"></form>',
    name: "label pointing at a form whose field shadows localName",
    why: "a form is not labelable; its field named localName must not break the check",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for="t">Notes</label><div id="t" role="textbox" contenteditable="true" aria-labelledby="a"></div>',
    name: "editor named by aria-labelledby",
    why: "the target already takes the label's text as its name",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for="radix-:r3:">Fruit</label><button type="button" role="combobox" id="radix-:r3:" aria-expanded="false">Apple</button>',
    name: "radix select trigger",
    why: "the trigger is a button, which is labelable",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for=":r1:-form-item">Username</label><input id=":r1:-form-item" aria-describedby=":r1:-form-item-description" aria-invalid="false" name="username">',
    name: "shadcn form input",
    why: "FormLabel points at the input through FormControl",
  },
  {
    expect: { "#a": "none" },
    html: '<label id="a" for="terms">Accept terms</label><button type="button" role="checkbox" aria-checked="false" id="terms"></button>',
    name: "radix checkbox",
    why: "the checkbox is a button, which is labelable",
  },

  {
    expect: { "#a": "none" },
    html: '<label id="a" for="f">Amount</label><form-field id="f"></form-field>',
    name: "label pointing at a form-associated custom element",
    why: "HTML: form-associated custom elements are labelable",
  },
  {
    expect: { "#a": "review" },
    html: '<label id="a" for="b">Amount</label><plain-box id="b"></plain-box>',
    name: "label pointing at a plain custom element",
    why: "a defined custom element that is not form-associated is not labelable",
  },
];

const EMPTY_ROLEDESCRIPTION: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="group" aria-roledescription="">Slide 1</div>',
    name: "empty value on a group",
    why: "ARIA 1.2 aria-roledescription: authors SHOULD NOT leave the value empty",
  },
  {
    expect: { "#a": "review" },
    html: '<button id="a" aria-roledescription="   ">Save</button>',
    name: "whitespace value on a button",
    why: "whitespace is empty after trimming; the SHOULD applies to implicit roles too",
  },
  {
    expect: { "#a": "none" },
    html: '<section id="a" role="region" aria-label="Featured" aria-roledescription="carousel"><div role="group" aria-roledescription="slide" aria-label="1 of 3">One</div></section>',
    name: "shadcn carousel",
    why: "filled values on elements with roles",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" aria-roledescription="">Text</div>',
    name: "empty value on a generic div",
    why: "generic elements are aria-prohibited's case, and an empty value there changes nothing",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" aria-roledescription="sortable" aria-describedby="dnd-desc">Item</button>',
    name: "dnd-kit sortable handle",
    why: "a filled value on a button",
  },
  {
    expect: { "#a": "none" },
    html: '<div aria-hidden="true"><div id="a" role="group" aria-roledescription="">x</div></div>',
    name: "hidden empty value",
    why: "out of the accessibility tree",
  },
];

const VIEWPORT_FONT: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<style>#a{font-size:3vw}</style><p id="a">Welcome</p>',
    name: "font size in vw",
    why: "WCAG F94: viewport units alone don't grow with browser zoom",
  },
  {
    expect: { "#a": "review" },
    html: '<style>#a{font-size:5vmin}</style><h1 id="a">Big news</h1>',
    name: "font size in vmin",
    why: "WCAG F94: vmin is a viewport unit",
  },
  {
    expect: { "#a": "review" },
    html: '<p id="a" style="font-size:2vw">Inline</p>',
    name: "inline style in vw",
    why: "WCAG F94, declared in the style attribute",
  },
  {
    expect: { "#a": "review" },
    html: '<style>#a{font-size:calc(2vw + 1vh)}</style><p id="a">Mixed viewport units</p>',
    name: "calc of viewport units only",
    why: "no rem, em or px term, so zoom still can't enlarge it",
  },
  {
    expect: { "#a": "review" },
    html: '<style>.text-\\[4vw\\]{font-size:4vw}</style><h1 id="a" class="text-[4vw]">Hero</h1>',
    name: "tailwind arbitrary vw class",
    why: "the same failure written as a utility class",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a{font-size:clamp(1rem,2vw,2rem)}</style><p id="a">Fluid</p>',
    name: "clamp with rem bounds",
    why: "rem floor and ceiling follow zoom",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a{font-size:calc(1rem + 1vw)}</style><p id="a">Fluid</p>',
    name: "calc with a rem term",
    why: "the rem part grows with zoom",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="container-type:inline-size;width:300px"><p id="a" style="font-size:4cqw">Card</p></div>',
    name: "container query units",
    why: "cqw is relative to the container, not the viewport",
  },
  {
    expect: { "#a": "none" },
    html: '<style>p.x{font-size:3vw} #a{font-size:17px}</style><p id="a" class="x">Overridden</p>',
    name: "vw rule that loses the cascade",
    why: "the winning declaration is in px",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a{font-size:5vw}@media (min-width:1px){#a{font-size:2rem}}</style><p id="a">Fixed by a media query</p>',
    name: "vw overridden by a media query",
    why: "the declaration that applies now is in rem",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a{--size:3vw;font-size:var(--size)}</style><p id="a">Token</p>',
    name: "custom property",
    why: "the declared value is var(), which can't be resolved safely, so nothing is said",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" style="font-size:3vw"></div>',
    name: "vw on an element without text",
    why: "no text to enlarge",
  },
  {
    expect: { "#a": "none" },
    html: '<svg width="200" height="50" viewBox="0 0 200 50"><text id="a" x="0" y="20" style="font-size:3vw">Chart</text></svg>',
    name: "svg text",
    why: "svg text scales with the drawing",
  },
  {
    expect: { "#a": "none" },
    html: '<style>#a::before{font-size:3vw;content:"x"}</style><p id="a">Pseudo</p>',
    name: "vw on a pseudo-element",
    why: "only the generated glyph is affected; the element's own text is not",
  },
  {
    expect: { "#a": "none" },
    html: '<h1 id="a" class="scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl" style="font-size:2.25rem">Taxing Laughter</h1>',
    name: "shadcn typography heading",
    why: "rem sizes",
  },
];

const ROLE_ALLOWED: readonly EdgeCase[] = [
  {
    expect: {
      "#a": "none",
      "#b": "review",
      "#c": "none",
      "#d": "review",
      "#e": "none",
      "#f": "review",
    },
    html: '<table role="grid"><tr hidden><td id="a" role="cell">x</td></tr><tr><td id="b" role="cell"><table role="grid"><tr><td id="f" role="cell">x</td></tr></table></td><td id="c" role="cell">x</td><td id="d" role="rowheader">x</td></tr><tr><td id="e" role="rowheader">x</td></tr></table>',
    name: "the same cell role through a grid (react-aria.adobe.com)",
    why: "one question per role and table is enough, on the first cell people see",
  },
  {
    expect: { "#a": "review", "#b": "none", "#c": "certain", "#d": "certain" },
    html: '<ul><li id="a" role="menuitem">x</li><li id="b" role="menuitem">x</li></ul><dl><dt id="c" role="button">x</dt><dt id="d" role="button">x</dt></dl>',
    name: "the same role through a list",
    why: "one question per list, but every sure failure is reported",
  },
  {
    expect: { "#a": "certain" },
    html: '<button id="a" role="heading" aria-level="2">x</button>',
    name: "button as heading",
    why: "ARIA in HTML 6.1 MUST NOT; button allows no heading role in the 2021 or 2026 table",
  },
  {
    expect: { "#a": "none" },
    html: '<a id="a" href="/x" role="tab">x</a>',
    name: "link as tab",
    why: "ARIA in HTML 4: a[href] allows tab in both versions",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="password" role="textbox" aria-label="p">',
    name: "password as textbox",
    why: "ARIA in HTML 4: input type=password takes no role in either version",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" type="checkbox" role="switch" aria-label="wifi">',
    name: "checkbox as switch",
    why: "ARIA in HTML 4: switch allowed on input type=checkbox",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="checkbox" role="button" aria-label="bold">',
    name: "checkbox as button without aria-pressed",
    why: "ARIA in HTML 4: button only with aria-pressed",
  },
  {
    expect: { "#a": "none" },
    html: '<input id="a" type="checkbox" role="button" aria-pressed="false" aria-label="bold">',
    name: "checkbox as toggle button",
    why: "ARIA in HTML 4: button allowed with aria-pressed",
  },
  {
    expect: { "#a": "review", "#b": "certain", "#c": "none", "#d": "none" },
    html: '<figure id="a" role="group" aria-label="x"><img alt="" src="data:,"><figcaption>Sales</figcaption></figure><figure id="b" role="button" tabindex="0"><span>x</span><figcaption>Sales</figcaption></figure><figure id="c" role="figure" aria-label="x"><figcaption>Sales</figcaption></figure><figure id="d" role="group" aria-label="x"><span>x</span></figure>',
    name: "figure with a caption",
    why: "ARIA in HTML: a figure with a figcaption takes figure or doc-example, and RGAA asks for group",
  },
  {
    expect: { "#a": "none" },
    html: '<figure id="a" role="region" aria-label="x"><img alt="" src="data:,"><figcaption>Sales</figcaption><span>x</span></figure>',
    name: "figure with a figcaption between other children",
    why: "ARIA in HTML limits a figure with a valid figcaption, and one in the middle is not valid",
  },
  {
    expect: {
      "#a": "none",
      "#b": "none",
      "#c": "certain",
      "#d": "none",
      "#e": "certain",
    },
    html: '<dl id="a" role="list"><div id="b" role="listitem"><dt>t</dt><dd>d</dd></div></dl><dl><div id="c" role="listitem"><dt>t</dt><dd>d</dd></div><div id="d" role="none"><dt>t</dt><dd>d</dd></div></dl><dl id="e" role="table"><dt>t</dt><dd>d</dd></dl>',
    name: "description list and its groups",
    why: "ARIA in HTML: dl takes group, list, none and presentation, a div in a dl takes none and presentation",
  },
  {
    expect: {
      "#a": "certain",
      "#b": "none",
      "#c": "none",
      "#d": "certain",
      "#e": "none",
    },
    html: '<audio id="a" controls role="button" aria-label="x"></audio><video id="b" controls role="application" aria-label="x"></video><object id="c" type="image/png" role="img" aria-label="x" width="9" height="9">x</object><search id="d" role="navigation" aria-label="x">x</search><search id="e" role="region" aria-label="x">x</search>',
    name: "media, object, search and area",
    why: "ARIA in HTML rows for audio, video, object and search",
  },
  {
    expect: { "#a": "none", "#b": "review" },
    html: '<section id="a" role="doc-chapter" aria-label="x">x</section><section id="b" role="doc-cover">x</section>',
    name: "section with a digital publishing role",
    why: "ARIA in HTML lists the DPub roles a section takes, doc-cover is not one of them",
  },
  {
    expect: {
      "#a": "review",
      "#b": "none",
      "#c": "review",
      "#d": "none",
      "#e": "none",
    },
    html: '<table><thead><tr><th id="a" role="button" tabindex="0">Name</th><th id="b" role="columnheader">Age</th></tr></thead><tbody><tr id="c" role="checkbox" aria-checked="false" tabindex="0"><td>x</td><td role="presentation">1</td></tr><tr id="e" role="checkbox" aria-checked="false" tabindex="0"><td>y</td><td>2</td></tr></tbody></table><table><tr><td id="d" role="button" tabindex="0">x</td></tr></table>',
    name: "ant design sortable header and mui selectable row",
    why: "the role drops the header or row out of the table, but ARIA in HTML names only tables with a role, and one row asks for the whole table",
  },
  {
    expect: { "#a": "review" },
    html: '<input id="a" type="search" role="combobox" aria-expanded="false" aria-label="q">',
    name: "search input as combobox",
    why: "disallowed by ARIA in HTML, allowed by axe and older drafts: specs disagree",
  },
  {
    expect: { "#a": "review" },
    html: '<input id="a" type="tel" role="spinbutton" aria-label="t">',
    name: "tel input as spinbutton",
    why: "axe aria-allowed-role passes it; ARIA in HTML says no role: disagreement",
  },
  {
    expect: { "#a": "none" },
    html: '<ul role="listbox" aria-label="l"><li id="a" role="option" aria-selected="false">x</li></ul>',
    name: "option li in listbox",
    why: "ARIA in HTML 4 (2026): li whose parent is not a list takes any role",
  },
  {
    expect: { "#a": "certain" },
    html: '<h3 id="a" role="button" tabindex="0">Section</h3>',
    name: "heading as accordion button",
    why: "ARIA in HTML 4: h1-h6 allow none, presentation, tab, doc-subtitle only",
  },
  {
    expect: { "#a": "none" },
    html: '<h3 id="a" role="tab" tabindex="0">Section</h3>',
    name: "heading as tab",
    why: "ARIA in HTML 4: tab allowed on h1-h6",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<a id="a" href="/x" role="presentation">x</a><button id="b" role="none" disabled>x</button>',
    name: "presentational roles on controls",
    why: "disallowed by ARIA in HTML, but ARIA 1.2 conflict resolution ignores them on focusable elements and axe passes them on disabled ones",
  },
  {
    expect: { "#a": "none" },
    html: '<a id="a" role="button" tabindex="0">x</a>',
    name: "anchor without href as button",
    why: "ARIA in HTML 4: a without href takes any role",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "none", "#d": "none" },
    html: '<button id="a" role="combobox" aria-expanded="false">x</button><button id="b" role="separator">x</button><button id="c" role="slider" aria-valuenow="1">x</button><button id="d" role="gridcell">x</button>',
    name: "button roles added in 2023",
    why: "ARIA in HTML 4 (2026) allows combobox, separator, slider, gridcell on button",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" role="switch checkbox" aria-checked="false">x</button>',
    name: "fallback list with an allowed first role",
    why: "the browser uses the first valid token, switch, which button allows",
  },
  {
    expect: { "#a": "review" },
    html: '<button id="a" role="cell row">x</button>',
    name: "fallback list with a disallowed first role",
    why: "browsers differ in fallback handling, so not certain",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" role="foo">x</button>',
    name: "invalid role",
    why: "no valid token; the role rule reports it",
  },
  {
    expect: { "#a": "certain" },
    html: '<textarea id="a" role="combobox" aria-expanded="false" aria-label="x"></textarea>',
    name: "textarea as combobox",
    why: "ARIA in HTML 4: textarea takes no role other than textbox",
  },
  {
    expect: { "#a": "none", "#b": "certain" },
    html: '<select id="a" role="menu" aria-label="x"><option>1</option></select><select id="b" multiple role="menu" aria-label="y"><option>1</option></select>',
    name: "select as menu",
    why: "ARIA in HTML 4: menu allowed on a drop-down select only; a list box select takes no other role",
  },
  {
    expect: { "#a": "certain" },
    html: '<fieldset><legend id="a" role="heading" aria-level="2">x</legend></fieldset>',
    name: "legend as heading",
    why: "ARIA in HTML 4: legend takes no role in either version",
  },
  {
    expect: { "#a": "certain", "#b": "review" },
    html: '<dl><dt>t</dt><dd id="a" role="link">d</dd><dd id="b" role="definition">e</dd></dl>',
    name: "dd with a role",
    why: "ARIA in HTML 4: dd takes no role; definition was the 2021 implicit role, so drift",
  },
  {
    expect: { "#a": "certain", "#b": "none" },
    html: '<progress id="a" role="img" value="1" max="2"></progress><meter id="b" role="meter" value="1"></meter>',
    name: "progress and meter roles",
    why: "ARIA in HTML 4: no role other than the implicit one",
  },
  {
    expect: { "#a": "none" },
    html: '<label><input id="a" type="checkbox" role="switch"> Wi-Fi</label>',
    name: "react aria switch",
    why: "ARIA in HTML 4: switch on checkbox (axe issue 3651 was a false positive)",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<ul role="presentation"><li id="a" role="group" aria-label="1 of 2">x</li></ul><ul><li id="b" role="presentation" aria-hidden="true">/</li></ul>',
    name: "splide slide and hidden breadcrumb separator",
    why: "parent is not a list role (axe issue 4910); aria-hidden elements are not exposed",
  },
  {
    expect: { "#a": "review" },
    html: '<ul><li id="a" role="option">x</li></ul>',
    name: "li in a list with another role",
    why: "the li row changed in 2023: 2021 allowed option, 2026 does not",
  },
  {
    expect: { "#a": "review", "#b": "none", "#c": "none" },
    html: `<img id="a" src="${GIF}" alt="" aria-label="Logo" role="presentation" width="20" height="20"><img id="b" src="${GIF}" alt="" role="presentation" width="20" height="20"><img id="c" src="${GIF}" alt="Logo" role="presentation" width="20" height="20">`,
    name: "img roles",
    why: "the img rows changed in 2023 and 2024: review only; alt-text asks about an alt text the role hides",
  },
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<label id="a" for="f" role="presentation">Name</label><input id="f"><label id="b" role="heading" aria-level="2">Loose</label>',
    name: "associated and loose label",
    why: "label row changed in 2025; an unassociated label takes any role",
  },
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<details><summary id="a" role="button">More</summary><summary id="b" role="tab">Second</summary><p>x</p></details>',
    name: "summary roles",
    why: "summary row changed in 2023 and 2025; a second summary takes any role",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "none" },
    html: '<table role="grid" aria-label="g"><tr id="a" role="row"><th id="b" role="columnheader">h</th><td id="c" role="gridcell">c</td></tr></table>',
    name: "react aria table as grid",
    why: "ARIA in HTML 4: row, columnheader, gridcell allowed in a grid table",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<table role="presentation"><tr id="b" role="group"><td id="a" role="button" tabindex="0">c</td></tr></table>',
    name: "cell and row roles in a layout table",
    why: "ARIA in HTML 4: td and tr allow any role when the table is not exposed as a table or grid",
  },
  {
    expect: { "#a": "review" },
    html: '<table role="table" aria-label="t"><tr><td id="a" role="button">c</td></tr></table>',
    name: "cell with another role in a role table",
    why: "td row changed between versions",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><td id="a" role="button">c</td></tr></table>',
    name: "cell role in a plain table",
    why: "ARIA in HTML 4: any role when the table has no explicit table role",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "review" },
    html: '<header id="a" role="banner">x</header><footer id="b" role="contentinfo">y</footer><section id="c" role="list">z</section>',
    name: "sectioning roles",
    why: "banner and contentinfo allowed; section row drifted, so review",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "none" },
    html: '<nav id="a" role="navigation" aria-label="n">x</nav><main id="b" role="main">y</main><ul id="c" role="list"><li>z</li></ul>',
    name: "redundant roles",
    why: "implicit roles are NOT RECOMMENDED, not disallowed",
  },
  {
    expect: { "#a": "certain", "#b": "none" },
    html: '<ul id="a" role="navigation"><li>x</li></ul><ul id="b" role="menu"><li role="menuitem">y</li></ul>',
    name: "list roles",
    why: "ARIA in HTML 4: ul allows menu but not navigation in either version",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" role="heading" aria-level="2" hidden>x</button>',
    name: "hidden button",
    why: "not rendered, no impact",
  },
  {
    expect: { "#a": "none" },
    html: '<x-card id="a" role="heading" aria-level="2">x</x-card>',
    name: "custom element",
    why: "ARIA in HTML 4: autonomous custom elements take any role",
  },
  {
    expect: { "#a": "review" },
    html: '<button id="a" role="doc-chapter">x</button>',
    name: "dpub role on button",
    why: "dpub module roles: review only",
  },
  {
    expect: { "#a": "certain" },
    html: '<input id="a" type="date" role="combobox" aria-expanded="false" aria-label="d">',
    name: "date input as combobox",
    why: "ARIA in HTML 4: date inputs take no role in either version",
  },
];

const CONTAINER_NAME: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain" },
    html: '<div id="a" role="region">x</div>',
    name: "unnamed region",
    why: "WAI-ARIA 1.2 region: authors MUST give each element with role region a brief label",
  },
  {
    expect: { "#a": "none" },
    html: '<section id="a">x</section>',
    name: "plain section",
    why: "an unnamed section is generic, not a region",
  },
  {
    expect: { "#a": "certain" },
    html: '<div id="a" role="form"><input aria-label="q"></div>',
    name: "unnamed form role",
    why: "WAI-ARIA 1.2 form: authors MUST give each element with role form a brief label",
  },
  {
    expect: { "#a": "none" },
    html: '<form id="a"><input aria-label="q"></form>',
    name: "plain form element",
    why: "an unnamed form element has no form role in the tree, no author MUST applies",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "none" },
    html: '<div id="a" role="region" aria-label="Notifications">x</div><h2 id="h">Billing</h2><div id="b" role="region" aria-labelledby="h">y</div><div id="c" role="form" title="Search">z</div>',
    name: "named regions and forms",
    why: "aria-label, aria-labelledby and title all give a name",
  },
  {
    expect: { "#a": "certain" },
    html: '<span id="e"></span><div id="a" role="region" aria-labelledby="e">x</div>',
    name: "region labeled by an empty element",
    why: "the computed name is empty, so the MUST is not met",
  },
  {
    expect: { "#a": "none" },
    html: '<button aria-controls="a" aria-expanded="false">Open</button><div id="a" role="region" hidden></div>',
    name: "hidden accordion panel",
    why: "not rendered, not in the accessibility tree",
  },
  {
    expect: { "#a": "certain" },
    html: '<div id="a" role="region" aria-roledescription="carousel"><div role="group" aria-roledescription="slide">1</div></div>',
    name: "shadcn carousel default",
    why: "shadcn Carousel ships role=region without a label: a real ARIA 1.2 MUST violation",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="region group">x</div>',
    name: "region in a fallback list",
    why: "browsers differ in fallback handling, so not certain",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" role="tree"><div role="treeitem" aria-selected="false">a</div></div>',
    name: "unnamed tree",
    why: "WAI-ARIA 1.2 lists name required for tree, but sets no author MUST",
  },
  {
    expect: { "#a": "none" },
    html: '<input role="combobox" aria-controls="a" aria-expanded="true" aria-label="Pick"><div id="a" role="tree"><div role="treeitem" aria-selected="false">a</div></div>',
    name: "tree popup of a combobox",
    why: "the combobox names the popup",
  },
  {
    expect: { "#a": "none", "#b": "review" },
    html: '<div id="a" role="tabpanel" hidden></div><div id="b" role="tabpanel">Body</div>',
    name: "tab panels",
    why: "hidden panel is not rendered; a visible panel without aria-labelledby is a review",
  },
  {
    expect: { "#a": "none" },
    html: '<div role="tablist"><button role="tab" id="t" aria-selected="true">One</button></div><div id="a" role="tabpanel" aria-labelledby="t">Body</div>',
    name: "radix tab panel",
    why: "aria-labelledby points at the tab",
  },
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<div id="a" role="radiogroup"><button role="radio" aria-checked="true">A</button></div><span id="l">Plan</span><div id="b" role="radiogroup" aria-labelledby="l"><button role="radio" aria-checked="true">B</button></div>',
    name: "radio groups",
    why: "radiogroup name is required by ARIA 1.2 characteristics only, so review",
  },
  {
    expect: { "#a": "review", "#b": "review", "#c": "review" },
    html: '<div id="a" role="grid"><div role="row"><div role="gridcell">x</div></div></div><div id="b" role="treegrid"><div role="row"><div role="gridcell">y</div></div></div><div id="c" role="application">z</div>',
    name: "grid, treegrid, application",
    why: "name required characteristic without an author MUST",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="dialog"></div>',
    name: "dialog stays with the name rule",
    why: "dialog and alertdialog keep their current handling in name",
  },
  {
    expect: { "#a": "none" },
    html: '<div aria-hidden="true"><div id="a" role="region">x</div></div>',
    name: "region under aria-hidden",
    why: "not in the accessibility tree",
  },
];

const TOOLBAR_NAME: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain", "#b": "certain" },
    html: '<div id="a" role="toolbar"><button>B</button></div><div id="b" role="toolbar"><button>I</button></div>',
    name: "two unnamed toolbars",
    why: "WAI-ARIA 1.2 toolbar: authors MUST supply a label on each toolbar when there is more than one",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="toolbar"><button>B</button></div>',
    name: "one unnamed toolbar",
    why: "the MUST applies only with more than one toolbar",
  },
  {
    expect: { "#a": "none", "#b": "certain" },
    html: '<div id="a" role="toolbar" aria-label="Format"><button>B</button></div><div id="b" role="toolbar"><button>I</button></div>',
    name: "one named, one unnamed",
    why: "each toolbar needs a label, the named one passes",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="toolbar"><button>B</button></div><div role="toolbar" hidden><button>I</button></div>',
    name: "second toolbar hidden",
    why: "only rendered toolbars count",
  },
  {
    expect: { "#a": "review", "#b": "certain" },
    html: '<div id="a" role="toolbar group"><button>B</button></div><div id="b" role="toolbar"><button>I</button></div>',
    name: "fallback list on one toolbar",
    why: "browsers differ in fallback handling, so not certain",
  },
  {
    expect: { "#a": "review", "#b": "none", "#c": "review" },
    html: '<div id="a" role="separator" tabindex="0" aria-valuenow="50" style="width:8px;height:40px"></div><div id="b" role="separator" tabindex="0" aria-valuenow="50" aria-label="Sidebar width" style="width:8px;height:40px"></div><div id="c" role="separator" tabindex="0" aria-valuenow="50" style="width:8px;height:40px"></div>',
    name: "splitters of a layout with resizable panes (ui.shadcn.com)",
    why: "WAI-ARIA 1.2 separator: authors SHOULD provide a name for each focusable separator when there is more than one",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div id="a" role="separator" tabindex="0" aria-valuenow="50" style="width:8px;height:40px"></div><div id="b" role="separator"></div><hr>',
    name: "one splitter beside static separators",
    why: "a static separator is no widget, and one splitter needs no name to tell it apart",
  },
];

const DEPRECATED_ROLES: readonly EdgeCase[] = [
  {
    expect: { "#a": "none", "#b": "none", "#c": "none" },
    html: '<ul id="a" role="directory"><li>x</li></ul><ol role="doc-endnotes"><li id="b" role="doc-endnote">y</li></ol><div role="list"><div id="c" role="doc-biblioentry">z</div></div>',
    name: "deprecated roles are valid roles",
    why: "WAI-ARIA 1.2 3.5: deprecated features are allowed in the conformance model, so the role rule stays quiet",
  },
  {
    expect: { "#a": "safe" },
    html: '<div aria-hidden="true"><div id="a" role="buton">x</div></div>',
    name: "invalid role inside aria-hidden",
    why: "ACT 674b10 applies only to elements in the accessibility tree; aria-hidden takes it out",
  },
];

const HIDDEN_REQUIRED: readonly EdgeCase[] = [
  {
    expect: { "#a": "safe" },
    html: '<div aria-hidden="true"><div id="a" role="checkbox" tabindex="-1">x</div></div>',
    name: "checkbox without aria-checked inside aria-hidden",
    why: "ACT 4e8ab6 applies only to elements in the accessibility tree; aria-hidden takes it out",
  },
];

const HIDDEN_FOCUS: readonly EdgeCase[] = [
  {
    expect: { "#a": "certain", "#b": "none" },
    html: '<div aria-hidden="true"><div id="b" tabindex="0" style="display: contents"><a id="a" href="#x">Pricing</a></div></div>',
    name: "whereby.com wrapper without a box around a link",
    why: "no engine moves focus to an element with display: contents, so only the link inside is a tab stop",
  },
  {
    expect: { "#a": "any" },
    html: '<svg aria-hidden="true" width="20" height="20"><a id="a" xlink:href="#x"><circle r="5" cx="10" cy="10"/></a></svg>',
    name: "svg link with xlink:href under aria-hidden",
    why: "an svg a with xlink:href is a focusable link, hidden from assistive tech",
  },
  {
    expect: { "#a": "certain" },
    html: '<div aria-hidden="true"><div id="a" contenteditable="plaintext-only">x</div></div>',
    name: "plaintext-only editing host inside aria-hidden",
    why: "HTML: a plaintext-only editing host is focusable; ACT 6cfa84 fails it under WCAG 4.1.2",
  },
  {
    expect: { "#a": "certain" },
    html: '<div aria-hidden="true"><div id="a" contenteditable="TRUE">x</div></div>',
    name: "uppercase contenteditable inside aria-hidden",
    why: "HTML enumerated attribute keywords are ASCII case-insensitive, so it is an editing host; ACT 6cfa84",
  },
  {
    expect: { "#a": "any" },
    html: '<div aria-hidden="true"><video id="a" controls width="80" height="40"></video></div>',
    name: "video with controls inside aria-hidden",
    why: "media controls take keyboard focus in browsers that show them; ACT 6cfa84 under WCAG 4.1.2",
  },
  {
    expect: { "#a": "safe" },
    html: '<div aria-hidden="true"><iframe id="a" title="x" srcdoc="<p>static</p>" width="100" height="40"></iframe></div>',
    name: "iframe with no focusable content inside aria-hidden",
    why: "browsers differ on whether such a frame is a tab stop, so it goes to review",
  },
];

const DEPRECATED_ATTRS: readonly EdgeCase[] = [
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<div id="a" aria-grabbed="false">x</div><div id="b" aria-dropeffect="move">y</div>',
    name: "deprecated attributes exist",
    why: "aria-grabbed and aria-dropeffect are deprecated, not unknown",
  },
];

const DEPRECATED_ARIA: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<ul id="a" role="directory"><li>x</li></ul>',
    name: "directory role",
    why: "WAI-ARIA 1.2 deprecated directory; ARIA in HTML 4.3: checkers MUST warn, the document still conforms",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" aria-grabbed="false">x</div>',
    name: "aria-grabbed",
    why: "deprecated in ARIA 1.1, allowed in the conformance model: warn only",
  },
  {
    expect: { "#a": "review" },
    html: '<div id="a" aria-dropeffect="move">x</div>',
    name: "aria-dropeffect",
    why: "deprecated in ARIA 1.1, allowed in the conformance model: warn only",
  },
  {
    expect: { "#a": "review" },
    html: '<ol role="doc-endnotes"><li id="a" role="doc-endnote">x</li></ol>',
    name: "doc-endnote",
    why: "DPub-ARIA 1.1 deprecated doc-endnote; ARIA in HTML 4.3 asks checkers to warn",
  },
  {
    expect: { "#a": "review" },
    html: '<div role="list"><div id="a" role="doc-biblioentry">x</div></div>',
    name: "doc-biblioentry",
    why: "deprecated DPub role: warn only",
  },
  {
    expect: { "#a": "none" },
    html: '<button id="a" aria-haspopup="true">x</button>',
    name: "aria-haspopup on button",
    why: "global use of aria-haspopup is deprecated, but button supports it",
  },
  {
    expect: { "#a": "none" },
    html: '<ul id="a" role="list"><li>x</li></ul>',
    name: "list role",
    why: "not deprecated",
  },
  {
    expect: { "#a": "none" },
    html: '<div id="a" role="directory" hidden>x</div>',
    name: "hidden directory",
    why: "not rendered",
  },
];

const SUITES = {
  "ibm-traps": IBM_TRAPS,
  rules: {
    "alt-text": ALT_TEXT,
    "aria-activedescendant": ACTIVE_DESCENDANT,
    "aria-attr": DEPRECATED_ATTRS,
    "aria-conflict": ARIA_CONFLICT,
    "aria-keyshortcuts": KEYSHORTCUTS,
    "aria-owns": ARIA_OWNS,
    "aria-parent": [
      {
        expect: { "#a": "safe" },
        html: '<div role="tablist" aria-busy="TRUE"><span><div id="a" role="tab">x</div></span></div>',
        name: "busy parent in upper case",
        why: "aria-busy is a token, matched ASCII case-insensitively like aria-children does",
      },
    ],
    "aria-range": ARIA_RANGE,
    "aria-required": HIDDEN_REQUIRED,
    "container-name": CONTAINER_NAME,
    "deprecated-aria": DEPRECATED_ARIA,
    "empty-heading": EMPTY_HEADING,
    "hidden-focus": HIDDEN_FOCUS,
    role: DEPRECATED_ROLES,
    "role-allowed": ROLE_ALLOWED,
    "toolbar-name": TOOLBAR_NAME,
  },
  "review-rules": {
    "empty-caption": EMPTY_CAPTION,
    "empty-roledescription": EMPTY_ROLEDESCRIPTION,
    "form-group": FORM_GROUP,
    "label-for": LABEL_FOR,
    "layout-table": LAYOUT_TABLE,
    "server-image-map": SERVER_IMAGE_MAP,
    "viewport-font": VIEWPORT_FONT,
  },
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

export { SUITES };
