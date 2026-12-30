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

const ticker = (id: string, run: string, color: string): string =>
  `<section style="width: 600px; height: 24px; overflow: hidden; background: rgb(34, 34, 34)"><div style="width: 9000px; animation: ticker ${run} linear"><p id="${id}" style="margin: 0; color: ${color}">Win a prize for subscribers</p></div></section>`;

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

  it("judges a line one long run carries along like an endless ticker (rf-hobby.cz)", async () => {
    document.body.innerHTML = `
      <style>@keyframes ticker { to { transform: translateX(-9000px); } }</style>
      <div style="font: 16px/24px sans-serif">
        ${ticker("light", "9443s 1s 1", "rgb(255, 255, 255)")}
        ${ticker("faint", "9443s 1s 1", "rgb(90, 90, 90)")}
        ${ticker("laps", "600s 20", "rgb(90, 90, 90)")}
        ${ticker("short", "20s 1", "rgb(255, 255, 255)")}
      </div>`;

    current = await audit("aa", [contrast]);

    expect(reasons(current)).toStrictEqual([
      "faint:certain:",
      "laps:certain:",
      `short:review:${MOVING}`,
    ]);
  });

  it("judges a ticker whose keyframes repeat one visibility, asks when they change the color (bndestem.nl)", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes ticker { from { transform: translateX(0); visibility: visible; } to { transform: translateX(-100%); visibility: visible; } }
        @keyframes tint { from { color: #fff; } to { color: #333; } }
      </style>
      <div style="font: 16px/24px sans-serif">
        ${ticker("light", "20s infinite", "rgb(255, 255, 255)")}
        ${ticker("faint", "20s infinite", "rgb(90, 90, 90)")}
        ${ticker("later", "20s 100s infinite", "rgb(90, 90, 90)")}
        <p id="tinted" style="margin: 0; animation: tint 20s linear infinite">Win a prize</p>
      </div>`;

    current = await audit("aa", [contrast]);

    expect(reasons(current)).toStrictEqual([
      "faint:certain:",
      "later:certain:",
      `tinted:review:${MOVING}`,
    ]);
  });

  it("judges the text where a long run leaves it", async () => {
    document.body.innerHTML = `
      <style>@keyframes shift { to { transform: translateX(200px); } }</style>
      <div style="position: relative; height: 24px; background: #fff; font: 16px/24px sans-serif">
        <div style="position: absolute; inset: 0 auto 0 0; width: 150px; background: #000"></div>
        <div id="run" style="position: relative; width: 100px; animation: shift 6000s linear forwards"><p id="line" style="margin: 0; color: #ccc">Win a prize</p></div>
      </div>`;

    current = await audit("aa", [contrast]);

    const before = reasons(current);

    document.querySelector("#run")?.getAnimations()[0]?.finish();

    await expect
      .poll(() => (current ? reasons(current) : []), { timeout: 4000 })
      .toStrictEqual(["line:certain:"]);

    expect(before).not.toContain("line:certain:");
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
    document.body.innerHTML = `<p id="blink" style="color:#555">Blinking</p>`;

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
          expect(contrastOf()).toStrictEqual([]);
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

  it.skipIf(NO_VIEW_TIMELINE)(
    "judges a text that fades in as it enters the screen where the fade ends (hadrius.com, deno.com)",
    async () => {
      document.body.innerHTML = `
        <style>
          @keyframes reveal { from { opacity: 0; translate: 0 24px; } to { opacity: 1; translate: none; } }
          @keyframes halfway { from { opacity: 0; } to { opacity: 0.4; } }
          @keyframes leave { from { opacity: 1; } to { opacity: 0.2; } }
          .reveal { animation: reveal linear both; animation-timeline: view(); animation-range: entry 0% entry 55%; }
          .slow { animation-range: cover 10% cover 60%; }
          .late { animation-range: cover 0% cover 90%; }
          .bare { animation-fill-mode: none; }
          .half { animation-name: halfway; }
          .leave { animation-name: leave; }
        </style>
        <div id="track" style="height: 300px; overflow-y: auto; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <div style="height: 700px"></div>
          <p id="shown" class="reveal" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Shown</p>
          <p id="faint" class="reveal" style="margin: 0 0 32px; color: rgb(150, 150, 150)">Faint</p>
          <p id="slow" class="reveal slow" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Slow</p>
          <div class="reveal"><p id="nested" class="reveal" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Nested</p></div>
          <p id="late" class="reveal late" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Late</p>
          <p id="bare" class="reveal bare" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Bare</p>
          <p id="half" class="reveal half" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Half</p>
          <p id="leave" class="reveal leave" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Leave</p>
          <div class="reveal" style="height: 900px"><p id="tall" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Tall</p></div>
          <div class="reveal" style="height: 900px; animation-range: cover 0% cover 40%"><p id="taller" style="margin: 0 0 32px; color: rgb(60, 60, 60)">Taller</p></div>
          <p id="end" class="reveal slow" style="margin: 0 0 32px; color: rgb(60, 60, 60)">End</p>
        </div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      await vi.waitFor(async () => {
        await engine.flushNow();
        expect(reasons(engine)).toContain("faint:certain:");
      });

      const track = document.querySelector<HTMLElement>("#track");
      const expected = [
        `bare:review:${RANGE}`,
        `end:review:${RANGE}`,
        "faint:certain:",
        "half:certain:",
        `late:review:${RANGE}`,
        `leave:review:${RANGE}`,
        `taller:review:${RANGE}`,
      ];
      const seen = [reasons(engine)];

      for (const top of [520, 0]) {
        await new Promise((resolve) => {
          track?.addEventListener("scroll", resolve, { once: true });
          track?.scrollTo({ top });
        });

        engine.rescan();
        await engine.flushNow();
        seen.push(reasons(engine));
      }

      expect(seen).toStrictEqual([expected, expected, expected]);
    }
  );

  it.skipIf(NO_VIEW_TIMELINE)(
    "judges a text that fades out as it leaves the screen where it is read (pango.ai, trellistech.com)",
    async () => {
      document.body.innerHTML = `
        <style>
          @keyframes leave { 0% { opacity: 1; } 60% { opacity: 0; } 100% { opacity: 0; } }
          @keyframes hop { 0% { opacity: 0.3; } 60% { opacity: 0.2; } 100% { opacity: 1; } }
          section { animation: leave linear(0 0%, 0.5 50%, 1 100%) both; animation-timeline: view(); animation-range: exit-crossing 0% exit-crossing 100%; }
          .soon { animation-range: entry 0% cover 100%; }
          .hop { animation-name: hop; }
          .back { animation-timing-function: linear(0, 1.4, 1); }
          .part { animation-name: part; }
          @keyframes part { 20% { opacity: 1; } 45% { opacity: 0; } }
          p { margin: 0 0 32px; color: rgb(60, 60, 60); }
        </style>
        <div id="track" style="height: 300px; overflow-y: auto; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <section><p id="hero">Hero</p><p id="faint" style="color: rgb(150, 150, 150)">Faint</p></section>
          <section class="back"><p id="back">Back</p></section>
          <section class="part"><p id="part">Part</p></section>
          <section id="scripted" style="animation: none; opacity: 1"><p id="gone">Scripted</p></section>
          <div style="height: 600px"></div>
          <section style="height: 400px"><p id="lower">Lower</p><p id="deep" style="margin-top: 260px">Deep</p></section>
          <section class="soon"><p id="soon">Soon</p></section>
          <section class="hop"><p id="hop">Hop</p></section>
          <div style="height: 900px"></div>
        </div>`;

      const scripted = document.querySelector("#scripted");

      if (scripted) {
        scripted.animate(
          [
            { offset: 0.2, opacity: 1 },
            { offset: 0.45, opacity: 0 },
          ],
          {
            easing: "linear(0 0%, 1 100%)",
            fill: "both",
            rangeEnd: "exit 100%",
            rangeStart: "exit 0%",
            timeline: new ViewTimeline({ subject: scripted }),
          }
        );
      }

      const engine = await audit("aa", [contrast]);

      current = engine;

      await vi.waitFor(async () => {
        await engine.flushNow();
        expect(reasons(engine)).toContain("faint:certain:");
      });

      const track = document.querySelector<HTMLElement>("#track");
      const expected = [
        `deep:review:${RANGE}`,
        "faint:certain:",
        `hop:review:${RANGE}`,
        `soon:review:${RANGE}`,
      ];
      const seen = [reasons(engine)];

      for (const top of [40, 900, 0]) {
        await new Promise((resolve) => {
          track?.addEventListener("scroll", resolve, { once: true });
          track?.scrollTo({ top });
        });

        engine.rescan();
        await engine.flushNow();
        seen.push(reasons(engine));
      }

      expect(seen).toStrictEqual([expected, expected, expected, expected]);
    }
  );

  it.skipIf(NO_VIEW_TIMELINE)(
    "judges a header that a scroll timeline tints where the page rests (allus.ai, taskade.com)",
    async () => {
      document.body.innerHTML = `
        <style>
          @keyframes tint { from { background-color: rgb(250, 250, 250); } to { background-color: rgb(20, 20, 20); } }
          header, #flow { animation: tint linear both; animation-timeline: scroll(root); animation-range: 0 160px; }
          header { position: sticky; top: 0; height: 60px; }
          p { margin: 0; color: rgb(60, 60, 60); font: 16px/24px sans-serif; }
        </style>
        <header><p id="link">Pricing</p><p id="faint" style="color: rgb(150, 150, 150)">Sign in</p></header>
        <div id="flow"><p id="text">In the page</p></div>
        <div style="height: 4000px"></div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      const expected = ["faint:certain:", `text:review:${MOVING}`];
      const seen = [reasons(engine)];

      for (const top of [100, 600, 0]) {
        await new Promise((resolve) => {
          window.addEventListener("scroll", resolve, { once: true });
          window.scrollTo(0, top);
        });

        engine.rescan();
        await engine.flushNow();
        seen.push(reasons(engine));
      }

      expect(seen).toStrictEqual([expected, expected, expected, expected]);
    }
  );

  it.skipIf(NO_VIEW_TIMELINE)(
    "ignores a page background that changes on scroll under an opaque section (sentry.io, plain.com)",
    async () => {
      document.body.innerHTML = `
        <style>
          @keyframes footer-ground { from { background-color: rgb(255, 255, 255); } to { background-color: rgb(25, 50, 39); } }
          #track { height: 300px; overflow-y: auto; font: 16px/24px sans-serif; animation: footer-ground steps(1) both; animation-timeline: scroll(self); }
          p { margin: 0; color: rgb(60, 60, 60); }
        </style>
        <div id="track">
          <section style="background: rgb(255, 255, 255)">
            <p id="card">On a white section</p>
            <p id="faint" style="color: rgb(150, 150, 150)">Faint on a white section</p>
          </section>
          <section style="background: rgba(255, 255, 255, 0.6)"><p id="sheer">On a sheer section</p></section>
          <p id="bare">On the page</p>
          <div style="height: 900px"></div>
        </div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      expect(reasons(engine)).toStrictEqual([
        `bare:review:${MOVING}`,
        "faint:certain:",
        `sheer:review:${MOVING}`,
      ]);
    }
  );

  it.skipIf(NO_VIEW_TIMELINE).each([
    [
      "a pseudo-element under the text",
      `#t::before { content: ""; position: absolute; z-index: -1; inset: 0; background: rgb(0, 0, 0); animation: reveal linear both; animation-timeline: view(); animation-range: cover 0% cover 40%; }`,
    ],
    [
      "a text that a later animation leaves faint",
      "#t { animation: reveal linear both, dim 0.01s forwards; animation-timeline: view(), auto; animation-range: cover 0% cover 40%, normal; }",
    ],
  ])("never credits a scroll reveal to %s", async (_, look) => {
    document.body.innerHTML = `
      <style>
        @keyframes reveal { from { opacity: 0; } to { opacity: 1; } }
        @keyframes dim { to { opacity: 0.3; } }
        #track { height: 300px; overflow-y: auto; background: rgb(255, 255, 255); font: 16px/24px Arial; }
        #t { position: relative; z-index: 0; margin: 500px 0 900px; color: rgb(51, 51, 51); }
        ${look}
      </style>
      <div id="track"><p id="t">Words that scroll into view</p></div>`;

    await Promise.all(
      document
        .getAnimations()
        .filter(({ timeline }) => timeline === document.timeline)
        .map(async ({ finished }) => await finished)
    );

    const engine = await audit("aa", [contrast]);
    const track = document.querySelector("#track");
    const seen = new Set<string>();

    current = engine;

    for (const top of [225, 250, 400, 225]) {
      await new Promise((resolve) => {
        track?.addEventListener("scroll", resolve, { once: true });
        track?.scrollTo({ top });
      });

      engine.rescan();
      await engine.flushNow();
      seen.add([...engine.issues.values()].map(({ tier }) => tier).join(","));
    }

    expect([...seen]).toStrictEqual(["review"]);
  });

  it("judges a gradient that slides behind or inside a text over all its tones (pave.com, zerotier.com, vite.dev)", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes slide { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
        .slide { background-size: 320% 320%; animation: slide 9s ease-in-out infinite; }
        .deep { background-image: linear-gradient(135deg, rgb(10, 26, 63), rgb(37, 87, 205), rgb(22, 48, 122)); }
        .mixed { background-image: linear-gradient(135deg, rgb(10, 26, 63), rgb(200, 210, 255)); }
        .once { background-repeat: no-repeat; background-size: 40% 100%; }
        .clip { background-clip: text; -webkit-background-clip: text; color: transparent; }
        .glow { position: relative; isolation: isolate; }
        .glow::before { content: ""; position: absolute; inset: 0; opacity: 0; background-image: linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255)); background-size: 150% 150%; animation: slide 9s linear infinite; }
        p { margin: 0; font: 16px/24px sans-serif; }
      </style>
      <div style="background: rgb(255, 255, 255)">
        <div class="slide deep"><p id="deep" style="color: rgb(255, 255, 255)">Ask the agent</p></div>
        <div class="slide deep"><p id="dim" style="color: rgb(40, 60, 90)">Dim on every tone</p></div>
        <div class="slide mixed"><p id="mixed" style="color: rgb(255, 255, 255)">Some tones fail</p></div>
        <div class="slide deep once"><p id="once" style="color: rgb(255, 255, 255)">One tile</p></div>
        <div class="slide mixed"><div style="background: rgb(255, 255, 255)"><p id="card" style="color: rgb(60, 60, 60)">On a card</p></div></div>
        <p id="ink" class="slide deep clip">Gradient words</p>
        <p id="pale" class="slide clip" style="background-image: linear-gradient(rgb(220, 220, 255), rgb(200, 210, 255))">Pale words</p>
        <div class="glow"><p id="glow" style="color: rgb(60, 60, 60)">Glow on hover</p></div>
      </div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(reasons(engine)).toStrictEqual([
      "dim:certain:",
      `mixed:review:${MOVING}`,
      `once:review:${MOVING}`,
      "pale:certain:",
    ]);
  });

  it.skipIf(NO_VIEW_TIMELINE)(
    "gives a revealed text over a picture the same answer before and after its reveal (hadrius.com)",
    async () => {
      const canvas = document.createElement("canvas");
      const paint = canvas.getContext("2d");

      canvas.width = 600;
      canvas.height = 200;

      if (paint) {
        paint.fillStyle = "rgb(238, 238, 238)";
        paint.fillRect(0, 0, 600, 200);
      }

      const wall = canvas.toDataURL("image/png");

      document.body.innerHTML = `
        <style>
          @keyframes reveal { from { opacity: 0; translate: 0 24px; } to { opacity: 1; translate: none; } }
          .reveal { animation: reveal linear both; animation-timeline: view(); animation-range: entry 0% entry 55%; }
        </style>
        <div id="track" style="height: 300px; overflow-y: auto; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <div style="height: 700px"></div>
          <div style="position: relative; height: 200px">
            <img alt="" width="600" height="200" style="position: absolute; inset: 0" src="${wall}">
            <h2 id="title" class="reveal" style="position: relative; margin: 0; color: rgb(60, 60, 60)">Built to scale</h2>
          </div>
          <div style="height: 700px"></div>
        </div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      const track = document.querySelector<HTMLElement>("#track");
      const seen: string[][] = [];

      for (const top of [1, 600, 0]) {
        await new Promise((resolve) => {
          track?.addEventListener("scroll", resolve, { once: true });
          track?.scrollTo({ top });
        });

        engine.rescan();

        await new Promise((resolve) => {
          setTimeout(resolve, 1500);
        });

        await engine.flushNow();
        seen.push(reasons(engine));
      }

      expect(new Set(seen.map(String)).size).toBe(1);
    }
  );

  it.each([
    [
      "asks about text that passes at the end",
      "rgb(95, 97, 103)",
      40,
      `review:${RANGE}`,
    ],
    [
      "fails text that is too light at the end too",
      "rgb(150, 150, 150)",
      40,
      "certain:",
    ],
    ["passes text that is dark enough already", "rgb(0, 0, 0)", 80, null],
    ["fails text whose clock never started", "rgb(95, 97, 103)", 0, "certain:"],
  ])(
    "judges an entrance stopped halfway by where it stands and where it ends (kinoa.io): %s",
    async (_, color, percent, expected) => {
      document.body.innerHTML = `
        <style>@keyframes rise { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }</style>
        <div style="background: #fff; font: 16px/24px sans-serif">
          <div id="card" style="animation: rise 1s linear ${percent === 0 ? "-0.4s " : ""}both paused"><p id="line" style="margin: 0; color: ${color}">We had the users</p></div>
        </div>`;

      const [entrance] = document.querySelector("#card")?.getAnimations() ?? [];

      if (entrance && percent > 0) {
        entrance.currentTime = percent * 10;
      }

      current = await audit("aa", [contrast]);

      expect(reasons(current)).toStrictEqual(
        expected === null ? [] : [`line:${expected}`]
      );
    }
  );
});
