import { afterEach, describe, expect, it } from "vitest";

import { msOf, transitionAt } from "../src/core/transitions";
import { layoutAnimation } from "../src/rules/layout-animation";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const KEYFRAMES = `
  <style>
    @keyframes grow-height { from { height: 0 } to { height: 80px } }
    @keyframes slide-left { from { left: 0 } to { left: 40px } }
    @keyframes fade-in { from { opacity: 0 } to { opacity: 1 } }
    @keyframes slide-in { from { transform: translateY(8px) } to { transform: none } }
    @keyframes pad { from { padding-top: 0 } to { padding-top: 20px } }
    @keyframes accordion-down { from { height: 0 } to { height: var(--radix-accordion-content-height) } }
    @keyframes collapsible-up { from { height: var(--radix-collapsible-content-height) } to { height: 0 } }
  </style>
`;

const FIXTURE = `
  ${KEYFRAMES}
  <section id="fail">
    <div data-expect="layout-animation:improve" style="transition: height 200ms">height</div>
    <div data-expect="layout-animation:improve" style="transition: width 0.3s ease">width</div>
    <div data-expect="layout-animation:improve" style="position: relative; transition: top 150ms, left 150ms">top left</div>
    <div data-expect="layout-animation:improve" style="transition: max-height 300ms">max-height</div>
    <div data-expect="layout-animation:improve" style="transition: margin-left 200ms">margin</div>
    <div data-expect="layout-animation:improve" style="transition: padding 200ms">padding</div>
    <div data-expect="layout-animation:improve" style="transition: opacity 0s, inset 200ms; position: relative">inset</div>
    <aside data-expect="layout-animation:improve" class="transition-[width] duration-200" style="transition-property: width; transition-duration: 200ms">sidebar</aside>
    <div data-expect="layout-animation:improve" style="overflow: hidden; animation: grow-height 10s infinite">accordion</div>
    <div data-expect="layout-animation:improve" style="position: relative; animation: slide-left 10s infinite">slide</div>
    <div data-expect="layout-animation:improve" style="animation: fade-in 10s infinite, pad 10s infinite">pad</div>
    <div data-expect="layout-animation:improve" style="animation: grow-height 1ms forwards">one shot, already done</div>
    <div data-expect="layout-animation:improve" style="--radix-collapsible-content-height: 80px; transition: height 200ms, width 200ms">radix but width too</div>
  </section>
  <section id="pass">
    <div>still</div>
    <div style="transition: transform 200ms, opacity 200ms">transform</div>
    <div style="transition: height 0s">zero</div>
    <div style="transition: all 200ms">all is the other rule</div>
    <div style="transition: color 150ms, background-color 150ms, border-color 150ms">colours</div>
    <div style="animation: fade-in 10s infinite">fade</div>
    <div style="animation: slide-in 10s infinite">slide in</div>
    <div style="animation: missing-name 10s infinite">unknown keyframes</div>
    <div style="animation: grow-height 0s">zero duration</div>
    <div style="animation-name: none; animation-duration: 1s">none</div>
    <div style="transition: height 200ms; display: none">hidden</div>
    <div role="region" data-state="open" class="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down" style="--radix-accordion-content-height: 120px; --radix-accordion-content-width: 300px; animation: accordion-down 10s infinite">shadcn accordion</div>
    <div data-state="closed" class="CollapsibleContent" style="--radix-collapsible-content-height: 80px; --radix-collapsible-content-width: 200px; animation: collapsible-up 10s infinite">radix collapsible</div>
    <div data-state="open" style="--radix-collapsible-content-height: 80px; height: var(--radix-collapsible-content-height); transition: height 200ms">radix transition</div>
    <div class="grid transition-[grid-template-rows] duration-300" style="display: grid; grid-template-rows: 1fr; transition: grid-template-rows 300ms"><div style="overflow: hidden; min-height: 0">grid reveal</div></div>
  </section>
`;

const RULES = [layoutAnimation];

describe("layout-animation", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags transitions and running animations of layout properties", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("names the properties it found", async () => {
    document.body.innerHTML =
      '<section><div style="transition: width 200ms, height 200ms, opacity 200ms">box</div></section>';

    engine = await audit("aa", RULES);

    expect(
      [...engine.issues.values()].map((issue) => issue.data)
    ).toStrictEqual([
      { how: "transition", ms: 200, properties: "width, height" },
    ]);
  });

  it("points reveals at grid-template-rows in the fix", async () => {
    document.body.innerHTML =
      '<section><div style="transition: height 200ms">box</div></section>';

    engine = await audit("aa", RULES);

    const [issue] = engine.issues.values();

    expect(issue && layoutAnimation.fix?.(issue).text).toBe(
      "animate transform or opacity instead, or grid-template-rows to open and close"
    );
  });

  it("reads durations the way css does", () => {
    expect(
      ["250ms", "1.5s", "1e-3s", "0s", "-1s", "-200ms", "auto", ""].map(msOf)
    ).toStrictEqual([250, 1500, 1, 0, 0, 0, 0, 0]);

    expect(
      [0, 1, 2, 3].map((index) => transitionAt(["a", "b"], index))
    ).toStrictEqual(["a", "b", "a", "b"]);

    expect(transitionAt([], 2)).toBe("");
  });
});
