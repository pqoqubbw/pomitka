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
      <span data-expect="transition-all:improve" style="transition: all 0.2s">own inline transition</span>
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
  <section id="tailwind">
    <style>.tw-all { transition-property: all; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms }</style>
    <a data-expect="transition-all:improve" href="#" class="tw-all">parent<span data-expect="transition-all:improve" class="tw-all">child with the same class</span></a>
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

  it("reports a page-wide universal rule once", async () => {
    document.body.innerHTML = `
      <style>* { transition: all 0.2s }</style>
      <main id="m"><div><p>one</p></div><button>two</button></main>
    `;

    engine = await audit("aa", RULES);

    const inside = [...engine.issues.values()].filter((issue) =>
      document.body.contains(issue.el)
    );

    expect(inside.length).toBeLessThanOrEqual(1);
  });

  it("still reports a child whose own rule differs from the universal one", async () => {
    document.body.innerHTML = `
      <style>#g, #g * { transition: all 200ms } #g .slow { transition: all 400ms }</style>
      <section id="g"><p>quiet</p><button class="slow">own</button></section>
    `;

    engine = await audit("aa", RULES);

    expect(
      [...engine.issues.values()].map(
        (issue) => issue.el.id || issue.el.className
      )
    ).toStrictEqual(["g", "slow"]);
  });

  it("explains the problem without inventing a replacement", async () => {
    document.body.innerHTML = `
      <style>.cta { transition-property: all; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 0.15s } .cta:hover { background-color: #262626; box-shadow: 0 0 0 4px #e5e5e5 }</style>
      <a class="cta" href="#">Start for free</a>
    `;

    engine = await audit("aa", RULES);

    const [issue] = [...engine.issues.values()];

    if (!issue) {
      throw new Error("missing finding");
    }

    const card = transitionAll.card?.(issue);
    const fix = transitionAll.fix?.(issue);
    const text = JSON.stringify({ card, fix, help: transitionAll.meta.help });

    expect(card?.sheet).toStrictEqual([
      {
        kind: "code",
        sign: "-",
        text: "transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);",
      },
      { kind: "note", text: "list only the properties that change" },
    ]);

    expect(fix?.code).toBeUndefined();
    expect(text).not.toMatch(/opacity|transform|150ms/u);
    expect(fix?.text).toMatch(/resize/u);
    expect(fix?.text).toMatch(/theme/u);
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
