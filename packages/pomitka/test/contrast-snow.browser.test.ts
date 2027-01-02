import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

type Draw = (pen: CanvasRenderingContext2D, now: number) => void;

const WIDE = 320;

const TALL = 160;

const flakes =
  (size: number, speed: number): Draw =>
  (pen, now) => {
    pen.fillStyle = "rgba(255, 255, 255, 0.8)";

    for (let at = 0; at < 24; at += 1) {
      pen.beginPath();

      pen.arc(
        (at * 67) % WIDE,
        (at * 41 + (now * speed) / 1000) % TALL,
        size / 2,
        0,
        Math.PI * 2
      );

      pen.fill();
    }
  };

const stars: Draw = (pen, now) => {
  pen.fillStyle = "rgba(255, 255, 255, 0.8)";

  for (const [x, y] of [
    [20, 10],
    [44, 20],
    [120, 60],
    [190, 30],
    [240, 120],
    [280, 100],
  ] as const) {
    pen.fillRect(x, (y + (now * 60) / 1000) % TALL, 22, 22);
  }
};

const gust: Draw = (pen, now) => {
  flakes(now > 900 && now < 1250 ? 70 : 5, 60)(pen, now);
};

const SCENES: Readonly<Record<string, { draw: Draw; expect: string }>> = {
  ball: { draw: flakes(70, 60), expect: "contrast:review" },
  dim: { draw: flakes(5, 60), expect: "contrast:certain" },
  falling: { draw: flakes(5, 60), expect: "" },
  gust: { draw: gust, expect: "" },
  hanging: { draw: flakes(5, 0), expect: "contrast:review" },
  stars: { draw: stars, expect: "" },
};

const PULSE = `<style>
  @keyframes pulse { to { transform: scale(1.4); } }
  #falling { animation: pulse 1s infinite alternate; }
</style>`;

const sceneOf = (name: string, verdict: string): string => `
  <div style="position: relative; isolation: isolate; width: ${WIDE}px; height: ${TALL}px; background: #20124d">
    <p style="position: absolute; inset: 0; margin: 0; font: 16px/20px Arial; color: ${name === "dim" ? "#55467f" : "#fff"}" ${verdict === "" ? "" : `data-expect="${verdict}"`}>${"Snow falls over the words of this page. ".repeat(5)}</p>
    <canvas id="${name}" width="${WIDE}" height="${TALL}" style="position: absolute; inset: 0; z-index: 9; pointer-events: none"></canvas>
  </div>`;

describe("contrast under snow drawn on a canvas", () => {
  let engine: Engine | null = null;
  let frame = 0;

  const play = (names: readonly string[]): Map<string, Draw> => {
    const draws = new Map(
      names.map((name) => [name, SCENES[name]?.draw ?? flakes(5, 60)])
    );

    const start = Number(document.timeline.currentTime);

    const paint = (now: number): void => {
      for (const [name, draw] of draws) {
        const pen = document
          .querySelector<HTMLCanvasElement>(`#${name}`)
          ?.getContext("2d");

        if (pen) {
          pen.clearRect(0, 0, WIDE, TALL);
          draw(pen, now - start);
        }
      }

      frame = requestAnimationFrame(paint);
    };

    paint(Number(document.timeline.currentTime));

    return draws;
  };

  afterEach(() => {
    cancelAnimationFrame(frame);
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("does not count small flakes that keep falling, and asks about large or resting shapes (faber.de)", async () => {
    document.body.innerHTML = Object.entries(SCENES)
      .map(([name, { expect: verdict }]) => sceneOf(name, verdict))
      .join("");

    play(Object.keys(SCENES));

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("finds snow that was paused or hidden when the page was first checked", async () => {
    document.body.innerHTML = sceneOf("hanging", "") + sceneOf("falling", "");

    const hidden = document.querySelector<HTMLCanvasElement>("#falling");

    hidden?.style.setProperty("display", "none");

    const draws = play(["hanging", "falling"]);

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);

    expect(tiers()).toStrictEqual(["review"]);

    draws.set("hanging", flakes(5, 60));
    hidden?.style.removeProperty("display");

    await expect.poll(tiers, { timeout: 8000 }).toStrictEqual([]);
  });

  it("reads snow on a canvas that keeps changing its size", async () => {
    document.body.innerHTML = PULSE + sceneOf("falling", "");
    play(["falling"]);

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks again once the snow turns into something large", async () => {
    document.body.innerHTML = sceneOf("falling", "");

    const draws = play(["falling"]);

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);

    expect(tiers()).toStrictEqual([]);

    draws.set("falling", flakes(70, 60));

    await expect.poll(tiers, { timeout: 8000 }).toStrictEqual(["review"]);
  });
});
