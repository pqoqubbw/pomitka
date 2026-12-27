import { afterEach, describe, expect, it } from "vitest";

import { DOUBT_MS, contrast } from "../src/rules/contrast";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { replayed } from "./replayed";

const SCENE = `
  <style data-test>
    .tile { position: absolute; left: 0; top: 0; width: 400px; height: 100px; background: #fff }
    .themed .tile { background: var(--tile) }
    .tile.dark { background: #000 }
    .tile.fading { animation: darken 300ms forwards }
    @keyframes darken { to { background: #000 } }
    .over { position: relative; z-index: 1; margin: 0; padding: 20px; font: 16px sans-serif }
    .far { position: absolute; left: 0; top: 2000px; width: 200px; height: 40px }
  </style>
  <section class="themed" id="theme" style="--tile: #fff; position: relative; height: 100px">
    <div class="tile" id="tile"></div>
  </section>
  <p class="over" id="near" style="position: absolute; top: 0; color: #555">Hello there words</p>
  <div class="far"><span id="spot" style="display: block; height: 20px"></span></div>
`;

const SETTLED_TIER = REPLAYS ? "certain" : "review";

const tiers = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.tier}`)
    .toSorted();

const awaits = async (engine: Engine, expected: string[]): Promise<void> => {
  await expect
    .poll(() => tiers(engine), { timeout: DOUBT_MS * 3 })
    .toStrictEqual(expected);
};

const tile = (): HTMLElement => {
  const el = document.querySelector<HTMLElement>("#tile");

  if (el === null) {
    throw new Error("the scene has no tile");
  }

  return el;
};

const counter = (): { rule: Rule; seen: () => number } => {
  let count = 0;

  return {
    rule: {
      check: (el) => {
        if (el.id === "near") {
          count += 1;
        }

        return null;
      },
      meta: {
        family: "test",
        help: "count",
        id: "count-near",
        label: "count",
        level: "a",
        local: true,
        title: "count",
        wcag: "0.0.0",
      },
      scope: "element",
    },
    seen: () => count,
  };
};

const CHANGES: readonly (readonly [string, () => void])[] = [
  [
    "a style attribute on a sibling tile",
    () => {
      tile().style.background = "#000";
    },
  ],
  [
    "a class on a sibling tile",
    () => {
      tile().classList.add("dark");
    },
  ],
  [
    "a custom property on the tile's wrapper",
    () => {
      document
        .querySelector<HTMLElement>("#theme")
        ?.style.setProperty("--tile", "#000");
    },
  ],
  [
    "a tile inserted under the text",
    () => {
      tile().insertAdjacentHTML(
        "afterend",
        '<div class="tile dark" id="added"></div>'
      );
    },
  ],
];

describe("contrast when something under the text changes", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each(CHANGES)("rechecks the text after %s", async (_name, change) => {
    document.body.innerHTML = SCENE;
    engine = await audit("aa", [contrast]);

    const before = tiers(engine);

    change();
    await engine.flushNow();
    await awaits(engine, [`near:${SETTLED_TIER}`]);

    expect(before).toStrictEqual([]);
  });

  it("rechecks a link whose only content is an icon out of the flow", async () => {
    document.body.innerHTML = SCENE.replace(
      "Hello there words</p>",
      '</p><a id="icon" href="#close" aria-label="Close" style="position: absolute; left: 20px; top: 20px; z-index: 1"><svg width="24" height="24" viewBox="0 0 24 24" style="position: absolute; left: 0; top: 0"><circle cx="12" cy="12" r="12" fill="#fff"></circle></svg></a>'
    );

    engine = await audit("aa", [nonTextContrast]);

    const before = tiers(engine);

    tile().classList.add("dark");
    await engine.flushNow();

    const after = tiers(engine);

    expect([before, after]).toStrictEqual([["icon:certain"], ["icon:review"]]);
  });

  it("rechecks a button whose icon comes from a font and whose words are hidden", async () => {
    document.body.innerHTML = SCENE.replace(
      "Hello there words</p>",
      '</p><button id="icon" style="position: absolute; left: 20px; top: 20px; z-index: 1; border: 0; padding: 0; background: none; color: #fff; font: 24px sans-serif"><span>&#xe5cd;</span><span style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">Close</span></button>'
    );

    engine = await audit("aa", [nonTextContrast]);

    const before = tiers(engine);

    tile().classList.add("dark");
    await engine.flushNow();

    const after = tiers(engine);

    expect([before, after]).toStrictEqual([["icon:certain"], ["icon:review"]]);
  });

  it.each(CHANGES)(
    "rechecks a white icon button after %s (birdie.so)",
    async (_name, change) => {
      document.body.innerHTML = SCENE.replace(
        "Hello there words</p>",
        '</p><button id="icon" aria-label="Close" style="position: absolute; left: 20px; top: 20px; z-index: 1; border: 0; padding: 0; background: none"><svg width="24" height="24" viewBox="0 0 24 24" style="display: block"><circle cx="12" cy="12" r="12" fill="#fff"></circle></svg></button>'
      );

      engine = await audit("aa", [nonTextContrast]);

      const before = tiers(engine);

      change();
      await engine.flushNow();

      expect([before, tiers(engine)]).toStrictEqual([
        ["icon:certain"],
        ["icon:review"],
      ]);
    }
  );

  it("rechecks the text after the tile under it is removed", async () => {
    document.body.innerHTML = SCENE;
    tile().classList.add("dark");

    document
      .querySelector<HTMLElement>("#near")
      ?.style.setProperty("color", "#eee");

    engine = await audit("aa", [contrast]);

    const before = tiers(engine);

    tile().remove();
    await engine.flushNow();
    await replayed(engine);

    expect([before, tiers(engine)]).toStrictEqual([
      REPLAYS ? [] : ["near:review"],
      ["near:certain"],
    ]);
  });

  it("rechecks the text after the tile's animation ends", async () => {
    document.body.innerHTML = SCENE;

    const ended = new Promise((resolve) => {
      tile().addEventListener("animationend", resolve, { once: true });
    });

    tile().classList.add("fading");
    engine = await audit("aa", [contrast]);
    await ended;
    await engine.flushNow();
    await awaits(engine, [`near:${SETTLED_TIER}`]);

    expect(engine.issues.size).toBe(1);
  });

  it("rechecks pinned text over a slide that changes elsewhere in the page", async () => {
    document.body.innerHTML = `
      <header style="position: fixed; top: 0; left: 0; z-index: 2"><p id="pinned" style="margin: 0; padding: 20px; color: #555; font: 16px sans-serif">Pinned words</p></header>
      <main><div style="height: 100px"><div id="slide" style="height: 100px; background: #fff"></div></div></main>
    `;

    engine = await audit("aa", [contrast]);

    const before = tiers(engine);

    document
      .querySelector<HTMLElement>("#slide")
      ?.style.setProperty("background", "#000");

    await engine.flushNow();
    await awaits(engine, [`pinned:${SETTLED_TIER}`]);

    expect(before).toStrictEqual([]);
  });

  it("leaves the text alone when a box far from it changes", async () => {
    document.body.innerHTML = SCENE;

    const count = counter();

    engine = await audit("aa", [contrast, count.rule]);

    const before = count.seen();

    document
      .querySelector<HTMLElement>("#spot")
      ?.style.setProperty("background", "#000");

    await engine.flushNow();

    expect(count.seen() - before).toBe(0);
  });
});
