import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const RU =
  "Мы делаем удобные инструменты для команд, которые проверяют доступность своих сайтов каждый день";

const EN =
  "We build tools for teams who check the accessibility of their sites every single day";

const JA =
  "私たちは毎日サイトのアクセシビリティを確認するチームのためにツールを作っています";

const navs = (count: number): string => {
  const list = (prefix: string): string =>
    `<ul>${Array.from({ length: count }, (_, i) => `<li><a href="/${prefix}${i}">${prefix} ${i}</a></li>`).join("")}</ul>`;

  return `<div class="top">${list("shop")}</div><div class="side">${list("help")}</div>`;
};

const HEADING_ORDER: readonly EdgeCase[] = [
  {
    expect: { "#a": "review", "#b": "none", "#c": "none" },
    html: '<h1 id="c">Docs</h1><h2 id="b">Install</h2><h4 id="a">Requirements</h4>',
    name: "h2 then h4",
    why: "level 3 is skipped",
  },
  {
    expect: { "#a": "none" },
    html: '<h3 id="a">Card</h3><h4>Body</h4>',
    name: "first heading is h3",
    why: "the first heading of the page starts the sequence",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "none" },
    html: '<h1>Title</h1><h2>A</h2><h3 id="a">A1</h3><h2 id="b">B</h2><h3 id="c">B1</h3>',
    name: "proper outline",
    why: "every step down is one level",
  },
  {
    expect: { "#a": "none" },
    html: '<h1>Title</h1><h2>A</h2><h3>A1</h3><h4>A1a</h4><h2 id="a">B</h2>',
    name: "jump up",
    why: "going back up any number of levels is fine",
  },
  {
    expect: { "#a": "none", "#b": "review" },
    html: '<h1>Page</h1><dialog data-modal><h3 id="a">Confirm</h3><h2>Step</h2><h4 id="b">Detail</h4></dialog>',
    name: "dialog has its own outline",
    why: "a dialog starts a new sequence, but a skip inside it counts",
  },
  {
    expect: { "#a": "none" },
    html: '<h1>Page</h1><div role="dialog" aria-label="Menu"><h4 id="a">Links</h4></div>',
    name: "role dialog first heading",
    why: "first heading of the dialog",
  },
  {
    expect: { "#a": "none" },
    html: '<h1>Title</h1><h3 aria-hidden="true">Ghost</h3><h2 id="a">A</h2>',
    name: "aria-hidden heading ignored",
    why: "not in the accessibility tree",
  },
  {
    expect: { "#a": "none" },
    html: '<h1>Title</h1><h4 hidden>Ghost</h4><h2 id="a">A</h2><h3 id="b" style="display:none">x</h3>',
    name: "hidden headings ignored",
    why: "not rendered",
  },
  {
    expect: { "#a": "review" },
    html: '<h2>Section</h2><div role="heading" aria-level="4" id="a">Sub</div>',
    name: "role heading with aria-level",
    why: "aria-level sets the level",
  },
  {
    expect: { "#a": "none" },
    html: '<h2>Section</h2><h5 aria-level="3" id="a">Sub</h5>',
    name: "aria-level overrides the tag",
    why: "browsers expose aria-level",
  },
  {
    expect: { "#a": "none" },
    html: '<h1>Page</h1><h2>Pricing</h2><div class="rounded-xl border bg-card text-card-foreground shadow"><div class="flex flex-col space-y-1.5 p-6"><h3 id="a" class="font-semibold leading-none tracking-tight">Pro</h3><p class="text-sm text-muted-foreground">For teams</p></div></div>',
    name: "shadcn card",
    why: "a design-system card title one level below the section",
  },
  {
    expect: { "#a": "none" },
    html: '<h1 class="MuiTypography-root MuiTypography-h3">Account</h1><h2 class="MuiTypography-root MuiTypography-h6" id="a">Profile</h2>',
    name: "mui typography variants",
    why: "visual size differs from the level, order is fine",
  },
  {
    expect: { "#host >>> h4": "none" },
    html: '<h2>Outside</h2><div id="host"><template shadowrootmode="open"><h4>Inside</h4></template></div>',
    name: "shadow root",
    why: "the outline is not compared across shadow roots",
  },
];

const BYPASS: readonly EdgeCase[] = [
  {
    expect: { body: "review" },
    html: `${navs(6)}<div><p>${EN}</p></div>`,
    name: "link blocks, no main, no headings",
    why: "nothing lets a keyboard user skip the links",
  },
  {
    expect: { body: "none" },
    html: `${navs(6)}<main><p>${EN}</p></main>`,
    name: "main element",
    why: "landmark navigation reaches the content",
  },
  {
    expect: { body: "none" },
    html: `${navs(6)}<div role="main"><p>${EN}</p></div>`,
    name: "role main",
    why: "landmark navigation reaches the content",
  },
  {
    expect: { body: "none" },
    html: `<a href="#content">Skip to content</a>${navs(6)}<div id="content"><p>${EN}</p></div>`,
    name: "skip link",
    why: "the first link jumps past the blocks",
  },
  {
    expect: { body: "review" },
    html: `<a href="#nowhere">Skip to content</a>${navs(6)}<div><p>${EN}</p></div>`,
    name: "skip link without a target",
    why: "the skip link goes nowhere",
  },
  {
    expect: { body: "none" },
    html: `${navs(6)}<div><h1>Welcome</h1><p>${EN}</p></div>`,
    name: "heading after the links",
    why: "heading navigation reaches the content (H69)",
  },
  {
    expect: { body: "review" },
    html: `<h1>Logo</h1>${navs(6)}<div><p>${EN}</p></div>`,
    name: "heading only before the links",
    why: "heading navigation does not get past the links",
  },
  {
    expect: { body: "none" },
    html: `${navs(2)}<div><p>${EN}</p></div>`,
    name: "few links",
    why: "fewer than ten links",
  },
  {
    expect: { body: "none" },
    html: `<ul>${Array.from({ length: 12 }, (_, i) => `<li><a href="/${i}">item ${i}</a></li>`).join("")}</ul><p>${EN}</p>`,
    name: "one block",
    why: "a single list of links is not a repeated set of blocks",
  },
];

const LINK_PURPOSE: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<nav><ul><li><a id="a" href="#link">Link</a></li></ul></nav><h3 id="link">Link</h3>',
    name: "table of contents entry named like its section",
    why: "the text is the title of the section it jumps to, WCAG technique G91",
  },
  {
    expect: { "#a": "review" },
    html: '<nav><ul><li><a id="a" href="#pricing">More</a></li></ul></nav><h3 id="pricing">Pricing plans</h3>',
    name: "vague text pointing at a differently named section",
    why: "the target is named, but not by the link text",
  },
  {
    expect: { "#a": "review" },
    html: '<article><h3>Pricing</h3><p>Plans for every team</p><a id="a" href="/pricing">Read more</a></article>',
    name: "card read more",
    why: "the heading is not programmatic context for the link",
  },
  {
    expect: { "#a": "review" },
    html: '<div><a id="a" href="/x">Learn more →</a></div>',
    name: "arrow after the phrase",
    why: "symbols do not change the purpose",
  },
  {
    expect: { "#a": "none" },
    html: '<p>To see the plans, <a id="a" href="/pricing">click here</a>.</p>',
    name: "same sentence",
    why: "the sentence gives context",
  },
  {
    expect: { "#a": "none" },
    html: '<ul><li>Team pricing and limits <a id="a" href="/p">more</a></li></ul>',
    name: "same list item",
    why: "the list item gives context",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><td>Quarterly report <a id="a" href="/r">details</a></td></tr></table>',
    name: "same cell",
    why: "the cell gives context",
  },
  {
    expect: { "#a": "none" },
    html: '<h3 id="t">Pricing</h3><div><a id="a" href="/p" aria-describedby="t">Read more</a></div>',
    name: "aria-describedby",
    why: "the description gives context",
  },
  {
    expect: { "#a": "none" },
    html: '<div><a id="a" href="/p">Read more about pricing</a></div>',
    name: "longer name",
    why: "the name says where it goes",
  },
  {
    expect: { "#a": "none" },
    html: '<style>.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}</style><div><a id="a" href="/p">Read more<span class="sr-only"> about pricing</span></a></div>',
    name: "visually hidden extension",
    why: "the name includes the hidden text",
  },
  {
    expect: { "#a": "none" },
    html: '<div><a id="a" href="/p" aria-label="Read more about pricing">Read more</a></div>',
    name: "aria-label",
    why: "the name says where it goes",
  },
  {
    expect: { "#a": "review" },
    html: '<div class="card"><h3>Тарифы</h3><a id="a" href="/p">Подробнее</a></div>',
    name: "russian",
    why: "generic phrase in Russian",
  },
  {
    expect: { "#a": "review" },
    html: '<div class="card"><a id="a" href="/p">Mehr erfahren</a></div>',
    name: "german",
    why: "generic phrase in German",
  },
  {
    expect: { "#a": "none" },
    html: '<div><a id="a" href="/p" hidden>Read more</a></div>',
    name: "hidden link",
    why: "not rendered",
  },
  {
    expect: { "#a": "none" },
    html: '<nav><a id="a" href="/docs" class="text-sm font-medium transition-colors hover:text-primary">Documentation</a></nav>',
    name: "shadcn nav link",
    why: "descriptive name",
  },
  {
    expect: { "#a": "none" },
    html: '<div><a id="a" href="/p" title="Pricing plans">More</a></div>',
    name: "title adds context",
    why: "the title is exposed as the description",
  },
  {
    expect: { "#a": "none" },
    html: '<div><a id="a" href="?p=2" rel="next">More</a></div>',
    name: "rel next pager",
    why: "rel=next marks it as the next page of the list",
  },
];

const SAME_NAME: readonly EdgeCase[] = [
  {
    expect: { "#a": "none", "#b": "review" },
    html: '<main><a id="a" href="/plans/team">Pricing</a> <a id="b" href="/plans/solo">Pricing</a></main>',
    name: "same name different targets",
    why: "the two links sound the same",
  },
  {
    expect: { "#b": "none" },
    html: '<main><a href="/plans/">Pricing</a> <a id="b" href="/plans?utm_source=x#top">Pricing</a></main>',
    name: "same target after normalising",
    why: "trailing slash, query and fragment do not change the page",
  },
  {
    expect: { "#b": "none" },
    html: '<main><a href="/r?to=help&from=header">Help</a> <a id="b" href="/r?to=help&from=footer">Help</a></main>',
    name: "redirect with tracking query",
    why: "only host and path are compared, so trackers and redirectors stay quiet",
  },
  {
    expect: { "#b": "none" },
    html: '<main><a href="/a">2</a> <a id="b" href="/b">2</a></main>',
    name: "page numbers",
    why: "pagination numbers repeat by design",
  },
  {
    expect: { "#b": "none" },
    html: '<nav><a href="/a">Pricing</a></nav><footer><a id="b" href="/b">Pricing</a></footer>',
    name: "different landmarks",
    why: "landmarks tell them apart",
  },
  {
    expect: { "#b": "none" },
    html: '<main><ul><li>Team plan <a href="/a">Pricing</a></li><li>Solo plan <a id="b" href="/b">Pricing</a></li></ul></main>',
    name: "different list items",
    why: "each list item gives context",
  },
  {
    expect: { "#b": "none" },
    html: '<main><span id="d1">team</span><span id="d2">solo</span><a href="/a" aria-describedby="d1">Pricing</a> <a id="b" href="/b" aria-describedby="d2">Pricing</a></main>',
    name: "aria-describedby",
    why: "descriptions tell them apart",
  },
  {
    expect: { "#b": "none" },
    html: '<main><a href="/a">Read more</a> <a id="b" href="/b">Read more</a></main>',
    name: "generic phrase",
    why: "link-purpose reports these",
  },
  {
    expect: { "#b": "none" },
    html: '<main><a href="mailto:a@example.com">Contact</a> <a id="b" href="/contact">Contact</a></main>',
    name: "mailto and page",
    why: "only web targets are compared",
  },
  {
    expect: { "#b": "none" },
    html: '<main><a href="/a" style="display:none">Pricing</a> <a id="b" href="/b">Pricing</a></main>',
    name: "hidden duplicate",
    why: "the mobile copy is not rendered",
  },
];

const TH_SCOPE: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<table><tr><th id="a" scope="column">Name</th></tr><tr><td>Ann</td></tr></table>',
    name: "invalid scope",
    why: "column is not a keyword",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><th id="a" scope="COL">Name</th></tr><tr><td>Ann</td></tr></table>',
    name: "valid scope any case",
    why: "keywords are ASCII case-insensitive",
  },
  {
    expect: { "#a": "review" },
    html: '<table><tr><td id="a" scope="row">Ann</td><td>1</td></tr></table>',
    name: "scope on td",
    why: "obsolete in HTML",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><th id="a" scope="">Name</th></tr><tr><td>Ann</td></tr></table>',
    name: "empty scope",
    why: "same as the default",
  },
  {
    expect: { "#a": "none" },
    html: '<table class="w-full caption-bottom text-sm"><thead class="[&_tr]:border-b"><tr class="border-b transition-colors"><th id="a" class="h-10 px-2 text-left align-middle font-medium" scope="col">Invoice</th></tr></thead><tbody><tr><td class="p-2 align-middle">INV001</td></tr></tbody></table>',
    name: "shadcn table",
    why: "valid scope",
  },
];

const LANG_SCRIPT: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: `<p id="a" lang="en">${RU}</p>`,
    name: "english tag on russian text",
    why: "Cyrillic under lang=en",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" lang="ru">${RU}</p>`,
    name: "russian tag on russian text",
    why: "matches",
  },
  {
    expect: { "#a": "none" },
    html: '<p id="a" lang="en">Привет, мир</p>',
    name: "short text",
    why: "below the letter threshold",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" lang="en">${EN} ${RU}</p>`,
    name: "mixed text",
    why: "below the share threshold",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div id="a" lang="en"><span id="b" lang="ru">${RU}</span> ${EN}</div>`,
    name: "nested lang",
    why: "the inner lang covers its own text",
  },
  {
    expect: { "#a": "review" },
    html: `<p id="a" lang="en-US">${JA}</p>`,
    name: "japanese under en-US",
    why: "Han and kana under lang=en",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" lang="ja">${JA}</p>`,
    name: "japanese under ja",
    why: "matches",
  },
  {
    expect: { "#a": "review" },
    html: `<p id="a" lang="sr-Latn">${RU}</p>`,
    name: "script subtag",
    why: "Latn subtag expects Latin",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" lang="sr">${RU}</p>`,
    name: "serbian either script",
    why: "Serbian is written in both",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" lang="tlh">${RU}</p>`,
    name: "unknown language",
    why: "no expectation",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" lang="en"><pre>${RU}</pre><p>${EN}</p></div>`,
    name: "code is skipped",
    why: "pre and code are not prose",
  },
  {
    expect: { "#a": "none" },
    html: `<nav id="a" lang="en"><a lang="ru" href="/ru">Русский</a> <a lang="uk" href="/uk">Українська</a> <a href="/en">English</a></nav>`,
    name: "language picker",
    why: "each option carries its own lang",
  },
];

const REQUIRED_MARKER: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<label for="a">Email *</label><input id="a" type="email">',
    name: "asterisk only",
    why: "visual marker without required",
  },
  {
    expect: { "#a": "none" },
    html: '<label for="a">Email *</label><input id="a" type="email" required>',
    name: "required",
    why: "marked",
  },
  {
    expect: { "#a": "none" },
    html: '<label for="a">Email*</label><input id="a" aria-required="true">',
    name: "aria-required",
    why: "marked",
  },
  {
    expect: { "#a": "review" },
    html: '<label for="a">Phone (required)</label><input id="a" type="tel">',
    name: "required word",
    why: "visual marker without required",
  },
  {
    expect: { "#a": "review" },
    html: '<label>Name <span class="text-red-500">*</span> <input id="a"></label>',
    name: "wrapping label",
    why: "the label text ends with an asterisk",
  },
  {
    expect: { "#a": "none" },
    html: '<label class="MuiFormLabel-root" for="a">Email<span aria-hidden="true" class="MuiFormLabel-asterisk"> *</span></label><input id="a" required>',
    name: "mui required textfield",
    why: "required is set",
  },
  {
    expect: { "#a": "none" },
    html: '<label for="a">Email</label><input id="a">',
    name: "no marker",
    why: "nothing to compare",
  },
  {
    expect: { "#a": "review" },
    html: '<span id="l">Company*</span><input id="a" aria-labelledby="l">',
    name: "aria-labelledby",
    why: "the label text ends with an asterisk",
  },
  {
    expect: { "#a": "none" },
    html: '<label for="a">Email *</label><input id="a" disabled>',
    name: "disabled",
    why: "cannot be filled in",
  },
  {
    expect: { "#a": "none" },
    html: '<label>Size <select id="a"><option>S *</option><option>M</option></select></label>',
    name: "option text ignored",
    why: "only the label text counts",
  },
  {
    expect: { "#a": "review" },
    html: '<label><input id="a" type="checkbox"> I accept the terms *</label>',
    name: "checkbox",
    why: "the label text ends with an asterisk",
  },
];

const AUTOPLAY_LOOP: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<video id="a" autoplay loop playsinline width="20" height="20"></video>',
    name: "autoplay loop",
    why: "sound would loop with no control",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" autoplay loop muted playsinline width="20" height="20"></video>',
    name: "muted",
    why: "no sound",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" autoplay loop controls width="20" height="20"></video>',
    name: "controls",
    why: "people can pause it",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" autoplay width="20" height="20"></video>',
    name: "no loop",
    why: "ends on its own; autoplay-audio watches playback",
  },
  {
    expect: { "#a": "none" },
    html: '<audio id="a" autoplay loop></audio>',
    name: "audio without controls",
    why: "not rendered, so autoplay-audio watches it while it plays",
  },
  {
    expect: { "#a": "none" },
    html: '<video id="a" autoplay loop width="20" height="20"></video>',
    name: "muted by property",
    setup: (root) => {
      const video = root.querySelector("video");

      if (video) {
        video.muted = true;
      }
    },
    why: "frameworks set muted as a property",
  },
];

describe("phase 2 review rules", () => {
  edgeSuite("review-2", {
    "autoplay-loop": AUTOPLAY_LOOP,
    bypass: BYPASS,
    "heading-order": HEADING_ORDER,
    "lang-script": LANG_SCRIPT,
    "link-purpose": LINK_PURPOSE,
    "required-marker": REQUIRED_MARKER,
    "same-name-links": SAME_NAME,
    "th-scope": TH_SCOPE,
  });
});
