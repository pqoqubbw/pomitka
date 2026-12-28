import { afterEach, describe, expect, it } from "vitest";

import { mightBeCovered, prepareCover, stanceOf } from "../src/core/cover";
import { target } from "../src/rules/target";
import type { RuleContext } from "../src/types";
import { createWorld } from "../src/watch/world";

const OBSERVED = {
  attributeOldValue: true,
  attributes: true,
  characterData: true,
  characterDataOldValue: true,
  childList: true,
  subtree: true,
} as const;

const ELEMENTS_A_SLICE = 32;

const HALFWAY = 16;

const FIXTURE = `
  <div style="width: 200px; font: 16px/20px sans-serif">
    <p id="grow" style="margin: 0">short</p>
    <div style="height: 40px; background: black"></div>
  </div>
  <span id="victim" style="position: absolute; left: 0; top: 300px">victim</span>
`;

const setup = () => {
  const world = createWorld(() => true);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      world.note(record);
    }
  });
  const memo = new Map<string, unknown>();

  const store = <T>(key: string, create: () => T): T => {
    if (!memo.has(key)) {
      memo.set(key, create());
    }

    return memo.get(key) as T;
  };

  const ctx: RuleContext = {
    byId: (_el, id) => document.querySelector(`#${id}`),
    doc: document,
    hosts: false,
    isOwn: () => false,
    pass: store,
    passthrough: new Set(),
    shadowRootOf: (el) => el.shadowRoot,
    slice: store,
    target: "aa",
    win: window,
    world,
  };

  const pass = (): void => {
    for (const record of observer.takeRecords()) {
      world.note(record);
    }

    memo.clear();
  };

  observer.observe(document, OBSERVED);

  return { observer, pass, world, ctx };
};

const covered = (ctx: RuleContext, selector: string): boolean => {
  const el = document.querySelector(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return mightBeCovered(el, el.getBoundingClientRect(), ctx);
};

const stands = (ctx: RuleContext, selector: string): boolean => {
  const el = document.querySelector(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return stanceOf(el, ctx) !== "strayed";
};

const drain = (
  steps: ReturnType<typeof prepareCover>,
  between?: (at: number) => void
): number => {
  let step = steps.next();
  let at = 0;

  while (step.done !== true) {
    at += 1;
    between?.(at);
    step = steps.next();
  }

  step.value();

  return at;
};

const SHELL = `
  <style>.gap { height: 10px }</style>
  <div class="gap"></div>
  <main style="height: 200px; overflow: auto; font: 16px/20px sans-serif">
    <header style="position: sticky; top: 0; background: white"><a id="link" href="#a">Docs</a></header>
    <p style="height: 900px; margin: 0">Body</p>
  </main>
`;

describe("cover index kept across passes", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("notices a text change that moves an element under a cover", () => {
    document.body.innerHTML = FIXTURE;

    const { ctx, observer, pass } = setup();

    expect(covered(ctx, "#victim")).toBe(false);

    pass();
    expect(covered(ctx, "#victim")).toBe(false);

    const grow = document.querySelector("#grow");

    if (grow) {
      grow.textContent = "many words ".repeat(400);
    }

    pass();
    expect(covered(ctx, "#victim")).toBe(true);
    observer.disconnect();
  });

  it("notices a style rule that moves an element under a cover without a mutation", () => {
    document.body.innerHTML = `<style>.gap { height: 10px }</style>
      <div class="gap"></div>
      <div style="width: 200px; height: 40px; background: black"></div>
      <span id="victim" style="position: absolute; left: 0; top: 300px">victim</span>`;

    const { ctx, observer, pass } = setup();

    expect(covered(ctx, "#victim")).toBe(false);

    const rule = document.body.querySelector("style")?.sheet?.cssRules.item(0);

    if (rule instanceof CSSStyleRule) {
      rule.style.height = "290px";
    }

    pass();
    expect(covered(ctx, "#victim")).toBe(true);
    observer.disconnect();
  });

  it("notices text that appears in an element that did not paint", () => {
    document.body.innerHTML = `
      <div style="position: relative; width: 200px; font: 16px/20px sans-serif">
        <span id="victim">victim</span>
        <span id="late" style="position: absolute; left: 0; top: 0; width: 200px; height: 20px"> </span>
      </div>
    `;

    const { ctx, observer, pass } = setup();

    expect(covered(ctx, "#victim")).toBe(false);

    const late = document.querySelector("#late");

    if (late?.firstChild) {
      late.firstChild.nodeValue = " ";
    }

    pass();
    expect(covered(ctx, "#victim")).toBe(false);

    if (late) {
      late.replaceChildren("now");
    }

    pass();
    expect(covered(ctx, "#victim")).toBe(true);
    observer.disconnect();
  });

  it("keeps a sticky header in its place while its scroller scrolls under it", () => {
    document.body.innerHTML = SHELL;

    const { ctx, observer, pass } = setup();

    expect(covered(ctx, "#link")).toBe(false);

    const main = document.querySelector("main");

    if (main) {
      main.scrollTop = 300;
    }

    expect(stands(ctx, "#link")).toBe(true);

    pass();
    expect(covered(ctx, "#link")).toBe(false);
    expect(stands(ctx, "#link")).toBe(true);
    observer.disconnect();
  });

  it("looks for a sticky header again after its section moved", () => {
    document.body.innerHTML = `
      <style>.gap { height: 10px }</style>
      <div style="height: 200px; overflow: auto; font: 16px/20px sans-serif">
        <div class="gap"></div>
        <section style="height: 900px">
          <header style="position: sticky; top: 0; background: white"><a id="link" href="#a">Docs</a></header>
        </section>
      </div>`;

    const { ctx, observer, pass } = setup();

    expect(covered(ctx, "#link")).toBe(false);

    const rule = document.body.querySelector("style")?.sheet?.cssRules.item(0);

    if (rule instanceof CSSStyleRule) {
      rule.style.height = "90px";
    }

    expect(stands(ctx, "#link")).toBe(false);

    pass();
    expect(covered(ctx, "#link")).toBe(false);
    expect(stands(ctx, "#link")).toBe(true);
    observer.disconnect();
  });

  it("drops the index when an element is added", () => {
    document.body.innerHTML = FIXTURE;

    const { ctx, observer, pass, world } = setup();

    expect(covered(ctx, "#grow")).toBe(false);

    const mark = world.mark();
    const lid = document.createElement("div");

    lid.style.cssText =
      "position: absolute; left: 0; top: 0; width: 200px; height: 20px; background: black";

    document.body.append(lid);

    pass();
    expect(world.touched(mark)).toBeNull();
    expect(covered(ctx, "#grow")).toBe(true);
    observer.disconnect();
  });

  it("never keeps an index that a scroll reached halfway", () => {
    document.body.innerHTML = `<main style="position: relative; height: 200px; overflow: auto"><div style="height: 400px"></div><p id="words" style="margin: 0; font: 16px/20px sans-serif">words</p>${'<i style="display: block; height: 1px; background: red"></i>'.repeat(ELEMENTS_A_SLICE)}<div style="position: absolute; left: 0; top: 390px; width: 200px; height: 40px; background: black"></div></main>`;

    const main = document.querySelector("main");
    const still = setup();
    const size = drain(prepareCover(still.ctx));

    still.observer.disconnect();

    const { ctx, observer } = setup();

    drain(prepareCover(ctx), (at) => {
      if (main && at === size - HALFWAY) {
        main.scrollTop = 100;
      }
    });

    expect(main?.scrollTop).toBe(100);
    expect(covered(ctx, "#words")).toBe(true);
    observer.disconnect();
  });
});

describe("world ledger", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("logs text swaps and bumps on emptiness changes", () => {
    document.body.innerHTML = '<p id="p">one</p><style id="s"></style>';

    const { observer, pass, world } = setup();
    const p = document.querySelector("#p");
    const start = world.mark();

    if (p?.firstChild) {
      p.firstChild.nodeValue = "two";
    }

    pass();
    expect(world.touched(start)).toStrictEqual([p]);

    const swapped = world.mark();

    if (p) {
      p.textContent = "three";
    }

    pass();
    expect(world.touched(swapped)).toStrictEqual([p]);

    const before = world.mark();

    if (p?.firstChild) {
      p.firstChild.nodeValue = "";
    }

    pass();
    expect(world.touched(before)).toBeNull();

    const styled = world.mark();
    const sheet = document.querySelector("#s");

    if (sheet) {
      sheet.textContent = "p { color: red }";
    }

    pass();
    expect(world.touched(styled)).toBeNull();
    observer.disconnect();
  });

  it("never pairs a target measured before the page moved with one measured after", () => {
    const button =
      '<button aria-label="step" style="position: absolute; left: 0; width: 20px; height: 20px; padding: 0; border: 0"></button>';
    const row = `<div style="position: relative; height: 100px">${button}${"<i></i>".repeat(ELEMENTS_A_SLICE)}</div>`;
    const stops = 12;

    const verdicts = Array.from({ length: stops }, (_, stop) => {
      document.body.innerHTML = `<style>.banner { height: 100px }</style><div class="banner"></div>${row.repeat(4)}`;

      const { ctx, observer } = setup();
      const [rule] =
        document.body.querySelector("style")?.sheet?.cssRules ?? [];
      const steps = target.steps?.(document.body, ctx);

      let step = steps?.next();

      for (let at = 0; step?.done === false; at += 1) {
        if (at === stop && rule instanceof CSSStyleRule) {
          rule.style.height = "0";
        }

        step = steps?.next();
      }

      observer.disconnect();

      return step?.value;
    });

    expect(verdicts).toStrictEqual(verdicts.map(() => []));
  });

  it.each([
    { moves: false, name: "rests", tier: "certain" },
    { moves: true, name: "never rests", tier: "review" },
  ])(
    "judges a small target beside a neighbor that $name",
    ({ moves, tier }) => {
      document.body.innerHTML = `<div style="position: relative; height: 100px; margin-left: 200px"><button id="small" aria-label="step" style="position: absolute; left: 0; top: 0; width: 20px; height: 20px; padding: 0; border: 0"></button><button id="wide" aria-label="slide" style="position: absolute; left: -150px; top: 20px; width: 300px; height: 40px; padding: 0; border: 0"></button></div>`;

      const { ctx, observer } = setup();
      const wide = document.querySelector<HTMLElement>("#wide");
      const steps = target.steps?.(document.body, ctx);

      let step = steps?.next();

      for (let at = 1; step?.done === false; at += 1) {
        if (moves && wide) {
          wide.style.translate = `${at}px`;
        }

        step = steps?.next();
      }

      observer.disconnect();
      expect(step?.value).toMatchObject([{ tier }]);
    }
  );
});
