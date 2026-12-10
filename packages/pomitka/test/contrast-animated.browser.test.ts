import { afterEach, describe, expect, it, vi } from "vitest";

import { createPomitka } from "../src";
import {
  FIRST_QUIET_MS,
  SCRIPT_BUDGET_MS,
  contrast,
} from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const MOVING = "the text is animating, so its colors may still change";

const REVEAL = "a script sets its opacity, so it may still be fading in";

const RANGE =
  "its opacity is animated, and it passes at only some of the values";

const FADE_STEP_MS = 100;

const CLASS_STEP_MS = 400;

const PAST_BUDGET_TOGGLES = Math.ceil(SCRIPT_BUDGET_MS / CLASS_STEP_MS) + 3;

const FRAME_MS = 16;

const PAST_BUDGET_FRAMES = Math.ceil(SCRIPT_BUDGET_MS / FRAME_MS) + 60;

const ROWS = 200;

const reasons = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.tier}:${issue.reason ?? ""}`)
    .toSorted();

const NO_VIEW_TIMELINE = !CSS.supports("animation-timeline: view()");

describe("contrast while an entrance animation runs", () => {
  let current: Engine | null = null;

  afterEach(() => {
    current?.stop();
    current = null;
    document.body.replaceChildren();
  });

  it("does not wait on a decorative svg burst away from the text", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(253, 253, 252); font: 16px/24px sans-serif">
        <p id="plain" style="margin: 0; color: rgb(119, 119, 119)">Gray line</p>
        <svg width="12" height="12"><circle id="spark" cx="6" cy="6" r="4"></circle></svg>
        <section id="faded"><p id="near" style="margin: 0; color: rgb(0, 0, 0)">Fades in</p></section>
      </div>`;

    document
      .querySelector("#spark")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 3000 });

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(engine.loading()).toBe(false);

    document
      .querySelector("#faded")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 3000 });

    expect(engine.loading()).toBe(true);
  });

  it("checks the text again once a one-shot animation ends", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes calm-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes pulse { from { opacity: 0.2; } to { opacity: 1; } }
      </style>
      <div style="background: rgb(253, 253, 252); font: 16px/24px sans-serif">
        <section style="animation: calm-in 600ms ease 100ms both"><h2 id="css" style="margin: 0; color: rgb(0, 0, 0)">Work</h2></section>
        <section id="waapi-box"><p id="waapi" style="margin: 0; color: rgb(0, 0, 0)">Faster app launch</p></section>
        <section style="animation: calm-in 600s linear"><p id="slow" style="margin: 0; color: rgb(0, 0, 0)">Slow slide</p></section>
        <section style="animation: pulse 1s infinite alternate"><p id="loop" style="margin: 0; color: rgb(0, 0, 0)">Pulsing</p></section>
        <div style="transition: all 0s"><p id="plain" style="margin: 0; color: rgb(119, 119, 119)">Gray line</p></div>
      </div>`;

    document
      .querySelector("#waapi-box")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });

    const engine = await audit("aa", [contrast]);

    current = engine;

    const settled = [
      `loop:review:${RANGE}`,
      "plain:certain:",
      `slow:review:${MOVING}`,
    ];

    expect(engine.loading()).toBe(true);
    expect(reasons(engine)).toStrictEqual(settled);

    await vi.waitFor(
      () => {
        expect(engine.loading()).toBe(false);
      },
      { interval: 50, timeout: 4000 }
    );

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual(settled);
  });

  it("keeps each verdict while a finite fade replays over the text", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="card-a"><p id="dim" style="margin: 0; color: rgb(150, 150, 150)">Lovable builds its platform</p></div>
        <div id="card-b"><p id="ok" style="margin: 0; color: rgb(10, 10, 10)">Read Lovable's story</p></div>
      </div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    const before = reasons(engine);

    expect(before).toStrictEqual(["dim:certain:"]);

    for (const id of ["#card-a", "#card-b"]) {
      document
        .querySelector(id)
        ?.animate([{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }], {
          duration: 600,
        });

      const box = document.querySelector<HTMLElement>(id);

      if (box) {
        box.dataset.step = "1";
      }
    }

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual(before);

    await vi.waitFor(
      () => {
        expect(engine.loading()).toBe(false);
      },
      { interval: 50, timeout: 4000 }
    );

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual(before);
  });

  it.each(["-0.2s", "-1.5s"])(
    "keeps text that fails whenever it shows certain at delay %s",
    async (delay) => {
      document.body.innerHTML = `
        <style>@keyframes blink { 0%, 49% { opacity: 0; } 50%, 100% { opacity: 1; } }</style>
        <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <div style="animation: blink 2s ${delay} infinite"><p id="blink" style="margin: 0; color: rgb(160, 160, 160)">Blinking</p></div>
        </div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(reasons(engine)).toStrictEqual(["blink:certain:"]);
    }
  );

  it("does not trust a looping fade whose start is the underlying opacity", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="pulse" style="opacity: 0.3"><p id="implicit" style="margin: 0; color: rgb(0, 0, 0)">Pulsing</p></div>
      </div>`;

    document.querySelector("#pulse")?.animate([{ opacity: 1 }], {
      direction: "alternate",
      duration: 1000,
      iterations: Number.POSITIVE_INFINITY,
    });

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(reasons(engine)).toStrictEqual([`implicit:review:${MOVING}`]);
  });

  it("judges text once a short fade is paused", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="host"></div>
      </div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    const host = document.querySelector("#host");

    host?.insertAdjacentHTML(
      "beforeend",
      `<div id="paused-box"><p id="paused" style="margin: 0; color: rgb(160, 160, 160)">Paused</p></div>`
    );

    const fade = document
      .querySelector("#paused-box")
      ?.animate([{ opacity: 1 }, { opacity: 0.9 }], { duration: 3000 });

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual([]);

    fade?.pause();

    await vi.waitFor(
      () => {
        expect(reasons(engine)).toStrictEqual(["paused:certain:"]);
      },
      { interval: 100, timeout: 5000 }
    );
  });

  it("judges text inserted into a container that was already fading", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="fading"></div>
      </div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    const fading = document.querySelector("#fading");

    fading?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2500 });
    await engine.flushNow();

    fading?.insertAdjacentHTML(
      "beforeend",
      `<p id="late" style="margin: 0; color: rgb(160, 160, 160)">Arrived late</p>`
    );

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual([]);

    await vi.waitFor(
      () => {
        expect(reasons(engine)).toStrictEqual(["late:certain:"]);
      },
      { interval: 50, timeout: 5000 }
    );
  });

  it("waits for a script that steps opacity to finish before judging", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="stepped" style="opacity: 0"><p id="revealed" style="margin: 0; color: rgb(160, 160, 160)">Revealed</p></div>
      </div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    const box = document.querySelector<HTMLElement>("#stepped");
    const seen = new Set<string>();
    const poll = window.setInterval(() => {
      for (const reason of reasons(engine)) {
        seen.add(reason);
      }
    }, 20);

    for (let step = 1; step <= 6; step += 1) {
      window.setTimeout(() => {
        if (box) {
          box.style.opacity = String(step / 6);
        }
      }, step * 100);
    }

    try {
      await vi.waitFor(
        () => {
          expect(engine.loading()).toBe(false);
          expect(reasons(engine)).toStrictEqual(["revealed:certain:"]);
        },
        { interval: 50, timeout: 5000 }
      );
    } finally {
      window.clearInterval(poll);
    }

    expect(
      [...seen].filter((reason) => reason.includes("review"))
    ).toStrictEqual([]);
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

  it("keeps one verdict while a class toggles on text a script left at full opacity", async () => {
    document.body.innerHTML = `
      <style>.active { text-decoration: underline }</style>
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <p id="tab" style="margin: 0; color: rgb(119, 119, 119)">Active tab</p>
      </div>`;

    const tab = document.querySelector<HTMLElement>("#tab");

    if (tab) {
      tab.style.opacity = "1";
      tab.style.transform = "none";
    }

    const instance = createPomitka();
    const contrastOf = (): string[] =>
      instance
        .issues()
        .filter((issue) => issue.rule === "contrast")
        .map((issue) => `${issue.tier}:${issue.reason ?? ""}`);
    const seen = new Set<string>();
    let toggles = 0;
    const timer = window.setInterval(() => {
      toggles += 1;
      tab?.classList.toggle("active");

      for (const found of contrastOf()) {
        seen.add(found);
      }
    }, CLASS_STEP_MS);

    try {
      const quiet = await instance.settled(15_000);
      const first = contrastOf();

      await expect
        .poll(() => toggles >= PAST_BUDGET_TOGGLES, {
          interval: 100,
          timeout: 15_000,
        })
        .toBe(true);

      expect([quiet, first, contrastOf(), [...seen]]).toStrictEqual([
        true,
        ["certain:"],
        ["certain:"],
        ["certain:"],
      ]);
    } finally {
      window.clearInterval(timer);
      instance.destroy();
    }
  }, 30_000);

  it("keeps one verdict on rows a script moves every frame at full opacity", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        ${Array.from({ length: ROWS }, (_, index) => `<p class="row" style="margin: 0; color: rgb(119, 119, 119)">Row ${index}</p>`).join("")}
      </div>`;

    const rows = [...document.querySelectorAll<HTMLElement>(".row")];

    for (const row of rows) {
      row.style.opacity = "1";
    }

    const instance = createPomitka();
    const contrastOf = (): string[] =>
      instance
        .issues()
        .filter((issue) => issue.rule === "contrast")
        .map((issue) => `${issue.tier}:${issue.reason ?? ""}`);
    const seen = new Set<string>();
    let frames = 0;
    let frame = 0;

    const move = (): void => {
      frames += 1;

      for (const row of rows) {
        row.style.transform = `translateX(${frames % 2}px)`;
      }

      for (const found of contrastOf()) {
        seen.add(found);
      }

      frame = requestAnimationFrame(move);
    };

    frame = requestAnimationFrame(move);

    try {
      const quiet = await instance.settled(15_000);
      const first = contrastOf();
      const at = frames;

      await expect
        .poll(() => frames - at >= PAST_BUDGET_FRAMES, {
          interval: 100,
          timeout: 20_000,
        })
        .toBe(true);

      expect([
        quiet,
        first.length,
        new Set(first),
        new Set(contrastOf()),
        seen,
      ]).toStrictEqual([
        true,
        ROWS,
        new Set(["certain:"]),
        new Set(["certain:"]),
        new Set(["certain:"]),
      ]);
    } finally {
      cancelAnimationFrame(frame);
      instance.destroy();
    }
  }, 40_000);

  it("judges text under a still inline opacity after a short quiet wait", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="still"><p id="dimmed" style="margin: 0; color: rgb(0, 0, 0)">Dimmed</p></div>
      </div>`;

    const still = document.querySelector<HTMLElement>("#still");

    if (still) {
      still.style.opacity = "0.5";
    }

    const engine = await audit("aa", [contrast]);

    current = engine;

    const fading = reasons(engine);

    await new Promise((resolve) => {
      setTimeout(resolve, FIRST_QUIET_MS);
    });

    await engine.flushNow();

    expect([fading, reasons(engine)]).toStrictEqual([
      [],
      [`dimmed:review:${REVEAL}`],
    ]);

    await vi.waitFor(
      () => {
        expect(engine.loading()).toBe(false);
      },
      { interval: 20, timeout: 3000 }
    );
  });

  it("judges a resting scroll fade over its keyframe opacities", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes soft { from { opacity: 0.95; } to { opacity: 1; } }
        @keyframes deep { from { opacity: 0.3; } to { opacity: 1; } }
        .soft { animation: soft linear; animation-timeline: --nowhere; }
        .deep { animation: deep linear; animation-timeline: --nowhere; }
      </style>
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <p id="soft" class="soft" style="margin: 0; color: rgb(10, 10, 10)">Soft</p>
        <p id="deep" class="deep" style="margin: 0; color: rgb(10, 10, 10)">Deep</p>
      </div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(reasons(engine)).toStrictEqual(
      CSS.supports("animation-timeline: --nowhere")
        ? [`deep:review:${RANGE}`]
        : []
    );
  });

  it("judges the text again once a script that ran past the budget goes quiet", async () => {
    document.body.innerHTML = `<p id="blink" style="color:#777">Blinking</p>`;

    const blink = document.querySelector<HTMLElement>("#blink");
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;

      if (blink) {
        blink.style.opacity = String(0.4 + step / 100);
      }
    }, 100);
    const instance = createPomitka();
    const contrastOf = (): string[] =>
      instance
        .issues()
        .filter((issue) => issue.rule === "contrast")
        .map((issue) => `${issue.tier}:${issue.reason ?? ""}`);

    try {
      const quiet = await instance.settled();

      expect([quiet, contrastOf()]).toStrictEqual([true, [`review:${REVEAL}`]]);

      window.clearInterval(timer);

      if (blink) {
        blink.style.opacity = "1";
      }

      await vi.waitFor(
        () => {
          expect(contrastOf()).toStrictEqual(["certain:"]);
        },
        { interval: 100, timeout: 4000 }
      );
    } finally {
      window.clearInterval(timer);
      instance.destroy();
    }
  }, 25_000);

  it("follows the ancestor that is fading now, not one that faded before", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="outer"><div id="inner"><p id="deep" style="margin: 0; color: rgb(110, 110, 110)">Deep</p></div></div>
      </div>`;

    const outer = document.querySelector<HTMLElement>("#outer");
    const inner = document.querySelector<HTMLElement>("#inner");

    if (inner) {
      inner.style.opacity = "0.5";
    }

    const engine = await audit("aa", [contrast]);

    current = engine;

    if (inner) {
      inner.style.opacity = "1";
    }

    await vi.waitFor(
      () => {
        expect(engine.loading()).toBe(false);
      },
      { interval: 20, timeout: 4000 }
    );

    const seen = new Set<string>();
    const poll = window.setInterval(() => {
      for (const reason of reasons(engine)) {
        seen.add(reason);
      }
    }, 20);

    try {
      for (let step = 1; step <= 4; step += 1) {
        if (outer) {
          outer.style.opacity = String(1 - step / 10);
        }

        await new Promise((resolve) => {
          setTimeout(resolve, FADE_STEP_MS);
        });
      }

      await vi.waitFor(
        () => {
          expect(engine.loading()).toBe(false);
        },
        { interval: 50, timeout: 5000 }
      );
    } finally {
      window.clearInterval(poll);
    }

    expect(
      [...seen].filter((seenAs) => seenAs.includes("certain"))
    ).toStrictEqual([]);
  });

  it("reviews text a script leaves half faded once the style goes quiet", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="half"><p id="halfway" style="margin: 0; color: rgb(0, 0, 0)">Halfway</p></div>
      </div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    const box = document.querySelector<HTMLElement>("#half");

    if (box) {
      box.style.opacity = "0.5";
    }

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual([]);

    await vi.waitFor(
      () => {
        expect(reasons(engine)).toStrictEqual([`halfway:review:${REVEAL}`]);
      },
      { interval: 50, timeout: 4000 }
    );
  });

  it.skipIf(NO_VIEW_TIMELINE)(
    "judges a carousel card dimmed by its scroll position over every opacity it can take",
    async () => {
      document.body.innerHTML = `
        <style>
          @keyframes card-dim { 0% { opacity: 0.4; } 40% { opacity: 1; } 60% { opacity: 1; } 100% { opacity: 0.4; } }
          .card-dim { animation: card-dim linear both; animation-timeline: view(inline); }
        </style>
        <div id="track" style="display: flex; gap: 16px; width: 600px; overflow-x: auto; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <div class="card-dim" style="flex: 0 0 400px"><p id="one" style="margin: 0; color: rgb(10, 10, 10)">Lovable</p></div>
          <div class="card-dim" style="flex: 0 0 400px"><p id="two" style="margin: 0; color: rgb(150, 150, 150)">Kalshi powers its docs</p></div>
          <div class="card-dim" style="flex: 0 0 400px"><p id="three" style="margin: 0; color: rgb(10, 10, 10)">Decagon</p></div>
        </div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      const expected = [
        `one:review:${RANGE}`,
        `three:review:${RANGE}`,
        "two:certain:",
      ];

      expect(reasons(engine)).toStrictEqual(expected);

      document.querySelector("#track")?.scrollTo({ left: 300 });
      const track = document.querySelector<HTMLElement>("#track");

      if (track) {
        track.dataset.step = "1";
      }

      await engine.flushNow();

      expect(reasons(engine)).toStrictEqual(expected);
    }
  );

  it.skipIf(NO_VIEW_TIMELINE)(
    "keeps the verdict for text a scroll timeline tints after the scroll leaves its range",
    async () => {
      document.body.innerHTML = `
        <style>
          @keyframes ink { from { color: rgb(10, 10, 10); } to { color: rgb(200, 200, 200); } }
          @keyframes paper { from { background-color: rgb(255, 255, 255); } to { background-color: rgb(150, 150, 150); } }
          @keyframes haze { from { filter: none; } to { filter: brightness(3); } }
          @keyframes dim { from { opacity: 0.3; } to { opacity: 1; } }
          @keyframes fill { from { -webkit-text-fill-color: rgb(10, 10, 10); } to { -webkit-text-fill-color: rgb(200, 200, 200); } }
          @keyframes calm-ink { from { color: rgb(10, 10, 10); } to { color: rgb(200, 200, 200); } }
          @media (prefers-reduced-motion: reduce) { @keyframes calm-ink { from { translate: 0; } to { translate: 0; } } }
          @keyframes rise { from { opacity: 0.3; width: 50%; } to { opacity: 1; width: 100%; } }
          .ink { animation: ink linear; animation-timeline: view(); animation-range: entry 0% entry 100%; }
          .paper { animation: paper linear; animation-timeline: view(); animation-range: exit 0% exit 100%; }
          .haze { animation: haze linear; animation-timeline: view(); animation-range: entry 0% entry 100%; }
          .dim { animation: dim linear; animation-timeline: view(); animation-range: entry 0% entry 100%; }
          .fill { animation: fill linear; animation-timeline: view(); animation-range: entry 0% entry 100%; }
          .calm-ink { animation: calm-ink linear; animation-timeline: --nowhere; }
          .rise { animation: rise linear; animation-timeline: view(); animation-range: entry 0% entry 100%; }
        </style>
        <div id="track" style="height: 200px; overflow-y: auto; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <div style="height: 1400px">
            <p id="ink" class="ink" style="margin: 0; color: rgb(10, 10, 10)">Ink</p>
            <p id="calm" class="calm-ink" style="margin: 0; color: rgb(10, 10, 10)">Calm</p>
            <p id="fill" class="fill" style="margin: 0; color: rgb(10, 10, 10)">Fill</p>
            <div class="rise"><p id="rise" style="margin: 0; color: rgb(10, 10, 10)">Rise</p></div>
            <div class="paper"><p id="paper" style="margin: 0; color: rgb(110, 110, 110)">Paper</p></div>
            <div class="haze"><p id="haze" style="margin: 0; color: rgb(60, 60, 60)">Haze</p></div>
            <div style="height: 600px"></div>
            <div class="dim"><p id="dim" style="margin: 0; color: rgb(10, 10, 10)">Dim</p></div>
            <p id="steady" style="margin: 0; color: rgb(150, 150, 150)">Steady</p>
          </div>
        </div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      const track = document.querySelector<HTMLElement>("#track");
      const expected = [
        `calm:review:${MOVING}`,
        `dim:review:${RANGE}`,
        `fill:review:${MOVING}`,
        `haze:review:${MOVING}`,
        `ink:review:${MOVING}`,
        `paper:review:${MOVING}`,
        `rise:review:${MOVING}`,
        "steady:certain:",
      ];
      const seen = [reasons(engine)];

      for (const top of [1200, 0]) {
        const { passes } = engine.stats;

        await new Promise((resolve) => {
          track?.addEventListener("scroll", resolve, { once: true });
          track?.scrollTo({ top });
        });

        engine.rescan();

        await vi.waitFor(
          async () => {
            await engine.flushNow();
            expect(engine.stats.passes).toBeGreaterThan(passes);
          },
          { interval: 100, timeout: 4000 }
        );

        seen.push(reasons(engine));
      }

      expect(seen).toStrictEqual([expected, expected, expected]);
    }
  );
});
