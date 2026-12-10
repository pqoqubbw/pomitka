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

  it.each(["1", "0.8"])(
    "settles with a review when a script keeps flipping the opacity between 0.6 and %s",
    async (other) => {
      document.body.innerHTML = `<p id="blink" style="color:#777">Blinking</p>`;

      const blink = document.querySelector<HTMLElement>("#blink");
      const timer = window.setInterval(() => {
        if (blink) {
          blink.style.opacity = blink.style.opacity === "0.6" ? other : "0.6";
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
        ]).toStrictEqual([true, [`review:${REVEAL}`]]);
      } finally {
        window.clearInterval(timer);
        instance.destroy();
      }
    },
    20_000
  );

  it.each([
    ["fails", "0.6", "rgb(119, 119, 119)"],
    ["passes", "0.6", "rgb(89, 89, 89)"],
    ["fails", "1", "rgb(119, 119, 119)"],
  ])(
    "reviews text a script flips away and back between checks when it %s at the opacity it ends on, starting at %s",
    async (_, start, color) => {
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
            expect(reasons(engine)).toStrictEqual([`blink:review:${REVEAL}`]);
          },
          { interval: 50, timeout: SCRIPT_BUDGET_MS * 2 }
        );
      } finally {
        window.clearInterval(timer);
      }

      expect(
        [...seen].filter((reason) => !reason.includes("review"))
      ).toStrictEqual([]);
    },
    20_000
  );
});
