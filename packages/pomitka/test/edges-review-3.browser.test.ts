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

describe("phase 2 review rules, batch 3", () => {
  edgeSuite("review-3", {
    "alt-quality": ALT_QUALITY,
    "generic-title": GENERIC_TITLE,
  });
});
