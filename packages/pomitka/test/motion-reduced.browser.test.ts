import { afterEach, describe, expect, it } from "vitest";

import { motionReduced } from "../src/rules/motion-reduced";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const CSS = `
  @keyframes bounce { 0%, 100% { transform: translateY(-25%) } 50% { transform: none } }
  @keyframes ping { 75%, 100% { transform: scale(2); opacity: 0 } }
  @keyframes spin { to { transform: rotate(360deg) } }
  @keyframes pulse { 50% { opacity: .5 } }
  @keyframes accordion-down { from { height: 0 } to { height: var(--radix-accordion-content-height) } }
  @keyframes slide { from { left: 0 } to { left: 40px } }

  .bounce { animation: bounce 1s infinite }
  .animate-ping { animation: ping 1s cubic-bezier(0, 0, .2, 1) infinite }
  .thrice { position: relative; animation: slide 2s 3 }
  .lift { transition: transform .2s ease }
  .lift:hover { transform: translateY(-4px) }
  .transition { transition-property: color, background-color, border-color, opacity, box-shadow, transform, filter; transition-duration: 150ms }
  .hover\\:scale-105:hover { --tw-scale-x: 1.05; --tw-scale-y: 1.05; transform: translate(var(--tw-translate-x), var(--tw-translate-y)) scale(var(--tw-scale-x), var(--tw-scale-y)) }

  .animate-spin { animation: spin 1s linear infinite }
  .animate-pulse { animation: pulse 2s cubic-bezier(.4, 0, .6, 1) infinite }
  .animate-accordion-down { animation: accordion-down .2s ease-out }
  @media (prefers-reduced-motion: no-preference) { .motion-safe\\:animate-bounce { animation: bounce 1s infinite } }
  .animate-bounce { animation: bounce 1s infinite }
  @media (prefers-reduced-motion: reduce) { .motion-reduce\\:animate-none { animation: none } }
  .paused { animation: bounce 1s infinite paused }
  .transition-colors { transition-property: color, background-color; transition-duration: 150ms }
  .transition-colors:hover { color: red }
  .chevron { transition: transform .2s }
  .group:hover .chevron { transform: rotate(180deg) }
  .instant { transition: transform 0s }
  .instant:hover { transform: translateX(4px) }
  .ghost { animation: nowhere 1s infinite }
  .bg-swap { transition: all 150ms }
  .bg-swap:hover { background: #eee }
  .colour-move { transition: color .2s }
  .colour-move:hover { transform: translateY(-2px) }
`;

const FIXTURE = `
  <section id="fail">
    <div class="bounce" data-expect="motion-reduced:improve">bounce</div>
    <span class="animate-ping" data-expect="motion-reduced:improve">ping</span>
    <div class="thrice" data-expect="motion-reduced:improve">three times</div>
    <a href="#a" class="lift" data-expect="motion-reduced:improve">card</a>
    <button class="transition hover:scale-105" type="button" data-expect="motion-reduced:improve">grow</button>
  </section>
  <section id="pass">
    <svg class="animate-spin" width="16" height="16" aria-hidden="true"></svg>
    <div class="animate-pulse">skeleton</div>
    <div class="animate-accordion-down">accordion</div>
    <div class="motion-safe:animate-bounce">safe</div>
    <div class="animate-bounce motion-reduce:animate-none">reduce</div>
    <div class="paused">paused</div>
    <button class="transition-colors" type="button">colours</button>
    <div class="group"><span class="chevron">v</span></div>
    <a href="#b" class="instant">instant</a>
    <div class="ghost">missing keyframes</div>
    <a href="#c" class="colour-move">colour transition</a>
    <button class="bg-swap" type="button">background shorthand</button>
    <p>still</p>
  </section>
`;

const RULES = [motionReduced];

describe("motion-reduced", () => {
  let engine: Engine | null = null;
  const styles: HTMLStyleElement[] = [];

  afterEach(() => {
    engine?.stop();
    engine = null;

    for (const style of styles.splice(0)) {
      style.remove();
    }

    document.body.replaceChildren();
  });

  const addStyle = (css: string): HTMLStyleElement => {
    const style = document.createElement("style");

    style.textContent = css;
    document.head.append(style);
    styles.push(style);

    return style;
  };

  it("flags looping and hover motion without a reduced-motion override", async () => {
    addStyle(CSS);
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    addStyle(CSS);
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("stays quiet under a blanket reduced-motion reset", async () => {
    addStyle(CSS);

    addStyle(`
      @media (prefers-reduced-motion: reduce) {
        *, ::before, ::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important }
      }
    `);

    document.body.innerHTML = FIXTURE.replaceAll(/ data-expect="[^"]*"/gu, "");
    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(0);
  });

  it("stays quiet when the page switches motion off with a class", async () => {
    addStyle(CSS);

    addStyle(
      ".reduce-motion * { animation: none !important; transition: none !important }"
    );

    document.body.innerHTML = FIXTURE.replaceAll(/ data-expect="[^"]*"/gu, "");
    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(0);
  });

  it("clears once an override arrives", async () => {
    addStyle(CSS);

    document.body.innerHTML =
      '<section><div class="bounce">bounce</div></section>';

    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(1);

    addStyle(
      "@media (prefers-reduced-motion: reduce) { .bounce { animation: none } }"
    );

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
