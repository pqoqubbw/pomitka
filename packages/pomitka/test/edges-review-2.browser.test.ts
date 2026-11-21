import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const EN =
  "We build tools for teams who check the accessibility of their sites every single day";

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

describe("phase 2 review rules", () => {
  edgeSuite("review-2", {
    bypass: BYPASS,
    "heading-order": HEADING_ORDER,
  });
});
