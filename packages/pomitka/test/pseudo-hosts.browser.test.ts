import { afterEach, describe, expect, it } from "vitest";

import { mayHavePseudos } from "../src/core/pseudo";
import type { RuleContext } from "../src/types";

const ctxOf = (): RuleContext => {
  const store = new Map<string, unknown>();

  return {
    pass: <T>(key: string, create: () => T): T => {
      if (!store.has(key)) {
        store.set(key, create());
      }

      return store.get(key) as T;
    },
    shadowRootOf: (el: Element) => el.shadowRoot,
  } as unknown as RuleContext;
};

const SHEET = `
  .a::before { content: ""; }
  .b:before { content: "x"; }
  .c:hover::after { content: "y"; }
  .c2::after:hover { content: "y"; }
  .c3::AFTER { content: "y"; }
  #d::before { content: attr(id); }
  section > ::before { content: "z"; }
  .e ::after { content: "z"; }
  .f::before { color: red; }
  .g::before { content: none; }
  .h::before { content: var(--h); }
  .i::before { all: inherit; }
  .j::before { content: inherit; }
  .k::before { animation: k 1s; }
  .l { & .m::before { content: ""; } }
  .n { &::after { content: ""; } }
  .o::before { color: red; @media (min-width: 1px) { content: ""; } }
  [data-p]::before { content: ""; }
  [data-q="::before"] { color: red; }
  .r\\:s::before { content: ""; }
  :is(.t, .u)::after { content: ""; }
  .v:not(.w):before { content: ""; }
  @media print { .x::before { content: ""; } }
  @media (min-width: 1px) { .y::before { content: ""; } }
  @supports (display: grid) { .z::after { content: ""; } }
  @layer base { .aa::before { content: ""; } }
  @scope (.ab) { :scope .ac::before { content: ""; } .ad::after { content: ""; } }
  :where(article) li:has(+ li)::before { content: ""; }
  svg circle::before { content: ""; }
  .ae, .af::before { content: ""; }
  .ag::before { content: initial; }
  .ah::before { content: revert; }
  .before\\:absolute::before { content: ""; }
  .\\32 xl\\:flex::after { content: ""; }
  .top-0\\.5::before { content: ""; }
  .\\31 0::before { content: ""; }
  .w-1\\/2::after { content: ""; }
  .\\62 g::before { content: ""; }
`;

const BODY = `
  <q id="quote">quoted</q>
  <p class="a">a</p><p class="b">b</p><p class="c">c</p><p class="c2">c2</p><p class="c3">c3</p>
  <p id="d">d</p>
  <section><span>s1</span><b>s2</b></section>
  <div class="e"><i>e1</i><em>e2</em></div>
  <p class="f">f</p><p class="g">g</p><p class="h" style="--h: 'h'">h</p>
  <p class="i" style="content: 'i'">i</p><p class="j">j</p><p class="k">k</p>
  <div class="l"><p class="m">m</p></div><p class="m">m out</p>
  <p class="n">n</p><p class="o">o</p>
  <p data-p>p</p><p data-q="::before">q</p>
  <p class="r:s">rs</p>
  <p class="t">t</p><p class="u">u</p><p class="v">v</p><p class="v w">vw</p>
  <p class="x">x</p><p class="y">y</p><p class="z">z</p><p class="aa">aa</p>
  <div class="ab"><p class="ac">ac</p><p class="ad">ad</p></div><p class="ac">ac out</p>
  <article><ul><li>one</li><li>two</li></ul></article>
  <p class="ae">ae</p><p class="af">af</p><p class="ag">ag</p><p class="ah">ah</p>
  <p class="plain">plain</p><span>plain span</span>
  <p class="before:absolute">esc a</p><p class="2xl:flex">esc b</p><p class="top-0.5">esc c</p>
  <p class="10">esc d</p><p class="w-1/2">esc e</p><p class="bg">esc f</p><p class="before:other">esc out</p>
`;

const generated = (el: Element): boolean =>
  (["::before", "::after"] as const).some((pseudo) => {
    const { content } = getComputedStyle(el, pseudo);

    return content !== "" && content !== "none" && content !== "normal";
  });

describe("pseudo hosts", () => {
  afterEach(() => {
    document.head.querySelector("#pseudo-hosts")?.remove();
    document.body.innerHTML = "";
  });

  it("never misses an element that generates a box", () => {
    const style = document.createElement("style");

    style.id = "pseudo-hosts";
    style.textContent = `@keyframes k { from { content: "k"; } } ${SHEET}`;
    document.head.append(style);
    document.body.innerHTML = BODY;

    const ctx = ctxOf();
    const all = [...document.body.querySelectorAll("*")];
    const missed = all.filter(
      (el) => generated(el) && !mayHavePseudos(el, ctx)
    );
    const skipped = all.filter((el) => !mayHavePseudos(el, ctx));

    expect(missed.map((el) => el.outerHTML)).toStrictEqual([]);

    expect(skipped.map((el) => el.textContent)).toStrictEqual(
      expect.arrayContaining(["f", "g", "m out", "x", "plain", "ag", "esc out"])
    );
  });

  it("reads adopted sheets", () => {
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(".a::before { content: ''; }");
    document.adoptedStyleSheets = [sheet];
    document.body.innerHTML = '<p class="a">a</p><p class="b">b</p>';

    const ctx = ctxOf();
    const [a, b] = document.body.querySelectorAll("p");

    expect(a && mayHavePseudos(a, ctx)).toBeTruthy();
    expect(b && mayHavePseudos(b, ctx)).toBeFalsy();

    document.adoptedStyleSheets = [];
  });

  it("keeps slotted elements a shadow sheet can decorate", () => {
    document.body.innerHTML = '<div id="host"><p class="slotted">s</p></div>';

    const host = document.querySelector("#host");
    const root = host?.attachShadow({ mode: "open" });

    if (root) {
      root.innerHTML =
        "<style>::slotted(p)::before { content: 'x'; }</style><slot></slot>";
    }

    const ctx = ctxOf();
    const slotted = document.querySelector(".slotted");

    expect(
      slotted && (!generated(slotted) || mayHavePseudos(slotted, ctx))
    ).toBeTruthy();
  });

  it("keeps shadow hosts their own sheets can decorate", () => {
    document.body.innerHTML =
      '<div id="open-host"></div><x-closed id="closed-host"></x-closed>';

    const style = "<style>:host::before { content: 'x'; }</style>";
    const open = document.querySelector("#open-host");
    const closed = document.querySelector("#closed-host");

    open?.attachShadow({ mode: "open" }).append(document.createElement("i"));

    open?.shadowRoot?.append(
      document.createRange().createContextualFragment(style)
    );

    closed
      ?.attachShadow({ mode: "closed" })
      .append(document.createRange().createContextualFragment(style));

    const ctx = ctxOf();
    const missed = [open, closed].filter(
      (el) => el !== null && generated(el) && !mayHavePseudos(el, ctx)
    );

    expect(missed.map((el) => el?.id)).toStrictEqual([]);
  });
});
