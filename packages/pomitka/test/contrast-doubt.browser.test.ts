import { afterEach, describe, expect, it } from "vitest";

import { rechecksPending } from "../src/core/later";
import { DOUBT_MS, contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, sleep } from "./helpers";
import { settle } from "./settle";

const engines: Engine[] = [];

const underCover = (color: string): string => `
  <div style="position: relative; background: rgb(255, 255, 255); font: 16px/24px Arial">
    <p id="word" style="margin: 0; color: ${color}">Latest topics</p>
    <div id="cover" style="display: none; position: absolute; left: -100px; top: -20px; width: 400px; height: 64px; transform: perspective(300px) rotateY(30deg); filter: hue-rotate(20deg); background: rgba(120, 120, 120, 0.6)"></div>
  </div>`;

const spaced = (): string =>
  `<div style="padding: 60px 0">${underCover("rgb(17, 17, 17)")}</div>`;

describe("contrast of passed text under a new cover", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("asks about a text that passes only once a new cover has stayed over it", async () => {
    document.body.innerHTML = underCover("rgb(17, 17, 17)");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const tiers = (): string[] =>
      [...engine.issues.values()].map((issue) => issue.tier);
    const seen: string[] = [];
    const stop = engine.subscribe(() => {
      seen.push(...tiers());
    });
    const cover = document.querySelector<HTMLElement>("#cover");

    if (cover === null) {
      throw new Error("no cover");
    }

    cover.style.display = "block";
    await sleep(DOUBT_MS / 2);
    cover.style.display = "none";
    await sleep(DOUBT_MS);
    stop();

    expect(seen).toStrictEqual([]);

    cover.style.display = "block";
    await expect.poll(tiers, { timeout: 5000 }).toStrictEqual(["review"]);
  });

  it("settles on a page where a cover keeps moving from text to text", async () => {
    document.body.innerHTML = [0, 1, 2, 3].map(spaced).join("");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const covers = [...document.querySelectorAll<HTMLElement>("#cover")];
    let calm = 0;
    let turn = 0;

    const timer = window.setInterval(() => {
      turn += 1;

      for (const [at, cover] of covers.entries()) {
        cover.style.display = at === turn % covers.length ? "block" : "none";
      }
    }, DOUBT_MS / 1.5);

    try {
      await expect.poll(() => rechecksPending(), { timeout: 5000 }).toBe(true);

      await expect
        .poll(
          () => {
            calm = rechecksPending() ? 0 : calm + 1;

            return calm;
          },
          { interval: 100, timeout: 9000 }
        )
        .toBeGreaterThan(9);
    } finally {
      window.clearInterval(timer);
    }
  });

  it("does not settle before it has asked about every text that stays covered", async () => {
    document.body.innerHTML = [0, 1, 2, 3, 4, 5].map(spaced).join("");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    for (const cover of document.querySelectorAll<HTMLElement>("#cover")) {
      cover.style.display = "block";
      // eslint-disable-next-line no-await-in-loop
      await sleep(DOUBT_MS / 1.5);
    }

    await settle(engine);
    expect(engine.issues.size).toBe(6);
  });
});
