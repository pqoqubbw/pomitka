import { afterEach, describe, expect, it } from "vitest";

import {
  RESTLESS_HOLD,
  RESTLESS_MS,
  RESTLESS_TRIES,
  replayBusy,
} from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { replayed } from "./replayed";

const PHOTO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Crect width='4' height='4' fill='%23e8e8e8'/%3E%3C/svg%3E";

const CARD = "position: relative; width: 420px; height: 72px";

const FILL = "position: absolute; inset: 0; width: 100%; height: 100%";

const TEXT =
  "position: relative; margin: 0; padding: 24px; font: 16px/24px sans-serif";

const photo = (style = ""): string =>
  `<img alt="" src="${PHOTO}" style="${FILL}; object-fit: cover; ${style}">`;

const veil = (background: string, style = ""): string =>
  `<div style="${FILL}; background: ${background}; ${style}"></div>`;

const DARK = veil("rgba(0, 0, 0, 0.75)");

const PALE = veil("rgba(255, 255, 255, 0.75)");

const wanted = (want: string): string =>
  want === "" ? "" : `data-expect="${want}"`;

const text = (id: string, color: string, want: string): string =>
  `<p id="${id}" ${wanted(want)} style="${TEXT}; color: ${color}">Text over a photo</p>`;

const card = (inside: string, style = ""): string =>
  `<div style="${CARD}; ${style}">${inside}</div>`;

const stack = (id: string, far: string, tint: string, want: string): string =>
  card(
    `${veil(`linear-gradient(53deg, rgb(30, 236, 178), ${far})`)}<div style="position: relative; box-sizing: border-box; height: 100%; padding: 7px; background: ${tint}; background-clip: content-box"><p id="${id}" ${wanted(want)} style="margin: 0; font: 16px/24px sans-serif; white-space: nowrap; color: rgb(29, 29, 29)">Dark text on a veil over a gradient</p></div>`,
    "background: rgb(44, 55, 203)"
  );

const WHITE = "rgb(255, 255, 255)";

const UNPLAYED = 'data-expect-webkit="contrast:review"';

const LINE = "margin: 0; font: 16px/24px sans-serif; white-space: nowrap";

const HEADLINE =
  "margin: 0; font: 700 28px/36px sans-serif; white-space: nowrap";

const layered = (
  id: string,
  under: string,
  tint: string,
  attrs: string
): string =>
  `<div style="position: relative; isolation: isolate; overflow: hidden; width: 300px; height: 60px; background: rgb(255, 255, 255)">${under}<div style="position: relative; box-sizing: border-box; height: 100%; padding: 7px; background: ${tint}"><p id="${id}" ${attrs}>Sample text</p></div></div>`;

const panel = (
  id: string,
  under: string,
  tint: string,
  attrs: string
): string =>
  layered(
    id,
    `<div style="position: absolute; inset: 0; background: ${under}"></div>`,
    tint,
    attrs
  );

const RING =
  '<div style="position: absolute; left: 140px; top: 20px; width: 20px; height: 20px; box-shadow: 0 0 0 200px rgb(128, 128, 128)"></div>';

const STROKE =
  '<svg aria-hidden="true" viewBox="0 0 300 60" style="position: absolute; inset: 0; width: 300px; height: 60px"><path d="M 0 30 H 300" stroke="rgb(128, 128, 128)" stroke-width="60" fill="none"></path></svg>';

const RAMP = "linear-gradient(90deg, rgb(20, 20, 20), rgb(240, 240, 240))";

const BLACK = "rgb(0, 0, 0)";

const PASSING = card(`${photo()}${DARK}${text("passing", WHITE, "")}`);

const FAILING = card(
  `${photo()}${DARK}${text("failing", "rgb(85, 85, 85)", "contrast:certain")}`
);

const ROOTS: readonly { name: string; css: string; wrap: string }[] = [
  {
    css: "html { height: 100%; overflow-x: clip } body { height: 100%; margin: 0 }",
    name: "a root that clips only sideways",
    wrap: "",
  },
  {
    css: "html { height: 100% } body { height: 100%; margin: 0; overflow-x: hidden }",
    name: "a body whose overflow goes to the viewport",
    wrap: "",
  },
  {
    css: "html { height: 100%; overflow-x: hidden } body { margin: 0 }",
    name: "a root whose hidden overflow goes to the viewport",
    wrap: "",
  },
  {
    css: "body { margin: 0 }",
    name: "a short wrapper that clips only sideways",
    wrap: "height: 400px; overflow-x: clip",
  },
  {
    css: "body { margin: 0 }",
    name: "a short rounded wrapper that clips only sideways",
    wrap: "height: 400px; overflow-x: clip; border-radius: 12px",
  },
];

const painted = (draw: (paint: CanvasRenderingContext2D) => void): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 400;
  canvas.height = 100;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    draw(paint);
  }

  return canvas.toDataURL("image/png");
};

const GIF =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7";

const shown = (src: string, style: string, id: string, color: string): string =>
  `<div style="position: relative; width: 300px; height: 100px; margin-bottom: 8px; background: rgb(255, 255, 255)"><img alt="" src="${src}" style="${FILL}; object-fit: cover; ${style}"><p id="${id}" style="position: absolute; left: 160px; top: 38px; margin: 0; font: 16px/24px sans-serif; color: ${color}">Mid</p></div>`;

const glow = (style: string, inside = "<i></i>"): string =>
  `<div style="position: absolute; inset: 16px 60px; background: rgba(255, 255, 255, 0.3); ${style}">${inside}</div>`;

const mark = (place: string): string =>
  `<span aria-hidden="true" style="position: absolute; ${place}; font: 700 40px/40px sans-serif; color: rgb(51, 65, 85)">01</span>`;

const glowing = (id: string, radius: number, want: string): string =>
  card(
    `${glow(`filter: blur(${radius}px)`)}<p id="${id}" ${want} style="${TEXT}; color: rgb(255, 255, 255)">Text over a glow</p>`,
    "overflow: hidden; background: rgb(17, 24, 39)"
  );

const checker = (dark: number, light: number): string =>
  painted((paint) => {
    for (let y = 0; y < 100; y += 2) {
      for (let x = 0; x < 400; x += 2) {
        const level = (x + y) % 4 === 0 ? dark : light;

        paint.fillStyle = `rgb(${level}, ${level}, ${level})`;
        paint.fillRect(x, y, 2, 2);
      }
    }
  });

const sliding = (motion: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100" viewBox="0 0 400 100"><rect width="400" height="100" fill="#fff"/><rect width="200" height="100" fill="#000">${motion}</rect></svg>`)}`;

const slidOver = (src: string, id: string, want: string): string =>
  `<div style="position: relative; width: 400px; height: 100px; margin-bottom: 8px"><img alt="" src="${src}" style="${FILL}"><p id="${id}" data-expect="${want}" data-expect-firefox="contrast:review" data-expect-webkit="contrast:review" style="position: absolute; left: 10px; top: 38px; margin: 0; font: 16px/24px sans-serif; color: rgb(204, 204, 204)">Moving</p></div>`;

const PHOTOS = 17;

const TWIN_WAIT = { interval: 50, timeout: 5000 };

const fickle = (id: string, kind: string): string =>
  `<div style="position: relative; width: 300px; height: 100px; margin-bottom: 8px"><img alt="" src="${location.protocol}//[::1]:${location.port}/__pomitka/fickle/photo-${crypto.randomUUID()}-${kind}" style="${FILL}; object-fit: fill"><p id="${id}" data-expect="contrast:review" style="position: absolute; left: 160px; top: 38px; margin: 0; font: 16px/24px sans-serif; color: rgb(204, 204, 204)">Domains</p></div>`;

const words = (id: string, color: string): string =>
  `<p id="${id}" style="position: relative; margin: 0; padding: 38px 0 38px 160px; font: 16px/24px sans-serif; color: ${color}">Domains</p>`;

const scratchPaint = (
  width: number,
  height: number
): CanvasRenderingContext2D => {
  const canvas = document.createElement("canvas");
  const paint = canvas.getContext("2d");

  canvas.width = width;
  canvas.height = height;

  if (paint === null) {
    throw new Error("no 2d context");
  }

  return paint;
};

const tiers = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.tier}`)
    .toSorted();

describe("contrast over a photo under a scrim", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("is decided from the scrim alone, and left for review in WebKit, which draws shadows, tiled dots and one-axis clips differently inside an SVG image", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${DARK}<p id="passing" ${UNPLAYED} style="${TEXT}; color: ${WHITE}">Text over a photo</p>`)}
      ${card(`${photo()}${veil("rgba(0, 0, 0, 0.3)")}${text("weak", WHITE, "contrast:review")}`)}
      ${card(`${photo()}${DARK}<p id="failing" data-expect="contrast:certain" ${UNPLAYED} style="${TEXT}; color: rgb(85, 85, 85)">Text over a photo</p>`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("decides a scene whose scrim sets content to an empty string, which paints nothing on an element", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${veil("rgba(0, 0, 0, 0.75)", "content: ''")}<p id="quoted" ${UNPLAYED} style="${TEXT}; color: ${WHITE}">Text over a photo</p>`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("leaves a failing label that looks disabled for review, since inactive controls are exempt", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${DARK}<p id="off" class="disabled" data-expect="contrast:review" style="${TEXT}; color: rgb(85, 85, 85)">Sold out</p>`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges text on a translucent panel by what lies under the panel, and decides alone when the panel hides it enough", async () => {
    document.body.innerHTML = `<section>
      ${panel("darker", "rgb(160, 160, 160)", "rgba(0, 0, 0, 0.8)", `${UNPLAYED} style="${HEADLINE}; color: rgb(110, 110, 110)"`)}
      ${panel("duller", "rgb(30, 236, 178)", "rgba(241, 24, 190, 0.85)", `data-expect="contrast:certain" ${UNPLAYED} style="${LINE}; color: rgb(29, 29, 29)"`)}
      ${panel("same", "rgb(255, 255, 255)", "rgba(0, 0, 0, 0.8)", `data-expect="contrast:certain" ${UNPLAYED} style="${HEADLINE}; color: rgb(110, 110, 110)"`)}
      ${panel("empty", "none", "rgba(8, 145, 178, 0.07)", `style="${LINE}; color: rgb(14, 116, 144)"`)}
      ${layered("ring", RING, "rgba(0, 0, 0, 0.8)", `data-expect="contrast:review" style="${HEADLINE}; color: rgb(110, 110, 110)"`)}
      ${layered("stroke", STROKE, "rgba(0, 0, 0, 0.8)", `${UNPLAYED} style="${HEADLINE}; color: rgb(110, 110, 110)"`)}
      ${layered("stroke-pale", STROKE, "rgba(0, 0, 0, 0.3)", `data-expect="contrast:certain" ${UNPLAYED} style="${HEADLINE}; color: rgb(110, 110, 110)"`)}
      ${panel("pale-under", "rgb(240, 240, 240)", "rgba(255, 255, 255, 0.3)", `style="${LINE}; color: rgb(60, 60, 60)"`)}
      ${panel("veiled", RAMP, "rgba(255, 255, 255, 0.9)", `style="${LINE}; color: rgb(60, 60, 60)"`)}
      ${panel("veiled-pale", RAMP, "rgba(255, 255, 255, 0.9)", `data-expect="contrast:certain" style="${LINE}; color: rgb(190, 190, 190)"`)}
      ${panel("dimmed", "rgb(150, 150, 150)", "none; opacity: 0.7", `data-expect="contrast:certain" ${UNPLAYED} style="${LINE}; color: rgb(40, 40, 40)"`)}
      ${panel("dimmed-alone", "none", "none; opacity: 0.7", `style="${LINE}; color: rgb(40, 40, 40)"`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});

describe.skipIf(!REPLAYS)("contrast replayed from the paint stack", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    scrollTo(0, 0);
  });

  it("passes text over a soft shadow when every pixel beside its letters clears the threshold", async () => {
    const edge = veil("rgba(0, 0, 0, 0.553)");

    document.body.innerHTML = `<section>
      ${card(`${photo()}${edge}${text("sharp", WHITE, "")}`)}
      ${card(`${photo()}${edge}${text("soft", WHITE, "")}`, "box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2)")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("carries a blurred layer under the text into the copy, and leaves the text for review when the blur holds a photo, holds words, is wider than the copy carries or blurs the text itself", async () => {
    const night = "overflow: hidden; background: rgb(17, 24, 39)";
    const dark = painted((paint) => {
      paint.fillStyle = "rgb(20, 20, 20)";
      paint.fillRect(0, 0, 400, 100);
    });

    document.body.innerHTML = `<section>
      ${card(`${glow("filter: blur(24px)")}${text("glow", WHITE, "")}`, night)}
      ${card(`${glow("filter: blur(24px)")}${text("faint", "rgb(90, 95, 105)", "contrast:certain")}`, night)}
      ${card(`${glow("filter: blur(8px); background: none", `<img alt="" src="${dark}" style="${FILL}">`)}${text("photo", WHITE, "contrast:review")}`, night)}
      ${card(`<div data-expect="contrast:review" style="position: absolute; left: 24px; top: 52px; color: rgb(255, 255, 255); font: 16px/24px sans-serif; filter: blur(8px)">Glow</div>${text("words", WHITE, "contrast:review")}`, night)}
      ${card(`${glow("filter: blur(200px)")}${text("wide", WHITE, "contrast:review")}`, night)}
      ${card(`${veil("linear-gradient(90deg, rgb(20, 20, 20), rgb(60, 60, 60))")}${text("blurred", WHITE, "contrast:review")}`, "filter: blur(1px)")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("leaves text under a wide blur for review on a dense screen where the browser caps the blur it draws on the page", async () => {
    const real = Object.getOwnPropertyDescriptor(window, "devicePixelRatio");

    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      value: 2,
    });

    try {
      document.body.innerHTML = `<section>
        ${glowing("narrow", 40, "")}
        ${glowing("capped", 60, 'data-expect-firefox="contrast:review"')}
      </section>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      if (real === undefined) {
        Reflect.deleteProperty(window, "devicePixelRatio");
      } else {
        Object.defineProperty(window, "devicePixelRatio", real);
      }
    }
  });

  it("carries a tilted, skewed or scaled layer without content into the copy at its real shape, so text in a corner of its bounding box is judged without it, and leaves the text for review when the tilted layer paints through a child or a pseudo-element or turns out of the plane", async () => {
    const bar =
      "position: absolute; left: 10px; top: 6px; width: 400px; height: 60px";
    const slate = "background: rgb(30, 41, 59)";
    const paper = "overflow: hidden; background: rgb(255, 255, 255)";

    document.body.innerHTML = `<style>.tilt-dot::before { content: ""; position: absolute; inset: 0; background: rgb(30, 41, 59); }</style><section>
      ${card(`<div style="${bar}; ${slate}; rotate: 3deg; scale: 1.05; translate: 0 5%"></div><p id="bar" ${UNPLAYED} style="${TEXT}; color: ${WHITE}">Text over a bar</p>`, paper)}
      ${card(`<div style="${bar}; background: rgb(250, 204, 21); transform: rotate(-3deg)"></div><p id="sticker" data-expect="contrast:certain" ${UNPLAYED} style="${TEXT}; color: rgb(118, 118, 118)">Text over a sticker</p>`, paper)}
      ${card(`<div style="${bar}; ${slate}; transform: matrix(1.2, 0.05, -0.3, 1.4, 6, -4); transform-origin: 20% 70%"></div><p id="matrix" ${UNPLAYED} style="${TEXT}; color: ${WHITE}">Text over a bar</p>`, paper)}
      ${card(`<div style="position: absolute; left: 86px; top: -310px; width: 300px; height: 300px; ${slate}; rotate: 45deg"></div><p id="corner" data-expect="contrast:certain" ${UNPLAYED} style="${TEXT}; color: ${WHITE}">Text in a corner</p>`, paper)}
      ${card(`<div style="${bar}; rotate: 3deg"><div style="position: absolute; inset: 0; ${slate}"></div></div>${text("child", WHITE, "contrast:review")}`, paper)}
      ${card(`<div class="tilt-dot" style="${bar}; rotate: 3deg"></div>${text("pseudo", WHITE, "contrast:review")}`, paper)}
      ${card(`<div style="${bar}; ${slate}; rotate: x 40deg"></div>${text("axis", WHITE, "contrast:review")}`, paper)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("copies an absolute pseudo-element past a clip that does not hold it and one turned around its center, and leaves a corner turn, a shift and a see-through bar above for review", async () => {
    const fails = `data-expect="contrast:certain" ${UNPLAYED}`;
    const asks = 'data-expect="contrast:review"';
    const top = "position: absolute; left: 208px; top: 20px; margin: 0";
    const side = "position: absolute; left: 24px; top: 88px; margin: 0";

    document.body.innerHTML = `<style>
      .ps-slide { position: relative; width: 440px; height: 120px; margin-bottom: 12px; background: rgb(255, 255, 255); color: ${WHITE}; font: 16px/24px sans-serif; }
      .ps-fill::before { content: ""; position: absolute; inset: 0; z-index: 0; background: rgb(15, 23, 42); }
      .ps-clip { overflow: hidden; width: 100px; height: 40px; }
      .ps-line { position: relative; margin: 0; padding: 40px 0 0 200px; white-space: nowrap; }
      .ps-band { position: relative; overflow: hidden; width: 440px; height: 200px; margin-bottom: 12px; background: rgb(4, 30, 24); color: ${WHITE}; font: 16px/24px sans-serif; }
      .ps-band::before { content: ""; position: absolute; left: 20px; top: 80px; width: 400px; height: 40px; rotate: 90deg; background: rgb(229, 231, 235); }
      .ps-hinge::before { transform-origin: 0 0; }
      .ps-slid::before { translate: 100px 0; }
      .ps-lid::before { z-index: 2; background: rgba(229, 231, 235, 0.5); }
    </style><section>
      <div class="ps-slide"><div class="ps-clip"><div class="ps-fill"></div></div><p id="escape" class="ps-line" ${UNPLAYED}>Text on a fill that escapes</p></div>
      <div class="ps-band"><p id="bar" ${fails} style="${top}">24</p><p id="beside" ${UNPLAYED} style="${side}">Beside the bar</p></div>
      <div class="ps-band ps-hinge"><p id="hinge" ${asks} style="${top}">24</p></div>
      <div class="ps-band ps-slid"><p id="slid" ${asks} style="${top}">24</p></div>
      <div class="ps-band ps-lid"><p id="lid" ${asks} style="${top}">24</p></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges text inside one ancestor turned in the plane in that ancestor's own coordinates, so a line beside it, a quarter turn, a half turn and a steep turn read the right pixels, and leaves the text for review when it sits under a layer outside the ticket, crosses the glyphs of a big number inside or outside the ticket, turns twice, turns by exactly 45 degrees, is skewed, or is scaled with a blurred layer inside", async () => {
    const navy =
      "background: linear-gradient(90deg, rgb(15, 23, 42) 60%, rgb(255, 250, 248))";
    const pale = "background: rgb(255, 250, 248)";
    const plate =
      '<div style="position: absolute; z-index: -1; inset: 6px; background: rgb(15, 23, 42); filter: blur(4px)"></div>';
    const ticket = (turn: string, inside: string, beside = ""): string =>
      `<div style="position: relative; width: 420px; height: 130px; margin: 110px 0; ${pale}"><div style="position: absolute; left: 50px; top: 25px; width: 300px; height: 80px; box-sizing: border-box; padding: 14px 16px; isolation: isolate; ${turn}">${inside}</div>${beside}</div>`;
    const line = (id: string, color: string, want: string): string =>
      `<p id="${id}" ${want} style="${LINE}; color: ${color}">Apply once</p>`;
    const fails = `data-expect="contrast:certain" ${UNPLAYED}`;
    const asks = 'data-expect="contrast:review"';

    document.body.innerHTML = `<section>
      ${ticket(`rotate: -4deg; ${navy}`, `${line("heading", WHITE, UNPLAYED)}${line("caption", "rgb(100, 116, 139)", fails)}`)}
      ${ticket("rotate: 90deg; left: 160px; width: 100px; height: 60px; padding: 4px 8px; background: linear-gradient(rgb(17, 24, 39), rgb(75, 85, 99))", `<p id="quarter" ${UNPLAYED} style="${LINE}; color: rgb(156, 163, 175)">Sideways</p>`)}
      ${ticket("rotate: 180deg; background: linear-gradient(90deg, rgb(255, 255, 255) 45%, rgb(15, 23, 42) 55%)", line("half", "rgb(17, 24, 39)", UNPLAYED))}
      ${ticket(`transform: matrix(0.997564, -0.0697565, 0.0697565, 0.997564, 0, 0); ${pale}`, `${plate}${line("soft", WHITE, UNPLAYED)}`)}
      ${ticket(`rotate: -4deg; scale: 1.1; ${pale}`, `${plate}${line("scaled", WHITE, asks)}`)}
      ${ticket(`rotate: -4deg; ${navy}`, line("badge", WHITE, asks), '<div style="position: absolute; left: 60px; top: 30px; width: 120px; height: 40px; background: rgba(250, 204, 21, 0.6)"></div>')}
      ${ticket(`rotate: -4deg; ${navy}`, `${mark("left: 12px; top: 6px")}${line("marked", WHITE, asks)}`)}
      ${ticket(`rotate: -4deg; ${navy}`, line("stamped", WHITE, asks), mark("left: 62px; top: 32px"))}
      ${ticket(`rotate: -4deg; ${navy}`, `<div style="rotate: 2deg">${line("twice", WHITE, asks)}</div>`)}
      ${ticket(`rotate: 40deg; ${navy}`, `${line("steep", WHITE, UNPLAYED)}${line("under", "rgb(100, 116, 139)", fails)}`)}
      ${ticket(`rotate: 45deg; ${navy}`, line("diagonal", WHITE, asks))}
      ${ticket(`transform: skewX(-10deg); ${navy}`, line("skewed", WHITE, asks))}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("refuses unknown content under a filter or blend it cannot bound", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${DARK}${text("hue", WHITE, "contrast:review")}`, "filter: hue-rotate(90deg)")}
      ${card(`${photo()}${photo("filter: invert(1); opacity: 0.5")}${text("inverted-pair", BLACK, "contrast:review")}`)}
      ${card(`${photo("filter: saturate(3)")}${DARK}${text("saturated-twice", WHITE, "contrast:review")}`, "filter: saturate(2)")}
      ${card(`${photo("filter: saturate(3)")}${DARK}${text("saturated-gray", WHITE, "contrast:review")}`, "filter: grayscale(1)")}
      ${card(`${photo("filter: saturate(3)")}${PALE}${text("saturated-inverted", BLACK, "contrast:review")}`, "filter: invert(1)")}
      ${card(`${photo()}${veil("rgb(51, 51, 51)", "mix-blend-mode: difference")}${DARK}${text("difference", WHITE, "contrast:review")}`)}
      ${card(`${photo()}${veil("rgb(220, 40, 40)", "mix-blend-mode: exclusion")}${DARK}${text("exclusion", WHITE, "contrast:review")}`)}
      ${card(`${photo("filter: saturate(3)")}${DARK}${text("saturated-once", WHITE, "")}`)}
      ${card(`${photo()}${DARK}${text("gray", WHITE, "")}`, "filter: grayscale(1)")}
      ${card(`${photo()}${PALE}${text("inverted-once", BLACK, "")}`, "filter: invert(1)")}
      ${card(`${photo()}${veil("rgb(51, 51, 51)", "mix-blend-mode: multiply")}${text("multiply", WHITE, "")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("leaves text over an svg picture that moves a shape with animateTransform or animateMotion for review, and reads the same picture held still", async () => {
    document.body.innerHTML = `<section>
      ${slidOver(sliding('<animateTransform attributeName="transform" type="translate" values="0 0;200 0;0 0" dur="2s" repeatCount="indefinite"/>'), "turned", "contrast:review")}
      ${slidOver(sliding('<animateMotion path="M 0 0 H 200 Z" dur="2s" repeatCount="indefinite"/>'), "carried", "contrast:review")}
      ${slidOver(sliding(""), "still", "")}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges text over a still photo by the part of the photo that shows under it, reads through a picture with nothing drawn, and leaves a photo it cannot bound for review", async () => {
    const halves = painted((paint) => {
      paint.fillStyle = "rgb(20, 20, 20)";
      paint.fillRect(0, 0, 200, 100);
      paint.fillStyle = "rgb(235, 235, 235)";
      paint.fillRect(200, 0, 200, 100);
    });

    const speckled = painted((paint) => {
      for (let x = 0; x < 400; x += 1) {
        paint.fillStyle =
          x % 2 === 0 ? "rgb(200, 40, 40)" : "rgb(40, 160, 160)";

        paint.fillRect(x, 0, 1, 100);
      }
    });

    document.body.innerHTML = `<section>
      ${shown(halves, "", "centered", WHITE)}
      ${shown(halves, "object-position: 0% 50%", "shifted", WHITE)}
      ${shown(
        painted(() => {}),
        "",
        "hollow",
        "rgb(20, 20, 20)"
      )}
      ${shown(GIF, "", "moving", WHITE)}
      ${shown(halves, "filter: saturate(2)", "vivid", WHITE)}
      ${shown(speckled, "object-fit: fill; filter: saturate(2)", "speckled", WHITE)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(tiers(engine)).toStrictEqual([
      "centered:certain",
      "moving:review",
      "speckled:review",
      "vivid:certain",
    ]);
  });

  it.each([
    { edge: "overflow-x: clip", side: "right", left: 300 },
    { edge: "overflow: hidden", side: "left", left: -100 },
  ])(
    "spigen.com judges only the shown part of a title on a slide that a box with $edge cuts at the $side",
    async ({ edge, left }) => {
      const pale = painted((paint) => {
        paint.fillStyle = "rgb(246, 246, 246)";
        paint.fillRect(0, 0, 400, 100);
        paint.fillStyle = "rgb(240, 240, 240)";
        paint.fillRect(0, 50, 400, 50);
      });

      const slide = (id: string, color: string, want: string): string =>
        `<div style="position: relative; width: 420px; ${edge}"><div style="position: relative; left: ${left}px; width: 400px; height: 200px; overflow: hidden; background: rgb(0, 0, 0)"><img alt="" src="${pale}" style="${FILL}"><div style="${FILL}; background: linear-gradient(rgb(0, 0, 0), rgba(0, 0, 0, 0.5))"></div><p id="${id}" ${wanted(want)} style="position: absolute; left: 32px; top: 24px; ${LINE}; color: ${color}">Installation made easy</p></div></div>`;

      document.body.innerHTML = `${slide("light", WHITE, "")}${slide("dark", "rgb(70, 70, 70)", "contrast:certain")}`;
      engine = await audit("aa", [contrast]);
      await replayed(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    [
      "a slide shrunk inside a wider row",
      "width: 400px; height: 100px",
      "width: 500px; height: 125px; transform: scale(0.8); transform-origin: 0 0",
    ],
    [
      "a slide halved inside a box that can't scroll",
      "width: 250px; height: 63px; overflow: clip",
      "width: 500px; height: 125px; transform: scale(0.5); transform-origin: 0 0",
    ],
    [
      "a banner turned on its side",
      "width: 125px; height: 500px",
      "width: 500px; height: 125px; transform: translateX(125px) rotate(90deg); transform-origin: 0 0",
    ],
    [
      "a box with zoom",
      "width: 500px; height: 125px; zoom: 0.8; overflow: clip",
      "width: 500px; height: 125px",
    ],
  ])("reads all of a title on %s", async (_, box, slide) => {
    const half = painted((paint) => {
      paint.fillStyle = "rgb(20, 20, 20)";
      paint.fillRect(0, 0, 336, 100);
      paint.fillStyle = "rgb(240, 240, 240)";
      paint.fillRect(336, 0, 64, 100);
    });
    const dark = painted((paint) => {
      paint.fillStyle = "rgb(20, 20, 20)";
      paint.fillRect(0, 0, 400, 100);
    });

    const banner = (id: string, shot: string, want: string): string =>
      `<div style="position: relative; overflow: hidden; ${box}"><div style="position: absolute; left: 0; top: 0; ${slide}"><img alt="" src="${shot}" style="${FILL}"><div style="${FILL}; background: linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0))"></div><p id="${id}" ${wanted(want)} style="position: absolute; left: 190px; top: 90px; ${LINE}; color: ${WHITE}; white-space: nowrap">Text over a photo and further on it goes</p></div></div>`;

    document.body.innerHTML = `${banner("half", half, "contrast:review")}${banner("dark", dark, "")}`;
    engine = await audit("aa", [contrast]);
    await replayed(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads the last line at the bottom of a long page with a fractional width", async () => {
    const strip = painted((paint) => {
      paint.fillStyle = "rgb(20, 20, 20)";
      paint.fillRect(0, 0, 400, 84);
      paint.fillStyle = "rgb(240, 240, 240)";
      paint.fillRect(0, 84, 400, 16);
    });

    document.body.innerHTML = `<div style="position: relative; width: 360.5px; height: 9000px; overflow-x: hidden"><div style="position: absolute; left: 0; bottom: 0; width: 100%; height: 100px"><img alt="" src="${strip}" style="${FILL}"><div style="${FILL}; background: linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0))"></div><p id="t" ${wanted("contrast:review")} style="position: absolute; left: 4px; bottom: 0; margin: 0; font: 16px/24px Arial; color: ${WHITE}">Menu<br>Home</p></div></div>`;
    engine = await audit("aa", [contrast]);
    await replayed(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads the lines a cut box carries into the next column", async () => {
    const halves = painted((paint) => {
      paint.fillStyle = "rgb(20, 20, 20)";
      paint.fillRect(0, 0, 200, 100);
      paint.fillStyle = "rgb(240, 240, 240)";
      paint.fillRect(200, 0, 200, 100);
    });

    document.body.innerHTML = `<div style="position: relative; width: 380px"><img alt="" src="${halves}" style="${FILL}"><div style="${FILL}; background: linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0))"></div><div style="position: relative; columns: 2; column-gap: 20px"><div style="overflow: clip"><p id="t" ${wanted("contrast:review")} style="margin: 0; font: 16px/24px Arial; color: ${WHITE}">Doors open<br>Music starts<br>Dinner break<br>Late show<br>Last dance<br>Doors close</p></div></div></div>`;
    engine = await audit("aa", [contrast]);
    await replayed(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a price at the right edge of a list that keeps room for scrollbars on both sides", async () => {
    const pale = painted((paint) => {
      paint.fillStyle = "rgb(240, 240, 240)";
      paint.fillRect(0, 0, 400, 100);
    });

    document.body.innerHTML = `<style>.list::-webkit-scrollbar { width: 15px }</style><div class="list" style="position: relative; width: 300px; height: 100px; overflow: hidden auto; scrollbar-gutter: stable both-edges"><img alt="" src="${pale}" style="${FILL}"><div style="${FILL}; background: linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0))"></div><p id="t" ${wanted("contrast:certain")} style="position: absolute; right: 0; top: 20px; ${LINE}; color: ${WHITE}">OK</p></div>`;
    engine = await audit("aa", [contrast]);
    await replayed(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(["host", "slot"])(
    "reads all of a title on a turned banner cut by the %s of a shadow root",
    async (cutter) => {
      const cut =
        "display: block; position: relative; overflow: hidden; width: 900px; height: 480px";
      const strip = painted((paint) => {
        paint.fillStyle = "rgb(240, 240, 240)";
        paint.fillRect(0, 0, 400, 20);
        paint.fillStyle = "rgb(20, 20, 20)";
        paint.fillRect(0, 20, 400, 80);
      });
      const slide = `<div style="position: absolute; left: 60px; top: 30px; width: 500px; height: 125px; transform: rotate(-5deg)"><img alt="" src="${strip}" style="${FILL}"><div style="${FILL}; background: linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0))"></div><p style="position: absolute; left: 4px; top: 8px; ${LINE}; color: ${WHITE}">Spring sale<br>All week long</p></div>`;
      const host = document.createElement("div");

      document.body.replaceChildren(host);

      const root = host.attachShadow({ mode: "open" });

      if (cutter === "host") {
        host.style.cssText = cut;
        root.innerHTML = slide;
      } else {
        root.innerHTML = `<div style="${cut}"><slot></slot></div>`;
        host.innerHTML = slide;
      }

      engine = await audit("aa", [contrast]);
      await replayed(engine);

      expect(
        [...engine.issues.values()].map((issue) => issue.tier)
      ).toStrictEqual(["review"]);
    }
  );

  it("bounds a fine pattern scaled down slightly by the ringing of a Lanczos filter, which Firefox paints well past the darkest and lightest pixels of the image", async () => {
    document.body.innerHTML = `<section>
      ${shown(checker(150, 230), "width: 392px; height: 98px; object-fit: fill", "ringing", "rgb(0, 0, 0)")}
      ${shown(checker(200, 240), "width: 392px; height: 98px; object-fit: fill", "light", "rgb(0, 0, 0)")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(tiers(engine)).toStrictEqual(["ringing:review"]);
  });

  it("sketch.com reads a photo from another origin that serves it to anyone through a copy loaded with CORS, under a wrapper that leaves the clip of a box that does not hold it", async () => {
    const key = `photo-foreign-${crypto.randomUUID()}-png`;
    const foreign = `${location.protocol}//[::1]:${location.port}/__pomitka/hold/${key}`;
    const nav = (id: string, color: string, clip: string): string =>
      `<div style="position: relative; z-index: 0; width: 300px; height: 100px; margin-bottom: 8px; background: rgb(255, 255, 255)"><div style="height: 10px; ${clip}"><div style="position: absolute; inset: 0; z-index: -1; overflow: hidden"><img alt="" src="${foreign}" style="${FILL}"></div></div><p id="${id}" style="position: absolute; left: 160px; top: 38px; margin: 0; font: 16px/24px sans-serif; color: ${color}">Product</p></div>`;

    await fetch(`/__pomitka/release/${key}`);

    document.body.innerHTML = `<section>
      ${nav("light", WHITE, "overflow: hidden")}
      ${nav("gray", "rgb(90, 90, 90)", "overflow: hidden")}
      ${nav("held", WHITE, "position: relative; overflow: hidden")}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return tiers(run);
      })
      .toStrictEqual(["gray:certain", "held:certain"]);
  });

  it("squarespace.com reads a photo from another origin picked from a srcset by width through a copy larger than the size the page gives the photo", async () => {
    const key = `photo-dense-${crypto.randomUUID()}-png`;
    const foreign = `${location.protocol}//[::1]:${location.port}/__pomitka/hold/${key}`;
    const tile = (id: string, color: string): string =>
      `<div style="position: relative; width: 300px; height: 100px; margin-bottom: 8px; background: rgb(255, 255, 255)"><img alt="" srcset="${foreign} 4w" sizes="2px" style="${FILL}; object-fit: cover"><p id="${id}" style="position: absolute; left: 160px; top: 38px; margin: 0; font: 16px/24px sans-serif; color: ${color}">Domains</p></div>`;

    await fetch(`/__pomitka/release/${key}`);

    document.body.innerHTML = `<section>
      ${tile("light", WHITE)}
      ${tile("gray", "rgb(90, 90, 90)")}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return tiers(run);
      })
      .toStrictEqual(["gray:certain"]);
  });

  it("reads a photo from another origin that has no date but is served for a year, as an image and as a background", async () => {
    const key = `photo-${crypto.randomUUID()}-lasting-png`;
    const foreign = `${location.protocol}//[::1]:${location.port}/__pomitka/hold/${key}`;
    const tile = (id: string, color: string): string =>
      `<div style="position: relative; width: 300px; height: 100px"><img alt="" src="${foreign}" style="${FILL}">${words(id, color)}</div>
      <div style="width: 300px; height: 100px; background: url('${foreign}') 0 0 / 100% 100% no-repeat">${words(`${id}-back`, color)}</div>`;

    await fetch(`/__pomitka/release/${key}`);

    document.body.innerHTML = `<section>
      ${tile("light", WHITE)}
      ${tile("gray", "rgb(90, 90, 90)")}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return [run.loading(), tiers(run)];
      }, TWIN_WAIT)
      .toStrictEqual(
        REPLAYS
          ? [false, ["gray-back:certain", "gray:certain"]]
          : [
              false,
              [
                "gray-back:review",
                "gray:review",
                "light-back:review",
                "light:review",
              ],
            ]
      );
  });

  it("ngrok.com reads a glow that fits its box to a fraction of a pixel under a heading that crosses its lower edge", async () => {
    const paint = scratchPaint(300, 100);
    const haze = paint.createLinearGradient(0, 0, 0, 100);

    haze.addColorStop(0, "rgb(120, 60, 200)");
    haze.addColorStop(0.9, "rgba(120, 60, 200, 0)");
    paint.fillStyle = haze;
    paint.fillRect(0, 0, 300, 100);

    const url = paint.canvas.toDataURL("image/png");
    const tile = (id: string, color: string): string =>
      `<div style="position: relative; width: 300.4px; height: 140px; background: rgb(10, 10, 10)"><img alt="" src="${url}" style="position: absolute; left: 0; top: 0; width: 100%; height: 100px; object-fit: contain"><p id="${id}" style="position: absolute; left: 90px; top: 88px; margin: 0; font: 16px/24px sans-serif; color: ${color}">Domains</p></div>`;

    document.body.innerHTML = `<section>
      ${tile("light", WHITE)}
      ${tile("gray", "rgb(90, 90, 90)")}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return [run.loading(), tiers(run)];
      }, TWIN_WAIT)
      .toStrictEqual(
        REPLAYS
          ? [false, ["gray:certain"]]
          : [false, ["gray:review", "light:review"]]
      );
  });

  it("leaves text for review over a photo from another origin whose copy loaded with CORS may not be the bytes on screen: one with no date, one changed after the page loaded, one that differs between two loads, one that is served for a year and still differs", async () => {
    document.body.innerHTML = `<section>
      ${fickle("undated", "plain")}
      ${fickle("changed", "fresh")}
      ${fickle("turning", "turning")}
      ${fickle("rolling", "rolling")}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return [run.loading(), mismatches(run, "aa")];
      }, TWIN_WAIT)
      .toStrictEqual([false, []]);
  });

  it("settles over more photos from another origin than it keeps copies of, and leaves the ones it has no room for to review", async () => {
    const keys = Array.from(
      { length: PHOTOS },
      () => `photo-many-${crypto.randomUUID()}-png`
    );

    await Promise.all(
      keys.map(async (key) => {
        await fetch(`/__pomitka/release/${key}`);
      })
    );

    document.body.innerHTML = `<section>${keys.map((key, at) => `<div style="position: relative; width: 300px; height: 40px"><img alt="" src="${location.protocol}//[::1]:${location.port}/__pomitka/hold/${key}" style="${FILL}"><p id="many-${at}" style="position: absolute; left: 160px; top: 8px; margin: 0; font: 16px/24px sans-serif; color: rgb(90, 90, 90)">Product</p></div>`).join("")}</section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        const found = [...run.issues.values()].map((issue) => issue.tier);

        return [
          run.loading(),
          found.filter((tier) => tier === "certain").length,
          found.filter((tier) => tier === "review").length,
        ];
      }, TWIN_WAIT)
      .toStrictEqual(REPLAYS ? [false, PHOTOS - 1, 1] : [false, 0, PHOTOS]);
  });

  it("reports the colors the browser painted, not the widened bounds it decides on", async () => {
    document.body.innerHTML = `<section>
      ${panel("shown-strong", "rgb(160, 160, 160)", "rgba(0, 0, 0, 0.8)", `style="${LINE}; color: rgb(110, 110, 110)"`)}
      ${panel("shown-weak", "rgb(100, 100, 100)", "rgba(0, 0, 0, 0.4)", `style="${LINE}; color: rgb(140, 140, 140)"`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map(({ data, el, tier }) => [
          el.id,
          tier,
          data?.bg,
          data?.fg,
          data?.ratio,
        ])
        .toSorted(([a], [b]) => String(a).localeCompare(String(b)))
    ).toStrictEqual([
      ["shown-strong", "certain", "rgb(32 32 32)", "rgb(110 110 110)", 3.19],
      ["shown-weak", "certain", "rgb(60 60 60)", "rgb(140 140 140)", 3.28],
    ]);
  });

  it("judges text on a tinted panel over a gradient layer by what shows through the tint", async () => {
    document.body.innerHTML = `<section>
      ${stack("pink", "rgb(54, 129, 206)", "rgba(241, 24, 190, 0.85)", "contrast:certain")}
      ${stack("white", "rgb(154, 229, 206)", "rgba(255, 255, 255, 0.85)", "")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(ROOTS)(
    "judges text below the fold of $name on its own stack",
    async ({ css, wrap }) => {
      document.body.innerHTML = `<style>${css}</style><section style="${wrap}">
      <div style="height: 3000px"></div>
      ${PASSING}
      ${FAILING}
    </section>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("keeps the page gradient under text when the body's overflow goes to the viewport", async () => {
    document.body.innerHTML = `<style>html { height: 100% } body { height: 100%; margin: 0; overflow-x: hidden; background: linear-gradient(90deg, rgb(16, 16, 16), rgb(60, 60, 60)) }</style><section>
      <div style="width: 420px; background: linear-gradient(rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.2))"><p id="veiled" style="${TEXT}; color: ${WHITE}">White on a veil over the page gradient</p></div>
      <div style="width: 420px; background: linear-gradient(rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.2))"><p id="dim" data-expect="contrast:certain" style="${TEXT}; color: rgb(119, 119, 119)">Gray on a veil over the page gradient</p></div>
      <div style="height: 3000px"></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("electronjs.org repeats the page gradient below the first screen when html is as tall as the window", async () => {
    const half = Math.round(innerHeight / 2);
    const line = (id: string, color: string, want = ""): string =>
      `<div style="height: ${half}px"><div style="width: 420px; background: linear-gradient(rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.1))"><p id="${id}" ${want} style="${TEXT}; color: ${color}">Text on the page gradient</p></div></div>`;

    document.body.innerHTML = `<style>html { height: ${2 * half}px } body { height: 100%; margin: 0; background: linear-gradient(rgb(245, 245, 245) 50%, rgb(16, 16, 16) 50%) }</style><section>
      <div style="height: ${4 * half}px"></div>
      ${line("light", "rgb(70, 70, 70)")}
      ${line("dark", WHITE)}
      ${line("pale", WHITE, 'data-expect="contrast:certain"')}
      ${line("dim", "rgb(70, 70, 70)", 'data-expect="contrast:certain"')}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("gives text in a scroller the same verdict at any scroll offset", async () => {
    const runs: string[][] = [];

    for (const top of [0, 60]) {
      document.body.innerHTML = `<section>
        <div id="scroller" style="width: 440px; height: 160px; overflow: auto; background: rgb(255, 255, 255)">
          ${PASSING}
          ${FAILING}
          <div style="height: 400px"></div>
        </div>
      </section>`;

      const scroller = document.querySelector("#scroller");

      if (scroller !== null) {
        scroller.scrollTop = top;
      }

      const run = await audit("aa", [contrast]);

      runs.push(tiers(run));
      run.stop();
    }

    expect(runs).toStrictEqual([["failing:certain"], ["failing:certain"]]);
  });

  it("waits for an animation on the scrim to finish, then decides", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${veil("rgb(0, 0, 0)", "opacity: 0.75")}${text("fading", WHITE, "")}`)}
    </section>`;

    const scrim = document.querySelector("#fading")?.previousElementSibling;
    const fade = scrim?.animate([{ opacity: 0.75 }, { opacity: 0.75 }], {
      duration: 60_000,
    });

    fade?.pause();
    engine = await audit("aa", [contrast]);

    const held = tiers(engine);

    fade?.finish();
    await fade?.finished;
    await replayed(engine);

    expect([held, tiers(engine)]).toStrictEqual([["fading:review"], []]);
  });

  it("waits for an animation on a plain wrapper of the scrim", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}<div id="mover" style="position: absolute; inset: 0">${DARK}</div>${text("carried", WHITE, "")}`)}
    </section>`;

    const slide = document
      .querySelector("#mover")
      ?.animate([{ left: "0px" }, { left: "0px" }], { duration: 60_000 });

    slide?.pause();
    engine = await audit("aa", [contrast]);

    const held = tiers(engine);

    slide?.finish();
    await slide?.finished;
    await replayed(engine);

    expect([held, tiers(engine)]).toStrictEqual([["carried:review"], []]);
  });

  it("reports nothing for text that arrives on the page until its first render is ready, and keeps a failure the styles already prove", async () => {
    document.body.innerHTML = "<section></section>";
    engine = await audit("aa", [contrast]);

    document
      .querySelector("section")
      ?.insertAdjacentHTML(
        "beforeend",
        `${card(`${photo()}${PALE}${text("arrived", WHITE, "")}`)}${panel("proven", "rgb(160, 160, 160)", "rgba(0, 0, 0, 0.8)", `style="${LINE}; color: rgb(110, 110, 110)"`)}`
      );

    engine.rescan();
    await engine.flushNow();

    const during = [replayBusy(), tiers(engine)];

    await replayed(engine);

    expect([during, tiers(engine)]).toStrictEqual([
      [true, ["proven:certain"]],
      ["arrived:certain", "proven:certain"],
    ]);
  });

  it("keeps a pass on screen while a changed scene is rendered again", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${DARK}${text("kept", WHITE, "")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    document
      .querySelector("#kept")
      ?.previousElementSibling?.setAttribute(
        "style",
        `${FILL}; background: rgba(0, 0, 0, 0.82)`
      );

    engine.rescan();
    await engine.flushNow();

    const during = [replayBusy(), tiers(engine)];

    await replayed(engine);

    expect([during, tiers(engine)]).toStrictEqual([[true, []], []]);
  });

  it("keeps a pass on screen while another photo loads under the text, and judges again once it has arrived", async () => {
    const key = `photo-swap-${crypto.randomUUID()}`;
    const dark = painted((paint) => {
      paint.fillStyle = "rgb(20, 20, 20)";
      paint.fillRect(0, 0, 400, 100);
    });

    document.body.innerHTML = `<section>${shown(dark, "", "swapped", WHITE)}</section>`;
    engine = await audit("aa", [contrast]);

    const run = engine;
    const before = tiers(run);

    document
      .querySelector("img")
      ?.setAttribute("src", `/__pomitka/hold/${key}`);

    run.rescan();
    await run.flushNow();
    await replayed(run);

    const during = tiers(run);

    await fetch(`/__pomitka/release/${key}`);

    await expect
      .poll(async () => {
        await run.flushNow();

        return tiers(run);
      })
      .toStrictEqual(["swapped:review"]);

    expect([before, during]).toStrictEqual([[], []]);
  });

  it("judges text over a photo that has not arrived by the box painted under it, asks when the photo takes too long, and judges again once it is there", async () => {
    const key = `photo-blank-${crypto.randomUUID()}`;
    const held = `/__pomitka/hold/${key}`;
    const dark = "background: rgb(20, 20, 20)";

    document.body.innerHTML = `<section>
      ${shown(held, dark, "readable", WHITE)}
      ${shown(held, "", "unreadable", WHITE)}
      ${shown(held, dark, "named", WHITE).replace('alt=""', 'alt="A chart"')}
    </section>`;

    engine = await audit("aa", [contrast]);

    const run = engine;
    const before = tiers(run);

    await expect
      .poll(() => tiers(run), { timeout: 6000 })
      .toStrictEqual(["named:review", "unreadable:review"]);

    await fetch(`/__pomitka/release/${key}`);

    await expect
      .poll(async () => {
        await run.flushNow();

        return tiers(run);
      })
      .toStrictEqual(["named:review", "readable:review", "unreadable:review"]);

    expect(before).toStrictEqual([]);
  });

  it("keeps a pass on a scene that keeps changing when one of its renders ran while a photo was still loading", async () => {
    const key = `photo-late-${crypto.randomUUID()}`;
    const dark = painted((paint) => {
      paint.fillStyle = "rgb(20, 20, 20)";
      paint.fillRect(0, 0, 400, 100);
    });

    document.body.innerHTML = `<section>${shown(dark, "", "late", WHITE)}</section>`;
    engine = await audit("aa", [contrast]);

    const run = engine;
    const img = document.querySelector("img");
    const seen: unknown[] = [tiers(run)];

    img?.setAttribute("src", `/__pomitka/hold/${key}`);
    run.rescan();
    await run.flushNow();
    await replayed(run);
    seen.push(tiers(run));

    img?.setAttribute("src", dark);
    await img?.decode();

    for (const fill of [
      "rgb(250, 250, 250)",
      "rgb(245, 245, 245)",
      "rgb(235, 235, 235)",
    ]) {
      img?.parentElement?.style.setProperty("background", fill);
      run.rescan();
      await run.flushNow();
      seen.push(replayBusy());
      await replayed(run);
      seen.push(tiers(run));
    }

    img?.parentElement?.style.setProperty("background", "rgb(240, 240, 240)");
    run.rescan();
    await run.flushNow();
    seen.push(replayBusy(), tiers(run));

    await fetch(`/__pomitka/release/${key}`);

    expect(seen).toStrictEqual([
      [],
      [],
      true,
      [],
      true,
      [],
      true,
      [],
      false,
      [],
    ]);
  });

  it("renders a scene again each time it changes while its photo is still loading, and asks once the photo takes too long", async () => {
    const key = `photo-never-${crypto.randomUUID()}`;

    document.body.innerHTML = `<section>${shown(`/__pomitka/hold/${key}`, "", "never", WHITE)}</section>`;
    engine = await audit("aa", [contrast]);

    const run = engine;
    const box = document.querySelector("img")?.parentElement;
    const seen: unknown[] = [tiers(run)];

    for (let turn = 0; turn <= RESTLESS_TRIES; turn += 1) {
      box?.style.setProperty("background", `rgb(${250 - turn}, 250, 250)`);
      run.rescan();
      await run.flushNow();
      seen.push(replayBusy());
      await replayed(run);
      seen.push(tiers(run));
    }

    await expect
      .poll(() => tiers(run), { timeout: 6000 })
      .toStrictEqual(["never:review"]);

    await fetch(`/__pomitka/release/${key}`);

    expect(seen).toStrictEqual([[], true, [], true, [], true, [], true, []]);
  });

  it("keeps the verdict of a scene that keeps changing while every state it rendered passes, without rendering it again", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${DARK}${text("restless", WHITE, "")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    const scrim = document.querySelector("#restless")?.previousElementSibling;
    const seen: unknown[] = [tiers(engine)];

    for (let turn = 0; turn <= RESTLESS_TRIES; turn += 1) {
      scrim?.setAttribute(
        "style",
        `${FILL}; background: rgba(0, 0, 0, ${0.8 + turn / 50})`
      );

      engine.rescan();
      await engine.flushNow();
      seen.push(replayBusy());
      await replayed(engine);
      seen.push(tiers(engine));
    }

    expect(seen).toStrictEqual([[], true, [], true, [], true, [], false, []]);
  });

  it("stops holding the verdict of a scene that is still changing when the hold runs out", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${DARK}${text("restless", WHITE, "")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    const scrim = document.querySelector("#restless")?.previousElementSibling;
    const run = engine;
    let turn = 0;

    await expect
      .poll(
        () => {
          turn += 1;

          scrim?.setAttribute(
            "style",
            `${FILL}; background: rgba(0, 0, 0, ${0.8 + (turn % 10) / 100})`
          );

          run.rescan();

          return tiers(run);
        },
        { interval: 200, timeout: RESTLESS_HOLD * 2 }
      )
      .toStrictEqual(["restless:review"]);
  }, 30_000);

  it("leaves a scene that keeps changing for review when the states it rendered disagree, and decides again once it holds still", async () => {
    document.body.innerHTML = `<section>
      ${card(`${photo()}${DARK}${text("restless", WHITE, "")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    const scrim = document.querySelector("#restless")?.previousElementSibling;
    const seen: string[][] = [tiers(engine)];
    const fills = [
      "rgba(0, 0, 0, 0.82)",
      "rgba(0, 0, 0, 0.84)",
      "rgba(255, 255, 255, 0.9)",
      "rgba(0, 0, 0, 0.86)",
    ];

    for (const fill of fills) {
      scrim?.setAttribute("style", `${FILL}; background: ${fill}`);
      engine.rescan();
      await engine.flushNow();
      await replayed(engine);
      seen.push(tiers(engine));
    }

    const run = engine;

    await expect
      .poll(() => tiers(run), { timeout: RESTLESS_MS * 3 })
      .toStrictEqual([]);

    expect(seen).toStrictEqual([
      [],
      [],
      [],
      ["restless:certain"],
      ["restless:review"],
    ]);
  }, 30_000);

  it("places the page gradient from the root box when the body has a border", async () => {
    document.body.innerHTML = `<style>body { margin: 0; min-height: 800px; border-top: 100px solid transparent; background: linear-gradient(rgb(255, 255, 255) 0 200px, rgb(0, 0, 0) 200px) no-repeat }</style><section>
      <p id="pale-band" data-expect="contrast:certain" style="position: absolute; left: 10px; top: 150px; margin: 0; font: 16px/24px sans-serif; color: rgb(210, 210, 210)">Pale text above the edge of the gradient</p>
      <p id="dark-band" style="position: absolute; left: 10px; top: 215px; margin: 0; font: 16px/24px sans-serif; color: ${WHITE}">White text below the edge of the gradient</p>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges the lines again when the text grows inside the same window", async () => {
    document.body.innerHTML = `<section>
      ${card(
        `${photo()}${DARK}<div style="position: absolute; left: 90px; top: 48px; width: 50px; height: 24px; background: rgb(255, 255, 255)"></div><p id="grown" style="${TEXT}; white-space: nowrap; color: ${WHITE}">The first line of the text<br>End</p>`,
        "height: 96px"
      )}
    </section>`;

    engine = await audit("aa", [contrast]);

    const short = tiers(engine);
    const grown = document.querySelector("#grown");

    if (grown?.lastChild) {
      grown.lastChild.textContent = "End of a longer line";
    }

    await engine.flushNow();
    await replayed(engine);

    expect([short, tiers(engine)]).toStrictEqual([[], ["grown:review"]]);
  });

  it("judges text in a scroller again when a box under the scroller changes its fill", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; padding: 20px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="tile" style="position: absolute; left: 0; top: 0; width: 400px; height: 200px; background: rgb(238, 238, 238)"></div>
        <div style="position: relative; overflow: auto; width: 300px; height: 150px; padding: 10px">
          <div style="position: absolute; left: -80px; top: -80px; width: 100px; height: 100px; border-radius: 50%; background: rgb(0, 0, 0)"></div>
          <p id="grounded" style="position: relative; margin: 0; color: rgb(85, 85, 85)">Hello there words</p>
          <div style="height: 600px"></div>
        </div>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    const light = tiers(engine);

    document
      .querySelector("#tile")
      ?.setAttribute(
        "style",
        "position: absolute; left: 0; top: 0; width: 400px; height: 200px; background: rgb(51, 51, 51)"
      );

    const run = engine;

    run.rescan();

    await expect
      .poll(() => tiers(run), { timeout: 5000 })
      .toStrictEqual(["grounded:review"]);

    expect(light).toStrictEqual([]);
  });

  it("keeps the verdict of a sticky glass header from where it rests while the page is scrolled", async () => {
    document.body.innerHTML = `<section>
      <div style="height: 100px; background: rgb(255, 255, 255)"></div>
      <header style="position: sticky; top: 0; z-index: 9; padding: 20px 24px; background: rgba(255, 255, 255, 0.5); backdrop-filter: blur(8px) saturate(1.2)">
        <a id="docs" href="#docs" style="color: rgb(95, 95, 102); font: 15px / 24px sans-serif">Docs</a>
      </header>
      <div style="height: 300px; margin-top: -64px; background: rgb(0, 0, 0)"></div>
      <div style="height: 3000px; background: rgb(255, 255, 255)"></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    const rest = tiers(engine);

    scrollTo(0, 300);
    engine.rescan();
    await engine.flushNow();
    await replayed(engine);

    expect([rest, tiers(engine)]).toStrictEqual([
      ["docs:certain"],
      ["docs:certain"],
    ]);
  });

  it("does not render again after the page scrolls", async () => {
    document.body.innerHTML = `<section>
      ${PASSING}
      <div style="height: 3000px"></div>
    </section>`;

    engine = await audit("aa", [contrast]);
    scrollTo(0, 37);
    engine.rescan();
    await engine.flushNow();

    expect([replayBusy(), tiers(engine)]).toStrictEqual([false, []]);
  });

  it("does not render again while the page scrolls by half pixels or grows far below the text", async () => {
    document.body.innerHTML = `<section>
      <style>body { background: rgb(255, 255, 255) }</style>
      <div style="height: 1217px"></div>
      <a id="demo" style="display: inline-block; padding: 14px 25px; background-image: linear-gradient(96deg, rgba(0, 102, 255, 0.68) 6%, rgb(0, 102, 255) 80%); color: rgb(255, 255, 255); font: 13.7px/1.3 sans-serif">Book a demo</a>
      <div id="tail" style="height: 6000px"></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    const first = tiers(engine);
    const busy: boolean[] = [];

    for (const [at, top] of [312.5, 701.5, 1893.5, 4001.5].entries()) {
      const tail = document.querySelector<HTMLElement>("#tail");

      if (tail !== null) {
        tail.style.height = `${6003 + at * 7}px`;
      }

      scrollTo(0, top);
      engine.rescan();
      // eslint-disable-next-line no-await-in-loop
      await engine.flushNow();
      busy.push(replayBusy());
    }

    expect({ after: tiers(engine), busy }).toStrictEqual({
      after: first,
      busy: [false, false, false, false],
    });
  });

  it.each([
    { css: "", name: "the page", scroller: "html" },
    {
      css: "html { height: 100%; overflow: hidden } body { height: 100%; margin: 0; overflow: auto }",
      name: "a body that scrolls on its own",
      scroller: "body",
    },
  ])(
    "does not render text over a still photo again after $name scrolls by a pixel and a half",
    async ({ css, scroller }) => {
      const dark = painted((paint) => {
        paint.fillStyle = "rgb(20, 20, 20)";
        paint.fillRect(0, 0, 400, 100);
      });

      document.body.innerHTML = `<section>
        <style>${css}</style>
        ${shown(dark, "", "over-photo", WHITE)}
        <div style="height: 3000px"></div>
      </section>`;

      engine = await audit("aa", [contrast]);
      document.querySelector(scroller)?.scrollTo(0, 1.5);
      engine.rescan();
      await engine.flushNow();

      expect([replayBusy(), tiers(engine)]).toStrictEqual([false, []]);
    }
  );
});
