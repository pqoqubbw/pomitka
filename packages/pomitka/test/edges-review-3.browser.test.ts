import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const PIXEL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'/%3E";

const img = (attrs: string): string =>
  `<img src="${PIXEL}" width="20" height="20" ${attrs}>`;

const ALT_QUALITY: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: img('id="a" alt="image"'),
    name: "alt image",
    why: "F30 lists image as a placeholder, not an alternative",
  },
  {
    expect: { "#a": "review", "#b": "review", "#c": "review" },
    html: `${img('id="a" alt="Photo 3"')}${img('id="b" alt="Bild"')}${img('id="c" alt="зображення"')}`,
    name: "numbered and translated placeholders",
    why: "a number or another language does not make it a description",
  },
  {
    expect: { "#a": "review" },
    html: `<a href="/">${img('id="a" alt="logo"')}</a>`,
    name: "logo alone in the home link",
    why: "the link is announced as logo",
  },
  {
    expect: { "#a": "none" },
    html: `<a href="/">${img('id="a" alt="logo"')} Acme</a>`,
    name: "logo next to the brand text",
    why: "the link text names it, the extra word is minor",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `${img('id="a" alt="Acme logo"')}${img('id="b" alt="Photo of the team at the 2026 offsite"')}`,
    name: "real descriptions",
    why: "the alt says what the image shows",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `${img('id="a" alt=""')}${img('id="b" alt=" "')}`,
    name: "decorative",
    why: "empty alt marks decoration",
  },
  {
    expect: { "#a": "none" },
    html: img('id="a" alt="image" aria-label="Sunset over Kyiv"'),
    name: "aria-label wins",
    why: "the name comes from aria-label",
  },
  {
    expect: { "#a": "none" },
    html: img('id="a" alt="image" aria-hidden="true"'),
    name: "aria-hidden",
    why: "not in the accessibility tree",
  },
  {
    expect: { "#a": "none", "#b": "review" },
    html: `<a href="/p/1">${img('id="a" alt="Blue mug"')}${img('id="b" alt="Blue mug"')}</a>`,
    name: "same alt twice in one link",
    why: "the second image repeats the name",
  },
  {
    expect: { "#a": "none", "#b": "review", "#c": "none", "#d": "none" },
    html: `<a href="/p/2">Mug ${img('id="a" alt="star"')}${img('id="b" alt="star"')}${img('id="c" alt="star"')}${img('id="d" alt="star"')}</a>`,
    name: "row of stars",
    why: "one finding per link, on the first repeat",
  },
  {
    expect: { "#a": "none", "#b": "review" },
    html: `<figure>${img('id="a" alt="Chart of sales"')}${img('id="b" alt="chart of sales."')}<figcaption>Sales</figcaption></figure>`,
    name: "same alt twice in one figure",
    why: "case and punctuation do not matter",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<a href="/">${img('id="a" alt="Acme"')}${img('id="b" alt="Acme" style="display:none"')}</a>`,
    name: "light and dark logo",
    why: "only one of the pair is rendered",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<ul><li>${img('id="a" alt="Blue mug"')}</li><li>${img('id="b" alt="Blue mug"')}</li></ul>`,
    name: "same alt in separate items",
    why: "not in one link or figure",
  },
  {
    expect: { "#a": "none" },
    html: `<button type="button" class="inline-flex items-center gap-2 rounded-md">${img('id="a" alt="" class="size-4"')}Upload</button>`,
    name: "shadcn button icon",
    why: "decorative icon with a label",
  },
  {
    expect: { "#a": "none" },
    html: `<span class="relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full">${img('id="a" class="aspect-square h-full w-full" alt="@shadcn"')}</span>`,
    name: "shadcn avatar",
    why: "the alt names the person",
  },
];

const titled =
  (text: string): ((root: HTMLElement) => void) =>
  () => {
    document.title = text;
  };

const titleCase = (
  text: string,
  outcome: "review" | "none",
  why: string
): EdgeCase => ({
  expect: { html: outcome },
  html: "<main><h1>Billing</h1></main>",
  name: `title "${text}"`,
  setup: titled(text),
  why,
});

const GENERIC_TITLE: readonly EdgeCase[] = [
  titleCase("React App", "review", "create-react-app default"),
  titleCase("Vite + React + TS", "review", "vite template default"),
  titleCase("vite app", "review", "vite template default, any case"),
  titleCase("Create Next App", "review", "next template default"),
  titleCase("Untitled Document", "review", "F25 authoring tool default"),
  titleCase("Document", "review", "editor snippet default"),
  titleCase("Home", "none", "names the page; F25 does not list it"),
  titleCase("React App | Acme", "none", "names the site too"),
  titleCase(
    "Vite + React: build tools compared",
    "none",
    "an article about vite"
  ),
  titleCase("Billing | Acme", "none", "a real title"),
];

const AUTOCOMPLETE_MISSING: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<label>Email <input id="a" type="email"></label>',
    name: "email field",
    why: "type email asks for an email address",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<label>First name <input id="a"></label><label>Phone <input id="b" type="text"></label>',
    name: "first name and phone by label",
    why: "the labels name the person's own data",
  },
  {
    expect: { "#a": "review" },
    html: '<label>Прізвище <input id="a"></label>',
    name: "ukrainian label",
    why: "family name",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<label>Email <input id="a" type="email" autocomplete="email"></label><label>Phone <input id="b" type="tel" autocomplete="off"></label>',
    name: "autocomplete present",
    why: "an explicit value, even off, is the author's decision",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "none" },
    html: '<label>Friend\'s email <input id="a" type="email"></label><label>Invite teammates <input id="b" type="email"></label><label>Recipient phone <input id="c" type="tel"></label>',
    name: "someone else's data",
    why: "1.3.5 is scoped to information about the user",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<label>Project name <input id="a"></label><label>Company name <input id="b"></label>',
    name: "names of things",
    why: "not the person's name",
  },
  {
    expect: { "#a": "none" },
    html: '<label>Name <input id="a"></label>',
    name: "name alone",
    why: "could be the name of anything without other personal fields",
  },
  {
    expect: { "#a": "review" },
    html: '<form><label>Name <input id="a"></label><label>Email <input type="email" autocomplete="email"></label></form>',
    name: "name in a contact form",
    why: "next to an email field it is the person's name",
  },
  {
    expect: { "#a": "none" },
    html: '<label>City <input id="a"></label>',
    name: "city alone",
    why: "weather and store finders ask for a city",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<form><label>Street address <input id="a"></label><label>Postal code <input id="b"></label></form>',
    name: "address form",
    why: "two address fields together",
  },
  {
    expect: { "#a": "none" },
    html: '<form role="search"><label>Email <input id="a" type="email"></label></form>',
    name: "search form",
    why: "a lookup, not the person's data",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<label>Email <input id="a" type="email" readonly value="a@b.c"></label><label>Email <input id="b" type="email" disabled></label>',
    name: "readonly and disabled",
    why: "nothing to fill in",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="position:absolute;left:-9999px"><input id="a" type="email" name="email2" tabindex="-1"></div>',
    name: "honeypot",
    why: "spam trap fields are out of the tab order",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<label>Search <input id="a" type="search"></label><label>Email address of server <input id="b" type="checkbox"></label>',
    name: "search and checkbox",
    why: "not text entry for personal data",
  },
  {
    expect: { "#a": "none" },
    html: '<label>IP address <input id="a"></label><label>Phone <input type="tel" autocomplete="tel"></label>',
    name: "ip address",
    why: "address here is not a street",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<form class="grid gap-4"><div class="grid gap-2"><label for="a" class="text-sm font-medium leading-none">Email</label><input id="a" type="email" placeholder="m@example.com" autocomplete="email" required class="flex h-9 w-full rounded-md border px-3 py-1"></div><div class="grid gap-2"><label for="b" class="text-sm font-medium leading-none">Password</label><input id="b" type="password" autocomplete="current-password" required class="flex h-9 w-full rounded-md border px-3 py-1"></div><button type="submit">Login</button></form>',
    name: "shadcn login with autocomplete",
    why: "both fields name their purpose",
  },
];

const EMPTY_TH: readonly EdgeCase[] = [
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<table><tr><th id="a"></th><th id="b">Price</th></tr><tr><td>Mug</td><td>9</td></tr></table>',
    name: "empty column header over data",
    why: "the Mug column has no header",
  },
  {
    expect: { "#a": "review" },
    html: '<table><tr><th>Item</th><th>Q1</th></tr><tr><th id="a"> </th><td>12</td></tr></table>',
    name: "empty row header",
    why: "the row has data and no header",
  },
  {
    expect: { "#a": "none" },
    html: '<table><thead><tr><th id="a"></th><th scope="col">Q1</th></tr></thead><tbody><tr><th scope="row">Revenue</th><td>1</td></tr></tbody></table>',
    name: "corner cell",
    why: "only headers sit under and beside it",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<table><tr><th id="a"><span class="sr-only">Select</span></th><th id="b" aria-label="Actions"></th><th>Name</th></tr><tr><td>1</td><td>2</td><td>Ada</td></tr></table>',
    name: "hidden text or aria-label",
    why: "the header has a name",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><th id="a"><button type="button" role="checkbox" aria-checked="false" aria-label="Select all"></button></th><th>Name</th></tr><tr><td><button type="button" role="checkbox" aria-checked="false" aria-label="Select row"></button></td><td>Ada</td></tr></table>',
    name: "checkbox column",
    why: "the header holds a control",
  },
  {
    expect: { "#a": "none" },
    html: '<table class="w-full caption-bottom text-sm"><thead class="[&_tr]:border-b"><tr class="border-b"><th class="h-10 px-2">Email</th><th id="a" class="h-10 px-2"></th></tr></thead><tbody><tr class="border-b"><td class="p-2">ada@example.com</td><td class="p-2"><button type="button" aria-haspopup="menu"><span class="sr-only">Open menu</span></button></td></tr></tbody></table>',
    name: "shadcn data table actions column",
    why: "the cells under it only hold buttons",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><th id="a"></th><th>Name</th></tr><tr><td></td><td>Ada</td></tr></table>',
    name: "empty column",
    why: "no data under it",
  },
  {
    expect: { "#a": "review" },
    html: '<div role="table"><div role="row"><span role="columnheader" id="a"></span><span role="columnheader">Price</span></div><div role="row"><span role="cell">Mug</span><span role="cell">9</span></div></div>',
    name: "aria table",
    why: "same as a native table",
  },
  {
    expect: { "#a": "none" },
    html: '<table role="presentation"><tr><th id="a"></th><th>x</th></tr><tr><td>Mug</td><td>9</td></tr></table>',
    name: "layout table",
    why: "not a data table",
  },
];

const LONG =
  "Quarterly revenue report for the northern region with every store and every product line";

const ELLIPSIS =
  "width:90px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:14px/20px sans-serif";

const CLAMP =
  "width:120px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;font:14px/20px sans-serif";

const FIXED =
  "width:120px;height:40px;overflow:hidden;font:14px/20px sans-serif";

const CLIPPED_TEXT: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: `<p id="a" style="${ELLIPSIS}">${LONG}</p>`,
    name: "ellipsis",
    why: "the end of the text is hidden and nothing else shows it",
  },
  {
    expect: { "#a": "review" },
    html: `<p id="a" style="${CLAMP}">${LONG}</p>`,
    name: "line clamp",
    why: "lines after the second are hidden",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="${FIXED}">${LONG}</div>`,
    name: "fixed height",
    why: "the box cuts the third line",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="${ELLIPSIS}"><span>${LONG}</span></div>`,
    name: "span inside a truncating block",
    why: "the finding sits on the box that cuts",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" style="${ELLIPSIS}" title="${LONG}">${LONG}</p>`,
    name: "title",
    why: "the full text shows on hover",
  },
  {
    expect: { "#a": "none" },
    html: `<a id="a" href="/r/1" style="display:block;${ELLIPSIS}"><span>${LONG}</span></a>`,
    name: "inside a link",
    why: "the link leads to the full item",
  },
  {
    expect: { "#a": "none" },
    html: `<div><p id="a" style="${CLAMP}">${LONG}</p><button type="button" aria-expanded="false">Show more</button></div>`,
    name: "show more button",
    why: "the expand control shows the rest",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" style="${ELLIPSIS};width:400px">Short title</p>`,
    name: "fits",
    why: "nothing is cut",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="height:18px;overflow:hidden;font:14px/20px sans-serif;width:300px">One line</div>`,
    name: "descender slack",
    why: "a line box a bit taller than the box is not lost text",
  },
  {
    expect: { "#a": "none" },
    html: `<span id="a" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">${LONG}</span>`,
    name: "sr-only",
    why: "visually hidden on purpose",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="height:0;overflow:hidden">${LONG}</div>`,
    name: "collapsed panel",
    why: "closed, not cut",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="height:40px;overflow:auto;width:120px">${LONG}</div>`,
    name: "scroll box",
    why: "people can scroll to the rest",
  },
  {
    expect: { "#a": "none" },
    html: `<nav><ul><li><a href="/p"><span id="a" class="truncate" style="${ELLIPSIS}">${LONG}</span></a></li></ul></nav>`,
    name: "shadcn sidebar item",
    why: "truncated link text",
  },
  {
    expect: { "#a": "none" },
    html: `<button type="button" data-state="closed" aria-describedby="t"><span id="a" style="display:block;${ELLIPSIS}">${LONG}</span></button>`,
    name: "tooltip trigger",
    why: "the tooltip shows the full text",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div id="a" class="overflow-hidden rounded-xl" style="overflow:hidden;border-radius:12px;width:200px;height:80px"><img src="${PIXEL}" width="300" height="300" alt=""></div><div id="b" class="overflow-hidden rounded-xl" style="overflow:hidden;width:300px"><p>Short card text</p></div>`,
    name: "rounded card that clips an image",
    why: "no text is cut",
  },
];

const P1 = "<p>First mix the flour and the water in a bowl</p>";

const P2 = "<p>Then bake the dough for twenty minutes at most</p>";

const STEPS = '<a href="/1">One</a><a href="/2">Two</a><a href="/3">Three</a>';

const MEANINGFUL_SEQUENCE: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="display:flex;flex-direction:row-reverse;gap:8px">${P1}${P2}</div>`,
    name: "row-reverse paragraphs",
    why: "the second step shows first",
  },
  {
    expect: { "#a": "review" },
    html: `<style>.rev{display:flex;flex-direction:column-reverse}</style><div id="a" class="rev">${P1}${P2}</div>`,
    name: "reverse from a stylesheet",
    why: "the sheet reverses the steps",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="display:flex;gap:8px"><p style="order:2">First mix the flour and the water in a bowl</p><p style="order:1">Then bake the dough for twenty minutes at most</p></div>`,
    name: "order on paragraphs",
    why: "the second step shows first",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;gap:8px"><button type="button" style="order:3">Manage settings</button><button type="button" style="order:1">Reject all cookies</button><button type="button" style="order:2">Accept all cookies</button></div>`,
    name: "cookie banner buttons",
    why: "buttons in a group are not a reading sequence",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;flex-direction:row-reverse;gap:8px"><div><h3>Individual plan</h3><p>One account for one person, cancel any time</p><a href="/buy/1">Get started</a></div><div><h3>Student plan</h3><p>Half price for students at accredited schools</p><a href="/buy/2">Get started</a></div></div>`,
    name: "plan cards",
    why: "independent cards with their own heading and action",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="display:grid;grid-template-columns:1fr 1fr"><p style="grid-column:2;grid-row:1">First mix the flour and the water in a bowl</p><p style="grid-column:1;grid-row:1">Then bake the dough for twenty minutes at most</p></div>`,
    name: "grid placement swaps paragraphs",
    why: "the second paragraph sits on the left",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:grid;grid-template-columns:1fr 1fr"><p style="grid-column:1">First mix the flour and the water in a bowl</p><p style="grid-column:2">Then bake the dough for twenty minutes at most</p></div>`,
    name: "grid placement in source order",
    why: "explicit placement that matches the source",
  },
  {
    expect: { "#a": "none" },
    html: `<button id="a" type="button" style="display:flex;flex-direction:row-reverse;gap:4px"><svg width="12" height="12" aria-hidden="true"><path d="M0 0h12v12z"/></svg><span>Next page</span></button>`,
    name: "icon after label",
    why: "an icon is not part of a reading sequence",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;flex-direction:row-reverse"><img src="${PIXEL}" width="40" height="40" alt="Team photo"><p>We build tools for teams who care about the details</p></div>`,
    name: "image and text swap",
    why: "a responsive media swap does not change the meaning",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" class="flex flex-col-reverse sm:flex-row sm:justify-end" style="display:flex;flex-direction:column-reverse"><button type="button">Cancel</button><button type="button">Continue</button></div>`,
    name: "shadcn dialog footer",
    why: "two buttons are not a sequence",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;flex-direction:column-reverse"><h3>Accessible tables in practice</h3><p>Published on November 21, 2026</p></div>`,
    name: "heading first, eyebrow above",
    why: "the heading leads in the source on purpose",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:grid;grid-template-areas:'side main';grid-template-columns:100px 1fr"><main style="grid-area:main"><p>The main content of the page goes here today</p></main><aside style="grid-area:side"><p>Related links and other helpful things</p></aside></div>`,
    name: "sidebar placed left of main",
    why: "the order of main and a sidebar does not affect meaning",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" dir="rtl" style="display:flex;gap:8px">${P1}${P2}</div>`,
    name: "right to left row",
    why: "the visual order follows the writing direction",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;order:0;gap:8px">${STEPS}</div>`,
    name: "no reorder",
    why: "source and visual order match",
  },
];

describe("phase 2 review rules, batch 3", () => {
  edgeSuite("review-3", {
    "alt-quality": ALT_QUALITY,
    "autocomplete-missing": AUTOCOMPLETE_MISSING,
    "clipped-text": CLIPPED_TEXT,
    "empty-th": EMPTY_TH,
    "generic-title": GENERIC_TITLE,
    "meaningful-sequence": MEANINGFUL_SEQUENCE,
  });
});
