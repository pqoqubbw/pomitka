import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const nextFrame = async (): Promise<number> =>
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });

const CARD = '<div class="card"><i></i><span>June 2025</span></div>';

describe("pinned layers and moving cards on real sites", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    window.scrollTo(0, 0);
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("keeps the verdict of a text above a sticky stage whose content slides up inside it (claimsorted.com)", async () => {
    document.body.innerHTML = `
      <div style="height: 200px"></div>
      <p style="margin: 0; color: rgb(170, 170, 170)" data-expect="contrast:certain">Delegated claims administrator</p>
      <div style="height: 200px"></div>
      <section style="height: 400vh">
        <div style="position: sticky; top: 0; height: 100vh; overflow: clip">
          <div style="position: absolute; top: -700px; left: 0; width: 100%; height: 60px; background: rgb(20, 20, 20)"></div>
        </div>
      </section>`;

    const running = await audit("aa", [contrast]);
    const seen = [mismatches(running, "aa")];

    engine = running;

    for (const top of [1500, 2200]) {
      window.scrollTo(0, top);
      running.rescan();
      await nextFrame();
      await running.flushNow();
      seen.push(mismatches(running, "aa"));
    }

    expect(seen).toStrictEqual([[], [], []]);
  });

  it("gives a text on its own card one verdict while a marquee carries it (okcredit.in, herondata.io)", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes run { to { transform: translateX(-600px); } }
        .track { display: flex; width: max-content; animation: run 1.2s linear infinite; }
        .card { display: flex; flex: none; align-items: center; gap: 1.5px; box-sizing: border-box; width: 200px; padding: 16px; border-radius: 16px; background: rgb(255, 255, 255); }
        .card i { flex: none; width: 40px; height: 40px; border-radius: 50%; background: rgb(33, 90, 200); }
        .card span { color: rgb(170, 170, 170); font: 14px/20px Arial; }
      </style>
      <div style="width: 300px; overflow: hidden; background: rgb(249, 250, 240)">
        <div class="track">${CARD.repeat(6)}</div>
      </div>`;

    const running = await audit("aa", [contrast]);
    const cards = [...document.querySelectorAll(".card span")];
    const seen = cards.map((): string[] => []);
    const [run] = document.getAnimations();

    engine = running;

    while (Number(run?.currentTime) < 1800) {
      running.rescan();
      await nextFrame();
      await running.flushNow();

      const tiers = new Map(
        [...running.issues.values()].map((issue) => [issue.el, issue.tier])
      );

      for (const [at, card] of cards.entries()) {
        const tier = tiers.get(card) ?? "none";

        if (seen[at]?.at(-1) !== tier) {
          seen[at]?.push(tier);
        }
      }
    }

    expect(
      [...new Set(seen.map((tiers) => tiers.join(" ")))].toSorted()
    ).toStrictEqual(["certain", "none", "none certain"]);
  });
});
