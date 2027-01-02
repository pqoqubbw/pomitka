import { afterEach, describe, expect, it, vi } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { MAX_SNAP } from "../src/core/frames";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { replayed } from "./replayed";

const NIGHT = "rgb(8, 9, 10)";

const DUSK = "rgb(24, 26, 40)";

const GLARE = "rgb(235, 235, 235)";

const CLEAR = "rgba(255, 255, 255, 0.55)";

const FAINT = "rgba(255, 255, 255, 0.3)";

const INK = "rgb(100, 100, 100)";

const DENSE = 4;

const FRAME_MS = 40;

const TICK_MS = 4;

const WAIT = { interval: 100, timeout: 10_000 };

const STRIPES = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="6" height="6" viewBox="0 0 6 6" fill="none"><g fill="#000" fill-opacity=".04"><path d="m3.70703 0-3.70703 3.70703v-1.41406l2.29297-2.29297z"/><path d="m6 3.70703-2.29297 2.29297h-1.41406l3.70703-3.70703z"/></g></svg>')}`;

const SPECK = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill-opacity="0.02"/></svg>')}")`;

const TRAIL_WAIT = { interval: 100, timeout: 20_000 };

const MILLION = `
  <style>
    .mil-page { position: absolute; left: 0; top: 0; isolation: isolate; width: 400px; height: 3000px; background: rgb(4, 4, 4); font: 16px/24px sans-serif; }
    .mil-glow { position: fixed; inset: 0; z-index: -2; opacity: 0.55; background-image: linear-gradient(rgb(10, 12, 24), rgb(28, 32, 60)); }
    .mil-dawn { background-image: linear-gradient(rgb(10, 12, 24) 150px, rgb(235, 235, 235) 400px); opacity: 1; }
    .mil-stage { position: fixed; left: 0; top: 0; z-index: -1; width: 100%; height: 100%; }
    .mil-stage canvas { display: block; width: 100%; height: 100%; }
    .mil-strip { height: 200px; }
    .mil-page p { position: absolute; width: 180px; margin: 0; white-space: nowrap; }
  </style>`;

const line = (
  id: string,
  [left, top]: readonly [number, number],
  color: string,
  want = ""
): string =>
  `<p id="${id}" ${want === "" ? "" : `data-expect="${want}"`} style="left: ${left}px; top: ${top}px; color: ${color}">Backed by</p>`;

const LINES = [
  line("calm", [8, 120], CLEAR),
  line("faint", [8, 200], FAINT, "contrast:certain"),
  line("below", [8, 700], FAINT, "contrast:certain"),
  line("crossed", [208, 120], CLEAR, "contrast:review"),
  line("later", [208, 700], CLEAR, "contrast:review"),
].join("");

const million = (layers: string, lines = LINES): string =>
  `<section>${MILLION}<div class="mil-page">${layers}${lines}</div></section>`;

const sized = (scale = 1): string => {
  const { clientHeight, clientWidth } = document.documentElement;

  return `width="${clientWidth * scale}" height="${clientHeight * scale}"`;
};

const stage = (scale = 1, kind = ""): string =>
  `<canvas class="mil-stage ${kind}" data-stage aria-hidden="true" ${sized(scale)}></canvas>`;

const GLOW = `<div class="mil-glow"></div>`;

const lookAt = (step: number): string => {
  const dark = `rgb(8, 9, ${10 + step})`;
  const tones = step % 2 === 0 ? [GLARE, dark] : [dark, GLARE];

  return `radial-gradient(circle 40px at 300px 500px, ${tones.join(", ")})`;
};

const paintOf = (): CanvasRenderingContext2D => {
  const paint = document
    .querySelector<HTMLCanvasElement>("[data-stage]")
    ?.getContext("2d");

  if (paint === null || paint === undefined) {
    throw new Error("no 2d context");
  }

  return paint;
};

const TIMERS: number[] = [];

const arm = (shades: readonly string[]): void => {
  const paint = paintOf();
  const { height, width } = paint.canvas;
  let step = 0;

  const frame = (): void => {
    paint.fillStyle = step % 2 === 0 ? NIGHT : DUSK;
    paint.fillRect(0, 0, width, height);
    paint.fillStyle = shades[step % shades.length] ?? NIGHT;
    paint.fillRect(200, 0, width - 200, 40);
    step += 1;
  };

  frame();
  TIMERS.push(window.setInterval(frame, FRAME_MS));
};

const overlay = (): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");

  canvas.width = innerWidth;
  canvas.height = innerHeight;
  canvas.style.cssText = `position: fixed; left: 0; top: 0; width: ${innerWidth}px; height: ${innerHeight}px; pointer-events: none; z-index: 2147483600`;
  canvas.getContext("2d", { alpha: true });

  return canvas;
};

const SCAN_PAGE = `<section style="padding: 24px; background: rgb(0, 0, 0); font: 16px/24px sans-serif">
  <p data-expect="contrast:certain" style="margin: 0; color: rgba(255, 255, 255, 0.4)">Prefer manual install?</p>
  <a href="#d" style="display: inline-flex; padding: 6px 12px; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 6px; background: rgba(255, 255, 255, 0.05); color: rgb(255, 255, 255)">Join Discord</a>
</section>`;

const ADDED: Element[] = [];

const INSTANCES: Instance[] = [];

const scanned = (...nodes: readonly Element[]): void => {
  ADDED.push(...nodes);
  document.documentElement.append(...nodes);
};

const reset = (): void => {
  for (const timer of TIMERS.splice(0)) {
    window.clearInterval(timer);
  }

  for (const node of ADDED.splice(0)) {
    node.remove();
  }

  for (const instance of INSTANCES.splice(0)) {
    instance.destroy();
  }

  document.body.replaceChildren();
  scrollTo(0, 0);
};

describe.skipIf(!REPLAYS)(
  "contrast of text that scrolls over a fixed layer",
  () => {
    let engine: Engine | null = null;

    afterEach(() => {
      engine?.stop();
      engine = null;
      reset();
    });

    it("million.dev text over a fixed gradient and a fixed canvas is judged over the band of them it scrolls across, the same at any scroll offset", async () => {
      document.body.innerHTML = million(GLOW + stage());

      const paint = paintOf();

      paint.fillStyle = "rgba(8, 9, 10, 0.6)";
      paint.fillRect(0, 0, 200, paint.canvas.height);
      paint.fillStyle = GLARE;
      paint.fillRect(200, 0, paint.canvas.width - 200, 40);

      const live = await audit("aa", [contrast]);

      engine = live;

      for (const y of [0, 300, 0]) {
        scrollTo(0, y);

        await vi.waitFor(async () => {
          await replayed(live);
          expect(mismatches(live, "aa")).toStrictEqual([]);
        }, WAIT);
      }
    });

    it("million.dev text is judged over every frame of a fixed canvas that keeps redrawing, and is review where a bright shape passes under it", async () => {
      document.body.innerHTML = million(GLOW + stage());

      arm([NIGHT, GLARE]);

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("reads a fixed canvas with more pixels than one snapshot holds down to its last rows", async () => {
      document.body.innerHTML = million(
        stage(DENSE),
        [
          line("faint", [8, 200], FAINT, "contrast:certain"),
          line("shallow", [300, 40], CLEAR),
          line("deep", [300, 1200], CLEAR, "contrast:review"),
        ].join("")
      );

      const paint = paintOf();
      const { height, width } = paint.canvas;

      paint.fillStyle = NIGHT;
      paint.fillRect(0, 0, width, height);
      paint.fillStyle = GLARE;
      paint.fillRect(200 * DENSE, height - 40 * DENSE, width, 40 * DENSE);

      engine = await audit("aa", [contrast]);

      expect(width * height).toBeGreaterThan(MAX_SNAP);
      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("turns a pass into review when a fixed canvas too large for one read later shows a frame that fails in its last rows", async () => {
      document.body.innerHTML = million(
        stage(DENSE),
        line("deep", [300, 1200], CLEAR)
      );

      const paint = paintOf();
      const { height, width } = paint.canvas;
      const text = document.querySelector<HTMLElement>("#deep");
      const look = { late: false, step: 0 };

      const frame = (): void => {
        look.step += 1;
        paint.fillStyle = look.step % 2 === 0 ? NIGHT : DUSK;
        paint.fillRect(0, 0, width, height);

        if (look.late) {
          paint.fillStyle = GLARE;
          paint.fillRect(0, height - 40 * DENSE, width, 40 * DENSE);
        }
      };

      frame();
      TIMERS.push(window.setInterval(frame, FRAME_MS));

      const live = await audit("aa", [contrast]);

      engine = live;

      const before = mismatches(live, "aa");

      look.late = true;

      if (text !== null) {
        text.dataset.expect = "contrast:review";
      }

      await vi.waitFor(async () => {
        await live.flushNow();
        await replayed(live);
        expect(mismatches(live, "aa")).toStrictEqual([]);
      }, TRAIL_WAIT);

      expect(width * height).toBeGreaterThan(MAX_SNAP);
      expect(before).toStrictEqual([]);
    });

    it("looks through a fixed wrapper that paints nothing to the canvas inside it", async () => {
      document.body.innerHTML = million(
        `<div class="mil-stage"><canvas data-stage aria-hidden="true" ${sized()}></canvas></div>`
      );

      const paint = paintOf();
      const { height, width } = paint.canvas;

      paint.fillStyle = NIGHT;
      paint.fillRect(0, 0, width, height);
      paint.fillStyle = GLARE;
      paint.fillRect(200, 0, width - 200, 40);

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("keeps text at review when it leaves a fixed canvas that would fail it for a page that passes it", async () => {
      document.body.innerHTML = million(
        stage(1, "mil-strip"),
        [
          line("inside", [8, 40], INK, "contrast:certain"),
          line("beyond", [8, 700], INK, "contrast:review"),
        ].join("")
      ).replace(
        `class="mil-page"`,
        `class="mil-page" style="background: rgb(245, 245, 245)"`
      );

      const paint = paintOf();

      paint.fillStyle = NIGHT;
      paint.fillRect(0, 0, paint.canvas.width, paint.canvas.height);

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("settled waits for the render that starts when a fixed layer has been read", async () => {
      document.body.innerHTML = million(
        `<div class="mil-glow mil-dawn"></div>`,
        line("dim", [8, 80], FAINT)
      );

      const instance = createPomitka({ rules: [contrast] });

      INSTANCES.push(instance);

      await instance.settled();

      expect(
        instance.issues().map((issue) => `${issue.el.id}:${issue.tier}`)
      ).toStrictEqual(["dim:certain"]);
    });

    it("judges text over a fixed gradient by the tones in the rows it can reach", async () => {
      document.body.innerHTML = million(
        `<div class="mil-glow mil-dawn"></div>`,
        [
          line("high", [8, 40], CLEAR),
          line("dim", [8, 80], FAINT, "contrast:certain"),
          line("low", [8, 300], CLEAR, "contrast:review"),
          line("past", [8, 700], CLEAR, "contrast:review"),
        ].join("")
      );

      const live = await audit("aa", [contrast]);

      engine = live;

      for (const y of [0, 260.5, 0]) {
        scrollTo(0, y);

        await vi.waitFor(async () => {
          await replayed(live);
          expect(mismatches(live, "aa")).toStrictEqual([]);
        }, WAIT);
      }
    });

    it("reaches a verdict over a fixed layer that a script repaints with a new look on every frame, when every look fails the text", async () => {
      document.body.innerHTML = million(
        `<div class="mil-glow mil-dawn" data-restless></div>`,
        line("dim", [8, 80], INK, "contrast:certain")
      );

      const glow = document.querySelector<HTMLElement>("[data-restless]");
      let step = 0;

      const repaint = (): void => {
        step += 1;

        if (glow !== null) {
          glow.style.backgroundImage = `radial-gradient(circle 40px at 300px 500px, ${GLARE}, rgb(8, ${9 + Math.floor(step / 32)}, ${10 + (step % 32)}))`;
        }
      };

      repaint();
      TIMERS.push(window.setInterval(repaint, TICK_MS));

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it("judges a fixed layer that changed once by what it shows now, and one that keeps changing by every state it showed", async () => {
      document.body.innerHTML = million(
        `<div class="mil-glow mil-dawn" data-restless></div>`,
        line("swung", [8, 80], CLEAR)
      );

      const glow = document.querySelector<HTMLElement>("[data-restless]");
      const text = document.querySelector<HTMLElement>("#swung");
      const live = await audit("aa", [contrast]);

      engine = live;

      const turn = async (step: number, want: string): Promise<void> => {
        if (glow !== null && text !== null) {
          glow.style.backgroundImage = lookAt(step);
          text.dataset.expect = want;
          text.dataset.turn = String(step);
        }

        await live.flushNow();

        await vi.waitFor(async () => {
          await replayed(live);
          expect(mismatches(live, "aa")).toStrictEqual([]);
        }, WAIT);
      };

      await turn(1, "contrast:certain");
      await turn(2, "");
      await turn(3, "contrast:certain");
      await turn(4, "");

      text?.insertAdjacentHTML(
        "afterend",
        line("late", [8, 120], CLEAR, "contrast:review")
      );

      await turn(5, "contrast:review");
    });

    it("clips what a box inside a fixed layer cuts off, so text is not judged over the part of a fill that the box hides", async () => {
      document.body.innerHTML = million(
        `<div class="mil-stage" style="background: ${NIGHT}"><div style="position: absolute; left: 0; top: 60px; width: 200px; height: 100px; overflow: hidden"><div style="width: 400px; height: 600px; margin-top: -60px; background: ${GLARE}"></div></div></div>`,
        [
          line("inside", [8, 100], CLEAR, "contrast:review"),
          line("beside", [208, 120], CLEAR),
        ].join("")
      );

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });

    it.each([
      {
        canvas: "rgb(255, 255, 255)",
        page: "a white page",
        dark: "",
        gray: "contrast:review",
        light: "contrast:certain",
        under: "",
      },
      {
        canvas: "rgb(0, 0, 0)",
        page: "a black page",
        dark: "contrast:review",
        gray: "contrast:review",
        light: "contrast:review",
        under: "",
      },
      {
        canvas: "rgb(255, 255, 255)",
        page: "a white page with a black layer under it",
        dark: "contrast:review",
        gray: "contrast:review",
        light: "contrast:review",
        under: `<div style="position: fixed; inset: 0; z-index: -2; background: rgb(0, 0, 0)"></div>`,
      },
    ])(
      "untitledui.com text over a fixed striped backdrop whose opacity a script drives is judged over every opacity the script can set, over $page",
      async ({ canvas, dark, gray, light, under }) => {
        document.documentElement.style.background = canvas;

        document.body.innerHTML = `<section>${under}
          <div data-backdrop style="position: fixed; inset: 0; z-index: -1; background: rgb(255, 255, 255) url('${STRIPES}') 0 0 / 6px 6px; will-change: opacity; opacity: 1"></div>
          <div style="height: 3000px; padding: 40px; font: 16px/24px sans-serif">
            <p data-expect="${dark}" data-expect-firefox="contrast:review" style="color: rgb(24, 29, 39)">Get started</p>
            <p data-expect="${gray}" style="color: rgb(113, 118, 128)">From 3,650+ reviews</p>
            <p data-expect="${light}" data-expect-firefox="contrast:review" style="color: rgb(190, 190, 190)">Free versions</p>
          </div>
        </section>`;

        try {
          engine = await audit("aa", [contrast]);

          expect(mismatches(engine, "aa")).toStrictEqual([]);
        } finally {
          document.documentElement.style.removeProperty("background");
        }
      }
    );

    it("judges text over a fixed layer under a mask image both with the layer shown and with it hidden", async () => {
      document.body.innerHTML = `<section>
        <div style="position: fixed; inset: 0; background: rgb(0, 0, 0); mask-image: ${SPECK}; -webkit-mask-image: ${SPECK}"></div>
        <div style="position: relative; height: 3000px; padding: 40px; font: 20px/24px sans-serif">
          <p data-expect="contrast:review" style="color: rgb(0, 0, 0)">Hello there words</p>
          <p data-expect="contrast:review" style="color: rgb(255, 255, 255)">White words here</p>
        </div>
      </section>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });
  }
);

const HALVES = `<div style="position: absolute; left: 0; top: 0; width: 200px; height: 100%; background: ${GLARE}"></div><div style="position: absolute; left: 200px; top: 0; right: 0; height: 100%; background: ${NIGHT}"></div>`;

const photo = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 8;
  canvas.height = 8;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = GLARE;
    paint.fillRect(0, 0, 8, 8);
  }

  return `<img alt="" src="${canvas.toDataURL("image/png")}" style="display: block; width: 100%; height: 100%">`;
};

const stripes = (dark: number, light: number, wide: number): string => {
  const sheet = document.createElement("canvas");
  const pen = sheet.getContext("2d");

  sheet.width = wide;
  sheet.height = wide / 2;

  if (pen !== null) {
    pen.fillStyle = `rgb(${dark}, ${dark}, ${dark})`;
    pen.fillRect(0, 0, wide, wide);
    pen.fillStyle = `rgb(${light}, ${light}, ${light})`;

    for (let left = 0; left < wide; left += 8) {
      pen.fillRect(left, 0, 4, wide);
    }
  }

  return `url(${sheet.toDataURL("image/png")})`;
};

describe("contrast over an opaque image in a fixed layer", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    reset();
  });

  it.for([
    { dark: 0, light: 255, size: "auto", want: "review", wide: 8 },
    {
      dark: 90,
      light: 140,
      size: "cover",
      want: REPLAYS ? "certain" : "review",
      wide: 400,
    },
  ])(
    "judges text over stripes from $dark to $light at size $size by every tone they have",
    async ({ dark, light, size, want, wide }) => {
      const type = `data-expect="contrast:${want}" style="color: rgb(95, 95, 95); font: 16px/24px sans-serif"`;

      document.body.innerHTML = `
        <main style="position: relative; height: 2000px; background: rgb(250, 250, 250)">
          <div style="position: fixed; inset: -20px; background: ${stripes(dark, light, wide)} 0 0 / ${size}"></div>
          <div style="position: relative; margin-left: 300px"><a ${type}>Reports are ready</a></div>
          <header style="position: sticky; top: 0; z-index: 3; width: 200px"><a ${type}>Changelog</a></header>
        </main>`;

      engine = await audit("aa", [contrast]);

      await replayed(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );
});

describe("contrast over what a fixed wrapper under the page holds", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    reset();
  });

  it("judges text over the fills inside a fixed wrapper with a negative z-index, not over the page behind them", async () => {
    document.body.innerHTML = million(
      `<div class="mil-stage">${HALVES}</div>`,
      [
        `<p id="glare" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="left: 8px; top: 120px; color: ${CLEAR}">Backed by</p>`,
        line("night", [208, 120], CLEAR),
      ].join("")
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges positioned text that rests over a fixed box short of the viewport on that box", async () => {
    document.body.innerHTML = `<section style="font: 16px/24px sans-serif">
      <div style="position: fixed; left: 0; top: 0; width: 300px; height: 200px; background: rgb(0, 0, 0)"></div>
      <p data-expect-webkit="contrast:review" style="position: relative; margin: 0; padding-top: 100px; color: rgb(255, 255, 255)">Over the box</p>
      <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: relative; margin: 0; color: rgb(51, 51, 51)">Dark on the box</p>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps text over an image inside such a wrapper at review", async () => {
    document.body.innerHTML = million(
      `<div class="mil-stage">${photo()}</div>`,
      line("shot", [8, 120], CLEAR, "contrast:review")
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps text at review when a scrolling shell around the page can bring it over a light fill inside a fixed wrapper", async () => {
    document.body.innerHTML = `<div style="isolation: isolate; height: 300px; overflow: auto; background: ${NIGHT}; font: 16px/24px sans-serif">
      <div style="position: fixed; inset: 0; z-index: -1"><div style="position: absolute; left: 0; top: 0; width: 200px; height: 100px; background: ${GLARE}"></div></div>
      <div style="position: relative; height: 2000px">
        <p data-expect="contrast:review" style="position: absolute; left: 8px; top: 200px; margin: 0; color: ${CLEAR}">Backed by</p>
      </div>
    </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("northflank.com nav in a sticky header is not judged over the logo of a sticky strip with a negative z-index that it only passes at the end of the page", async () => {
    document.body.innerHTML = `<div style="background: ${NIGHT}">
      <header style="position: sticky; top: 0; z-index: 12; height: 80px">
        <nav style="display: flex; padding: 22px 80px"><a href="#platform" style="padding: 8px 0; color: rgb(154, 158, 167); font: 14px/20px sans-serif">Platform</a></nav>
      </header>
      <main style="height: 1600px"></main>
      <footer style="height: 880px; contain: paint">
        <div style="position: sticky; z-index: -1; display: flex; height: 111px; background: rgba(14, 15, 17, 0.7)">${photo()}</div>
      </footer>
    </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});

const BACKDROP = `
  body { margin: 0; background: rgb(11, 13, 18); font: 16px/24px sans-serif }
  body::before, body::after { content: ""; position: fixed; inset: 0; z-index: -1 }
  p { width: 300px; margin: 16px }`;

const SKY = `${BACKDROP}
  body::before { background: radial-gradient(600px 300px at 80% -10%, rgba(255, 255, 255, 0.055), transparent 60%), radial-gradient(1px 1px at 10% 12%, rgba(255, 255, 255, 0.3), transparent) }
  body::after { background: linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px) 0 0/56px 56px; mask-image: radial-gradient(at 50% 0, rgb(0, 0, 0), transparent 75%) }`;

const SHORE = `${BACKDROP}
  body::before { background: linear-gradient(rgb(11, 13, 18) 120px, rgb(204, 204, 204) 120px) }
  .bar { position: fixed; right: 0; left: 0; height: 56px; background: rgba(255, 255, 255, 0.05) }`;

const ASKED = 'data-expect-webkit="contrast:review"';

const lineIn = (color: string, want: string): string =>
  `<p ${want} style="color: ${color}">Every request is logged</p>`;

const FAILS = 'data-expect="contrast:certain"';

const UNSURE = 'data-expect="contrast:review"';

const sideMenu = (tones: string, light: string, dark: string): string => `
  <div style="position: fixed; inset: 0; z-index: -9999; background: linear-gradient(${tones})"></div>
  <aside style="position: relative; z-index: 50; padding-top: 100px; height: 2000px">
    <nav style="position: sticky; top: 0; font: 16px/24px sans-serif">${lineIn("rgb(241, 245, 249)", light)}${lineIn("rgb(51, 65, 85)", dark)}</nav>
  </aside>`;

describe("contrast over a page background a fixed pseudo-element draws", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    scrollTo(0, 0);
    reset();
  });

  it.each([
    [
      "localops.co text over a glow, a star and a masked grid",
      `<style>${SKY}</style>${lineIn("rgb(221, 221, 221)", ASKED)}${lineIn("rgb(68, 68, 68)", FAILS)}<div style="height: 3000px"></div>${lineIn("rgb(221, 221, 221)", ASKED)}${lineIn("rgb(68, 68, 68)", FAILS)}`,
    ],
    [
      "chrome-stats.com a sticky menu over a background fixed to the screen",
      sideMenu("rgb(15, 23, 42), rgb(30, 41, 59)", ASKED, `${FAILS} ${ASKED}`),
    ],
    [
      "a sticky menu over a fixed background that turns light near the top",
      sideMenu("rgb(235, 235, 235) 40px, rgb(15, 23, 42) 60px", UNSURE, UNSURE),
    ],
    [
      "bars over the part of a two-tone background they rest on",
      `<style>${SHORE}</style><div class="bar" style="top: 0">${lineIn("rgb(238, 238, 238)", ASKED)}</div><div class="bar" style="bottom: 0">${lineIn("rgb(238, 238, 238)", `data-expect="contrast:${REPLAYS ? "certain" : "review"}"`)}</div><div style="height: 200px"></div>${lineIn("rgb(255, 255, 255)", 'data-expect="contrast:review"')}<div style="height: 3000px"></div>`,
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await replayed(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    scrollTo(0, 700.5);
    await replayed(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});

describe("contrast under an overlay canvas", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    reset();
  });

  it("react-scan.com text under the empty canvases React Scan lays over the page is judged as if they were not there", async () => {
    document.body.innerHTML = SCAN_PAGE;

    const host = document.createElement("div");
    const root = document.createElement("div");

    host.dataset.reactScan = "true";
    host.attachShadow({ mode: "open" }).append(overlay());
    root.id = "react-scan-root";
    scanned(host, overlay(), root);

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps failing text under an empty overlay canvas of unknown origin at review", async () => {
    document.body.innerHTML = SCAN_PAGE.replace(
      "contrast:certain",
      "contrast:review"
    );

    scanned(overlay());

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});

const pale = (expected: string, css = ""): string =>
  `<p data-expect="contrast:${expected}" style="margin: 20px; font: 16px/24px Arial; color: rgb(222, 222, 222); ${css}">Creative approach</p>`;

const opened = (layer: string, below: string): string =>
  `<style>body { background: #fff }</style><div style="${layer}; position: fixed; inset: 0; background: rgb(47, 57, 211)"></div>
  ${pale("certain")}<div style="height: 2000px"></div>${below}<div style="height: 2000px"></div>`;

const CARD_BELOW = `<div style="padding: 10px; background: #fff">${pale("certain")}</div>`;

const INKED =
  '<p style="margin: 20px; font: 16px/24px Arial; color: rgb(20, 20, 20)">Trusted by teams</p>';

describe("contrast over a background a clip still hides", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    reset();
  });

  it.each([
    [
      "amxrtb.com a blue layer behind the page opens from a circle on scroll",
      opened(
        "z-index: -1; clip-path: circle(0px)",
        pale("review") + CARD_BELOW + INKED
      ),
    ],
    [
      "amxrtb.com the circle waits below the window",
      opened(
        "z-index: -1; clip-path: circle(30px at 50% 200%)",
        pale("review") + CARD_BELOW + INKED
      )
        .replace(
          'data-expect="contrast:certain"',
          'data-expect="contrast:certain" data-expect-webkit="contrast:review"'
        )
        .replace(
          INKED,
          INKED.replace("<p ", '<p data-expect-webkit="contrast:review" ')
        ),
    ],
    [
      "the page scrolls inside its own box",
      `<style>body { background: #fff }</style><div style="position: fixed; inset: 0; z-index: -1; clip-path: circle(0px); background: rgb(47, 57, 211)"></div><div data-shell style="height: 100vh; overflow: auto">${pale("certain")}<div style="height: 2000px"></div>${pale("review")}<div style="height: 2000px"></div></div>`,
    ],
    [
      "a closed panel above the page is no background",
      opened("z-index: 5; clip-path: circle(0px)", pale("certain")),
    ],
    [
      "the backdrop of a closed dialog is no background",
      opened("z-index: -1; visibility: hidden", pale("certain")),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await replayed(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    scrollTo(0, 1600.5);
    document.querySelector("[data-shell]")?.scrollTo(0, 1600.5);
    await replayed(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});

const row = (verdict: string): string =>
  `<p ${verdict} style="margin: 0; height: 400px; font: 16px/24px Arial; color: rgb(20, 20, 20); background: #fff">Le Iene presentano</p>`;

const sheet = (css: string, inside = ""): string =>
  `<div id="sheet" style="position: fixed; inset: 0; z-index: 9; overflow: auto; background: rgba(255, 255, 255, 0.7); ${css}">${inside}</div>`;

const POPOVER =
  '<div popover style="inset: 0 0 auto; margin: 0; border: 0; padding: 0; width: 100vw; height: 40px; background: #222"></div>';

describe("contrast under a fixed sheet as tall as the window", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    reset();
  });

  it("reads the page under a consent sheet lowered to the bottom edge (iene.mediaset.it)", async () => {
    document.body.innerHTML = `${row("").repeat(6)}${sheet("transform: translateY(40%); background: #fff")}`;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    const layer = document.querySelector<HTMLElement>("#sheet");

    layer?.style.setProperty("transform", "none");

    await vi.waitUntil(() => engine?.issues.size === 1, WAIT);

    layer?.style.setProperty("transform", "translateY(40%)");

    await vi.waitUntil(() => engine?.issues.size === 0, WAIT);
  });

  it("sees a sheet that slides in inside a shadow root", async () => {
    document.body.innerHTML = `${row("").repeat(6)}<div id="host"></div>`;

    const root = document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" });

    root?.setHTMLUnsafe(
      `<style>#sheet { transform: translateY(100%); transition: transform 0.2s } #sheet.open { transform: none }</style>${sheet("background: #fff")}`
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    root?.querySelector("#sheet")?.classList.add("open");

    await vi.waitUntil(() => engine?.issues.size === 1, WAIT);
  });

  it.each([
    ["cuts off its handle", "transform: translateY(40%)", "absolute", ""],
    [
      "shows its handle",
      "transform: translateY(40%); overflow: visible",
      "absolute",
      'data-expect="contrast:review"',
    ],
    [
      "has a fixed handle",
      "top: 40vh; height: 100vh",
      "fixed",
      'data-expect="contrast:review"',
    ],
  ])(
    "counts only what a lowered sheet can show when it %s",
    async (_name, css, position, verdict) => {
      document.body.innerHTML = `${row(verdict)}${sheet(css, `<div style="position: ${position}; top: ${position === "fixed" ? 0 : "-40vh"}; width: 100%; height: 40px; background: #fff"></div>`)}`;
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["the sheet", sheet("transform: translateY(100%)", POPOVER)],
    [
      "a component in the sheet",
      sheet(
        "transform: translateY(100%)",
        `<div><template shadowrootmode="open">${POPOVER}</template></div>`
      ),
    ],
    [
      "the page, slotted into the sheet",
      `<div><template shadowrootmode="open">${sheet("transform: translateY(100%)", "<slot></slot>")}</template>${POPOVER}</div>`,
    ],
  ])("asks about text under an open popover of %s", async (_name, html) => {
    document.body.setHTMLUnsafe(
      `${row('data-expect="contrast:review"')}${html}`
    );

    const roots = [...document.querySelectorAll("div")].flatMap(
      ({ shadowRoot }) => shadowRoot ?? []
    );

    for (const root of [document, ...roots]) {
      root.querySelector<HTMLElement>("[popover]")?.showPopover();
    }

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about text under such a sheet inside a transformed box, because it scrolls with the page", async () => {
    document.body.innerHTML = `${row('data-expect="contrast:review"').repeat(2)}<div style="position: absolute; inset: 0 0 auto; height: 100vh; transform: translateY(410px)">${sheet("")}</div><div style="height: 200vh"></div>`;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
