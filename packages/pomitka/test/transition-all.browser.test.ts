import { afterEach, describe, expect, it } from "vitest";

import { transitionAll } from "../src/rules/transition-all";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const TW_TRANSITION =
  "transition-property: color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, translate, scale, rotate, filter, backdrop-filter; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms";

const FIXTURE = `
  <section id="fail">
    <button data-expect="transition-all:improve" style="transition: all 150ms">all</button>
    <div data-expect="transition-all:improve" style="transition: all 0.3s ease-in-out">card</div>
    <a data-expect="transition-all:improve" href="#" class="transition-all duration-200" style="transition-property: all; transition-duration: 200ms">link</a>
    <div data-expect="transition-all:improve" style="transition: opacity 0s, all 250ms">mixed</div>
    <div data-expect="transition-all:improve" style="transition-property: opacity, all; transition-duration: 100ms">repeat</div>
    <div data-expect="transition-all:improve" class="MuiButtonBase-root" style="transition: all 0.2s">
      <span style="transition: all 0.2s">inner, carried by the parent</span>
    </div>
  </section>
  <section id="pass">
    <div>no transition</div>
    <div style="transition: all 0s">zero</div>
    <div style="transition: all 0s 200ms">delay only</div>
    <div style="transition-property: all; transition-duration: 0ms">zero ms</div>
    <button class="transition-colors" style="transition: color 150ms, background-color 150ms">colours</button>
    <button class="transition" style="${TW_TRANSITION}">tailwind transition</button>
    <div style="transition: opacity 200ms, transform 200ms">named</div>
    <div style="transition: all 0s, opacity 200ms">all at zero</div>
    <div style="transition-property: none; transition-duration: 300ms">none</div>
    <div style="transition: all 200ms; display: none">hidden</div>
  </section>
`;

const RULES = [transitionAll];

describe("transition-all", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags transition: all with a duration and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("reports one place for a global transition: all", async () => {
    document.body.innerHTML = `
      <style>#g, #g * { transition: all 200ms }</style>
      <section id="g"><div><p>one</p><p>two</p></div><button>three</button></section>
    `;

    engine = await audit("aa", RULES);

    expect(
      [...engine.issues.values()].map((issue) => issue.el.id)
    ).toStrictEqual(["g"]);
  });

  it("follows transitions set from script", async () => {
    document.body.innerHTML = '<section><div id="t">box</div></section>';
    engine = await audit("aa", RULES);

    const box = document.querySelector<HTMLElement>("#t");

    if (!box) {
      throw new Error("missing fixture");
    }

    box.style.transition = "all 120ms";

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].map((i) => i.rule))
      .toStrictEqual(["transition-all"]);

    box.style.transition = "opacity 120ms";

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
