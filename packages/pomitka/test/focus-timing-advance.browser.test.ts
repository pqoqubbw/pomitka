import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { autoAdvance } from "../src/rules/auto-advance";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer } from "./helpers";

const LONG = 60_000;
const TICK_MS = 800;
const LASTS_MS = 5000;
const EVAL_MS = 250;
const MARGIN_MS = 50;
const ADVANCE_MS = LASTS_MS + TICK_MS + EVAL_MS + MARGIN_MS;
const POLL = { interval: 50, timeout: ADVANCE_MS + 2000 };

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id || issue.el.localName}:${issue.rule}:${issue.tier}`
    )
    .toSorted();

const timers: number[] = [];

const every = (ms: number, task: (tick: number) => void): void => {
  let tick = 0;

  timers.push(
    window.setInterval(() => {
      tick += 1;
      task(tick);
    }, ms)
  );
};

const SLIDES = (prefix: string, style: string): string =>
  [0, 1, 2]
    .map(
      (index) =>
        `<div id="${prefix}-${index}" class="slide${index === 0 ? " active" : ""}" style="${style}">slide ${index}</div>`
    )
    .join("");

const cycle =
  (selector: string): ((tick: number) => void) =>
  (tick) => {
    const slides = [...document.querySelectorAll(`${selector} > .slide`)];

    for (const [index, slide] of slides.entries()) {
      slide.classList.toggle("active", index === tick % slides.length);
    }
  };

const FADE_CSS =
  ".fade .slide { position: absolute; inset: 0; opacity: 0; } .fade .slide.active { opacity: 1; }";

let engine: Engine | null = null;

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  engine = await audit("aa", rules);

  return engine;
};

describe("live timing and route checks", () => {
  beforeEach(async () => {
    await parkPointer();
  });

  afterEach(() => {
    for (const id of timers) {
      clearInterval(id);
    }

    timers.length = 0;
    document.head.querySelector("style[data-test]")?.remove();
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  describe("auto advance", () => {
    it(
      "asks about slides that keep moving with no pause control",
      async () => {
        const style = document.createElement("style");

        style.dataset.test = "";
        style.textContent = FADE_CSS;
        document.head.append(style);

        const current = await run(
          `<div style="overflow: hidden; width: 200px; height: 80px"><div id="track" style="display: flex; width: 600px; height: 80px">${SLIDES("t", "flex: 0 0 200px")}</div></div>
           <div id="fade" class="fade" style="position: relative; width: 200px; height: 80px">${SLIDES("f", "")}</div>
           <section aria-roledescription="carousel" aria-label="news"><div id="news" style="width: 200px; height: 80px">${SLIDES("n", "height: 80px")}</div><button>next slide</button></section>`,
          [autoAdvance]
        );

        await userEvent.click(element("#fade"));

        every(TICK_MS, (tick) => {
          element("#track").style.transform =
            `translateX(-${(tick % 3) * 200}px)`;

          cycle("#fade")(tick);

          for (const [index, slide] of [
            ...document.querySelectorAll("#news > .slide"),
          ].entries()) {
            slide.toggleAttribute("hidden", index !== tick % 3);
          }
        });

        for (const slide of document.querySelectorAll(
          "#news > .slide:not(.active)"
        )) {
          slide.toggleAttribute("hidden", true);
        }

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual([
            "fade:auto-advance:review",
            "news:auto-advance:review",
            "track:auto-advance:review",
          ]);
      },
      LONG
    );

    it(
      "stays quiet with a pause button, flashing rows, lazy images or a short run",
      async () => {
        const style = document.createElement("style");

        style.dataset.test = "";
        style.textContent = `${FADE_CSS} .up { color: green; } .lazy { opacity: 0; } .lazy.loaded { opacity: 1; }`;
        document.head.append(style);

        const current = await run(
          `<div class="embla"><div style="overflow: hidden; width: 200px; height: 80px"><div id="embla" style="display: flex; width: 600px; height: 80px">${SLIDES("e", "flex: 0 0 200px")}</div></div><button aria-label="Stop autoplay">||</button></div>
           <div><div id="toggle" class="fade" style="position: relative; width: 200px; height: 80px">${SLIDES("g", "")}</div><button aria-pressed="true">autoplay</button></div>
           <table><tbody id="rows"><tr><td>acme</td><td>12</td></tr><tr><td>globex</td><td>14</td></tr><tr><td>initech</td><td>9</td></tr></tbody></table>
           <div id="gallery" style="display: flex; width: 300px; height: 80px">${[0, 1, 2, 3].map((index) => `<img id="i-${index}" class="lazy" alt="photo ${index}" style="width: 60px; height: 60px">`).join("")}</div>
           <div id="short" class="fade" style="position: relative; width: 200px; height: 80px">${SLIDES("s", "")}</div>`,
          [autoAdvance]
        );

        every(TICK_MS, (tick) => {
          element("#embla").style.transform =
            `translateX(-${(tick % 3) * 200}px)`;

          cycle("#toggle")(tick);

          for (const [index, row] of [...element("#rows").children].entries()) {
            row.classList.toggle("up", (index + tick) % 2 === 0);
          }

          element(`#i-${Math.min(tick, 3)}`).classList.add("loaded");

          if (tick < 3) {
            cycle("#short")(tick);
          }
        });

        await pause(ADVANCE_MS);
        await current.flushNow();

        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });
});
