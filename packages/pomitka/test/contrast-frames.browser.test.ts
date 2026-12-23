import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, heard, mismatches, REPLAYS, soughtTo } from "./helpers";
import { DARK_REEL, TURNING_REEL } from "./reels";
import { replayed } from "./replayed";

const WHITE = "rgb(255, 255, 255)";

const NIGHT = "rgb(8, 9, 10)";

const LAYER = "position: absolute; inset: 0; width: 100%; height: 100%";

const LINE =
  "position: relative; margin: 0; padding: 28px; font: 16px/24px sans-serif";

const FRAME_MS = 40;

const WEBGL = document.createElement("canvas").getContext("webgl") !== null;

const boxed = (
  id: string,
  media: string,
  color: string,
  want = "",
  floor = WHITE
): string =>
  `<div style="position: relative; width: 300px; height: 80px; margin-bottom: 8px; background: ${floor}">${media}<p id="${id}" ${want === "" ? "" : `data-expect="${want}"`} style="${LINE}; color: ${color}">Text over moving pixels</p></div>`;

const sheet = (name: string, scale = 1): string =>
  `<canvas data-sheet="${name}" width="${300 * scale}" height="${80 * scale}" style="${LAYER}"></canvas>`;

const reel = (name: string, src: string, attrs = ""): string =>
  `<video data-reel="${name}" muted playsinline preload="auto" ${attrs} src="${src}" style="${LAYER}; object-fit: cover"></video>`;

const sheetOf = (name: string): HTMLCanvasElement => {
  const canvas = document.querySelector<HTMLCanvasElement>(
    `[data-sheet="${name}"]`
  );

  if (canvas === null) {
    throw new Error(`no canvas named ${name}`);
  }

  return canvas;
};

const reelOf = (name: string): HTMLVideoElement => {
  const video = document.querySelector<HTMLVideoElement>(
    `[data-reel="${name}"]`
  );

  if (video === null) {
    throw new Error(`no video named ${name}`);
  }

  return video;
};

const fill = (name: string, ...fills: readonly string[]): void => {
  const canvas = sheetOf(name);
  const paint = canvas.getContext("2d");

  if (paint === null) {
    throw new Error("no 2d context");
  }

  for (const [at, color] of fills.entries()) {
    const wide = canvas.width / fills.length;

    paint.clearRect(at * wide, 0, wide, canvas.height);
    paint.fillStyle = color;
    paint.fillRect(at * wide, 0, wide, canvas.height);
  }
};

const TIMERS: number[] = [];

const LOOPS: { on: boolean }[] = [];

const flicker = (name: string, shades: { list: readonly string[] }): void => {
  let step = 0;

  fill(name, shades.list[0] ?? "");

  TIMERS.push(
    window.setInterval(() => {
      step += 1;
      fill(name, shades.list[step % shades.list.length] ?? "");
    }, FRAME_MS)
  );
};

const tiles = (name: string, edge: number, shades: readonly string[]): void => {
  const canvas = sheetOf(name);
  const paint = canvas.getContext("2d");
  let step = 0;

  if (paint === null) {
    throw new Error("no 2d context");
  }

  const frame = (): void => {
    paint.fillStyle = NIGHT;
    paint.fillRect(0, 0, canvas.width, edge);
    paint.fillStyle = shades[step % shades.length] ?? NIGHT;
    paint.fillRect(0, edge, canvas.width, canvas.height - edge);
    step += 1;
  };

  frame();
  TIMERS.push(window.setInterval(frame, FRAME_MS));
};

const SIGNALS_BAR = `
  <style>
    .sig-page { position: relative; height: 2400px; background: rgb(8, 9, 10); }
    .sig-page canvas { position: absolute; left: 0; top: -40px; width: 800px; height: 300px; pointer-events: none; }
    .sig-bar { position: fixed; top: 0; left: 0; z-index: 100; display: flex; gap: 24px; align-items: center; box-sizing: border-box; width: 800px; height: 72px; padding: 0 24px; isolation: isolate; border-bottom: 1px solid rgba(0, 0, 0, 0); background-image: linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0)); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); font: 13px/20px sans-serif; }
    .sig-bar::before { content: ""; position: absolute; inset: 0; z-index: -1; background-image: linear-gradient(rgb(8, 9, 10), rgba(0, 0, 0, 0)); }
    .sig-low { top: 120px; }
    .sig-bar a { position: relative; color: rgb(138, 143, 152); white-space: nowrap; }
    .sig-in { margin-left: auto; padding: 6px 12px; }
    .sig-up { padding: 6px 12px; border: 1px solid rgb(229, 229, 230); border-radius: 6px; background: rgb(229, 229, 230); box-shadow: rgba(0, 0, 0, 0.04) 0px 3px 2px 0px, rgba(0, 0, 0, 0.07) 0px 1px 1px 0px; }
    .sig-glow { box-shadow: rgba(255, 255, 255, 0.5) 0px 0px 16px 8px; }
  </style>`;

const signalsBar = (links: string): string =>
  `<section>${SIGNALS_BAR}<div class="sig-page"><canvas data-sheet="stage" aria-hidden="true" width="600" height="300"></canvas>${links}</div></section>`;

const glow = (name: string, levels: readonly number[], alpha: number): void => {
  const gl = sheetOf(name).getContext("webgl");
  const loop = { on: true };
  let step = 0;

  if (gl === null) {
    throw new Error("no webgl context");
  }

  const frame = (): void => {
    const level = levels[step % levels.length] ?? 0;

    step += 1;
    gl.clearColor(level, level, level, alpha);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (loop.on) {
      requestAnimationFrame(frame);
    }
  };

  LOOPS.push(loop);
  frame();
};

const WAIT = { interval: 100, timeout: 10_000 };

const painted = (video: HTMLVideoElement): boolean => {
  const canvas = document.createElement("canvas");

  canvas.width = 8;
  canvas.height = 8;

  const paint = canvas.getContext("2d");

  if (paint === null) {
    return false;
  }

  paint.drawImage(video, 0, 0, 8, 8);

  return paint
    .getImageData(0, 0, 8, 8)
    .data.some((value, at) => at % 4 === 3 && value > 0);
};

const loaded = async (video: HTMLVideoElement): Promise<void> => {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    await heard(video, "loadeddata");
  }

  await expect.poll(() => painted(video), WAIT).toBe(true);
};

const sought = async (video: HTMLVideoElement, time: number): Promise<void> => {
  await loaded(video);
  await soughtTo(video, time);
};

const tiers = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.tier}`)
    .toSorted();

const LAST_FRAME = 0.95;

const BRIGHT = 0.92;

const SLOW = 0.25;

const STEADY = 1;

describe.skipIf(!REPLAYS)(
  "contrast over a canvas or a video read frame by frame",
  () => {
    let engine: Engine | null = null;

    afterEach(() => {
      engine?.stop();
      engine = null;

      for (const timer of TIMERS.splice(0)) {
        window.clearInterval(timer);
      }

      for (const loop of LOOPS.splice(0)) {
        loop.on = false;
      }

      document.body.replaceChildren();
      scrollTo(0, 0);
    });

    it("judges text by the pixels a still canvas shows under it, through its own transparency", async () => {
      document.body.innerHTML = `<section>
        ${boxed("dark", sheet("dark"), WHITE)}
        ${boxed("light", sheet("light"), WHITE, "contrast:certain")}
        ${boxed("dense", sheet("dense", 2), WHITE)}
        ${boxed("halved", sheet("halved"), WHITE, "contrast:certain")}
        ${boxed("tinted-clear", sheet("tinted-clear"), WHITE)}
        ${boxed("tinted-dull", sheet("tinted-dull"), "rgb(150, 150, 150)", "contrast:certain")}
      </section>`;

      fill("dark", "rgb(20, 20, 20)");
      fill("light", "rgb(235, 235, 235)");
      fill("dense", "rgb(20, 20, 20)");
      fill("halved", "rgb(20, 20, 20)", "rgb(235, 235, 235)");
      fill("tinted-clear", "rgba(0, 0, 0, 0.6)");
      fill("tinted-dull", "rgba(0, 0, 0, 0.6)");

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("judges text over a canvas that keeps redrawing by every frame it showed", async () => {
      document.body.innerHTML = `<section>
        ${boxed("calm", sheet("calm"), WHITE)}
        ${boxed("glare", sheet("glare"), WHITE, "contrast:certain")}
        ${boxed("swing", sheet("swing"), WHITE, "contrast:review")}
      </section>`;

      flicker("calm", { list: ["rgb(20, 20, 20)", "rgb(50, 50, 50)"] });
      flicker("glare", { list: ["rgb(200, 200, 200)", "rgb(235, 235, 235)"] });
      flicker("swing", { list: ["rgb(20, 20, 20)", "rgb(235, 235, 235)"] });

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("turns a pass into review when the canvas later shows a frame that fails", async () => {
      document.body.innerHTML = `<section>${boxed("late", sheet("late"), WHITE)}</section>`;

      const shades = { list: ["rgb(20, 20, 20)", "rgb(50, 50, 50)"] };

      flicker("late", shades);
      engine = await audit("aa", [contrast]);

      const live = engine;
      const before = tiers(live);

      shades.list = ["rgb(20, 20, 20)", "rgb(235, 235, 235)"];

      await vi.waitFor(async () => {
        await live.flushNow();
        await replayed(live);

        expect(tiers(live)).toStrictEqual(["late:review"]);
      }, WAIT);

      expect(before).toStrictEqual([]);
    });

    it.skipIf(!WEBGL)(
      "reads a WebGL canvas that clears its buffer after every frame, skipped where the browser has no WebGL",
      async () => {
        document.body.innerHTML = `<section>
          ${boxed("gl-dark", sheet("gl-dark"), WHITE)}
          ${boxed("gl-light", sheet("gl-light"), WHITE, "contrast:certain")}
          ${boxed("gl-sheer", sheet("gl-sheer"), NIGHT, "", NIGHT)}
        </section>`;

        glow("gl-dark", [0.08, 0.2], 1);
        glow("gl-light", [0.8, 0.92], 1);
        glow("gl-sheer", [0.5], 0.5);

        engine = await audit("aa", [contrast]);

        expect(mismatches(engine, "aa")).toStrictEqual([]);
      }
    );

    it.skipIf(!WEBGL)(
      "leaves text for review over a WebGL canvas that drew once and reads back empty, skipped where the browser has no WebGL",
      async () => {
        document.body.innerHTML = `<section>${boxed("gl-once", sheet("gl-once"), WHITE, "contrast:review", NIGHT)}</section>`;

        const gl = sheetOf("gl-once").getContext("webgl");

        gl?.clearColor(BRIGHT, BRIGHT, BRIGHT, 1);
        gl?.clear(gl.COLOR_BUFFER_BIT);

        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              resolve();
            });
          });
        });

        engine = await audit("aa", [contrast]);

        expect(mismatches(engine, "aa")).toStrictEqual([]);
      }
    );

    it("judges text over a paused video by the frame it shows, and leaves a looping video for review", async () => {
      document.body.innerHTML = `<section>
        ${boxed("paused", reel("paused", DARK_REEL), WHITE)}
        ${boxed("paused-dim", reel("paused-dim", DARK_REEL), "rgb(45, 45, 45)", "contrast:certain")}
        ${boxed("looping", reel("looping", TURNING_REEL, "loop"), WHITE, "contrast:review")}
      </section>`;

      await loaded(reelOf("paused"));
      await loaded(reelOf("paused-dim"));
      await loaded(reelOf("looping"));
      await reelOf("looping").play();

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("hygraph.com keeps text over a looping video at review while the video is paused off the screen", async () => {
      document.body.innerHTML = `<section>
        ${boxed("rolling", reel("rolling", DARK_REEL, "loop"), "rgb(45, 45, 45)", "contrast:review")}
        ${boxed("parked", reel("parked", DARK_REEL, "autoplay loop"), "rgb(45, 45, 45)", "contrast:review")}
      </section>`;

      const parked = reelOf("parked");

      await Promise.all([loaded(reelOf("rolling")), loaded(parked)]);
      parked.pause();

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("leaves text over an hdr video for review, since its pixels are tone mapped on readback and brighter than white on the screen", async () => {
      const real = globalThis.VideoFrame;

      globalThis.VideoFrame = class {
        readonly colorSpace: { transfer: string };

        readonly close: () => void;

        constructor(video: HTMLVideoElement) {
          this.colorSpace = {
            transfer: video.dataset.reel === "bright" ? "pq" : "bt709",
          };

          this.close = (): undefined => undefined;
        }
      } as unknown as typeof VideoFrame;

      try {
        document.body.innerHTML = `<section>${boxed("bright", reel("bright", DARK_REEL), "rgb(45, 45, 45)", "contrast:review")}</section>`;

        await loaded(reelOf("bright"));

        engine = await audit("aa", [contrast]);

        expect(mismatches(engine, "aa")).toStrictEqual([]);
      } finally {
        globalThis.VideoFrame = real;
      }
    });

    it("reports nothing for text over a video that is about to end, then judges it by the last frame", async () => {
      document.body.innerHTML = `<section>${boxed("ending", reel("ending", TURNING_REEL), WHITE)}</section>`;

      const video = reelOf("ending");

      await loaded(video);
      video.playbackRate = SLOW;
      await video.play();

      engine = await audit("aa", [contrast]);

      const live = engine;
      const during = [video.ended, live.loading(), tiers(live)];

      video.playbackRate = STEADY;

      await vi.waitFor(async () => {
        await live.flushNow();
        await replayed(live);

        expect(tiers(live)).toStrictEqual(["ending:certain"]);
      }, WAIT);

      expect(during).toStrictEqual([false, true, []]);
    });

    it("retellai.com stops waiting for the end of a video that a script starts again", async () => {
      document.body.innerHTML = `<section>${boxed("again", reel("again", TURNING_REEL), WHITE)}</section>`;

      const video = reelOf("again");

      await loaded(video);

      video.addEventListener("ended", () => {
        video.currentTime = 0;
        void video.play();
      });

      video.playbackRate = STEADY;
      await video.play();

      engine = await audit("aa", [contrast]);

      const live = engine;

      await heard(video, "ended");
      await heard(video, "seeked");
      video.playbackRate = SLOW;

      await vi.waitFor(async () => {
        await live.flushNow();
        await replayed(live);

        expect([live.loading(), tiers(live)]).toStrictEqual([
          false,
          ["again:review"],
        ]);
      }, WAIT);
    });

    it("linear.app/code reports nothing for text over a video that is still fading in, and leaves a video that pulses forever for review", async () => {
      document.body.innerHTML = `<section>
        <style>
          .code-fade { opacity: 0; transition: opacity 2s linear; }
          .code-shown { opacity: 0.6; }
          .code-pulse { animation: code-pulse 1s linear infinite alternate; }
          @keyframes code-pulse { from { opacity: 0.4; } to { opacity: 0.6; } }
        </style>
        ${boxed("fading", reel("fading", TURNING_REEL, 'class="code-fade"'), WHITE)}
        ${boxed("pulsing", reel("pulsing", TURNING_REEL, 'class="code-pulse"'), WHITE, "contrast:review")}
      </section>`;

      const video = reelOf("fading");

      await loaded(video);
      await loaded(reelOf("pulsing"));
      video.playbackRate = SLOW;
      await video.play();

      const hidden = getComputedStyle(video).opacity;

      video.classList.add("code-shown");

      engine = await audit("aa", [contrast]);

      const live = engine;
      const during = [
        video.getAnimations().length,
        live.loading(),
        tiers(live),
      ];

      video.playbackRate = STEADY;

      await vi.waitFor(async () => {
        await live.flushNow();
        await replayed(live);

        expect(tiers(live)).toStrictEqual(["fading:certain", "pulsing:review"]);
      }, WAIT);

      expect([hidden, ...during]).toStrictEqual([
        "0",
        1,
        true,
        ["pulsing:review"],
      ]);
    });

    it("linear.app/documents hero text is judged over the last frame of its video, through the fades its wrapper paints from a pseudo-element", async () => {
      document.body.innerHTML = `<section>
        <style>
          .doc-hero { position: relative; isolation: isolate; overflow: hidden; display: flex; width: 640px; height: 320px; background: rgb(8, 9, 10); font: 16px/24px sans-serif; }
          .doc-media { position: absolute; inset: 0; z-index: -1; transform: translateX(0px); }
          .doc-media::after { content: ""; position: absolute; inset: 0; background-image: linear-gradient(in oklab, rgb(8, 9, 10), rgba(8, 9, 10, 0) 37.5%), linear-gradient(to top in oklab, rgb(8, 9, 10), rgba(8, 9, 10, 0) 37.5%), linear-gradient(to right in oklab, rgb(8, 9, 10), rgba(8, 9, 10, 0) 56.25%), linear-gradient(to left in oklab, rgb(8, 9, 10), rgba(8, 9, 10, 0) 28.75%); }
          .doc-media video { display: block; overflow: clip; width: 100%; height: 100%; object-fit: cover; opacity: 0.6; filter: saturate(1.5); }
          .doc-hero p { position: absolute; margin: 0; color: rgb(247, 248, 248); }
        </style>
        <header class="doc-hero">
          <div class="doc-media"><video data-reel="doc" muted playsinline preload="auto" src="${TURNING_REEL}"></video></div>
          <p id="doc-title" style="left: 16px; top: 280px">Linear Documents</p>
          <p id="doc-clear" data-expect="contrast:certain" style="left: 380px; top: 148px">Shared</p>
        </header>
      </section>`;

      await sought(reelOf("doc"), LAST_FRAME);

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("linear.app/signals heading split into inline-block words is judged over every frame of the canvas that keeps redrawing behind it", async () => {
      document.body.innerHTML = `<section>
        <style>
          .sig-hero { position: relative; overflow: clip visible; width: 440px; height: 200px; background: rgb(8, 9, 10); }
          .sig-stage { position: relative; height: 40px; pointer-events: none; }
          .sig-stage canvas { position: absolute; left: 0; top: 0; overflow: clip; width: 440px; height: 200px; pointer-events: none; }
          .sig-copy { position: relative; padding: 0 16px; }
          .sig-title { margin: 0; color: rgb(247, 248, 248); font: 500 24px/24px sans-serif; letter-spacing: -0.48px; white-space: pre-line; }
          .sig-word { display: inline-block; translate: 0px; }
          .sig-copy p { margin: 8px 0 0; font: 16px/24px sans-serif; }
        </style>
        <div class="sig-hero">
          <div class="sig-stage"><canvas data-sheet="sig" aria-hidden="true" width="660" height="300"></canvas></div>
          <div class="sig-copy">
            <h1 class="sig-title"><span class="sig-word">Turn</span> <span class="sig-word">customer</span> <span class="sig-word">signals</span>
<span class="sig-word">into</span> <span class="sig-word">what</span> <span class="sig-word">you</span></h1>
            <p style="color: rgb(138, 143, 152)">Capture feedback from every channel</p>
            <p data-expect="contrast:certain" style="color: rgb(98, 102, 109)">Built for product teams</p>
          </div>
        </div>
      </section>`;

      flicker("sig", { list: ["rgb(8, 9, 10)", "rgb(30, 33, 44)"] });

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("linear.app/signals header links are judged where the frosted header rests over the hero canvas, at any scroll offset", async () => {
      document.body.innerHTML = signalsBar(`
        <div style="overflow: hidden"><header class="sig-bar">
          <a href="#p">Pricing</a>
          <a href="#d" data-expect="contrast:certain" style="color: rgb(98, 102, 109)">Docs</a>
          <a href="#l" class="sig-in">Log in</a>
          <a href="#s" class="sig-up" style="color: rgb(8, 9, 10)">Sign up</a>
          <a href="#c" data-expect="contrast:review">Contact</a>
          <a href="#o" class="sig-up" style="margin-left: -40px; color: rgb(8, 9, 10)">Open app</a>
          <a href="#b" data-expect="contrast:review">Blog</a>
          <a href="#g" class="sig-up sig-glow" style="color: rgb(8, 9, 10)">Get started</a>
        </header></div>
        <header class="sig-bar sig-low">
          <a href="#n" data-expect="contrast:review">Now</a>
        </header>`);

      tiles("stage", 140, [NIGHT, "rgb(200, 204, 212)"]);

      const live = await audit("aa", [contrast]);

      engine = live;

      for (const y of [0, 900, 0]) {
        scrollTo(0, y);

        await vi.waitFor(async () => {
          await replayed(live);
          expect(mismatches(live, "aa")).toStrictEqual([]);
        }, WAIT);
      }
    });
  }
);
