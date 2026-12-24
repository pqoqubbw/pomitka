import { afterEach, describe, expect, it, vi } from "vitest";

import { createPomitka } from "../src";
import { SCRIPT_BUDGET_MS, contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const REVEAL = "a script sets its opacity, so it may still be fading in";

const FADE_STEP_MS = 100;

const reasons = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.tier}:${issue.reason ?? ""}`)
    .toSorted();

describe("contrast while a script keeps changing the opacity", () => {
  let current: Engine | null = null;

  afterEach(() => {
    current?.stop();
    current = null;
    document.body.replaceChildren();
  });

  it.each([
    ["0.6", "1", "#555", [`review:${REVEAL}`]],
    ["0.6", "0.8", "#555", [`review:${REVEAL}`]],
    ["0.6", "0.8", "#777", ["certain:"]],
    ["0", "1", "#555", []],
  ])(
    "settles when a script keeps flipping the opacity between %s and %s on %s",
    async (one, other, color, verdicts) => {
      document.body.innerHTML = `<p id="blink" style="color:${color}">Blinking</p>`;

      const blink = document.querySelector<HTMLElement>("#blink");
      const timer = window.setInterval(() => {
        if (blink) {
          blink.style.opacity = blink.style.opacity === one ? other : one;
        }
      }, 100);
      const instance = createPomitka();

      try {
        const quiet = await instance.settled(15_000);

        expect([
          quiet,
          instance
            .issues()
            .filter((issue) => issue.rule === "contrast")
            .map((issue) => `${issue.tier}:${issue.reason ?? ""}`),
        ]).toStrictEqual([true, verdicts]);
      } finally {
        window.clearInterval(timer);
        instance.destroy();
      }
    },
    20_000
  );

  it.each([
    ["fails", "0.6", "rgb(119, 119, 119)", "certain:"],
    ["passes", "0.6", "rgb(89, 89, 89)", `review:${REVEAL}`],
    ["fails", "1", "rgb(119, 119, 119)", "certain:"],
  ])(
    "keeps one verdict for text a script flips away and back between checks when it %s at the opacity it ends on, starting at %s",
    async (_, start, color, verdict) => {
      document.body.innerHTML = `
        <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <p id="blink" style="margin: 0; color: ${color}">Blinking</p>
        </div>`;

      const blink = document.querySelector<HTMLElement>("#blink");

      if (blink) {
        blink.style.opacity = start;
      }

      const engine = await audit("aa", [contrast]);

      current = engine;

      const seen = new Set<string>();
      const timer = window.setInterval(() => {
        for (const reason of reasons(engine)) {
          seen.add(reason);
        }

        if (blink) {
          blink.style.opacity = "0.6";

          queueMicrotask(() => {
            queueMicrotask(() => {
              blink.style.opacity = "1";
            });
          });
        }
      }, FADE_STEP_MS);

      try {
        await vi.waitFor(
          () => {
            expect(reasons(engine)).toStrictEqual([`blink:${verdict}`]);
          },
          { interval: 50, timeout: SCRIPT_BUDGET_MS * 2 }
        );
      } finally {
        window.clearInterval(timer);
      }

      expect(
        [...seen].filter((reason) => reason !== `blink:${verdict}`)
      ).toStrictEqual([]);
    },
    20_000
  );
});
