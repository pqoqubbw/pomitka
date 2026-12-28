import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { replayBusy } from "../src/core/replay";
import { EASED_MS, FAR_SCROLL, SCROLL_QUIET_MS } from "../src/core/rovers";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS, sleep } from "./helpers";

const photo = (dark: string, light: string): string => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 400;
  canvas.height = 600;

  if (pen) {
    pen.fillStyle = dark;
    pen.fillRect(0, 0, 400, 340);
    pen.fillStyle = light;
    pen.fillRect(0, 340, 400, 260);
  }

  return `<img alt="" src="${canvas.toDataURL()}" style="display: block; width: 400px; height: 600px">`;
};

const HALVES = photo("#222", "#ddd");

const NIGHT = photo("#000", "#ddd");

const DUSK = photo("#222", "#222");

const page = (
  layer: string,
  inside: string,
  { height = 200, top = 80 }: { height?: number; top?: number } = {}
): string => `
  <div id="frame" style="position: relative; margin-top: 640px; width: 400px; height: ${height}px; overflow: hidden; background: rgb(255, 255, 255)">
    <div id="layer" style="position: absolute; left: 0; top: 0; width: 400px; overflow: hidden; ${layer}">${inside}</div>
    <div id="veil" style="position: absolute; inset: 0"></div>
    <p id="text" style="position: absolute; left: 20px; top: ${top}px; margin: 0; color: rgb(255, 255, 255); font: 16px/20px Arial">Our platform</p>
  </div>
  <div style="height: 6000px"></div>`;

const styled = (selector: string, css: string): void => {
  const el = document.querySelector<HTMLElement>(selector);

  if (el) {
    el.style.cssText += `; ${css}`;
  }
};

const scrolledBy = async (by: number): Promise<void> => {
  const heard = new Promise<void>((resolve) => {
    window.addEventListener(
      "scroll",
      () => {
        resolve();
      },
      { once: true }
    );
  });

  window.scrollBy(0, by);
  await heard;
  await sleep(SCROLL_QUIET_MS);
};

describe("a photo that a script moves with the scroll", () => {
  let engine: Engine | null = null;

  beforeEach(() => {
    window.scrollTo(0, 0);
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    window.scrollTo(0, 0);
  });

  const answer = async (): Promise<string[]> => {
    await engine?.flushNow();
    await expect.poll(() => replayBusy(), { timeout: 3000 }).toBe(false);
    await engine?.flushNow();

    return [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);
  };

  const along = async (spots: readonly string[]): Promise<string[]> => {
    const answers: string[] = [];

    for (const spot of spots) {
      await scrolledBy(FAR_SCROLL * 2);
      styled("#layer", `transform: ${spot}`);

      if (answers.length === 0) {
        await vi.waitFor(async () => {
          await expect(answer()).resolves.toStrictEqual(["review"]);
        }, 3000);
      }

      const tiers = await answer();

      answers.push(tiers.join(" "));
    }

    return answers;
  };

  it.skipIf(!REPLAYS).each([
    ["alone", HALVES],
    [
      "in a second layer that stands still",
      `<div style="transform: translate3d(0px, 0px, 0px)">${HALVES}</div>`,
    ],
    [
      "in a second layer that is shifted for good",
      `<div style="transform: translateY(-10px)">${HALVES}</div>`,
    ],
  ])(
    "asks once and keeps asking about words over it %s (the-ozone-project.com)",
    async (_, inside) => {
      document.body.innerHTML = page("transform: translateY(0px)", inside);
      engine = await audit("aa", [contrast]);

      await expect(answer()).resolves.toStrictEqual([]);

      await expect(
        along([
          "translateY(-300px)",
          "translateY(-100px)",
          "translateY(-300px)",
          "translateY(-40px)",
          "translateY(0px)",
          "translateY(-20px)",
        ])
      ).resolves.toStrictEqual(Array.from({ length: 6 }, () => "review"));
    }
  );

  it("keeps asking when it covers its frame only at some spots", async () => {
    document.body.innerHTML = page(
      "height: 300px; transform: translateY(-180px)",
      DUSK,
      { height: 260, top: 200 }
    );

    engine = await audit("aa", [contrast]);

    await expect(answer()).resolves.toStrictEqual(["review"]);

    await expect(
      along([
        "translateY(-30px)",
        "translateY(0px)",
        "translateY(-180px)",
        "translateY(0px)",
      ])
    ).resolves.toStrictEqual(Array.from({ length: 4 }, () => "review"));
  });

  it.skipIf(!REPLAYS).each([
    ["a dark layer covers it", "#veil", "background: rgba(0, 0, 0, 0.75)"],
    ["it gets a dark filter", "#layer img", "filter: brightness(0.3)"],
    ["the words get a dark plate", "#text", "background: rgb(0, 0, 0)"],
  ])("forgets the question once %s", async (_, target, css) => {
    document.body.innerHTML = page("transform: translateY(0px)", NIGHT);
    engine = await audit("aa", [contrast]);

    await expect(
      along(["translateY(-300px)", "translateY(-20px)"])
    ).resolves.toStrictEqual(["review", "review"]);

    styled(target, css);

    await vi.waitFor(async () => {
      await expect(answer()).resolves.toStrictEqual([]);
    }, 3000);
  });

  it.skipIf(!REPLAYS).each([
    ["rgb(255, 255, 255)", []],
    ["rgb(90, 90, 90)", ["certain"]],
  ])(
    "judges words in %s that get a dark plate while the photo moves",
    async (color, want) => {
      document.body.innerHTML = page("transform: translateY(0px)", NIGHT);
      engine = await audit("aa", [contrast]);

      await expect(along(["translateY(-300px)"])).resolves.toStrictEqual([
        "review",
      ]);

      await scrolledBy(FAR_SCROLL * 2);
      styled("#layer", "transform: translateY(-20px)");
      styled("#text", `background: rgb(0, 0, 0); color: ${color}`);

      await vi.waitFor(async () => {
        await expect(answer()).resolves.toStrictEqual(want);
      }, 3000);
    }
  );

  it.each([
    ["a solid layer covers it", "#veil", "background: rgb(255, 255, 255)"],
    ["it is taken away", "#layer", "display: none"],
    ["it is hidden", "#layer", "visibility: hidden"],
    ["its frame lets it out", "#frame", "overflow: visible"],
  ])(
    "forgets the question about words beside the photo once %s",
    async (_, target, css) => {
      document.body.innerHTML = page("transform: translateY(150px)", DUSK);
      styled("#text", "color: rgb(51, 51, 51)");
      engine = await audit("aa", [contrast]);

      await expect(answer()).resolves.toStrictEqual(["review"]);

      styled(target, css);

      await vi.waitFor(async () => {
        await expect(answer()).resolves.toStrictEqual([]);
      }, 3000);
    }
  );

  it.skipIf(!REPLAYS)(
    "forgets the question once an inner scroller moves on without the photo",
    async () => {
      document.body.innerHTML = `<div id="shell" style="height: 500px; overflow: auto">${page("transform: translateY(150px)", DUSK)}</div>`;
      engine = await audit("aa", [contrast]);

      const shell = document.querySelector("#shell");

      shell?.scrollTo(0, 400);

      for (const spot of [100, 50]) {
        styled("#layer", `transform: translateY(${spot}px)`);
        await answer();
      }

      styled("#layer", "transform: translateY(0px)");
      await answer();
      await sleep(EASED_MS);
      shell?.scrollTo(0, 400 + FAR_SCROLL * 2);

      await vi.waitFor(async () => {
        await expect(answer()).resolves.toStrictEqual([]);
      }, 3000);
    }
  );

  it.skipIf(!REPLAYS)(
    "forgets the question once words that were below the screen at the reveal have scrolled along on it",
    async () => {
      const below = window.innerHeight - 640 + 20;

      document.body.innerHTML = page("transform: translateY(150px)", DUSK, {
        height: below + 100,
        top: below,
      });
      engine = await audit("aa", [contrast]);

      await expect(answer()).resolves.toStrictEqual(["review"]);

      await scrolledBy(FAR_SCROLL / 5);
      styled("#layer", "transform: translateY(0px)");
      await answer();
      await scrolledBy(FAR_SCROLL * 2);
      await answer();
      await scrolledBy(FAR_SCROLL * 2);

      await vi.waitFor(async () => {
        await expect(answer()).resolves.toStrictEqual([]);
      }, 3000);
    }
  );

  it.skipIf(!REPLAYS)(
    "forgets the question about pinned words once an inner scroller moves on without the photo",
    async () => {
      document.body.innerHTML = `<div id="shell" style="height: 500px; overflow: auto">${page("transform: translateY(150px)", DUSK)}</div>`;
      styled("#frame", "position: sticky; top: 0; margin-top: 0");
      engine = await audit("aa", [contrast]);

      const shell = document.querySelector("#shell");

      for (const [at, spot] of [
        [100, 100],
        [200, 50],
        [300, 0],
      ]) {
        shell?.scrollTo(0, at ?? 0);
        styled("#layer", `transform: translateY(${spot}px)`);
        await answer();
      }

      await sleep(EASED_MS);
      shell?.scrollTo(0, 300 + FAR_SCROLL * 2);

      await vi.waitFor(async () => {
        await expect(answer()).resolves.toStrictEqual([]);
      }, 3000);
    }
  );

  it.skipIf(!REPLAYS)(
    "judges words that a pseudo-element shades while the photo moves",
    async () => {
      document.body.innerHTML = `<style>.dim::before { content: ""; position: absolute; inset: 0; z-index: 1; background: rgba(0, 0, 0, 0.8) } #text { z-index: 2 }</style>${page("transform: translateY(0px)", NIGHT)}`;
      engine = await audit("aa", [contrast]);

      await expect(along(["translateY(-300px)"])).resolves.toStrictEqual([
        "review",
      ]);

      await scrolledBy(FAR_SCROLL * 2);
      styled("#layer", "transform: translateY(-20px)");
      document.querySelector("#frame")?.classList.add("dim");

      await vi.waitFor(async () => {
        await expect(answer()).resolves.toStrictEqual([]);
      }, 3000);
    }
  );

  it("does not listen to scrolls once the engine has stopped", async () => {
    document.body.innerHTML = page("transform: translateY(150px)", DUSK);
    styled("#text", "color: rgb(51, 51, 51)");
    engine = await audit("aa", [contrast]);

    await expect(answer()).resolves.toStrictEqual(["review"]);

    engine.stop();
    await scrolledBy(FAR_SCROLL);

    const added = vi.spyOn(window, "addEventListener");

    window.dispatchEvent(new Event("scroll"));
    await sleep(SCROLL_QUIET_MS * 2);

    expect(added).not.toHaveBeenCalled();
    added.mockRestore();
  });

  it.skipIf(!REPLAYS).each(["translate(0px, 0px)", "none"])(
    "has no question left once it has arrived at %s on its own",
    async (end) => {
      document.body.innerHTML = page(
        "left: 10px; top: 10px; width: 300px; height: 180px",
        HALVES,
        { top: 30 }
      );

      engine = await audit("aa", [contrast]);

      await expect(answer()).resolves.toStrictEqual([]);

      await sleep(EASED_MS);

      for (const spot of ["translate(0px, 60px)", "translate(0px, 30px)"]) {
        styled("#layer", `transform: ${spot}`);
        await answer();
      }

      styled("#layer", `transform: ${end}`);

      await vi.waitFor(async () => {
        await expect(answer()).resolves.toStrictEqual([]);
      }, 3000);
    }
  );

  it.skipIf(!REPLAYS)(
    "forgets the question once the page scrolls and it stays where it is",
    async () => {
      document.body.innerHTML = page("transform: translateY(0px)", HALVES);
      engine = await audit("aa", [contrast]);

      await expect(
        along(["translateY(-300px)", "translateY(-20px)"])
      ).resolves.toStrictEqual(["review", "review"]);

      await scrolledBy(FAR_SCROLL * 2);

      await vi.waitFor(async () => {
        await expect(answer()).resolves.toStrictEqual([]);
      }, 3000);
    }
  );
});
