import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 20, timeout: 5000 };

const AWAY = [{ transform: "translateX(400px)" }, { transform: "none" }];

const NEAR = [
  { transform: "translateX(-104px)" },
  { transform: "translateX(-100px)" },
];

const SLIDES = 8;

const SLIDE_MS = 450;

const carousel = (gap: number): void => {
  document.body.innerHTML = `<div style="display: flex; width: 340px; margin: 40px"><button aria-label="Previous" style="width: 14px; height: 30px; border: 0; padding: 0"></button><div style="overflow: hidden; width: 300px; height: 60px"><a href="#deal" style="display: block; margin-left: ${gap}px; width: 120px; height: 30px">Cups</a></div></div>`;
};

const wrapperOf = (): Element => {
  const [wrapper] = document.body.children;

  if (wrapper === undefined) {
    throw new Error("the carousel is missing");
  }

  return wrapper;
};

const buttonOf = (): HTMLElement => {
  const button = document.querySelector("button");

  if (button === null) {
    throw new Error("the button is missing");
  }

  return button;
};

const slideOf = (): HTMLElement => {
  const slide = document.querySelector("a");

  if (slide === null) {
    throw new Error("the slide is missing");
  }

  return slide;
};

const tiersOf = (engine: Engine): string[] =>
  [...engine.issues.values()].map(({ tier }) => tier);

describe("target size beside a moving neighbor", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("keeps a failure while the slide beside it moves, then checks again (wir-machen-druck.de)", async () => {
    carousel(0);
    engine = await audit("aa", [target]);

    const live = engine;

    expect(tiersOf(live)).toStrictEqual(["certain"]);

    const slide = slideOf();
    const moving = slide.animate(AWAY, 60_000);

    slide.append(document.createElement("b"));
    await live.flushNow();

    expect(tiersOf(live)).toStrictEqual(["certain"]);

    slide.style.transform = "translateX(400px)";
    moving.finish();

    await expect.poll(() => tiersOf(live), POLL).toStrictEqual([]);
  });

  it("stays quiet while a slide passes by, then reports the one that stops there", async () => {
    carousel(100);
    engine = await audit("aa", [target]);

    const live = engine;

    expect(tiersOf(live)).toStrictEqual([]);

    const slide = slideOf();
    const moving = slide.animate(NEAR, 60_000);

    slide.append(document.createElement("b"));
    await live.flushNow();

    expect(tiersOf(live)).toStrictEqual([]);

    slide.style.transform = "translateX(-100px)";
    moving.finish();

    await expect.poll(() => tiersOf(live), POLL).toStrictEqual(["certain"]);
  });

  it.each([
    [
      "the button grew",
      0,
      ["certain"],
      () => {
        buttonOf().style.width = "44px";
      },
      [],
    ],
    [
      "the slide went away",
      0,
      ["certain"],
      () => {
        slideOf().remove();
      },
      [],
    ],
    [
      "the slide moved next to the button",
      100,
      [],
      () => {
        slideOf().style.marginLeft = "0";
      },
      ["certain"],
    ],
  ])(
    "gives the new answer once a fade ends when %s during it",
    async (_what, gap, before, change, after) => {
      carousel(gap);
      engine = await audit("aa", [target]);

      const live = engine;

      expect(tiersOf(live)).toStrictEqual(before);

      const fade = wrapperOf().animate([{ opacity: 0.4 }, { opacity: 1 }], 300);

      change();
      await live.flushNow();

      expect(tiersOf(live)).toStrictEqual(before);

      await fade.finished;

      await expect.poll(() => tiersOf(live), POLL).toStrictEqual(after);
    }
  );

  it("keeps a failure over many slides in a page that never rests", async () => {
    carousel(0);
    engine = await audit("aa", [target]);

    const live = engine;
    const slide = slideOf();

    wrapperOf().animate([{ opacity: 0.9 }, { opacity: 1 }], 60_000);

    const answers: string[][] = [];

    for (let turn = 0; turn < SLIDES; turn += 1) {
      const moving = slide.animate(AWAY, SLIDE_MS);

      slide.append(document.createElement("b"));
      // eslint-disable-next-line no-await-in-loop
      await live.flushNow();
      answers.push(tiersOf(live));
      // eslint-disable-next-line no-await-in-loop
      await moving.finished;
      slide.append(document.createElement("b"));
      // eslint-disable-next-line no-await-in-loop
      await live.flushNow();
      answers.push(tiersOf(live));
    }

    expect(new Set(answers.flat())).toStrictEqual(new Set(["certain"]));
    expect(answers.every(({ length }) => length === 1)).toBe(true);
  });

  it("forgets the answer of a menu that closed before it opens again", async () => {
    carousel(0);
    engine = await audit("aa", [target]);

    const live = engine;
    const menu = wrapperOf();

    menu.setAttribute("style", "display: none");

    await expect.poll(() => tiersOf(live), POLL).toStrictEqual([]);

    const seen: string[] = [];
    const stop = live.subscribe(() => {
      seen.push(...tiersOf(live));
    });

    menu.setAttribute("style", "display: flex; width: 340px; margin: 40px");
    slideOf().style.marginLeft = "100px";
    await menu.animate([{ opacity: 0.5 }, { opacity: 1 }], 2500).finished;
    stop();

    expect(seen).toStrictEqual([]);
  });

  it("does not wait for a slide that never stops", async () => {
    carousel(0);
    engine = await audit("aa", [target]);

    const live = engine;

    slideOf().animate([{ transform: "translateX(400px)" }, AWAY[0] ?? {}], {
      duration: 60_000,
      iterations: Infinity,
    });

    slideOf().append(document.createElement("b"));

    await expect.poll(() => tiersOf(live), POLL).not.toContain("certain");
  });
});
