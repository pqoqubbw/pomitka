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

const carousel = (gap: number): void => {
  document.body.innerHTML = `<div style="display: flex; width: 340px; margin: 40px"><button aria-label="Previous" style="width: 14px; height: 30px; border: 0; padding: 0"></button><div style="overflow: hidden; width: 300px; height: 60px"><a href="#deal" style="display: block; margin-left: ${gap}px; width: 120px; height: 30px">Cups</a></div></div>`;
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
