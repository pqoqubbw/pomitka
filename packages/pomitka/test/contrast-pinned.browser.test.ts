import { afterEach, describe, expect, it, vi } from "vitest";

import { start } from "../src";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const TEXT = "margin:0;font:16px/24px sans-serif;background:#fff;";

const REVEAL_MS = 2000;

const engines: Engine[] = [];

const cleanUp = (): void => {
  for (const engine of engines.splice(0)) {
    engine.stop();
  }

  document.body.innerHTML = "";
  scrollTo(0, 0);
};

const snapshot = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id}:${issue.rule}:${issue.tier}:${issue.reason ?? ""}`
    )
    .toSorted();

const STICKY_PAGE = `
  <div style="background: rgb(252, 252, 252)">
    <header style="position: sticky; top: 0; z-index: 50; height: 64px">
      <nav style="display: flex; gap: 24px; padding: 21px 120px"><button id="nav" style="border: 0; padding: 0; background: none; color: rgb(105, 99, 90); font: 14px sans-serif">Products</button></nav>
    </header>
    <div style="height: 600px"></div>
    <div style="height: 900px; background: rgb(191, 190, 190)"></div>
    <div style="height: 3000px"></div>
  </div>
`;

describe("text in a transparent sticky layer", () => {
  afterEach(cleanUp);

  it("judges the header where it rests from any start scroll once content has passed under it", async () => {
    document.body.innerHTML = STICKY_PAGE;

    const bottom = document.documentElement.scrollHeight - innerHeight;
    const runs: string[][] = [];

    for (const y of [0, 800, bottom, 0]) {
      scrollTo(0, y);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      runs.push(snapshot(engine).map((line) => line.split(":", 3).join(":")));
      engine.stop();
      engines.pop();
    }

    expect(runs).toStrictEqual([[], [], [], []]);
  });

  it("takes the place of a sticky block in a flex column from the block above it", async () => {
    document.body.innerHTML = `
      <aside style="display: flex; flex-direction: column; gap: 20px; height: 3000px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div style="position: static; height: 90px"><b style="display: block; height: 60px; background: rgb(60, 60, 60)"></b></div>
        <div style="position: sticky; top: 30px"><p id="t" style="margin: 0; color: rgb(80, 80, 80)">Trending now</p></div>
      </aside>`;

    const runs: string[][] = [];

    for (const y of [0, 900, 0]) {
      scrollTo(0, y);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      runs.push(snapshot(engine).map((line) => line.split(":", 3).join(":")));
      engine.stop();
      engines.pop();
    }

    expect(runs).toStrictEqual([[], [], []]);
  });
});

const RESTING = `<p id="t" style="margin: 0; font: 16px/24px sans-serif; color: rgb(221, 221, 221)">Trending now</p>`;

const LIFTED: readonly (readonly [string, string])[] = [
  [
    "its own transform",
    `<div style="display: flex; flex-direction: column; height: 3000px"><div style="height: 60px; background: rgb(34, 34, 34)"></div><div style="position: sticky; top: 0; transform: translateY(-30px)">${RESTING}</div></div>`,
  ],
  [
    "a negative margin inside the block above it",
    `<div style="height: 3000px"><div style="position: relative"><div style="height: 60px; background: rgb(34, 34, 34); margin-bottom: -40px"></div></div><div style="position: sticky; top: 0">${RESTING}</div></div>`,
  ],
  [
    "a negative margin of its first child",
    `<div style="height: 3000px"><div style="height: 60px; background: rgb(34, 34, 34); position: relative"></div><div style="position: sticky; top: 0"><div style="margin-top: -40px">${RESTING}</div></div></div>`,
  ],
  [
    "a place on the same line",
    `<div style="height: 3000px"><div style="position: absolute; left: 0; top: 0; width: 600px; height: 60px; background: rgb(34, 34, 34)"></div><span style="position: relative; display: inline-block; height: 1500px; width: 100px; vertical-align: top"></span><span style="position: sticky; top: 0; display: inline-block; vertical-align: top; width: 200px">${RESTING}</span></div>`,
  ],
  [
    "a column that stacks sideways",
    `<div style="position: relative; height: 3000px"><div style="position: absolute; left: 0; top: 0; width: 600px; height: 60px; background: rgb(34, 34, 34)"></div><div style="writing-mode: vertical-rl; display: flex; flex-direction: column; height: 2500px; width: 600px"><div style="width: 100px; height: 1500px"></div><div style="position: sticky; top: 0; height: 40px; width: 200px; align-self: flex-start"><div style="writing-mode: horizontal-tb">${RESTING}</div></div></div></div>`,
  ],
];

describe("a sticky block that rests above the end of the block before it", () => {
  afterEach(cleanUp);

  it.each(LIFTED)("never fails after scrolling with %s", async (_, html) => {
    document.body.innerHTML = html;

    for (const y of [900, 0]) {
      scrollTo(0, y);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      expect(snapshot(engine).join("\n")).not.toContain("certain");
      engine.stop();
      engines.pop();
    }
  });
});

const NAV =
  '<nav style="position: relative; z-index: 13; padding: 16px 16px 0; background: transparent; font: 16px/24px sans-serif"><a id="link" style="color: rgb(17, 17, 17)">Support</a></nav>';

const BAR = (inside: string): string =>
  `<header id="bar" style="position: sticky; top: 0; z-index: 12; min-height: 80px; background: rgb(65, 36, 150)">${inside}</header><main style="height: 3000px"></main>`;

const PULLED: readonly (readonly [string, string])[] = [
  [
    "a pseudo-element at the end of the block above it",
    `<style>nav::after { content: ""; display: block; margin-bottom: -40px }</style>${NAV}${BAR("")}`,
  ],
  [
    "a pseudo-element at its own start",
    `<style>#bar::before { content: ""; display: block; height: 60px; margin-top: -60px }</style>${NAV}${BAR("")}`,
  ],
  [
    "a child inside its own shadow root",
    `${NAV}${BAR("").replace("<header", "<header data-shadow")}`,
  ],
  [
    "a child without height",
    `${NAV}${BAR('<div style="height: 0"><div style="height: 40px; margin-top: -40px"></div></div>')}`,
  ],
];

const readsAt = async (depth: number): Promise<number> => {
  const chain = `${"<div>".repeat(depth)}<div id="deepest"></div>${"</div>".repeat(depth)}`;

  document.body.innerHTML = `${NAV}${BAR(chain)}`;

  const reads = vi.spyOn(globalThis, "getComputedStyle");
  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);

  const count = reads.mock.calls.filter(([el]) => el.id === "deepest").length;

  reads.mockRestore();
  cleanUp();

  return count;
};

describe("a sticky bar pulled over the text above it", () => {
  afterEach(cleanUp);

  it("reads a deep chain of empty blocks as often as a short one", async () => {
    const short = await readsAt(10);

    expect(short).not.toBe(0);
    await expect(readsAt(16)).resolves.toBe(short);
  });

  it("gives one verdict for text in a scroller inside another one", async () => {
    document.body.innerHTML = `
      <div style="position: relative; z-index: 13; width: 500px; height: 300px; overflow: auto">
        <div id="inner" style="height: 100%; overflow-y: auto; font: 16px/24px sans-serif">
          <div style="height: 150px"></div>
          <p style="margin: 0; color: rgb(17, 17, 17)">Weekly report</p>
          <div style="height: 900px"></div>
        </div>
      </div>
      <div style="position: fixed; left: 0; top: 0; z-index: 5; width: 500px; height: 60px; background: rgb(65, 36, 150)"></div>`;

    const inner = document.querySelector("#inner");
    const runs: string[] = [];

    for (const y of [0, 60, 130]) {
      inner?.scrollTo(0, y);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      runs.push(snapshot(engine).join("\n"));
      engine.stop();
      engines.pop();
    }

    expect(runs[0]).toContain("review");
    expect(new Set(runs).size).toBe(1);
  });

  it.each(PULLED)(
    "gives one verdict from any start scroll with %s",
    async (_, html) => {
      document.body.innerHTML = html;

      const shadow = document
        .querySelector("[data-shadow]")
        ?.attachShadow({ mode: "open" });

      if (shadow !== undefined) {
        shadow.innerHTML =
          '<div style="height: 60px; margin-top: -60px"></div>';
      }

      const runs: string[] = [];

      for (const y of [90, 0]) {
        scrollTo(0, y);

        const engine = await audit("aa", [contrast]);

        engines.push(engine);
        await settle(engine);
        runs.push(snapshot(engine).join("\n"));
        engine.stop();
        engines.pop();
      }

      expect(runs[0]).toContain("review");
      expect(runs[1]).toBe(runs[0]);
    }
  );
});

const bannerPage = (gap: number): string => `
  <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
    <div style="position: fixed; left: 0; right: 0; top: ${innerHeight - 40}px; z-index: 200; height: 24px; background: linear-gradient(45deg, rgb(34, 139, 230), rgb(34, 184, 207))"><div><span id="banner" style="color: rgb(255, 255, 255)">Version 10 alpha is now available!</span></div></div>
    <div style="height: ${innerHeight - gap}px"></div>
    <p style="margin: 0; color: rgb(30, 30, 30)">Description text near the banner</p>
    <p style="margin: 0; color: rgb(30, 30, 30)">Second description line</p>
    <div style="height: 3000px"></div>
  </div>`;

describe("text in a fixed banner over page text", () => {
  afterEach(cleanUp);

  it.each([52, 400])(
    "fails from any start scroll with page text %i px before the fold",
    async (gap) => {
      const want = "banner:contrast:certain";

      document.body.innerHTML = bannerPage(gap);

      const runs: string[][] = [];

      for (const y of [0, 600, 0]) {
        scrollTo(0, y);

        const engine = await audit("aa", [contrast]);

        engines.push(engine);
        await settle(engine);
        runs.push(snapshot(engine).map((line) => line.split(":", 3).join(":")));
        engine.stop();
        engines.pop();
      }

      expect(runs).toStrictEqual([[want], [want], [want]]);
    }
  );
});

const SCROLLED_SHELL = `
  <div id="shell" style="height: 100vh; overflow-y: auto; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
    <header style="position: fixed; left: 0; right: 0; top: 0; z-index: 10; height: 40px; background: rgba(255, 255, 255, 0.9)"><span id="title" style="color: rgb(136, 136, 136)">Pinned title</span></header>
    <div style="height: 600px"></div>
    <div style="height: 400px; background: rgb(20, 20, 20)"></div>
    <div style="height: 3000px"></div>
  </div>`;

describe("text in a fixed layer inside a scrolled shell", () => {
  afterEach(cleanUp);

  it("gives the same verdict whatever the shell's scroll", async () => {
    document.body.innerHTML = SCROLLED_SHELL;

    const shell = document.querySelector("#shell");
    const runs: string[][] = [];

    for (const y of [0, 600, 0]) {
      shell?.scrollTo(0, y);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      runs.push(snapshot(engine).map((line) => line.split(":", 3).join(":")));
      engine.stop();
      engines.pop();
    }

    expect(runs).toStrictEqual([
      ["title:contrast:certain"],
      ["title:contrast:certain"],
      ["title:contrast:certain"],
    ]);
  });
});

const PINNED_SECTION = `
  <div style="background: rgb(255, 255, 255)">
    <header style="position: fixed; left: 0; right: 0; top: 0; z-index: 10; height: 40px"><a id="link" href="#x" style="${TEXT} background: none; color: rgb(30, 30, 30)">Features</a></header>
    <p id="first" style="${TEXT} background: none; padding-top: 60px; color: rgb(30, 30, 30)">Dark text at the top of the page</p>
    <div style="height: 1200px"></div>
    <div style="height: 2400px">
      <section style="position: sticky; top: 0; height: 100vh"><div id="pill" style="position: absolute; left: 0; top: 200px; width: 300px; height: 60px; background: rgb(20, 20, 20)"></div></section>
    </div>
    <p id="over" style="${TEXT} background: none; position: relative; z-index: 1; margin: -1000px 0 0 400px; color: rgb(30, 30, 30)">Dark text that scrolls beside the pill</p>
    <div style="height: 2000px"></div>
  </div>`;

const SLIDE_MS = 1500;

const SLIDE_STEPS = [100, 300, 500, 700, 900, 1100, 1300];

const nextFrame = async (): Promise<unknown> =>
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });

describe("text beside a pinned section with a moving part", () => {
  afterEach(cleanUp);

  it("passes a fixed link over a section that is pinned further down", async () => {
    document.body.innerHTML = PINNED_SECTION;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([]);
  });

  it("never passes a fixed link over a fixed dark strip, whatever the start scroll", async () => {
    const tiers: (string | undefined)[] = [];

    for (const y of [0, 300, 1000]) {
      document.body.innerHTML = `<header style="position: fixed; left: 0; top: 0; z-index: 10; height: 40px"><a href="#x" style="${TEXT} background: none; color: rgb(30, 30, 30)">Features</a></header>
        <div style="position: fixed; left: 0; top: 0; width: 300px; height: 60px; background: rgb(20, 20, 20)"></div>
        <div style="height: 4000px"></div>`;

      scrollTo(0, y);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      tiers.push([...engine.issues.values()][0]?.tier);
      engine.stop();
      engines.pop();
    }

    scrollTo(0, 0);

    expect(tiers).toStrictEqual([
      REPLAYS ? "certain" : "review",
      "review",
      "review",
    ]);
  });

  it("passes the fixed link when the body hands its scrolling to the page", async () => {
    document.body.style.cssText = "overflow: hidden auto";
    document.body.innerHTML = PINNED_SECTION;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const found = snapshot(engine);

    document.body.removeAttribute("style");

    expect(found).toStrictEqual([]);
  });

  it("passes a link in a sticky header from any start scroll over a section pinned further down", async () => {
    document.body.innerHTML = PINNED_SECTION.replace(
      "position: fixed; left: 0; right: 0",
      "position: sticky"
    ).replace("padding-top: 60px; ", "");

    const runs: string[][] = [];

    for (const y of [0, 700, 2000]) {
      scrollTo(0, y);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      runs.push(snapshot(engine));
      engine.stop();
      engines.pop();
    }

    scrollTo(0, 0);

    expect(runs).toStrictEqual([[], [], []]);
  });

  it("never asks about the text while the part moves", async () => {
    document.body.innerHTML = PINNED_SECTION;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const seen = new Set<string>();
    const pill = document.querySelector<HTMLElement>("#pill");
    const slide = pill?.animate(
      [{ transform: "translateY(60px)" }, { transform: "translateY(0)" }],
      SLIDE_MS
    );

    slide?.pause();

    for (const at of SLIDE_STEPS) {
      if (slide) {
        slide.currentTime = at;
      }

      engine.rescan();
      await engine.flushNow();
      await nextFrame();

      for (const line of snapshot(engine)) {
        seen.add(line);
      }
    }

    slide?.finish();
    await settle(engine);

    expect({ after: snapshot(engine), seen: [...seen] }).toStrictEqual({
      after: [],
      seen: [],
    });
  });
});

const ENTER_MS = 1500;

const FRAME_MS = 16;

describe("text beside a layer that is still arriving", () => {
  afterEach(cleanUp);

  it("says nothing while a heading above the text sharpens out of a blur", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255)">
        <h1 style="${TEXT} background: none; color: rgb(20, 20, 20)"><span id="word" style="display: inline-block; font-size: 60px; line-height: 70px">Heading</span></h1>
        <p id="lead" style="${TEXT} background: none; margin-top: 12px; color: rgb(30, 30, 30)">Dark text on white</p>
      </div>`;

    document
      .querySelector("#word")
      ?.animate([{ filter: "blur(60px)" }, { filter: "blur(0px)" }], ENTER_MS);

    const pomitka = start({ overlay: false, rules: [contrast] });
    const seen = new Set<string>();

    for (const _ of Array.from({ length: ENTER_MS / FRAME_MS })) {
      await nextFrame();

      for (const { el, tier } of pomitka.issues()) {
        seen.add(`${el.id}:${tier}`);
      }
    }

    await pomitka.settled(REVEAL_MS);

    for (const { el, tier } of pomitka.issues()) {
      seen.add(`${el.id}:${tier}`);
    }

    pomitka.destroy();

    expect([...seen]).toStrictEqual([]);
  });
});
