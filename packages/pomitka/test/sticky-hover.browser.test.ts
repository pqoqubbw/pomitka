import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { stickyHover } from "../src/rules/sticky-hover";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const CSS = `
  .sub, .sub2-hidden, .hidden, .t-hidden { display: none }
  .menu:hover .sub { display: block }
  .group:hover .group-hover\\:block { display: block }
  .reveal { opacity: 0 }
  .reveal:hover { opacity: 1 }
  nav.plain li:hover > ul { display: block }
  nav.plain ul ul { display: none }
  .tip:hover::after { content: attr(data-tip) }
  .popover { visibility: hidden }
  .trigger:hover + .popover { visibility: visible }

  .hover\\:bg-blue-600:hover { --tw-bg-opacity: 1; background-color: rgb(37 99 235 / var(--tw-bg-opacity)) }
  .hover\\:text-white:hover { color: #fff }
  .hover\\:underline:hover { text-decoration-line: underline }
  .hover\\:opacity-80:hover { opacity: .8 }
  @media (hover: hover) {
    .group-hover\\:flex:is(:where(.group4):hover *) { display: flex }
    .hover\\:opacity-100:hover { opacity: 1 }
  }
  @media (any-hover: hover) { .any:hover .t-hidden { display: block } }
  @media (pointer: fine) { .fine:hover .t-hidden { display: block } }
  @media (hover: none) { .none-q:hover .t-hidden { display: block } }
  .shown { display: block }
  .menu2:hover .shown { display: flex }
  .menu3:hover .empty { display: block }
  .empty { display: none }
  @media (max-width: 1px) { .narrow:hover .t-hidden { display: block } }
  .v:hover .t-hidden { display: var(--open) }
  .MuiButton-root:hover { background-color: rgba(25, 118, 210, 0.04) }
  @media (hover: none) { .MuiButton-root:hover { background-color: transparent } }
  [data-state="open"] > .radix-content { display: block }
  .radix-content { display: none }
  .faded { opacity: 0 }
  .faded:hover { opacity: .5 }
  .focus-only:focus-within .t-hidden { display: block }
`;

const FIXTURE = `
  <section id="fail">
    <div class="menu" data-expect="sticky-hover:improve"><a href="#a">menu</a><div class="sub">submenu</div></div>
    <div class="group" data-expect="sticky-hover:improve"><span class="hidden group-hover:block">more</span></div>
    <button class="reveal" type="button" data-expect="sticky-hover:improve">edit</button>
    <nav class="plain"><ul><li data-expect="sticky-hover:improve"><a href="#b">products</a><ul><li><a href="#c">one</a></li></ul></li></ul></nav>
    <span class="tip" data-tip="hint" data-expect="sticky-hover:improve">?</span>
    <button class="trigger" type="button" data-expect="sticky-hover:improve">info</button><div class="popover">details</div>
    <button class="faded" type="button" data-expect="sticky-hover:improve">half</button>
  </section>
  <section id="pass">
    <button class="hover:bg-blue-600 hover:text-white hover:underline hover:opacity-80" type="button">tailwind v3</button>
    <div class="group4"><span class="hidden group-hover:flex">tailwind v4</span></div>
    <button class="reveal-v4 hover:opacity-100" type="button" style="opacity: 0">v4 opacity</button>
    <div class="any"><span class="t-hidden">x</span></div>
    <div class="fine"><span class="t-hidden">x</span></div>
    <div class="none-q"><span class="t-hidden">x</span></div>
    <div class="menu2"><span class="shown">visible already</span></div>
    <div class="menu3"><span class="empty"></span></div>
    <div class="narrow"><span class="t-hidden">x</span></div>
    <div class="v"><span class="t-hidden">x</span></div>
    <button class="MuiButtonBase-root MuiButton-root MuiButton-text" type="button">mui</button>
    <div data-state="closed"><button type="button" aria-expanded="false">radix</button><div class="radix-content">menu</div></div>
    <div class="focus-only"><span class="t-hidden">x</span></div>
    <p>plain text</p>
  </section>
`;

const RULES = [stickyHover];

describe("sticky-hover", () => {
  let engine: Engine | null = null;
  let style: HTMLStyleElement | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    style?.remove();
    style = null;
    document.body.replaceChildren();
  });

  const mount = (): void => {
    style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);
    document.body.innerHTML = FIXTURE;
  };

  it("flags hover rules that reveal content outside a hover media query", async () => {
    mount();
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    mount();
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("goes quiet once the rule moves into @media (hover: hover)", async () => {
    style = document.createElement("style");
    style.textContent = ".m:hover .s { display: block } .s { display: none }";
    document.head.append(style);

    document.body.innerHTML =
      '<section><div class="m">a<span class="s">b</span></div></section>';

    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(1);

    style.textContent =
      "@media (hover: hover) { .m:hover .s { display: block } } .s { display: none }";

    await expect.poll(() => engine?.issues.size).toBe(0);
  });

  it("skips hover rules that only apply on wide desktop screens", async () => {
    await page.viewport(1280, 800);

    try {
      style = document.createElement("style");

      style.textContent = `
        .s { display: none }
        @media (min-width: 1024px) { .d1:hover .s { display: block } }
        @media screen and (min-width: 80rem) { .d2:hover .s { display: block } }
        @media (width >= 1100px) { .d3:hover .s { display: block } }
        @media (min-width: 640px) { .d4:hover .s { display: block } }
        @media (min-width: 1024px), (max-width: 400px) { .d5:hover .s { display: block } }
      `;

      document.head.append(style);

      document.body.innerHTML = `
        <section id="pass">
          <div class="d1">a<span class="s">b</span></div>
          <div class="d2">a<span class="s">b</span></div>
          <div class="d3">a<span class="s">b</span></div>
        </section>
        <section id="fail">
          <div class="d4" data-expect="sticky-hover:improve">a<span class="s">b</span></div>
          <div class="d5" data-expect="sticky-hover:improve">a<span class="s">b</span></div>
        </section>
      `;

      engine = await audit("aa", RULES);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      await page.viewport(414, 896);
    }
  });
});
