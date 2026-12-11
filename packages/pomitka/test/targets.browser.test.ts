import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { placeholderContrast } from "../src/rules/placeholder";
import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const RULES_UNDER_TEST = [target, placeholderContrast];

const FIXTURE = `
  <section id="crowded" style="display: flex; gap: 2px; margin: 8px">
    <button data-expect="target:certain" style="width: 16px; height: 16px; border: 0; background: #ddd"></button>
    <button data-expect="target:certain" style="width: 16px; height: 16px; border: 0; background: #ddd"></button>
    <input type="checkbox" aria-label="a" data-expect="target:certain" style="width: 16px; height: 16px; margin: 0" />
    <input type="checkbox" aria-label="b" data-expect="target:certain" style="width: 16px; height: 16px; margin: 0" />
  </section>
  <section id="isolated" style="margin: 120px 8px">
    <button data-expect-aaa="target:certain" style="width: 16px; height: 16px; border: 0; background: #ddd"></button>
  </section>
  <section id="medium" style="margin: 8px">
    <button data-expect-aaa="target:certain" style="width: 30px; height: 30px; border: 0; background: #ddd"></button>
  </section>
  <section id="text" style="margin: 8px">
    <p>read the <a href="#guide">guide</a> before you start</p>
    <a href="#main" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">skip</a>
  </section>
  <section id="twins" style="margin: 120px 8px; display: flex; gap: 2px">
    <a data-expect="target:review" href="#same" style="display: block; width: 16px; height: 16px; background: #ddd"></a>
    <button data-expect="target:certain" style="width: 16px; height: 16px; border: 0; background: #ddd; margin-right: 100px"></button>
    <a href="#same" style="display: block; width: 50px; height: 50px; background: #ddd"></a>
  </section>
  <section id="same-place" style="margin: 120px 8px; display: flex">
    <a data-expect="target:review" href="/same-place" style="display: block; width: 16px; height: 16px; background: #ddd"></a>
    <a data-expect="target:review" href="/same-place" style="display: block; width: 16px; height: 16px; background: #ddd"></a>
  </section>
  <section id="fields" style="margin: 8px">
    <input data-expect="placeholder-contrast:certain" placeholder="search" style="background: #fff; color: #000; width: 200px; height: 44px" />
    <input placeholder="search" style="background: #fff; width: 200px; height: 44px" class="dark" />
    <input disabled placeholder="search" class="faint" style="width: 200px; height: 44px" />
  </section>
  <section id="native" style="margin: 120px 8px">
    <input type="range" aria-label="volume" /><br /><input type="range" aria-label="balance" />
    <input placeholder="browser default" style="width: 200px; height: 44px" />
  </section>
  <style>
    #fields input:not(.dark)::placeholder { color: #aaa; }
    #fields .dark::placeholder { color: #555; }
    #fields .faint::placeholder { color: #ccc; }
  </style>
`;

const slideOf = (slide: string): string =>
  `<div id="${slide}" style="flex: none; width: 200px; display: flex; gap: 2px">${'<button style="width: 16px; height: 16px; border: 0; background: #ddd"></button>'.repeat(2)}</div>`;

describe("targets", () => {
  let engine: Engine | null = null;

  afterEach(async () => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    await fetch("/__pomitka/reset/targets-");
  });

  it("flags exactly the planted problems at aa", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES_UNDER_TEST);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("adds the 44px failures at aaa", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES_UNDER_TEST);
    expect(mismatches(engine, "aaa")).toStrictEqual([]);

    const sizes = [...engine.issues.values()]
      .filter((issue) => issue.rule === "target" && issue.tier === "certain")
      .map((issue) => issue.wcag);

    expect(sizes).toContain("2.5.5");
  });

  it("rechecks spacing once an image between two targets loads", async () => {
    document.body.innerHTML = '<section style="margin: 8px"></section>';
    engine = await audit("aa", [target]);

    const section = document.body.querySelector("section");
    const key = `targets-${server.browser}-${crypto.randomUUID()}`;
    const button =
      '<button style="width: 16px; height: 16px; border: 0; background: #ddd"></button>';

    section?.setAttribute("style", "margin: 8px; display: flex; gap: 2px");

    section?.insertAdjacentHTML(
      "beforeend",
      `${button}<img alt="" src="/__pomitka/hold/${key}">${button}`
    );

    const img = section?.querySelector("img");
    const loaded = new Promise<void>((resolve) => {
      img?.addEventListener("load", () => {
        resolve();
      });
    });
    const certain = (): number =>
      [...(engine?.issues.values() ?? [])].filter(
        (issue) => issue.rule === "target" && issue.tier === "certain"
      ).length;
    const pending = img?.complete === false;

    await engine.flushNow();

    const before = certain();

    await fetch(`/__pomitka/release/${key}`);
    await loaded;
    await engine.flushNow();

    expect([pending, before, certain()]).toStrictEqual([true, 2, 0]);
  });

  it("decides crowded targets below the fold and under a sticky bar the same at every scroll", async () => {
    const pair = `<button style="width: 16px; height: 16px; border: 0; background: #ddd"></button>`;

    document.body.innerHTML = `
      <header style="position: sticky; top: 0; height: 40px; background: #000; z-index: 5"></header>
      <div style="height: 3000px"></div>
      <section id="low" style="display: flex; gap: 2px; margin: 8px">${pair}${pair}</section>
      <div style="height: 2000px"></div>
    `;

    scrollTo(0, 0);
    engine = await audit("aa", [target]);

    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])]
        .map((issue) => `${issue.el.parentElement?.id}:${issue.tier}`)
        .toSorted();

    await engine.flushNow();

    const top = tiers();

    document.querySelector("#low")?.scrollIntoView();
    await engine.flushNow();

    const low = tiers();

    scrollTo(0, 0);
    await engine.flushNow();

    expect([top, low, tiers()]).toStrictEqual([
      ["low:certain", "low:certain"],
      ["low:certain", "low:certain"],
      ["low:certain", "low:certain"],
    ]);
  });

  it("never measures a sticky bar's icon link against content scrolled under it when the check starts scrolled", async () => {
    const icon = "width: 16px; height: 16px; display: block; background: #ddd";

    document.body.innerHTML = `
      <header style="position: sticky; top: 0; height: 32px; display: flex; justify-content: flex-end; align-items: flex-end; padding: 0 8px; background: #fff; z-index: 5">
        <a id="theme" href="/settings/theme" aria-label="Theme" style="${icon}"></a>
      </header>
      <div style="height: 1200px"></div>
      <div style="display: flex; justify-content: flex-end; padding: 0 8px">
        <a id="edit" href="/edit" aria-label="Edit this page" style="${icon}"></a>
      </div>
      <div style="height: 3000px"></div>
    `;

    const edit = document.querySelector("#edit");

    scrollTo(0, (edit?.getBoundingClientRect().top ?? 0) - 34);
    engine = await audit("aa", [target]);

    const ids = (): string[] =>
      [...(engine?.issues.values() ?? [])]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted();

    await engine.flushNow();

    const under = ids();

    scrollTo(0, 0);
    await engine.flushNow();

    expect([under, ids()]).toStrictEqual([[], []]);
  });

  it("judges swatches past the edge of a row that scrolls sideways and clips only vertically", async () => {
    const swatch =
      '<button data-expect="target:certain" style="flex: none; width: 16px; height: 16px; border: 0; background: #ddd"></button>';

    document.body.innerHTML = `
      <section style="display: flex; gap: 4px; width: 200px; margin: 8px; overflow-x: auto; overflow-y: hidden">
        ${swatch.repeat(12)}
      </section>
    `;

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("rechecks a clipped slider that a script scrolled to its next slide on a rescan", async () => {
    document.body.innerHTML = `
      <div id="viewport" style="display: flex; width: 200px; margin: 8px; overflow: hidden">${slideOf("one")}${slideOf("two")}</div>
    `;

    engine = await audit("aa", [target]);

    const slides = (): string[] =>
      [...(engine?.issues.values() ?? [])]
        .map((issue) => `${issue.el.parentElement?.id}:${issue.tier}`)
        .toSorted();

    await engine.flushNow();

    const first = slides();

    document.querySelector("#viewport")?.scrollTo(200, 0);
    engine.rescan();
    await engine.flushNow();

    expect([first, slides()]).toStrictEqual([
      ["one:certain", "one:certain"],
      ["two:certain", "two:certain"],
    ]);
  });

  it("cites 1.4.6 for a placeholder that passes aa but not aaa", async () => {
    document.body.innerHTML = `
      <style>#mid::placeholder { color: #666; }</style>
      <input id="mid" placeholder="search" style="background: #fff; width: 200px; height: 44px" />
    `;

    engine = await audit("aaa", [placeholderContrast]);

    expect(
      [...engine.issues.values()].map(
        (issue) => `${issue.tier}:${issue.level}:${issue.wcag}`
      )
    ).toStrictEqual(["certain:aaa:1.4.6"]);
  });
});
