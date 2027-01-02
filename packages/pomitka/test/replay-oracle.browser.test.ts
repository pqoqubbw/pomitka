import { describe, expect, it } from "vitest";
import { page, server } from "vitest/browser";

import { rechecksPending } from "../src/core/later";
import { leadingNumber } from "../src/core/number";
import { replayKept } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import { audit, heard, REPLAYS, soughtTo } from "./helpers";
import { DARK_REEL, TURNING_REEL } from "./reels";
import { writeReport } from "./report";

type Row = {
  id: number;
  css: string;
  tier: string;
  reason: string;
  replay: readonly [number, number] | null;
  truth: readonly [number, number];
  verdict: string;
};

const CASES = 480;
const COLUMNS = 6;
const WIDTH = 220;
const HEIGHT = 72;
const NEED = 4.5;
const SLACK = 0.02;
const SEED = 20_261_212;
const MODULUS = 2_147_483_647;
const BYTE = 255;

const SHOTS_SHOW_BACKDROP = server.browser === "chromium";

const BLENDS = [
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "hard-light",
  "soft-light",
  "color-dodge",
  "color-burn",
  "difference",
  "exclusion",
  "hue",
  "luminosity",
];

const FILTERS = [
  "brightness(1.4)",
  "brightness(0.6)",
  "contrast(0.6)",
  "contrast(1.6)",
  "invert(1)",
  "invert(0.7)",
  "grayscale(1)",
  "sepia(0.8)",
  "saturate(2.5)",
  "hue-rotate(120deg)",
  "opacity(0.6)",
  "grayscale(0.5) brightness(1.2)",
];

const random = (seed: number): (() => number) => {
  let state = seed % MODULUS;

  return () => {
    state = (state * 16_807) % MODULUS;

    return (state - 1) / (MODULUS - 1);
  };
};

const pick = <T>(draw: () => number, list: readonly T[]): T =>
  list[Math.floor(draw() * list.length)] as T;

const shade = (draw: () => number): number => {
  const roll = draw();

  if (roll < 0.3) {
    return Math.floor(draw() * 70);
  }

  return roll < 0.6 ? 185 + Math.floor(draw() * 70) : Math.floor(draw() * 256);
};

const colorCss = (draw: () => number, alpha: boolean): string => {
  const a = alpha ? Math.round((0.3 + draw() * 0.7) * 100) / 100 : 1;

  return `rgba(${shade(draw)}, ${shade(draw)}, ${shade(draw)}, ${a})`;
};

const UNREAD = "<defs><foreignObject/></defs>";

const hex = (draw: () => number): string =>
  [shade(draw), shade(draw), shade(draw)]
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("");

const picture = (draw: () => number): string => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='24'>${UNREAD}<rect width='20' height='24' fill='#${hex(draw)}'/><rect x='20' width='20' height='24' fill='#${hex(draw)}'/></svg>`;

  return `url(data:image/svg+xml,${encodeURIComponent(svg).replaceAll("'", "%27")})`;
};

const gradient = (draw: () => number): string => {
  const kind = Math.floor(draw() * 6);
  const first = colorCss(draw, draw() < 0.3);
  const second = colorCss(draw, draw() < 0.3);
  const angle = Math.floor(draw() * 360);

  if (kind === 0) {
    return `linear-gradient(${angle}deg, ${first}, ${second})`;
  }

  if (kind === 1) {
    return `linear-gradient(${angle}deg, ${first}, ${colorCss(draw, false)} 40%, ${second})`;
  }

  if (kind === 2) {
    return `radial-gradient(circle at ${Math.floor(draw() * 100)}% ${Math.floor(draw() * 100)}%, ${first}, ${second})`;
  }

  if (kind === 3) {
    return `conic-gradient(from ${angle}deg, ${first}, ${second}, ${first})`;
  }

  if (kind === 4) {
    return `repeating-linear-gradient(${angle}deg, ${first} 0 5px, ${second} 5px 11px)`;
  }

  return picture(draw);
};

const paint = (draw: () => number): string => {
  const roll = draw();

  if (roll < 0.25) {
    return `background:${colorCss(draw, draw() < 0.5)};`;
  }

  if (roll < 0.65) {
    return `background:${gradient(draw)};`;
  }

  if (roll < 0.85) {
    return `background:${gradient(draw)}, ${colorCss(draw, false)};`;
  }

  return `background:${gradient(draw)}, ${colorCss(draw, false)};background-blend-mode:${pick(draw, BLENDS)};`;
};

const effect = (draw: () => number): string => {
  const kind = Math.floor(draw() * 15);

  if (kind === 0) {
    return `opacity:${Math.round((0.35 + draw() * 0.6) * 100) / 100};`;
  }

  if (kind === 1) {
    return `filter:${pick(draw, FILTERS)};`;
  }

  if (kind === 2) {
    return `mix-blend-mode:${pick(draw, BLENDS)};`;
  }

  if (kind === 3) {
    return "clip-path:inset(3px round 9px);";
  }

  if (kind === 4) {
    return `mask-image:linear-gradient(${Math.floor(draw() * 360)}deg, black, transparent);-webkit-mask-image:linear-gradient(${Math.floor(draw() * 360)}deg, black, transparent);`;
  }

  if (kind === 5) {
    return "border-radius:14px;overflow:hidden;";
  }

  if (kind === 6) {
    return `border:3px solid ${colorCss(draw, draw() < 0.5)};`;
  }

  if (kind === 7) {
    return `box-shadow:inset 0 0 14px ${colorCss(draw, false)};`;
  }

  if (kind === 8) {
    const glass = pick(draw, [
      "blur(4px)",
      "brightness(0.6)",
      "blur(6px) saturate(1.8)",
      "invert(1)",
    ]);

    return SHOTS_SHOW_BACKDROP
      ? `backdrop-filter:${glass};-webkit-backdrop-filter:${glass};`
      : "";
  }

  if (kind === 9) {
    return "background-clip:content-box;";
  }

  if (kind === 10) {
    const at = `${Math.floor(draw() * 100)}% ${Math.floor(draw() * 100)}%`;
    const mask = `radial-gradient(circle at ${at}, black 30%, transparent)`;

    return `mask-image:${mask};-webkit-mask-image:${mask};`;
  }

  return "";
};

const shadow = (draw: () => number): string =>
  draw() < 0.4
    ? `box-shadow:0 ${Math.floor(draw() * 10)}px ${6 + Math.floor(draw() * 18)}px ${Math.floor(draw() * 6)}px ${colorCss(draw, draw() < 0.5)};`
    : "";

const inkCss = (draw: () => number): string => {
  const roll = draw();

  if (roll < 0.5) {
    const level =
      draw() < 0.5 ? Math.floor(draw() * 40) : 215 + Math.floor(draw() * 40);
    const a = draw() < 0.2 ? Math.round((0.5 + draw() * 0.5) * 100) / 100 : 1;

    return `rgba(${level}, ${level}, ${level}, ${a})`;
  }

  return colorCss(draw, roll < 0.65);
};

const caseHtml = (id: number, draw: () => number): string => {
  const depth = 1 + Math.floor(draw() * 3);
  let open = "";
  let close = "";

  for (let level = 0; level < depth; level += 1) {
    const fill = draw() < 0.7 ? paint(draw) : "";
    const under =
      draw() < 0.25
        ? `<div style="position:absolute;inset:${Math.floor(draw() * 12)}px ${Math.floor(draw() * 40)}px;z-index:-1;${paint(draw)}${shadow(draw)}"></div>`
        : "";

    open += `<div style="position:relative;box-sizing:border-box;height:100%;padding:7px;${fill}${effect(draw)}">${under}`;
    close += "</div>";
  }

  const inset = draw() < 0.3 ? "14px 30px" : "0";
  const behind =
    draw() < 0.5
      ? `<div style="position:absolute;inset:${inset};${paint(draw)}${shadow(draw)}"></div>`
      : "";
  const scrim =
    draw() < 0.2
      ? `<div style="position:absolute;inset:0;background:rgba(${draw() < 0.5 ? "0, 0, 0" : "255, 255, 255"}, ${Math.round((0.3 + draw() * 0.6) * 100) / 100});"></div>`
      : "";
  const ink = inkCss(draw);

  return `<div class="case" style="position:absolute;isolation:isolate;left:${(id % COLUMNS) * WIDTH}px;top:${Math.floor(id / COLUMNS) * HEIGHT}px;width:${WIDTH}px;height:${HEIGHT}px;">${behind}${scrim}${open}<p data-text style="margin:0;font:16px/24px Arial, sans-serif;white-space:nowrap;color:${ink};">Sample text ${id}</p>${close}</div>`;
};

const pixelsOf = async (el: HTMLElement): Promise<ImageData> => {
  const base64 = await page.screenshot({ element: el, save: false });
  const bytes = Uint8Array.from(
    atob(base64),
    (char) => char.codePointAt(0) ?? 0
  );
  const bitmap = await createImageBitmap(
    new Blob([bytes], { type: "image/png" })
  );
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("no 2d context");
  }

  context.drawImage(bitmap, 0, 0);

  return context.getImageData(0, 0, bitmap.width, bitmap.height);
};

const linear = (value: number): number => {
  const channel = value / BYTE;

  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
};

const lumaAt = (data: ImageData, x: number, y: number): number => {
  const from = (y * data.width + x) * 4;

  return (
    0.2126 * linear(data.data[from] ?? 0) +
    0.7152 * linear(data.data[from + 1] ?? 0) +
    0.0722 * linear(data.data[from + 2] ?? 0)
  );
};

const MARK_STEP = 8;

const MARK_SLACK = 2;

const markOf = (at: number): readonly [number, number, number] => [
  255,
  0,
  255 - at * MARK_STEP,
];

type Mask = { at: number; data: ImageData };

type Shots = {
  back: ImageData;
  fore: ImageData;
  inked: Uint8Array | null;
  mask: Mask | null;
};

const TRACE = 0.05;

const CORE = 0.5;

const apart = (one: ImageData, two: ImageData, at: number): number =>
  Math.max(
    ...[0, 1, 2].map((channel) =>
      Math.abs(
        (one.data[at * 4 + channel] ?? 0) - (two.data[at * 4 + channel] ?? 0)
      )
    )
  );

const besideInk = (
  back: ImageData,
  glyphs: ImageData,
  boxes: ImageData
): Uint8Array => {
  const { height, width } = back;
  const near = new Uint8Array(width * height);

  for (let at = 0; at < near.length; at += 1) {
    const full = apart(back, boxes, at);
    const share = full === 0 ? 0 : apart(back, glyphs, at) / full;

    if (share >= CORE) {
      for (const row of [at - width, at, at + width]) {
        near.fill(1, Math.max(row - 1, 0), Math.max(row + 2, 0));
      }
    } else if (share >= TRACE) {
      near[at] = 1;
    }
  }

  return near;
};

const marked = (mask: Mask | null, x: number, y: number): boolean => {
  const from = (y * (mask?.data.width ?? 0) + x) * 4;

  return (
    mask === null ||
    markOf(mask.at).every(
      (level, channel) =>
        Math.abs((mask.data.data[from + channel] ?? 0) - level) <= MARK_SLACK
    )
  );
};

const truthOf = (
  { back, fore, inked, mask }: Shots,
  rects: readonly DOMRect[],
  origin: DOMRect,
  scale: number
): readonly [number, number] => {
  let low = Number.POSITIVE_INFINITY;
  let high = 0;

  for (const rect of rects) {
    const x0 = Math.ceil((rect.left - origin.left + 1) * scale);
    const x1 = Math.floor((rect.right - origin.left - 1) * scale);
    const y0 = Math.ceil((rect.top - origin.top + 1) * scale);
    const y1 = Math.floor((rect.bottom - origin.top - 1) * scale);

    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        if (
          marked(mask, x, y) &&
          (inked === null || inked[y * back.width + x] === 1)
        ) {
          const under = lumaAt(back, x, y);
          const over = lumaAt(fore, x, y);
          const ratio =
            (Math.max(under, over) + 0.05) / (Math.min(under, over) + 0.05);

          low = Math.min(low, ratio);
          high = Math.max(high, ratio);
        }
      }
    }
  }

  return [low, high];
};

const verdictOf = (
  tier: string,
  replay: readonly [number, number] | null,
  truth: readonly [number, number],
  { letter, lowest, need }: { letter: number; lowest: number; need: number }
): string => {
  if (truth[1] === 0) {
    return "unsampled";
  }

  if (tier === "certain" && truth[1] >= need && letter >= need) {
    return "false-positive";
  }

  if (tier === "pass" && lowest < need) {
    return truth[1] === 1 ? "unpainted" : "missed";
  }

  if (
    replay !== null &&
    (replay[0] > lowest + SLACK || replay[1] < truth[1] - SLACK)
  ) {
    return "outside";
  }

  if (tier === "review" && (lowest >= need || truth[1] < need)) {
    return "undecided";
  }

  return "ok";
};

const TURNED = "[data-turned]";

const LETTER = /[\p{L}\p{N}]/u;

const lettersOf = (el: Element): DOMRect[] => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const rects: DOMRect[] = [];

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";

    for (let at = 0; at < text.length; at += 1) {
      if (LETTER.test(text.charAt(at))) {
        const range = document.createRange();

        range.setStart(node, at);
        range.setEnd(node, at + 1);
        rects.push(range.getBoundingClientRect());
      }
    }
  }

  return rects;
};

const rectsOf = (el: Element): DOMRect[] => {
  const range = document.createRange();

  range.selectNodeContents(el);

  return [...range.getClientRects()];
};

const cents = (value: number): number => Math.round(value * 100) / 100;

const CELL_WIDTH = 360;

const CELL_HEIGHT = 120;

const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='80' height='40'>${UNREAD}<rect width='40' height='40' fill='#16324f'/><rect x='40' width='40' height='40' fill='#f2d492'/></svg>`
).replaceAll("'", "%27")}`;

const tiles = (extra: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12'>${extra}<rect width='12' height='12' fill='#1b1b1b'/><rect width='6' height='6' fill='#2a2a2a'/></svg>`
  ).replaceAll("'", "%27")}`;

const LINES = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='80' height='40'>${UNREAD}<path d='M0 20h80' stroke='#fff' stroke-opacity='0.2'/></svg>`
).replaceAll("'", "%27")}`;

const drawn = (
  width: number,
  height: number,
  draw: (pen: CanvasRenderingContext2D) => void
): string => {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const pen = canvas.getContext("2d");

  if (pen !== null) {
    draw(pen);
  }

  return canvas.toDataURL("image/png");
};

const SPLIT = drawn(240, 80, (pen) => {
  pen.fillStyle = "#16324f";
  pen.fillRect(0, 0, 120, 80);
  pen.fillStyle = "#f2d492";
  pen.fillRect(120, 0, 120, 80);
});

const GRAIN = drawn(1080, 360, (pen) => {
  const roll = random(SEED);

  for (let y = 0; y < 360; y += 3) {
    for (let x = 0; x < 1080; x += 3) {
      const level = 20 + Math.floor(roll() * 40);

      pen.fillStyle = `rgb(${level}, ${level}, ${level + 10})`;
      pen.fillRect(x, y, 3, 3);
    }
  }
});

const STRIPES = drawn(1080, 360, (pen) => {
  for (let x = 0; x < 1080; x += 1) {
    pen.fillStyle = x % 2 === 0 ? "#101010" : "#f0f0f0";
    pen.fillRect(x, 0, 1, 360);
  }
});

const SPRITE = drawn(240, 60, (pen) => {
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, 240, 60);
  pen.fillStyle = "#f0f0f0";
  pen.fillRect(0, 20, 240, 20);
});

const BANDS = "/packages/pomitka/test/drawings/bands.png";

const SPECKS = "/packages/pomitka/test/drawings/faint-noise.png";

const MURK = "/packages/pomitka/test/drawings/dusk.png";

const LATTICE = drawn(400, 400, (pen) => {
  pen.fillStyle = "rgba(0, 0, 0, 0.08)";
  pen.fillRect(0, 0, 400, 60);
  pen.fillRect(0, 0, 60, 400);
});

const PORTRAIT = drawn(96, 96, (pen) => {
  pen.fillStyle = "rgb(70, 74, 78)";
  pen.fillRect(0, 0, 96, 96);
  pen.fillStyle = "rgb(130, 120, 110)";
  pen.fillRect(24, 8, 48, 48);
});

const GLOW_SVG = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 720 720" preserveAspectRatio="none" fill="none"><g opacity="0.32" filter="url(#f)"><circle cx="360" cy="360" r="90" fill="#93e8ff"/></g><defs><filter id="f" x="0" y="0" width="720" height="720" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="134"/></filter></defs></svg>'
)}`;

const SEE_GLOW = drawn(200, 200, (pen) => {
  const glow = pen.createRadialGradient(100, 100, 0, 100, 100, 100);

  glow.addColorStop(0, "rgba(108, 71, 255, 0.6)");
  glow.addColorStop(1, "rgba(108, 71, 255, 0)");
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 200, 200);
});

const CREAM = drawn(240, 80, (pen) => {
  pen.fillStyle = "#f2d492";
  pen.fillRect(0, 0, 240, 80);
});

const HALVES = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80" viewBox="0 0 240 80" preserveAspectRatio="none"><rect width="120" height="80" fill="#16324f"/><rect x="120" width="120" height="80" fill="#f2d492"/></svg>'
)}`;

const PX_HALVES = {
  "a border on its root":
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120" style="box-sizing:border-box;border-left:120px solid #16324f;background:#f2d492"></svg>',
  "a nested viewBox":
    '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><rect width="100%" height="100%" fill="#16324f"/><rect x="120" width="1000" height="400" fill="#f2d492"/><svg viewBox="0 0 24 24" width="10" height="10"/></svg>',
  "a background on its root":
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120" style="background:linear-gradient(90deg,#16324f 120px,#f2d492 120px)"></svg>',
  "no size":
    '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><rect width="100%" height="100%" fill="#16324f"/><rect x="120" width="1000" height="400" fill="#f2d492"/></svg>',
};

const grownPhoto = (
  src: string,
  skin: string,
  wants: readonly [string, string],
  note = ""
): string =>
  `<div style="position:relative;height:100%;overflow:hidden;background:#08090a"><img alt="" src="${src}" style="position:absolute;left:0;top:0;width:100%;height:100%;${skin}"><p data-want="${wants[0]}" ${note} style="${TEXT}position:absolute;left:120px;top:48px;color:#fff">Plans for all</p><p data-want="${wants[1]}" ${note} style="${TEXT}position:absolute;left:246px;top:48px;color:#fff">Start here</p></div>`;

const hazeRow = (want: string, color: string): string =>
  `<div style="position:relative;height:100%;overflow:hidden;background:rgb(19, 19, 22)"><img alt="" src="${SEE_GLOW}" style="position:absolute;left:0;top:-100px;width:400px;height:400px"><p data-want="${want}" style="${TEXT}position:relative;padding:48px 12px;color:${color}">Plans for every stage</p></div>`;

const glowRow = (want: string, color: string): string =>
  `<div style="position:relative;height:100%;overflow:hidden;background:rgb(0, 16, 21)"><img alt="" src="${GLOW_SVG}" style="position:absolute;left:-180px;top:-300px;width:720px;height:720px;object-fit:contain"><p data-want="${want}" ${SVG_UNDRAWN} style="${TEXT}position:relative;padding:48px 12px;color:${color}">Rebuild the tools you use</p></div>`;

const cardRow = (want: string, color: string): string =>
  `<div style="position:relative;height:100%;overflow:hidden;background:#0a0a0a"><div style="position:relative;height:100%;transform:translateX(0);background:rgba(0, 0, 0, 0.4)"><img alt="" src="${PORTRAIT}" style="position:absolute;z-index:-1;left:20px;top:-110px;width:320px;height:150px;filter:blur(32px) grayscale(1) saturate(2);transform:scale(1.1)"><p data-want="${want}" style="${TEXT}position:relative;padding:60px 12px 0;color:${color}">Mery Kaftar</p></div></div>`;

const TEXT = "margin:0;font:16px/24px Arial, sans-serif;";

const SVG_UNDRAWN = 'data-want-firefox="review"';

const ENGINE_WANT = `want${server.browser.charAt(0).toUpperCase()}${server.browser.slice(1)}`;

const TITLE = "margin:0;font:bold 32px/40px Arial, sans-serif;";

const cover = (dim: number, text: string): string => `
  <div style="position:relative;box-sizing:border-box;height:100%;padding:24px;overflow:hidden">
    <span aria-hidden="true" style="position:absolute;inset:0;z-index:1;background:#000;opacity:${dim}"></span>
    <img alt="" src="${PHOTO}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
    <div style="position:relative;z-index:1;color:#fff">${text}</div>
  </div>`;

const glass = (backdrop: string, card: string, text: string): string => `
  <div style="box-sizing:border-box;height:100%;padding:20px;${backdrop}">
    <div style="padding:12px 16px;border-radius:16px;${card}">${text}</div>
  </div>`;

const glowing = (blur: number, card: string, text: string): string => `
  <div style="position:relative;height:100%;overflow:hidden;background:#fff">
    <div style="position:absolute;right:-20px;top:-20px;width:240px;height:160px;opacity:0.6;filter:blur(${blur}px);background-image:radial-gradient(circle at 100% 0%, rgb(34, 197, 94), rgba(34, 197, 94, 0.1) 60%, rgba(0, 0, 0, 0) 90%)"></div>
    <div style="position:relative;margin:20px;padding:12px 16px;border-radius:16px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);${card}">${text}</div>
  </div>`;

const over = (under: string, text: string): string =>
  `<div style="position:relative;height:100%;background:#fff">${under}${text}</div>`;

const dimmed = (extra: string, text: string): string =>
  `<div style="position:relative;height:100%;overflow:hidden"><img alt="" src="${PHOTO}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><span aria-hidden="true" style="position:absolute;inset:0;background:#000;opacity:0.7"></span>${extra}${text}</div>`;

const shot = (src: string, extra: string, text: string): string =>
  `<div style="position:relative;height:100%;overflow:hidden;background:#08090a"><img alt="" src="${src}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">${extra}${text}</div>`;

const UNLOADED = "/__pomitka/hold/replay-oracle-unloaded";

const FADE =
  '<svg viewBox="0 0 368 128" preserveAspectRatio="none" style="position:absolute;inset:-4px;width:368px;height:128px"><defs><linearGradient id="fade-right" x1="1" y1="0" x2="0" y2="0"><stop offset="0%" stop-color="#08090A"></stop><stop offset="60%" stop-color="#08090A"></stop><stop offset="90%" stop-color="#08090A" stop-opacity="0"></stop></linearGradient></defs><rect width="368" height="128" fill="url(#fade-right)"></rect></svg>';

const BLOB =
  '<svg viewBox="0 0 360 120" style="position:absolute;inset:0;width:100%;height:100%"><defs><radialGradient id="blob" cx="0.3" cy="0.5" r="0.6"><stop offset="0" stop-color="#1b1f3b"></stop><stop offset="1" stop-color="#3b2f6b"></stop></radialGradient></defs><g transform="translate(-20 -10) scale(1.2)"><path d="M0 0H360V120H0Z" fill="url(#blob)"></path></g></svg>';

const DOTS =
  '<svg style="position:absolute;inset:0;width:100%;height:100%"><defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="#111"></circle></pattern></defs><rect width="100%" height="100%" fill="url(#dots)"></rect></svg>';

const GRID =
  '<svg style="position:absolute;inset:0;width:100%;height:100%;stroke:#d1d5db"><defs><pattern id="grid" width="70" height="70" x="50%" y="-1" patternUnits="userSpaceOnUse"><path d="M.5 70V.5H70" fill="none"></path></pattern></defs><svg x="50%" y="-1" style="overflow:visible" fill="#e5e7eb"><path d="M-70 0h71v71h-71Z M70 70h71v71h-71Z" stroke-width="0"></path></svg><rect width="100%" height="100%" stroke-width="0" fill="url(#grid)"></rect></svg>';

const drawing = (inner: string): string =>
  `<svg viewBox="0 0 360 120" style="position:absolute;inset:0;width:100%;height:100%">${inner}</svg>`;

const DIM_PHOTO = `<img alt="" src="${PHOTO}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.1">`;

const FIGMA = drawing(
  '<defs><filter id="lift" x="20" y="10" width="140" height="110" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"></feFlood><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"></feColorMatrix><feOffset dy="4"></feOffset><feGaussianBlur stdDeviation="6"></feGaussianBlur><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.4 0"></feColorMatrix><feBlend mode="normal" in2="BackgroundImageFix" result="shadow"></feBlend><feBlend mode="normal" in="SourceGraphic" in2="shadow" result="shape"></feBlend></filter><clipPath id="crop"><rect x="200" y="20" width="120" height="80" rx="8"></rect></clipPath><mask id="hole"><rect x="200" y="20" width="120" height="80" fill="#fff"></rect><circle cx="260" cy="60" r="20" fill="#000"></circle></mask></defs><g filter="url(#lift)"><rect x="40" y="24" width="100" height="72" rx="8" fill="#1f2937"></rect></g><g clip-path="url(#crop)"><rect x="180" y="0" width="180" height="120" fill="#e5e7eb" mask="url(#hole)"></rect></g>'
);

const LEGEND = drawing(
  '<rect width="360" height="120" fill="#111827"></rect><text x="250" y="64" fill="#fff" font-size="14">Legend</text>'
);

const GLOW = drawing(
  '<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"></feGaussianBlur></filter></defs><circle cx="80" cy="60" r="70" fill="#111" filter="url(#glow)"></circle>'
);

const HAZE = drawing(
  '<ellipse cx="80" cy="60" rx="90" ry="50" fill="#111" style="filter:blur(30px)"></ellipse>'
);

const PULSE = drawing(
  '<rect width="360" height="120" fill="#111"><animate attributeName="opacity" values="1;0;1" dur="4s" repeatCount="indefinite"></animate></rect>'
);

const PARTS = drawing(
  `<defs><symbol id="mark" viewBox="0 0 10 10"><path d="M1 5H9" stroke="#111" stroke-width="2"></path></symbol><pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="#111"></circle></pattern></defs><use href="#mark" x="20" y="30" width="60" height="60"></use><rect x="280" y="0" width="70" height="60" fill="url(#grain)"></rect><image href="${PHOTO}" x="280" y="70" width="70" height="40"></image>`
);

const ARROWS = drawing(
  '<defs><marker id="tip" viewBox="0 0 10 10" markerWidth="5" markerHeight="5" refX="5" refY="5" orient="auto-start-reverse"><path d="M0 0L0 10L10 5z" fill="#111"></path></marker><marker id="dot" viewBox="0 0 10 10" markerWidth="70" markerHeight="70" markerUnits="userSpaceOnUse" refX="5" refY="5" style="overflow:visible"><circle cx="5" cy="5" r="5" fill="#111"></circle></marker></defs><path d="M20 30H60" fill="none" stroke="#111" stroke-width="8" marker-end="url(#tip)"></path><line x1="20" y1="100" x2="90" y2="100" stroke="#111" stroke-width="1" marker-start="url(#dot)"></line><g marker-end="url(#tip)"><path d="M230 60H330" fill="none" stroke="#bbb" stroke-width="10" style="marker-end:none"></path></g>'
);

const REUSED = drawing(
  '<defs><rect id="plate" width="360" height="120" fill="#111"></rect></defs><use href="#plate"></use>'
);

const ended = (want: string, label: string): string =>
  `<p data-want="${want}" style="${TEXT}position:relative;padding:48px 12px;text-align:right;color:#fff">${label}</p>`;

const line = (want: string, label: string, color = "#fff"): string =>
  `<p data-want="${want}" style="${TEXT}position:relative;padding:48px 12px;color:${color}">${label}</p>`;

const MIST = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="700" height="500" viewBox="0 0 700 500" fill="none"><g opacity="0.5" filter="url(#f)"><ellipse cx="150" cy="200" rx="200" ry="150" fill="#8c60cd"/></g><g opacity="0.5" filter="url(#g)"><ellipse cx="500" cy="300" rx="180" ry="150" fill="#7214ff"/></g><defs><filter id="f" x="-500" y="-500" width="1700" height="1500" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="120"/></filter><filter id="g" x="-500" y="-500" width="1700" height="1500" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="60"/></filter></defs></svg>'
).replaceAll("'", "%27")}`;

const SWOLLEN = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900"><defs><filter id="f" x="-720" y="-450" width="1800" height="1125" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="80"/></filter></defs><g transform="scale(4)"><g filter="url(#f)"><ellipse cx="180" cy="112" rx="120" ry="100"/></g></g></svg>'
)}`;

const misted = (place: string, text: string): string =>
  `<div style="height:100%;background:#09090b url(&quot;${MIST}&quot;) ${place}">${text.replace("<p ", `<p ${SVG_UNDRAWN} `)}</div>`;

const spunArt = (look: string, body: string): string =>
  `<div style="position:absolute;inset:0;overflow:hidden"><svg viewBox="0 0 100 200" style="position:absolute;left:50px;top:-40px;width:100px;height:200px;${look}">${body}</svg></div>`;

const TWO_TONE =
  '<rect width="100" height="200" fill="#111"></rect><rect width="100" height="150" fill="#fff"></rect>';

const RINGS =
  '<rect x="-100" y="-100" width="300" height="400" fill="#111"></rect><circle cx="50" cy="100" r="40" fill="none" stroke="#2b2b2b" stroke-width="12" stroke-dasharray="90 400"></circle>';

const FADES =
  "linear-gradient(in oklab, rgb(8, 9, 10), rgba(8, 9, 10, 0) 37.5%), linear-gradient(to top in oklab, rgb(8, 9, 10), rgba(8, 9, 10, 0) 37.5%), linear-gradient(to right in oklab, rgb(8, 9, 10), rgba(8, 9, 10, 0) 56.25%), linear-gradient(to left in oklab, rgb(8, 9, 10), rgba(8, 9, 10, 0) 28.75%)";

const PALE = drawn(90, 30, (pen) => {
  pen.fillStyle = "#f2d492";
  pen.fillRect(0, 0, 90, 30);
});

const FILL = "position:absolute;inset:0;width:100%;height:100%;";

const LEAKY = drawn(440, 200, (pen) => {
  pen.fillStyle = "#1c1c1c";
  pen.fillRect(0, 0, 440, 200);
  pen.fillStyle = "#fff";
  pen.fillRect(0, 112, 440, 40);
});

const soaked = (media: string, lines: string): string =>
  `<div style="position:relative;height:100%;overflow:hidden;background:#000">${media}<div style="position:absolute;inset:0;background:rgba(0,0,0,0.3)"></div>${lines}</div>`;

const SOAKED_LINES = [
  ["review", 48, "#a5a5a5"],
  ["pass", 8, "#a5a5a5"],
  ["certain", 48, "#6a6a6a"],
  ["certain", 8, "#4a4a4a"],
] as const;

const soakedLines = (from: number): string =>
  SOAKED_LINES.slice(from, from + 2)
    .map(([want, top, color]) =>
      placed(want, [20, top], "Featured track today", color)
    )
    .join("");

const placed = (
  want: string,
  [left, top]: readonly [number, number],
  label: string,
  color = "#f7f8f8"
): string =>
  `<p data-want="${want}" style="${TEXT}position:absolute;left:${left}px;top:${top}px;color:${color}">${label}</p>`;

const faded = (media: string, texts: string): string =>
  `<style>.fades{transform:translateX(0px)}.fades::after{content:"";position:absolute;inset:0;background-image:${FADES}}</style><div style="position:relative;isolation:isolate;overflow:hidden;display:flex;height:100%;background:#08090a"><div class="fades" style="position:absolute;inset:0;z-index:-1">${media}</div>${texts}</div>`;

const DIMMED_PHOTO = `<img alt="" src="${PALE}" style="display:block;width:100%;height:100%;opacity:0.6;filter:saturate(1.5)">`;

const plate = (fills: string, scale = 1): string =>
  `<canvas data-fills="${fills}" width="${CELL_WIDTH * scale}" height="${CELL_HEIGHT * scale}" style="${FILL}"></canvas>`;

const reel = (src: string, at: number): string =>
  `<video data-at="${at}" muted playsinline preload="auto" src="${src}" style="${FILL}object-fit:cover"></video>`;

const inked = async (box: HTMLElement): Promise<void> => {
  await Promise.resolve();

  for (const canvas of box.querySelectorAll<HTMLCanvasElement>("canvas")) {
    const pen = canvas.getContext("2d");
    const fills = (canvas.dataset.fills ?? "").split("|");
    const wide = canvas.width / fills.length;

    for (const [at, fill] of fills.entries()) {
      if (pen !== null) {
        pen.fillStyle = fill;
        pen.fillRect(at * wide, 0, wide, canvas.height);
      }
    }
  }
};

const shown = async (video: HTMLVideoElement): Promise<void> => {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    await heard(video, "loadeddata");
  }

  const at = Number(video.dataset.at);

  if (at > 0) {
    await soughtTo(video, at);
  }
};

const paused = async (box: HTMLElement): Promise<void> => {
  await Promise.all(
    [...box.querySelectorAll<HTMLVideoElement>("video")].map(async (video) => {
      await shown(video);
    })
  );
};

const word = (want: string, label: string): string =>
  `<span data-want="${want}" style="display:inline-block;translate:0px">${label}</span>`;

const LAST_FRAME = 0.95;

const smeared = (top: number): string =>
  `<div style="position:relative;height:100%;background:#08090a"><p style="${TEXT}position:absolute;left:20px;top:${top}px;font-weight:700;color:#f7f8f8">Workbench</p><div style="position:absolute;left:24px;top:36px;padding:2px 8px;border-radius:4px;background:rgba(94,106,210,0.2);backdrop-filter:blur(8px)"><p data-want="review" style="${TEXT}font-size:10px;color:#828fff">Beta</p></div></div>`;

const pinned = (height: number): string =>
  `position:fixed;left:4px;top:calc(var(--top) + 4px);display:flex;align-items:center;box-sizing:border-box;width:${CELL_WIDTH - 8}px;height:${height}px;`;

const faint = (want: string, label: string): string =>
  `<span data-want="${want}" style="${TEXT}opacity:0.8;color:#8a8f98">${label}</span>`;

const boxed = (want: string, label: string): string =>
  `<div style="position:relative;opacity:0.8;padding:0 8px;border-radius:8px;background:#161718"><span data-want="${want}" style="${TEXT}">${label}</span></div>`;

const folio = (
  [first, last]: readonly [string, string],
  [solid, clear]: readonly [number, number]
): string =>
  `<div style="position:relative;height:100%;overflow:hidden;background:#08090a"><div style="position:relative;isolation:isolate;margin:0 12px;height:160px;border:1px solid rgba(255, 255, 255, 0.08);border-radius:12px;background:#141516;color:#f7f8f8"><div style="display:flex;gap:16px;padding:11px 16px 0">${first}</div><div style="display:flex;gap:16px;padding:46px 16px 0">${last}</div></div><svg viewBox="0 0 360 120" preserveAspectRatio="none" style="position:absolute;inset:0;z-index:0;width:100%;height:100%;pointer-events:none"><defs><linearGradient id="fade-${solid}" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#08090A"></stop><stop offset="${solid}%" stop-color="#08090A"></stop><stop offset="${clear}%" stop-color="#08090A" stop-opacity="0"></stop></linearGradient></defs><rect width="360" height="120" fill="url(#fade-${solid})"></rect></svg></div>`;

const glow = (card: string, blob: string, text: string): string =>
  `<div style="position:relative;display:flex;align-items:center;justify-content:center;height:100%;overflow:hidden;${card}"><div style="position:absolute;${blob}"></div>${text}</div>`;

const footer = (band: string, pad: number, texts: string): string =>
  `<style>.oracle-foot::before{content:"";position:absolute;z-index:-1;top:0;left:50%;width:100%;height:20px;transform:translate(-50%,-50%);filter:blur(6px);background-image:linear-gradient(270deg,rgba(22,140,255,0),rgba(22,140,255,0.5) 28%,rgba(41,216,255,0.5),rgba(64,248,174,0.5) 72%,rgba(64,248,174,0))}</style><div style="position:absolute;inset:0;z-index:-2;background:#0e0f11"></div><div style="margin-top:30px;height:90px;${band}"><section class="oracle-foot" style="position:relative;box-sizing:border-box;height:100%;padding:${pad}px 24px 0;background:linear-gradient(270deg,rgba(22,140,255,0),rgba(22,140,255,0.75) 28%,rgba(64,248,174,0)) 50% 0 / 100% 2px no-repeat">${texts}</section></div>`;

const ticket = (
  turn: string,
  inner: string,
  paper = "background:#fffaf8",
  beside = ""
): string =>
  `<div style="position:relative;height:100%;${paper}"><div data-turned style="position:absolute;left:50px;top:20px;width:260px;height:80px;box-sizing:border-box;padding:14px 16px;isolation:isolate;${turn}">${inner}</div>${beside}</div>`;

const SHADE =
  '<div style="position:absolute;z-index:-1;inset:20px 6px -10px 2px;background:rgba(0,0,0,0.07);filter:blur(30px)"></div>';

const BLOT =
  '<div style="position:absolute;z-index:-1;left:120px;top:10px;width:120px;height:50px;background:#1e293b;filter:blur(12px)"></div>';

const haloed = (blur: number, tone: string, lines: string): string =>
  `<div style="position:relative;height:100%;overflow:hidden;background:#0b0b12"><div style="position:absolute;left:60px;top:-90px;width:260px;height:180px;border-radius:50%;background:${tone};filter:blur(${blur}px)"></div><div style="position:relative;padding:14px 20px">${lines}</div></div>`;

const haloLines = (wants: readonly [string, string][]): string =>
  wants
    .map(
      ([ink, want]) =>
        `<p data-want="${want}" style="${TEXT}color:${ink}">A line on the glow</p>`
    )
    .join("");

const beneath = (fill: string, lines: string, look = ""): string =>
  `<div style="position:relative;height:100%;background:linear-gradient(90deg,#0b1020,#f0c040 60%,#c02040)"><div style="position:absolute;inset:6px;border-radius:12px;background:${fill};backdrop-filter:blur(6px) saturate(1.4);${look}"></div><div style="position:relative;padding:14px 20px">${lines}</div></div>`;

const lidded = (
  name: string,
  fill: string,
  { side = "", top }: { side?: string; top: string },
  lines: string
): string =>
  `<style>.${name} { position: relative; height: 100%; box-sizing: border-box; padding: 14px 20px; border-radius: 12px; background: ${fill}; backdrop-filter: blur(8px) } .${name}::after { content: ""; position: absolute; inset: 0; border-radius: inherit; ${side === "" ? "display: none" : side} }</style><div style="height:100%;background:linear-gradient(90deg,#d8dde6,#b9c4d8 50%,#cfd6e4)"><div class="${name}">${lines}<span style="position:absolute;inset:0;border-radius:inherit;pointer-events:none;${top}"></span></div></div>`;

const papered = (name: string, skin: string, lines: string): string =>
  `<style>.${name} { position: relative; height: 100%; overflow: hidden; background: #1c1824 } .${name}::before { content: ""; position: absolute; inset: 0; ${skin} }</style><div class="${name}"><div style="padding:14px 20px">${lines}</div><div style="height:400px"></div></div>`;

const speckled = (peak: number, lines: string): string =>
  `<style>.speck-${peak * 10} { position: relative; isolation: isolate; height: 100%; box-sizing: border-box; padding: 14px 20px; background: #0a0b0e } .speck-${peak * 10}::after { content: ""; position: absolute; inset: 0; z-index: 9; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 ${peak} 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E") }</style><div class="speck-${peak * 10}">${lines.replaceAll("data-want=", 'data-want-firefox="review" data-want=')}</div>`;

const mottled = (strength: number, lines: string): string =>
  `<style>.mottle { position: relative; isolation: isolate; height: 100%; box-sizing: border-box; padding: 14px 20px; background: #fff } .mottle::after { content: ""; position: absolute; inset: 0; z-index: 9; opacity: ${strength}; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E") }</style><div class="mottle">${lines.replaceAll("data-want=", 'data-want-firefox="review" data-want=')}</div>`;

const SMUDGE =
  "position:absolute;left:10px;width:170px;height:36px;background:#17191d;filter:blur(8px);";

const QUARTER =
  "rotate:90deg;left:130px;top:30px;width:100px;height:60px;padding:4px 8px;";

const BUILT: readonly {
  name: string;
  html: string;
  glass?: boolean;
  ready?: (box: HTMLElement) => Promise<void>;
}[] = [
  ...[80, 100, 120, 150].map((blur) => ({
    html: haloed(
      blur,
      "#7c3aed",
      haloLines([
        ["#fff", "pass"],
        ["#8a8f98", "review"],
        ["#5b5f68", "certain"],
      ])
    ),
    name: `a glow blurred by ${blur}px`,
  })),
  {
    html: haloed(
      80,
      "#f0f0ff",
      haloLines([
        ["#fff", "review"],
        ["#111", "certain"],
        ["#777", "certain"],
      ])
    ),
    name: "a pale glow blurred by 80px",
  },
  {
    glass: true,
    html: beneath(
      "rgba(8, 12, 16, 0.92)",
      haloLines([
        ["#fff", "pass"],
        ["#3a3f48", "certain"],
        ["#7c8088", "review"],
      ])
    ),
    name: "words on a frosted panel that lies beside them",
  },
  {
    glass: true,
    html: beneath("rgba(8, 12, 16, 0.3)", haloLines([["#fff", "review"]])),
    name: "words on a thin frosted panel that lies beside them",
  },
  {
    glass: true,
    html: beneath(
      "rgba(10, 12, 20, 0.94)",
      haloLines([["#bbb", "review"]]),
      "opacity:0.6"
    ),
    name: "words on a faded frosted panel that lies beside them",
  },
  {
    glass: true,
    html: lidded(
      "oracle-lidded-1",
      "rgba(255, 255, 255, 0.7)",
      { top: "border: 1px solid rgba(0, 0, 0, 0.1)" },
      haloLines([
        ["#222", "pass"],
        ["#aaa", "certain"],
      ])
    ),
    name: "words under a ring on a frosted card",
  },
  {
    glass: true,
    html: lidded(
      "oracle-lidded-2",
      "rgba(255, 255, 255, 0.7)",
      {
        top: "box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1)",
        side: "background: linear-gradient(120deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0) 60%)",
      },
      haloLines([
        ["#111", "pass"],
        ["#aaa", "certain"],
      ])
    ),
    name: "words under a sheen on a frosted card",
  },
  {
    glass: true,
    html: lidded(
      "oracle-lidded-3",
      "rgba(255, 255, 255, 0.7)",
      { top: "background: rgba(255, 255, 255, 0.75)" },
      haloLines([["#111", "review"]])
    ),
    name: "words under a pale lid on a frosted card",
  },
  {
    html: papered(
      "oracle-papered-1",
      "background: linear-gradient(#2a2435, #4a4060); opacity: 0.2",
      haloLines([
        ["#fff", "pass"],
        ["#6a6472", "certain"],
      ])
    ),
    name: "words under a tint that scrolls with its box",
  },
  {
    html: papered(
      "oracle-papered-2",
      "z-index: -1; background: linear-gradient(#2a2435, #4a4060)",
      haloLines([
        ["#fff", "pass"],
        ["#6a6472", "certain"],
      ])
    ),
    name: "words over a tint below the fill of its box",
  },
  {
    html: speckled(
      0.2,
      haloLines([
        ["#f4f4f5", "pass"],
        ["#3a3d44", "certain"],
      ])
    ),
    name: "words under a film of fine grain",
  },
  {
    html: mottled(
      0.4,
      haloLines([
        ["#222", "pass"],
        ["#666", "review"],
      ])
    ),
    name: "words under a film of colored noise",
  },
  {
    html: speckled(1, haloLines([["#f4f4f5", "review"]])),
    name: "words under a film of coarse grain",
  },
  {
    html: cover(0.7, `<p data-want="pass" style="${TEXT}">Cover block</p>`),
    name: "wordpress cover with a 70% dim",
  },
  {
    html: cover(0.3, `<p data-want="review" style="${TEXT}">Cover block</p>`),
    name: "wordpress cover with a 30% dim",
  },
  {
    html: cover(0.5, `<p data-want="pass" style="${TITLE}">Cover</p>`),
    name: "wordpress cover title with a 50% dim",
  },
  {
    html: `
      <section style="position:relative;box-sizing:border-box;height:100%;padding:24px;background-image:url(${PHOTO});background-size:cover">
        <div style="position:absolute;inset:0;background-color:#1a1a2e;opacity:0.85"></div>
        <div style="position:relative"><p data-want="pass" style="${TEXT}color:#fff">Section heading</p></div>
      </section>`,
    name: "elementor section with a background overlay",
  },
  {
    html: `
      <div style="position:relative;display:grid;place-items:center;height:100%;background-image:url(${PHOTO});background-size:cover">
        <div style="grid-area:1 / 1;width:100%;height:100%;background-color:rgba(42, 50, 60, 0.6)"></div>
        <div style="grid-area:1 / 1;z-index:0;color:#d7dde4"><p data-want="review" style="${TEXT}">Hello there</p></div>
      </div>`,
    name: "daisyui hero with a 60% overlay",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;border-radius:8px;background-image:linear-gradient(to right, #4f46e5, #9333ea)"><p data-want="pass" style="${TEXT}color:#fff">Upgrade to Pro</p></div>`,
    name: "tailwind gradient from indigo-600 to purple-600",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background-image:linear-gradient(to right, #fcd34d, #fb923c)"><p data-want="certain" style="${TEXT}color:#fff">Limited offer</p></div>`,
    name: "tailwind gradient from amber-300 to orange-400",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background-image:-webkit-linear-gradient(top, #fff, #ccc)"><p data-want="pass" style="${TEXT}color:rgb(66, 66, 133)">Guest Book</p></div>`,
    name: "ctan.org button on a prefixed vertical gradient",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background-image:-webkit-linear-gradient(left, #ddd, #888)"><p data-want="certain" style="${TEXT}color:rgb(110, 110, 110)">Hosted by DANTE</p></div>`,
    name: "ctan.org footer on a prefixed horizontal gradient",
  },
  {
    html: `<div style="height:100%;background:#fff;overflow:hidden"><p data-want="pass" style="margin:8px 0 12px;width:240px;font:13px/20px Arial, sans-serif;color:#555;background:url(${SPRITE}) 0 -20px no-repeat">Home and garden</p><p data-want="pass" style="margin:8px 0 12px;width:240px;font:13px/20px Arial, sans-serif;color:#555;background:url(${SPRITE}) 0 -18.5px no-repeat">Home and garden</p><p data-want="pass" style="margin:8px 0 12px;width:240px;font:13px/20px Arial, sans-serif;color:#555;background:url(${SPRITE}) 0 -17px no-repeat">Home and garden</p><p data-want="review" style="margin:8px 0 12px;width:240px;font:13px/20px Arial, sans-serif;color:#555;background:url(${SPRITE}) 0 -10px no-repeat">Home and garden</p></div>`,
    name: "menu rows cut from a sprite with dark rows around the light one",
  },
  {
    html: `<style>.oracle-pane::before{content:"";position:absolute;inset:0;background:#111}</style><div style="position:relative;height:100%;background:#fff"><div style="overflow:hidden;height:20px"><div class="oracle-pane"></div></div><p data-want="pass" style="${TEXT}position:relative;margin:24px;color:#fff">Shaded by a clip-free pane</p></div>`,
    name: "white line over a ::before fill whose containing block lies outside the overflow clip around its host",
  },
  {
    html: `<style>.oracle-pane::before{content:"";position:absolute;inset:0;background:#111}</style><div style="position:relative;height:100%;background:#fff"><div style="position:relative;overflow:hidden;height:20px"><div class="oracle-pane"></div></div><p data-want="certain" style="${TEXT}position:relative;margin:24px;color:#fefefe">Clipped pane leaves it bare</p></div>`,
    name: "white line beside a ::before fill clipped by its positioned containing block",
  },
  {
    html: `<style>.oracle-pane::before{content:"";position:absolute;inset:0;background:#111}</style><div style="position:relative;height:100%;background:#fff"><div style="overflow:hidden;height:20px;opacity:0.99"><div class="oracle-pane"></div></div><p data-want="review" style="${TEXT}position:relative;margin:24px;color:#fff">Faded clip-free pane</p></div>`,
    name: "white line over a ::before fill that escapes the overflow clip of a translucent group around its host",
  },
  {
    html: `<style>.oracle-glow::before{content:"";position:absolute;inset:0;background:radial-gradient(300px, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.2))}</style><div class="oracle-glow" style="position:relative;height:100%"><div style="height:100%;padding:30px 12px;box-sizing:border-box;background:url(${LATTICE}) 0 0 / 40px 40px rgb(250, 250, 250)"><p data-want="pass" style="${TEXT}position:relative;color:#000">Many tiles of a see-through pattern</p></div></div>`,
    name: "langfuse.com dark line over a see-through pattern tiled on an opaque fill under a glow",
  },
  {
    html: `<style>.oracle-glow::before{content:"";position:absolute;inset:0;background:radial-gradient(300px, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.2))}</style><div class="oracle-glow" style="position:relative;height:100%"><div style="height:100%;padding:30px 12px;box-sizing:border-box;background:url(${LATTICE}) 0 0 / 40px 40px rgb(250, 250, 250)"><p data-want="certain" style="${TEXT}position:relative;color:#9a9a9a">Many tiles of a see-through pattern</p></div></div>`,
    name: "langfuse.com pale line over a see-through pattern tiled on an opaque fill under a glow",
  },
  {
    html: glowRow("pass", "rgb(160, 164, 180)"),
    name: "codecrafters.io light line over a glow drawn by an svg image with a blur filter",
  },
  {
    html: glowRow("certain", "rgb(64, 68, 80)"),
    name: "codecrafters.io dark line over a glow drawn by an svg image with a blur filter",
  },
  {
    html: cardRow("pass", "#ededed"),
    name: "vercel.com/design light name under the spill of a blurred, scaled avatar",
  },
  {
    html: cardRow("certain", "#707070"),
    name: "vercel.com/design gray name under the spill of a blurred, scaled avatar",
  },
  {
    html: grownPhoto(SPLIT, "transform-origin:0 0;transform:scale(1.3)", [
      "pass",
      "certain",
    ]),
    name: "white lines beside the seam of a photo that a transform makes larger",
  },
  {
    html: grownPhoto(SPLIT, "object-fit:cover;left:72px;scale:1.1", [
      "pass",
      "certain",
    ]),
    name: "white lines beside the seam of a cropped photo that scale makes larger",
  },
  {
    html: grownPhoto(
      HALVES,
      "left:50%;top:50%;transform:translate(-38%,-50%) scale(1.1)",
      ["pass", "review"],
      SVG_UNDRAWN
    ),
    name: "rnz.co.nz white lines over a drawing that is centered and made larger",
  },
  ...[
    "clip-path:inset(0 100px 0 0)",
    "mask-image:linear-gradient(90deg,#000 260px,transparent 260px)",
  ].map((cut) => ({
    html: `<div style="position:relative;height:100%;overflow:hidden;background:#08090a"><img alt="" src="${CREAM}" style="position:absolute;left:0;top:0;width:360px;height:100%;${cut};transform:scale(1.5)"><p data-want="pass" style="${TEXT}position:absolute;left:304px;top:24px;color:#fff">Go on</p><p data-want="certain" style="${TEXT}position:absolute;left:304px;top:64px;color:#111">Go on</p></div>`,
    name: `words beside a photo that is made larger and cut by ${cut.slice(0, 9)}`,
  })),
  ...Object.entries(PX_HALVES).map(([part, svg]) => ({
    html: grownPhoto(
      `data:image/svg+xml,${encodeURIComponent(svg)}`,
      "transform-origin:0 0;scale:2",
      ["pass", "certain"],
      SVG_UNDRAWN
    ),
    name: `white lines over a drawing with ${part} that scale makes larger`,
  })),
  ...["object-position:60px 0", "object-fit:contain"].map((fit) => ({
    html: grownPhoto(
      `data:image/svg+xml,${encodeURIComponent(PX_HALVES["a nested viewBox"])}`,
      `${fit};transform-origin:0 0;scale:2`,
      ["review", "review"]
    ),
    name: `white lines over a drawing without a size and with ${fit}`,
  })),
  {
    html: grownPhoto(SPLIT, "transform:rotate(4deg) scale(1.3)", [
      "review",
      "review",
    ]),
    name: "white lines over a photo that is turned and made larger",
  },
  {
    html: grownPhoto(
      SPLIT,
      "border-right:60px solid #f2d492;box-sizing:border-box;transform-origin:0 0;transform:scale(1.3)",
      ["review", "review"]
    ),
    name: "white lines over a framed photo that a transform makes larger",
  },
  {
    html: hazeRow("pass", "rgb(230, 230, 240)"),
    name: "clerk.com light line over a see-through glow image",
  },
  {
    html: hazeRow("certain", "rgb(90, 80, 140)"),
    name: "clerk.com dim line over a see-through glow image",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background-image:linear-gradient(to right in oklab, oklch(68.5% 0.169 237.323), oklch(62.3% 0.214 259.815))"><p data-want="certain" style="${TEXT}color:#fff">Start free trial</p></div>`,
    name: "tailwind v4 gradient from sky-500 to blue-500 outside srgb",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background-image:linear-gradient(to right in oklab, oklch(55.8% 0.288 302.321), oklch(49.6% 0.265 301.924))"><p data-want="pass" style="${TEXT}color:#fff">Upgrade to Pro</p></div>`,
    name: "tailwind v4 gradient from purple-500 to purple-600 outside srgb",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background:oklch(0.981187 0.125245 284.23);box-shadow:inset 0 -8px 8px -2px oklch(0.952045 0.150294 284.23),inset 0 0 0 1px oklch(0.911434 0.175343 284.23)"><p data-want="pass" style="${TEXT}color:oklch(0.296725 0.25049 284.23)">Pick a date</p></div>`,
    name: "react aria dark ink and inner shadow outside srgb",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background:oklch(0.981187 0.125245 284.23);box-shadow:inset 0 -8px 8px -2px oklch(0.952045 0.150294 284.23),inset 0 0 0 1px oklch(0.911434 0.175343 284.23)"><p data-want="certain" style="${TEXT}color:oklch(0.75 0.25 284.23)">Pick a date</p></div>`,
    name: "react aria light ink and inner shadow outside srgb",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background-image:linear-gradient(oklch(61% 0.34 260), oklch(61% 0.34 260))"><p data-want="review" style="${TEXT}color:#fff">Clipped and mapped disagree</p></div>`,
    name: "gradient outside srgb that passes clipped and fails gamut-mapped",
  },
  {
    html: `<div style="padding:24px"><button type="button" data-want="certain" style="height:48px;padding:0 30px;border:0;border-radius:3px;color:#fff;font:500 14px/24px Arial, sans-serif;background:linear-gradient(45deg, #fe6b8b 30%, #ff8e53 90%);box-shadow:0 3px 5px 2px rgba(255, 105, 135, 0.3)">Styled button</button></div>`,
    name: "mui gradient button",
  },
  ...[24, 100, 160].map((blur) => ({
    glass: true,
    html: glowing(
      blur,
      "background:rgba(255, 255, 255, 0.5)",
      haloLines([
        ["#222", "pass"],
        ["#aaa", "certain"],
      ])
    ),
    name: `words on glass over a glow blurred by ${blur}px`,
  })),
  {
    glass: true,
    html: glass(
      "background:linear-gradient(135deg, #667eea, #764ba2)",
      "background:rgba(255, 255, 255, 0.72);backdrop-filter:blur(12px) saturate(1.8);-webkit-backdrop-filter:blur(12px) saturate(1.8);border:1px solid rgba(255, 255, 255, 0.3)",
      `<p data-want="pass" style="${TEXT}color:#111827">Glass card</p>`
    ),
    name: "light glass card over a gradient",
  },
  {
    glass: true,
    html: glass(
      `background:url(${PHOTO}) center / cover`,
      "background:rgba(255, 255, 255, 0.72);backdrop-filter:blur(12px) saturate(1.8);-webkit-backdrop-filter:blur(12px) saturate(1.8)",
      `<p data-want="pass" style="${TEXT}color:#111827">Glass card</p>`
    ),
    name: "light glass card over a photo",
  },
  {
    glass: true,
    html: glass(
      `background:url(${PHOTO}) center / cover`,
      "background:rgba(17, 24, 39, 0.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)",
      `<p data-want="pass" style="${TEXT}color:#fff">Glass card</p>`
    ),
    name: "dark glass card over a photo",
  },
  {
    glass: true,
    html: glass(
      `background:url(${PHOTO}) center / cover`,
      "background:rgba(255, 255, 255, 0.2);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)",
      `<p data-want="review" style="${TEXT}color:#fff">Glass card</p>`
    ),
    name: "thin glass card over a photo",
  },
  {
    glass: true,
    html: `<div style="height:100%;background:#fff"><div style="height:100%;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)"><div style="box-sizing:border-box;height:100%;padding:24px;background-color:#0d0c1c;background-image:url(${LINES}), none;background-size:80px 40px, auto"><p data-want="review" style="${TEXT}color:#f8f4ea">Light text in a frosted page</p></div></div></div>`,
    name: "light text on a dark box with a faint line image inside a frosted wrapper",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background:url(${tiles("")}) 0 0 / 12px 12px"><p data-want="pass" ${SVG_UNDRAWN} style="${TEXT}color:#fff">Pattern section</p></div>`,
    name: "white text on a still svg pattern the replay draws as it is",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background:url(${tiles(UNREAD)}) 0 0 / 12px 12px"><p data-want="review" style="${TEXT}color:#fff">Pattern section</p></div>`,
    name: "white text on an svg pattern the replay cannot read",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:44px 12px;background:url(${BANDS}) 0 -1600px / 100% 660.37px repeat-y"><p data-want="pass" style="${TEXT}color:#fff">Trade with us</p></div>`,
    name: "margex.com white text on the dark part of a repeated picture whose tiles end between pixels",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:44px 12px;background:url(${BANDS}) 0 -1600px / 100% 660.37px repeat-y"><p data-want="certain" style="${TEXT}color:#555">Trade with us</p></div>`,
    name: "margex.com gray text on the dark part of a repeated picture whose tiles end between pixels",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:44px 12px;background:url(${BANDS}) 0 -1290px / 100% 660.37px repeat-y"><p data-want="certain" style="${TEXT}color:#fff">Trade with us</p></div>`,
    name: "margex.com white text on the light part of a repeated picture whose tiles end between pixels",
  },
  {
    html: `<div style="height:100%;background:#f6f7f9"><div style="box-sizing:border-box;height:100%;position:relative;padding:44px 12px;overflow-x:hidden;background-image:url(${SPECKS})"><i style="position:absolute;left:-40px;top:20px;width:600px;height:70px;background:rgba(0, 0, 0, 0.02);filter:blur(4px)"></i><p data-want="pass" style="${TEXT}position:relative;color:#333">Payments for lawyers</p></div></div>`,
    name: "affinipay.com dark text over faint noise on a box that can scroll sideways",
  },
  {
    html: `<div style="height:100%;background:#f6f7f9"><div style="box-sizing:border-box;height:100%;position:relative;padding:44px 12px;overflow-x:hidden;background-image:url(${SPECKS})"><i style="position:absolute;left:-40px;top:20px;width:600px;height:70px;background:rgba(0, 0, 0, 0.02);filter:blur(4px)"></i><p data-want="certain" style="${TEXT}position:relative;color:#999">Payments for lawyers</p></div></div>`,
    name: "affinipay.com pale text over faint noise on a box that can scroll sideways",
  },
  {
    html: `<div style="height:100%;background:#dfe3ea"><div style="box-sizing:border-box;height:100%;position:relative;padding:44px 12px;overflow-x:hidden;background:url(${SPECKS}) rgba(255, 255, 255, 0.5)"><i style="position:absolute;left:-40px;top:20px;width:600px;height:70px;background:rgba(0, 0, 0, 0.02);filter:blur(4px)"></i><p data-want="certain" style="${TEXT}position:relative;color:#999">Payments for lawyers</p></div></div>`,
    name: "affinipay.com pale text over faint noise on a see-through box that can scroll sideways",
  },
  {
    html: `<div style="height:100%;background:url(${MURK}) 0 0 / 100% auto repeat-y rgb(4, 11, 30)"><div style="box-sizing:border-box;height:100%;position:relative;padding:44px 12px;overflow-x:hidden"><i style="position:absolute;left:-40px;top:20px;width:600px;height:70px;background:rgba(255, 255, 255, 0.03);filter:blur(4px)"></i><p data-want="pass" style="${TEXT}position:relative;color:#fff">Trade with us</p></div></div>`,
    name: "margex.com white text over a dark picture behind a box that can scroll sideways",
  },
  {
    html: `<div style="height:100%;background:url(${MURK}) 0 0 / 100% auto repeat-y rgb(4, 11, 30)"><div style="box-sizing:border-box;height:100%;position:relative;padding:44px 12px;overflow-x:hidden"><i style="position:absolute;left:-40px;top:20px;width:600px;height:70px;background:rgba(255, 255, 255, 0.03);filter:blur(4px)"></i><p data-want="certain" style="${TEXT}position:relative;color:#445">Trade with us</p></div></div>`,
    name: "margex.com dark text over a dark picture behind a box that can scroll sideways",
  },
  {
    html: `
      <section style="position:relative;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;height:100%;padding:8px 24px">
        <img alt="" src="${PHOTO}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
        <div style="position:absolute;inset:0;background:linear-gradient(to top, rgba(0, 0, 0, 0.8), rgba(0, 0, 0, 0.2))"></div>
        <p data-want="review" style="${TEXT}position:relative;color:#fff">Top of the hero</p>
        <p data-want="pass" style="${TEXT}position:relative;color:#fff">Bottom of the hero</p>
      </section>`,
    name: "hero photo under a bottom scrim",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background-color:#212529;background-image:linear-gradient(180deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0))"><p data-want="pass" style="${TEXT}color:#fff">Dark panel</p></div>`,
    name: "bootstrap bg-dark with bg-gradient",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background:linear-gradient(#0f172a, #1e293b)"><p data-want="pass" style="${TEXT}color:rgba(255, 255, 255, 0.7)">Muted on slate</p></div>`,
    name: "translucent text on a dark gradient",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background:linear-gradient(#0f172a, #1e293b)"><div style="opacity:0.6"><p data-want="pass" style="${TEXT}color:#fff">Faded group</p></div></div>`,
    name: "text in a 60% group on a dark gradient",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background:linear-gradient(#0f172a, #1e293b)"><div style="opacity:0.35"><p data-want="certain" style="${TEXT}color:#fff">Faded group</p></div></div>`,
    name: "text in a 35% group on a dark gradient",
  },
  {
    html: `<div style="padding:24px"><div style="display:inline-block;padding:8px 20px;border:2px solid transparent;border-radius:999px;background:linear-gradient(#fff, #fff) padding-box, linear-gradient(90deg, #ff00ff, #00ffff) border-box"><span data-want="pass" style="font:16px/24px Arial, sans-serif;color:#111">Gradient border</span></div></div>`,
    name: "gradient border pill",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background-image:linear-gradient(to right, #4f46e5, #9333ea)"><span data-want="certain" style="display:inline-block;padding:2px 10px;border-radius:999px;background:rgba(255, 255, 255, 0.35);font:16px/24px Arial, sans-serif;color:#fff">New</span></div>`,
    name: "translucent badge on a gradient",
  },
  {
    html: `
      <div style="box-sizing:border-box;height:100%;padding:24px;background:radial-gradient(at 0% 0%, #ff80b5 0, transparent 50%), radial-gradient(at 100% 0%, #9089fc 0, transparent 50%), #111827">
        <p data-want="pass" style="${TEXT}margin-top:48px;color:#fff">Mesh gradient</p>
      </div>`,
    name: "mesh gradient hero, text low",
  },
  {
    html: `
      <div style="box-sizing:border-box;height:100%;padding:24px;background:linear-gradient(to bottom, #ffffff, #f4f4f5)">
        <p data-want="pass" style="${TEXT}color:#52525b">Muted on a soft gradient</p>
      </div>`,
    name: "shadcn muted text on a soft gradient",
  },
  {
    html: `
      <div style="box-sizing:border-box;height:100%;padding:24px;background:#f8fafc">
        <div style="padding:12px;border-radius:12px;background:#fff;box-shadow:inset 0 0 0 1px rgba(0, 0, 0, 0.08), 0 8px 24px rgba(15, 23, 42, 0.12)">
          <p data-want="certain" style="${TEXT}color:#94a3b8">Hint text in a card</p>
        </div>
      </div>`,
    name: "slate-400 hint in a ringed card",
  },
  {
    html: `<div style="position:relative;box-sizing:border-box;height:100%;padding:24px;background:#0b0c0e"><div style="position:absolute;inset:0;background-image:radial-gradient(circle, rgba(255, 255, 255, 0.25) 1px, rgba(0, 0, 0, 0) 1px);background-size:12px 12px"></div><p data-want="pass" style="${TEXT}position:relative;color:#c0c1c3">Dots behind the text</p></div>`,
    name: "pale text on a dark dot grid",
  },
  {
    html: `<div style="position:relative;box-sizing:border-box;height:100%;padding:24px;background:#fff"><div style="position:absolute;inset:0;background-image:linear-gradient(#e5e7eb 1px, rgba(0, 0, 0, 0) 1px), linear-gradient(90deg, #e5e7eb 1px, rgba(0, 0, 0, 0) 1px);background-size:24px 24px"></div><p data-want="pass" style="${TEXT}position:relative;color:#374151">Lines behind the text</p></div>`,
    name: "dark text on a ruled grid",
  },
  {
    html: `<div style="position:relative;box-sizing:border-box;height:100%;padding:24px;background:#fff"><div style="position:absolute;inset:0;background-image:repeating-linear-gradient(45deg, #9ca3af 0 2px, rgba(0, 0, 0, 0) 2px 8px)"></div><p data-want="certain" style="${TEXT}position:relative;color:#b6bcc6">Stripes behind the text</p></div>`,
    name: "pale text on gray stripes",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:0 24px;background:#fff"><div style="height:40px;background:#fff;box-shadow:0 20px 25px -5px rgba(0, 0, 0, 0.35)"></div><p data-want="certain" style="${TEXT}color:#7c8594">Caption in the shadow of the card above</p></div>`,
    name: "caption in a drop shadow cast from above",
  },
  {
    html: `<div style="box-sizing:border-box;height:100%;padding:24px;background:#fff"><div style="padding:2px 12px;border-radius:8px;background:#f3f4f6;box-shadow:inset 0 10px 8px -4px rgba(0, 0, 0, 0.45)"><p data-want="review" style="${TEXT}color:#4b5563">Text in a sunken well</p></div></div>`,
    name: "text under an inset shadow that falls from the top",
  },
  {
    html: `<div style="height:30px;border-radius:12px;overflow-x:clip"><div style="box-sizing:border-box;height:120px;padding:60px 24px 0;background:#111827"><p data-want="pass" style="${TEXT}color:#fff">Below a wrapper that clips sideways</p></div></div>`,
    name: "text below the box of a rounded wrapper that clips only sideways",
  },
  {
    html: `<div style="position:relative;display:grid;height:100%"><div style="grid-area:1 / 1;order:2;background:#000"></div><div style="grid-area:1 / 1;order:1;background:#fff"></div><p data-want="pass" style="${TEXT}position:absolute;left:12px;top:18px;color:#8a8a8a">Dark item ordered last</p></div>`,
    name: "grid items in one cell with the dark one ordered last",
  },
  {
    html: `<div style="position:relative;display:grid;height:100%"><div style="grid-area:1 / 1;order:2;background:#fff"></div><div style="grid-area:1 / 1;order:1;background:#000"></div><p data-want="certain" style="${TEXT}position:absolute;left:12px;top:18px;color:#8a8a8a">Pale item ordered last</p></div>`,
    name: "grid items in one cell with the pale one ordered last",
  },
  {
    html: `<div style="position:relative;display:grid;height:100%"><div style="position:relative;grid-area:1 / 1;order:2;background:#000"></div><div style="position:relative;grid-area:1 / 1;order:1;background:#fff"></div><p data-want="pass" style="${TEXT}position:absolute;z-index:1;left:12px;top:18px;color:#8a8a8a">Dark placed item ordered last</p></div>`,
    name: "text over stacked grid items with their own position, the dark one ordered last",
  },
  {
    html: `<div style="position:relative;display:grid;height:100%"><div style="position:relative;grid-area:1 / 1;order:2;background:#fff"></div><div style="position:relative;grid-area:1 / 1;order:1;background:#000"></div><p data-want="certain" style="${TEXT}position:absolute;z-index:1;left:12px;top:18px;color:#8a8a8a">Pale placed item ordered last</p></div>`,
    name: "text over stacked grid items with their own position, the pale one ordered last",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><div style="position:absolute;inset:0 0 auto;height:30px;contain:paint"><div style="position:absolute;inset:0 0 auto;height:120px;background:#000"></div></div><p data-want="pass" style="${TEXT}position:absolute;left:12px;top:50px;color:#555">Below a paint-contained box</p></div>`,
    name: "text below a box whose paint containment cuts a tall dark child",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><span style="overflow:hidden"><span style="display:inline-block;width:100%;height:120px;background:#000;vertical-align:top"></span></span><p data-want="pass" style="${TEXT}position:absolute;left:12px;top:50px;color:#fff">Over a block in an inline span</p></div>`,
    name: "text over a block inside an inline span whose overflow clips nothing",
  },
  {
    html: `<div style="position:relative;height:100%"><div style="height:80px;overflow:auto;background:#fff"><div style="height:200px"><p data-want="review" style="${TEXT}position:relative;z-index:2;padding:20px;color:#fff">Above a sibling of its scroller</p></div></div><div style="position:absolute;z-index:1;inset:0 0 auto;height:80px;background:#000"></div></div>`,
    name: "text raised above a dark sibling that covers its scroller",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><div style="position:absolute;inset:0;overflow:hidden;background:rgba(255, 255, 255, 0.5);color:#000;font:900 110px/120px Arial, sans-serif;letter-spacing:-6px;white-space:nowrap;mix-blend-mode:multiply">WWWWWW</div><p data-want="review" style="${TEXT}position:relative;padding:48px 12px;color:#666">Gray text over huge letters</p></div>`,
    name: "text over the glyphs of a watermark",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><div style="position:absolute;inset:0;background:#000;mask-image:linear-gradient(#000, #000);mask-mode:luminance;opacity:0.9"></div><p data-want="review" style="${TEXT}position:relative;padding:48px 12px;color:#666">Over a luminance mask</p></div>`,
    name: "text over a layer hidden by a luminance mask",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><div style="position:absolute;inset:0 0 auto;height:30px;overflow:clip;overflow-clip-margin:70px"><div style="position:absolute;inset:0 0 auto;height:120px;background:#000;opacity:0.9"></div></div><p data-want="review" style="${TEXT}position:absolute;left:12px;top:50px;color:#fff">Inside the clip margin</p></div>`,
    name: "text over a dark child that a clip margin lets out of its box",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><div style="position:absolute;inset:40px 0 auto;height:20px;margin:0;clip-path:margin-box;background:#000;box-shadow:0 0 0 40px #000"></div><p data-want="review" style="${TEXT}position:absolute;left:12px;top:8px;color:#fff">In a shadow kept by the clip</p></div>`,
    name: "text in a shadow that a margin-box clip path leaves outside the box",
  },
  {
    html: over(
      `<svg aria-hidden="true" viewBox="0 0 360 120" style="position:absolute;inset:0;width:360px;height:120px"><rect width="360" height="120" fill="#111"></rect></svg>`,
      line("pass", "Over an inline svg")
    ),
    name: "text over a dark rect of an inline svg",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;overflow:hidden"><div style="position:absolute;left:120px;top:0;width:120px;height:120px;background:#111;transform:rotate(45deg)"></div></div>`,
      line("certain", "Over a turned square")
    ),
    name: "text over a square turned by 45 degrees",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;perspective:200px"><div style="position:absolute;inset:0;background:#111;translate:0 0 -400px"></div></div>`,
      line("review", "Over a panel pushed back")
    ),
    name: "text over a panel that a 3D translate makes smaller",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;overflow:hidden;background:linear-gradient(#000, #000);-webkit-background-clip:text;background-clip:text;color:transparent;font:900 110px/120px Arial, sans-serif;letter-spacing:-6px;white-space:nowrap">WWWWWW</div>`,
      line("review", "Over a fill clipped to letters", "#666")
    ),
    name: "text over a background clipped to huge letters",
  },
  {
    html: dimmed(
      `<progress value="1" style="position:absolute;left:0;top:40px;width:360px;height:40px"></progress>`,
      line("review", "Label over a full bar")
    ),
    name: "label over a native progress bar on a dimmed photo",
  },
  {
    html: dimmed(
      `<div style="position:absolute;inset:0;background:#f0f0f0;content:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='200'%3E%3Crect width='800' height='200' fill='%23111'/%3E%3C/svg%3E&quot;)"></div>`,
      line("review", "Over a box replaced by an image")
    ),
    name: "text over a box whose content property swaps it for an image on a dimmed photo",
  },
  {
    html: dimmed(
      `<ul style="position:absolute;inset:0;margin:0;padding:0;list-style:square inside;font-size:200px;line-height:120px;color:#fff"><li style="background:rgba(255,255,255,0.05)"></li></ul>`,
      line("review", "Over a huge list marker")
    ),
    name: "text over the marker of a list item on a dimmed photo",
  },
  {
    html: dimmed(
      `<button type="button" aria-hidden="true" tabindex="-1" style="position:absolute;left:0;top:40px;width:360px;height:40px"></button>`,
      line("review", "Label over a plain button")
    ),
    name: "label over a button drawn by the browser on a dimmed photo",
  },
  {
    html: dimmed(
      `<table style="position:absolute;inset:0;width:360px;height:120px;border-collapse:collapse"><tbody><tr><td style="border:60px solid #fff"></td></tr></tbody></table>`,
      line("review", "Over a collapsed table border")
    ),
    name: "text over the collapsed border of a table cell on a dimmed photo",
  },
  {
    html: `
      <div style="position:relative;height:100%;background:linear-gradient(90deg,#fff,#f4f4f5)">
        <table style="width:100%;height:100%;border-collapse:collapse;font:16px/20px Arial;text-align:left"><tbody>
          <tr style="border-bottom:1px solid #111;background:rgba(244,244,245,0.6)"><th data-want="pass" style="padding:10px;font-weight:400;color:#52525b">Plan</th><td data-want="certain" style="padding:10px;border-left:4px solid #111;color:#a1a1aa">Price</td></tr>
          <tr style="border-bottom:1px solid #111"><td data-want="pass" style="padding:10px;color:#52525b">Team</td><td data-want="certain" style="padding:10px;border-left:4px solid #111;color:#a1a1aa">Two seats</td></tr>
        </tbody></table>
      </div>`,
    name: "cells of a table with collapsed borders between them",
  },
  {
    html: dimmed(
      `<div style="position:absolute;left:170px;top:50px;width:20px;height:20px;background:#fff;outline:200px solid #fff"></div>`,
      line("review", "Over a wide outline")
    ),
    name: "text over the outline of a small filled box on a dimmed photo",
  },
  {
    html: dimmed(
      `<p style="${TEXT}position:absolute;inset:36px 0 auto;width:360px"><span style="background:#fff;color:#fff">MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM MM</span></p>`,
      `<p data-want="review" style="${TEXT}position:absolute;left:14px;top:60px;color:#fff">Across the end of the last line</p>`
    ),
    name: "text across the end of the short last line of a wrapped inline background on a dimmed photo",
  },
  {
    html: over(
      `<div style="height:40px;overflow:hidden"><div style="position:absolute;inset:0;background:#111"></div></div>`,
      line("pass", "Over a panel that leaves its clip")
    ),
    name: "text over an absolute panel that its static clipping parent does not clip",
  },
  {
    html: over(
      `<div style="position:relative;height:40px;overflow:hidden"><div style="position:absolute;left:0;right:0;top:0;height:400px;background:#111"></div></div>`,
      line("certain", "Under a panel its parent clips", "#fefefe")
    ),
    name: "text under an absolute panel that its positioned parent clips",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;background:#111;mask-image:linear-gradient(#000, #000), linear-gradient(90deg, #000 50%, transparent 50%);mask-composite:exclude"></div>`,
      line("certain", "Over a mask with two layers")
    ),
    name: "text over a panel whose two mask layers exclude each other",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;background:#111;mask-image:url(${PHOTO});mask-size:80px 40px"></div>`,
      line("review", "Over a mask from an image")
    ),
    name: "text over a panel masked by an image",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;overflow:auto"><div style="height:300px;background:linear-gradient(#111 0 120px, #fff 120px)"></div></div>`,
      line("review", "Over a list that scrolls")
    ),
    name: "text over the content of a scroller beside it",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;background:color(display-p3 0 1 0)"></div>`,
      line("pass", "Over a wide gamut green", "#000")
    ),
    name: "black text over a color outside sRGB",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;background:color(display-p3 0 1 0)"></div>`,
      line("review", "Only passes when clipped", "#606060")
    ),
    name: "gray text that passes on a color outside sRGB only as an sRGB screen clips it",
  },
  {
    html: shot(SPLIT, "", line("pass", "Over the dark half")),
    name: "caption over the dark half of a screenshot",
  },
  {
    html: shot(SPLIT, "", ended("certain", "Over the pale half")),
    name: "caption over the pale half of a screenshot",
  },
  {
    html: shot(
      SPLIT,
      "",
      line("certain", "A line that runs from the dark half to the pale")
    ),
    name: "caption across both halves of a screenshot",
  },
  {
    html: shot(GRAIN, "", line("pass", "Over a grainy dark photo")),
    name: "caption over a grainy photo scaled to a third",
  },
  {
    html: shot(STRIPES, "", line("review", "Over one pixel stripes")),
    name: "caption over one pixel stripes scaled to a third",
  },
  {
    html: shot(SPLIT, FADE, ended("pass", "Under the solid end")),
    name: "caption over a screenshot that an svg gradient fades out",
  },
  {
    html: shot(SPLIT, FADE, line("pass", "Under the clear end")),
    name: "caption where the svg gradient leaves the screenshot bare",
  },
  {
    glass: true,
    html: shot(
      SPLIT,
      "",
      `<div style="position:absolute;left:40px;top:44px;padding:4px 10px;border-radius:4px;background:rgba(94,106,210,0.2);backdrop-filter:blur(8px)"><p data-want="pass" style="${TEXT}color:#fff">Beta</p></div>`
    ),
    name: "frosted badge over a screenshot",
  },
  {
    glass: true,
    html: `<div style="position:relative;height:100%;overflow:hidden;background:#08090a"><img alt="" src="${SPLIT}" style="position:absolute;left:0;top:20.4px;width:100%;height:calc(100% - 20.4px)"><div style="position:absolute;left:40px;top:28px;padding:4px 10px;border-radius:4px;background:rgba(94,106,210,0.2);backdrop-filter:blur(8px)"><p data-want="pass" style="${TEXT}color:#fff">Beta</p></div></div>`,
    name: "frosted badge beside the edge of a screenshot that starts partway into a pixel",
  },
  {
    html: shot(
      UNLOADED,
      "",
      line("pass", "Over a screenshot that has not arrived")
    ),
    name: "text over a screenshot that has not arrived, on a dark card",
  },
  {
    html: shot(
      UNLOADED,
      "",
      line("review", "Over a screenshot that has not arrived", "#111")
    ),
    name: "text over a screenshot that has not arrived, unreadable on the card",
  },
  {
    html: over(BLOB, line("pass", "Over a gradient blob")),
    name: "text over an svg path filled with a gradient",
  },
  {
    html: over(DOTS, line("review", "Over a dot pattern", "#000")),
    name: "text over an svg pattern fill",
  },
  {
    html: over(GRID, line("pass", "Over a grid of lines", "#111")),
    name: "text over an svg grid with a nested drawing, readable",
  },
  {
    html: over(GRID, line("certain", "Over a grid of lines", "#ccc")),
    name: "text over an svg grid with a nested drawing, unreadable",
  },
  {
    html: over(
      spunArt("rotate:-90deg", TWO_TONE),
      line("pass", "A white part", "#333")
    ),
    name: "drawing turned a quarter, dark words on its white part",
  },
  {
    html: over(
      spunArt("transform:rotate(-90deg)", TWO_TONE),
      line("certain", "A white part", "#eee")
    ),
    name: "drawing turned a quarter, white words on its white part",
  },
  {
    html: over(
      spunArt("transform:rotate(90deg)", TWO_TONE),
      line("certain", "A white part", "#333")
    ),
    name: "drawing turned the other way, dark words that start on its dark part",
  },
  {
    html: over(
      spunArt("transform:scaleX(-1) rotate(-90deg)", TWO_TONE),
      line("certain", "A white part", "#333")
    ),
    name: "drawing turned and mirrored, dark words that start on its dark part",
  },
  {
    html: over(
      spunArt("transform:rotate(-47deg) scale(1.6)", RINGS),
      line("pass", "Inside a ring", "#fff")
    ),
    name: "drawing turned by 47 degrees with a ring, light words",
  },
  {
    html: over(
      spunArt("transform:rotate(-47deg) scale(1.6)", RINGS),
      line("certain", "Inside a ring", "#444")
    ),
    name: "drawing turned by 47 degrees with a ring, dark words",
  },
  {
    html: over(
      spunArt("transform:rotate(30deg) scale(1.6)", RINGS),
      line("pass", "Inside a ring", "#fff")
    ),
    name: "drawing turned by 30 degrees and grown, light words",
  },
  {
    html: misted(
      "50% 50% / 100% 100% no-repeat",
      line("pass", "Secure by design", "#fff")
    ),
    name: "blurred svg background stretched, white words",
  },
  {
    html: misted(
      "50% 50% / 100% 100% no-repeat",
      line("certain", "Secure by design", "#444")
    ),
    name: "blurred svg background stretched, dark words",
  },
  {
    html: misted("50% 50% / cover", line("pass", "Secure by design", "#fff")),
    name: "blurred svg background that covers its box, white words",
  },
  {
    html: misted("0% 0% / cover", line("certain", "Secure by design", "#555")),
    name: "blurred svg background that covers its box, dark words",
  },
  {
    html: misted("100% 0% no-repeat", line("pass", "Secure by design", "#ddd")),
    name: "blurred svg background at its own size, light words",
  },
  {
    html: misted(
      "30% 40% / 500% no-repeat",
      line("certain", "Secure by design", "#444")
    ),
    name: "blurred svg background five times as large as its box, dark words",
  },
  {
    html: misted(
      "30% 40% / 4200px no-repeat",
      line("review", "Secure by design", "#fff")
    ),
    name: "blurred svg background with a blur wider than browsers draw",
  },
  {
    html: `<div style="height:100%;background:#fff url(&quot;${SWOLLEN}&quot;) 50% 50% / 1440px 900px">${line("certain", "Secure by design", "#ccc").replace("<p ", `<p ${SVG_UNDRAWN} `)}</div>`,
    name: "blurred svg background whose own transform makes the blur wider",
  },
  {
    html: over(GLOW, line("review", "Over a blurred glow")),
    name: "text over an svg circle blurred by a filter",
  },
  {
    html: over(HAZE, line("review", "Over a hazy glow")),
    name: "text over an svg ellipse blurred from css",
  },
  {
    html: over(PULSE, line("review", "Over a pulsing plate")),
    name: "text over an svg rect that an animate element fades",
  },
  {
    html: over(REUSED, line("review", "Over a reused plate")),
    name: "text over an svg shape drawn through a use element",
  },
  {
    html: faded(
      DIMMED_PHOTO,
      placed("pass", [8, 88], "Under the fades") +
        placed("certain", [206, 48], "Clear")
    ),
    name: "hero text over a dimmed photo that a pseudo-element of its wrapper fades to the page",
  },
  {
    html: `<style>.bar::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(rgb(8, 9, 10) 0%, rgba(0, 0, 0, 0) 100%);pointer-events:none}</style><div style="position:relative;height:100%;background:#ebebeb"><div class="bar" style="position:absolute;inset:0 0 auto;height:72px;isolation:isolate">${placed("pass", [16, 2], "Near the top of the bar")}${placed("certain", [16, 48], "Near the bottom of the bar")}</div></div>`,
    name: "header links over the gradient a pseudo-element paints under the bar's content",
  },
  {
    html: shot(
      SPLIT,
      "",
      `<h2 style="position:absolute;left:8px;top:20px;margin:0;font:500 24px/24px Arial, sans-serif;letter-spacing:-0.48px;color:#f7f8f8">${word("pass", "Turn")} ${word("pass", "signals")}</h2><h2 style="position:absolute;left:190px;top:70px;margin:0;font:500 24px/24px Arial, sans-serif;letter-spacing:-0.48px;color:#f7f8f8">${word("certain", "build")} ${word("certain", "next")}</h2>`
    ),
    name: "heading split into inline-block words over a screenshot",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff">${plate("#141414|#ebebeb")}${placed("pass", [12, 48], "Over the dark pixels")}${placed("certain", [200, 48], "Over the pale pixels")}</div>`,
    name: "text over a still canvas",
    ready: inked,
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff">${plate("rgba(0, 0, 0, 0.6)|#141414", 2)}${placed("pass", [12, 20], "Through the tint")}${placed("certain", [12, 70], "Dull through the tint", "#969696")}${placed("pass", [200, 48], "Twice the pixels")}</div>`,
    name: "text over a still canvas with see-through pixels and a doubled backing store",
    ready: inked,
  },
  {
    glass: true,
    html: smeared(54),
    name: "frosted badge with a caption behind its lower edge",
  },
  {
    glass: true,
    html: smeared(50),
    name: "frosted badge with a caption right under its label",
  },
  {
    html: `<div style="position:relative;height:100%;background:#08090a">${reel(DARK_REEL, 0)}${placed("pass", [12, 48], "Over a paused clip")}</div>`,
    name: "text over the frame of a paused video",
    ready: paused,
  },
  {
    html: `<div style="position:relative;height:100%;background:#08090a">${reel(TURNING_REEL, LAST_FRAME)}${placed("certain", [12, 48], "Over the last frame")}</div>`,
    name: "text over the last frame of a video",
    ready: paused,
  },
  {
    glass: true,
    html: `<div style="position:relative;height:100%;background:#08090a">${plate("#101216|#1c1f26")}<div style="position:absolute;left:0;top:60px;width:100%;height:60px;background:#e6e6e6"></div><div style="${pinned(48)}gap:16px;padding:0 12px;isolation:isolate;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)"><p data-want="pass" style="${TEXT}color:#8a8f98">Pricing</p><p data-want="pass" style="${TEXT}color:#8a8f98">Log in</p><span style="position:relative;padding:4px 10px;border-radius:6px;background:#e5e5e6;box-shadow:0 3px 2px rgba(0, 0, 0, 0.04), 0 1px 1px rgba(0, 0, 0, 0.07);font:16px/24px Arial, sans-serif;color:#08090a">Sign up</span></div></div>`,
    name: "fixed frosted header over a dark canvas with a pale band a few pixels below its edge",
    ready: inked,
  },
  {
    glass: true,
    html: `<div style="position:relative;height:100%;background:#08090a"><div style="position:absolute;left:0;top:0;width:100%;height:60px;background:#d0d0d0"></div><div style="${pinned(48)}padding:0 12px;isolation:isolate;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)"><p data-want="certain" style="${TEXT}color:#8a8f98">Over a pale hero</p></div></div>`,
    name: "fixed frosted header over a pale hero where it rests",
  },
  {
    glass: true,
    html: `<div style="height:100%;background:linear-gradient(90deg, #fff, #fbd)"><div style="position:fixed;left:20px;top:calc(var(--top) + 20px);width:240px;padding:4px;background:rgba(8, 9, 10, 0.3);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)"><p data-want="certain" style="${TEXT}padding:6px 8px;color:#e6e8ec">20-199</p></div></div>`,
    name: "fixed frosted popup with a thin tint over a pale gradient",
  },
  {
    glass: true,
    html: `<div style="position:relative;height:100%;background:#19191c"><div style="position:absolute;left:0;top:0;width:200px;height:100%;background:#fff"></div><div style="position:absolute;right:160px;top:40px;padding:6px 2px 6px 12px;background:rgba(26, 25, 29, 0.8);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)"><p data-want="review" style="${TEXT}font-size:13px;color:#9f9fa9">Start with zero setup</p></div><div style="position:absolute;right:164px;top:80px;padding:6px 2px 6px 12px;background:rgba(26, 25, 29, 0.8);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)"><p data-want="certain" style="${TEXT}font-size:13px;color:#9f9fa9">Start with zero setup</p></div></div>`,
    name: "frosted pills over a white glow that ends at the edge of one and a few pixels past the other",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fcfcfd"><div style="position:absolute;left:150px;top:0;width:150px;height:60px;background:#0a0a0b"></div><div style="${pinned(60)}padding:0 24px"><p data-want="pass" style="${TEXT}color:#28282e">Platform</p><p data-want="certain" style="${TEXT}margin-left:110px;color:#28282e">At rest</p></div></div>`,
    name: "fixed header links over the blocks the page shows under it at rest",
  },
  {
    html: folio(
      [
        `${faint("certain", "Trigger")}${boxed("pass", "Schedule")}`,
        `${faint("certain", "Instructions")}${boxed("review", "Beta readiness")}`,
      ],
      [0, 37.5]
    ),
    name: "document card under an svg fade that is clear over the top rows",
  },
  {
    html: folio(
      [
        `<div style="position:relative;z-index:2"><span data-want="pass" style="${TEXT}color:#8a8f98">Restricted</span></div>`,
        `<div style="padding-top:10px">${faint("review", "How should it appear?")}</div>`,
      ],
      [25, 60]
    ),
    name: "document card whose last row lies under the solid end of an svg fade",
  },
  {
    html: `<div style="height:100%;background:#0f1011;padding:10px;font:13px/20px Arial, sans-serif"><div style="position:relative;height:100px"><p data-want="pass" style="position:absolute;left:10px;top:10px;margin:0;white-space:nowrap;color:#d0d6e0">Row text under a soft panel shadow</p><p data-want="pass" style="position:absolute;left:10px;top:60px;margin:0;white-space:nowrap;color:#b0b5be">Row text under a spread shadow</p><div style="position:absolute;left:230px;top:0;width:120px;height:40px;background:#0f1011;box-shadow:rgba(8, 9, 10, 0.8) 0 0 32px 0"></div><div style="position:absolute;left:230px;top:50px;width:120px;height:40px;background:#0f1011;box-shadow:rgba(8, 9, 10, 0.8) -12px 0 32px 12px"></div></div></div>`,
    name: "list rows under the shadow of a panel beside them",
  },
  {
    html: `
      <style>.oracle-ring::after{content:"";position:absolute;inset:0;z-index:10;border:1px solid rgba(255,255,255,0.14);border-radius:6px}</style>
      <a class="oracle-ring" style="position:relative;display:block;overflow:hidden;height:100%;border-radius:6px;background:#0a0a0a">
        ${DIM_PHOTO}
        <p data-want="pass" style="${TEXT}position:relative;padding:16px 16px 0;color:#a1a1a1">Sandboxed code</p>
        <p data-want="certain" style="${TEXT}position:relative;padding:0 16px;color:#5a5a5a">Faint under the ring</p>
      </a>`,
    name: "card link over a photo with a ring its ::after draws above the content",
  },
  {
    html: `
      <style>.oracle-pill::before{content:"";position:absolute;inset:0;border-radius:99px;background:oklch(0.27 0.0713857 255.879);mix-blend-mode:screen}</style>
      <div style="position:relative;height:100%;background:#000">
        ${DIM_PHOTO}
        <div class="oracle-pill" style="position:absolute;left:16px;top:16px;display:inline-flex;padding:0 10px;font:500 12px/24px Arial, sans-serif"><span data-want="pass" style="color:#52a8ff">New</span></div>
      </div>`,
    name: "badge over a photo with a tint its ::before blends over the label",
  },
  {
    html: `
      <style>.oracle-edge::before{content:"";position:absolute;inset:0;z-index:10;padding:1px;border-radius:2px;background:linear-gradient(#2e2e2e,#000);mask-image:linear-gradient(#000 0 0),linear-gradient(#000 0 0);mask-clip:content-box,border-box;mask-composite:exclude}</style>
      <div class="oracle-edge" style="position:relative;isolation:isolate;overflow:hidden;height:100%;border-radius:2px;background:#0a0a0a">
        ${DIM_PHOTO}
        <p data-want="pass" style="${TEXT}position:relative;padding:16px 16px 0;color:#a1a1a1">Availability</p>
        <button type="button" style="all:unset;position:relative;z-index:10;display:block;padding:0 16px"><span data-want="pass" style="${TEXT}color:#ededed">Costs</span></button>
        <button type="button" style="all:unset;position:relative;z-index:10;display:block;padding:0 16px"><span data-want="certain" style="${TEXT}color:#5a5a5a">Latency</span></button>
      </div>`,
    name: "panel over a photo with a gradient border cut out by two mask layers at the level of its tabs",
  },
  {
    html: over(
      FIGMA,
      `<p data-want="pass" style="${TEXT}position:absolute;left:52px;top:48px;color:#fff">Card</p><p data-want="pass" style="${TEXT}position:absolute;left:210px;top:28px;color:#111">Docs</p><p data-want="certain" style="${TEXT}position:absolute;left:210px;top:70px;color:#9ca3af">Muted</p>`
    ),
    name: "exported illustration with a drop shadow filter, a clip path and a mask under its captions",
  },
  {
    html: over(
      LEGEND,
      `<p data-want="pass" style="${TEXT}position:absolute;left:24px;top:48px;color:#fff">Usage</p><p data-want="review" style="${TEXT}position:absolute;left:250px;top:46px;color:#9ca3af">Total</p>`
    ),
    name: "chart with an svg label beside one caption and under another",
  },
  {
    html: `
      <div style="position:relative;height:100%;background:#fff">${PARTS}${[
        ["pass", 120, 10, "Between the parts"],
        ["pass", 120, 70, "Beside a photo"],
        ["review", 24, 44, "Struck"],
        ["review", 290, 20, "Grain"],
        ["review", 290, 80, "Photo"],
      ]
        .map(
          ([want, left, top, words]) =>
            `<p data-want="${want}" style="${TEXT}position:absolute;left:${left}px;top:${top}px;color:#333">${words}</p>`
        )
        .join("")}</div>`,
    name: "drawing with a reused symbol, a pattern and a photo beside some words and under others",
  },
  {
    html: `
      <div style="position:relative;height:100%;background:#fff">${ARROWS}${[
        ["pass", 110, 10, "Beside the tips"],
        ["review", 46, 20, "Tip"],
        ["certain", 12, 88, "O"],
        ["pass", 340, 52, "a"],
      ]
        .map(
          ([want, left, top, words]) =>
            `<p data-want="${want}" style="${TEXT}position:absolute;left:${left}px;top:${top}px;color:#333">${words}</p>`
        )
        .join("")}</div>`,
    name: "lines with arrowheads and dots beside some words and under others",
  },
  {
    html: `
      <section style="position:relative;height:100%;content-visibility:auto;contain-intrinsic-size:auto 120px;background:#111">
        ${DIM_PHOTO}
        <p data-want="pass" style="${TEXT}position:relative;padding:16px;color:#a1a1a1">Fluid compute</p>
      </section>`,
    name: "section over a photo that the browser renders lazily with content-visibility",
  },
  {
    html: `
      <div style="position:relative;isolation:isolate;height:100%;overflow:hidden;background:#fff">
        <svg viewBox="0 0 40 40" fill="none" style="position:absolute;left:0;top:0;width:40px;height:40px;overflow:visible"><path fill="url(#spill-fill)" d="M0 0h360v64H0z"></path><path stroke="#111827" stroke-width="2" d="M0 90h360"></path><defs><linearGradient id="spill-fill" x1="0" x2="360" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#111827"></stop><stop offset="1" stop-color="#1e3a8a"></stop></linearGradient></defs></svg>
        <p data-want="pass" style="${TEXT}position:absolute;left:120px;top:8px;color:#e5e7eb">On the drawing</p>
        <p data-want="certain" style="${TEXT}position:absolute;left:120px;top:36px;color:#374151">Lost on the drawing</p>
        <p data-want="pass" style="${TEXT}position:absolute;left:120px;top:94px;color:#374151">Below it</p>
      </div>`,
    name: "small svg whose shapes run far past its box under the text",
  },
  {
    html: `
      <div style="position:relative;isolation:isolate;height:100%;overflow:hidden;border-radius:16px;background:#212126">
        <div aria-hidden="true" style="position:absolute;inset:0;z-index:10;pointer-events:none">
          <svg viewBox="0 0 360 120" fill="none" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><path fill="#fff" fill-opacity="0.05" d="M20 10h320v100H20z"></path><path stroke="#fff" stroke-opacity="0.05" d="M20 10h320v100H20z"></path></svg>
          <div style="position:absolute;inset:0;background:radial-gradient(50% 100% at top,rgba(33,33,38,0),rgba(33,33,38,0.68) 61.5%,rgb(33,33,38))"></div>
        </div>
        <div style="position:relative;z-index:20;padding:16px 24px">
          <p data-want="pass" style="${TEXT}color:#fff">Advanced security</p>
          <p data-want="pass" style="${TEXT}color:#9394a1">Regular audits</p>
          <p data-want="certain" style="${TEXT}color:#4a4a55">Penetration tests</p>
        </div>
      </div>`,
    name: "feature card whose art is an svg with visible overflow under a radial fade",
  },
  {
    html: glow(
      "background:#0b0f1a",
      "inset:35%;border-radius:9999px;background:rgba(255, 255, 255, 0.15);filter:blur(40px)",
      `<p data-want="pass" style="${TEXT}color:#fff">Payment successful</p>`
    ),
    name: "tailwind card label under a soft white glow",
  },
  {
    html: glow(
      "background:#0b0f1a",
      "inset:35%;border-radius:9999px;background:rgba(255, 255, 255, 0.15);filter:blur(40px)",
      `<p data-want="certain" style="${TEXT}color:rgba(255, 255, 255, 0.25)">Keyboard hint</p>`
    ),
    name: "tailwind card hint that is too faint under a soft white glow",
  },
  {
    html: glow(
      "background:#fff",
      "left:40px;top:10px;width:280px;height:100px;border-radius:9999px;background:#6366f1;opacity:0.3;filter:blur(32px)",
      `<p data-want="pass" style="${TEXT}position:relative;color:#111827">Ship faster</p>`
    ),
    name: "tailwind hero text over a blurred indigo blob",
  },
  {
    html: glow(
      "background:#fff",
      "left:-40px;top:-30px;width:440px;height:180px;background:linear-gradient(90deg, #ff80b5, #9089fc);opacity:0.3;filter:blur(64px)",
      `<p data-want="pass" style="${TEXT}position:relative;color:#111827">Deploy to the cloud</p>`
    ),
    name: "tailwind hero text over a wide blurred gradient",
  },
  {
    html: glow(
      "background:#f8fafc",
      "inset:30%;background:#0f172a;filter:blur(24px)",
      `<p data-want="review" style="${TEXT}color:#475569">Dimmed by a dark blur</p>`
    ),
    name: "label that an opaque dark blur dims from above",
  },
  {
    html: glow(
      "background:#111827",
      "inset:10px;background:#fde047;filter:blur(4px)",
      `<p data-want="certain" style="${TEXT}position:relative;color:#fff">On a softened plate</p>`
    ),
    name: "white text on a yellow plate with softened edges",
  },
  {
    html: glow(
      "background:#111827",
      "inset:10px;background:#fde047;filter:blur(4px)",
      `<p data-want="pass" style="${TEXT}position:relative;color:#111827">On a softened plate</p>`
    ),
    name: "dark text on a yellow plate with softened edges",
  },
  {
    html: glow(
      "background:#fff",
      "left:60px;top:25px;width:240px;height:70px;background:#1e293b;rotate:4deg",
      `<p data-want="pass" style="${TEXT}position:relative;color:#fff">Inside the bar</p>`
    ),
    name: "white label inside a tilted dark bar on a white card",
  },
  {
    html: glow(
      "background:#fff",
      "left:40px;top:20px;width:280px;height:80px;background:#facc15;transform:rotate(-3deg)",
      `<p data-want="certain" style="${TEXT}position:relative;color:#767676">On a tilted sticker</p>`
    ),
    name: "gray label on a tilted yellow sticker",
  },
  {
    html: glow(
      "background:#fff",
      "left:0;top:0;width:100%;height:100%;background:linear-gradient(90deg, #0f172a, #64748b);transform:skewX(-20deg) scale(1.3);transform-origin:0 0",
      `<p data-want="pass" style="${TEXT}position:relative;color:#fff">Launch week</p>`
    ),
    name: "hero text over a skewed and scaled gradient band",
  },
  {
    html: glow(
      "background:#fff",
      "left:135px;top:15px;width:90px;height:90px;background:#0f172a;rotate:45deg",
      `<p data-want="certain" style="${TEXT}position:relative;color:#767676">A diamond behind the middle</p>`
    ),
    name: "gray line that a dark diamond crosses in the middle",
  },
  {
    html: glow(
      "background:#fff",
      "left:-20px;top:10px;width:66%;height:100%;background-image:linear-gradient(to right bottom, rgba(198, 210, 255, 0.8) 0%, rgba(255, 226, 226, 0.6) 50%, #f9fafb 100%);filter:blur(40px);rotate:-2deg;translate:0 24px",
      `<p data-want="pass" style="${TEXT}position:relative;color:#111827">Trending this week</p>`
    ),
    name: "list title over a tilted blurred glow",
  },
  {
    html: ticket(
      "rotate:-4deg;background:linear-gradient(90deg, #0f172a, #64748b)",
      `<p data-want="pass" style="${TEXT}color:#fff">Find your next team</p><p data-want="certain" style="${TEXT}color:#64748b">Apply once, hear back</p>`
    ),
    name: "heading and caption in a ticket turned by four degrees over a gradient",
  },
  {
    html: ticket(
      "transform:rotate(3deg);background:#fef9c3",
      `<div style="position:absolute;z-index:-1;inset:0 50% 0 0;background:#facc15"></div><p data-want="certain" style="${TEXT}color:#8a8a8a">Call the printer on Friday</p>`
    ),
    name: "gray note text on a sticky note turned by three degrees with a yellow band",
  },
  {
    html: ticket(
      `${QUARTER}background:linear-gradient(#111827, #4b5563)`,
      `<p data-want="pass" style="${TEXT}color:#9ca3af">Sideways</p>`
    ),
    name: "sideways label in a tag turned by a quarter over a gradient",
  },
  {
    html: ticket(
      "rotate:180deg;background:linear-gradient(90deg, #fff, #cbd5e1)",
      `<p data-want="certain" style="${TEXT}color:#94a3b8">Upside down on a pale card</p>`
    ),
    name: "slate text in a card turned upside down over a pale gradient",
  },
  {
    html: ticket(
      "transform:matrix(0.997564, -0.0697565, 0.0697565, 0.997564, 0, 0);background:#fffaf8",
      `${SHADE}<p data-want="pass" style="${TEXT}color:#111827">Find your next team</p>`
    ),
    name: "dark heading in a turned ticket over its own soft shadow",
  },
  {
    html: ticket(
      "rotate:-4deg;background:#fffaf8",
      `${BLOT}<p data-want="review" style="${TEXT}color:#111827">Dark heading over a blot</p>`
    ),
    name: "dark heading that a soft navy blot darkens in a turned ticket",
  },
  {
    html: ticket(
      "rotate:-4deg;scale:1.2;background:#fffaf8",
      `${BLOT}<p data-want="review" style="${TEXT}color:#111827">Dark heading over a blot</p>`
    ),
    name: "dark heading over a soft navy blot in a ticket that is turned and scaled up",
  },
  {
    html: ticket(
      "rotate:-2deg",
      `<p data-want="review" style="${TEXT}color:#fff">A card with no fill of its own</p>`,
      "background:linear-gradient(90deg, #fff, #1e293b)"
    ),
    name: "white text in a turned card with no fill over a page gradient",
  },
  {
    html: ticket(
      "rotate:-4deg;background:#0f172a",
      `<p data-want="review" style="${TEXT}color:#fff">Find your next team today</p>`,
      "background:#fffaf8",
      '<div style="position:absolute;left:170px;top:30px;width:60px;height:30px;background:rgba(250, 204, 21, 0.6)"></div>'
    ),
    name: "white heading in a turned ticket under a see-through badge that is not part of the ticket",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><div style="position:relative;zoom:1.4;height:100%"><div style="position:absolute;left:0;top:0;width:130px;height:86px;border-radius:6px;background:#111"></div><div style="position:absolute;left:10px;top:8px"><div style="zoom:0.714286;transform:scale(1.4);transform-origin:0 0"><p data-want="pass" style="${TEXT}color:#fff">Company</p><p data-want="certain" style="${TEXT}color:rgba(255,255,255,0.4)">Templates</p></div></div><div style="position:absolute;left:96px;top:60px"><div style="zoom:0.714286;transform:scale(1.4);transform-origin:0 0"><p data-want="review" style="${TEXT}color:#888">Over the edge</p></div></div></div></div>`,
    name: "readymag.com links in a zoomed widget layer whose own zoom and scale cancel out, over a black shape and across its edge",
  },
  {
    html: `<div style="position:relative;height:50%;overflow:hidden"><div style="position:absolute;inset:0;background:linear-gradient(#3c145a,#141e50)"><div style="position:absolute;inset:0;background:#111114;mask-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='4' fill='black'/%3E%3Crect y='4' width='10' height='3' fill='black' fill-opacity='0.5'/%3E%3C/svg%3E&quot;);mask-size:100% 100%"></div></div><p data-want="pass" style="${TEXT}position:relative;padding:12px;color:#fff">What will you build today?</p></div><div style="position:relative;height:50%;overflow:hidden"><div style="position:absolute;inset:0;background:#c8c8c8"><div style="position:absolute;inset:0;background:#e6e6e6;mask-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='4' fill='black'/%3E%3Crect y='4' width='10' height='3' fill='black' fill-opacity='0.5'/%3E%3C/svg%3E&quot;);mask-size:100% 100%"></div></div><p data-want="certain" style="${TEXT}position:relative;padding:12px;color:#bebebe">Under a pale fog</p></div>`,
    name: "bolt.new hero lines over a fog that an image mask fades out above a painted art layer",
  },
  {
    html: `<div style="position:relative;height:50%;overflow:hidden"><div style="position:absolute;inset:0;background:#f0f0f0"><div style="position:absolute;inset:0;background:#111114;mask-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='4' fill='black'/%3E%3Crect y='4' width='10' height='3' fill='black' fill-opacity='0.5'/%3E%3C/svg%3E&quot;);mask-size:100% 100%"></div></div><p data-want="review" style="${TEXT}position:relative;padding:12px;color:#fff">Over a dark fog on a pale art</p></div>`,
    name: "white line over a dark fog that an image mask fades out above a pale art layer",
  },
  {
    html: `<style>.oracle-tile::before{content:"";position:absolute;inset:8px;z-index:0;background:#f5f5f7;clip-path:inset(1px round 30px)}</style><div style="position:relative;height:100%;background:#fff"><div class="oracle-tile" style="display:grid"><div style="position:absolute;left:32px;top:24px"><p data-want="pass" style="${TEXT}color:#1d1d1f">iPhone Duo</p><p data-want="certain" style="${TEXT}color:#767676">Hello, hello.</p></div></div></div>`,
    name: "card title and a gray line over a fill that is a ::before of a box that is not positioned",
  },
  {
    html: `<style>.oracle-bar::before{content:"";position:absolute;left:30px;top:40px;width:300px;height:40px;rotate:90deg;background:#e5e7eb}</style><div class="oracle-bar" style="position:relative;height:100%;overflow:hidden;background:#041e18"><p data-want="certain" style="${TEXT}position:absolute;left:168px;top:10px;color:#fff">24</p><p data-want="pass" style="${TEXT}position:absolute;left:24px;top:48px;color:#fff">Beside the bar</p></div>`,
    name: "number on a ::before bar turned by a quarter and a line where the bar would lie unturned",
  },
  {
    html: `<style>.oracle-glow::before{content:"";position:absolute;z-index:0;left:-60px;top:10px;width:360px;height:130px;border-radius:9999px;rotate:-20deg;background-image:radial-gradient(rgba(12, 60, 49, 0.5), rgba(0, 0, 0, 0))}</style><div class="oracle-glow" style="position:relative;height:100%;overflow:hidden;background:#041e18"><p data-want="pass" style="${TEXT}position:relative;padding:20px;color:#fff">High-intent shoppers</p></div>`,
    name: "white line over a ::before glow turned by twenty degrees",
  },
  {
    html: `<style>.oracle-slat::before{content:"";position:absolute;left:30px;top:40px;width:300px;height:40px;rotate:-20deg;background:#e5e7eb}</style><div class="oracle-slat" style="position:relative;height:100%;overflow:hidden;background:#041e18"><p data-want="certain" style="${TEXT}position:relative;padding:20px;color:#fff">A slat crosses this line at a slant</p></div>`,
    name: "white line that a pale ::before slat crosses at a slant",
  },
  {
    html: footer(
      "background-image:linear-gradient(#0e0f11 80%,rgba(14,15,17,0.9))",
      2,
      `<p data-want="certain" style="${TEXT}color:#6c7079">Cloud agents</p><p data-want="pass" style="${TEXT}margin-top:30px;color:#9a9ea7">Features</p>`
    ),
    name: "northflank.com footer links over a band whose gradient hides a blurred glow that a ::before centers on the band's top edge",
  },
  {
    html: footer(
      "",
      2,
      `<p data-want="review" style="${TEXT}color:#8a8f98">Cloud agents</p><p data-want="pass" style="${TEXT}margin-top:30px;color:#8a8f98">Features</p>`
    ),
    name: "footer links over the same glow with nothing above it, one on the glow and one clear of it",
  },
  {
    html: footer(
      "",
      12,
      `<p data-want="pass" style="${TEXT}color:#9a9ea7">Cloud agents</p>`
    ),
    name: "footer link in the haze of the same glow, below its box",
  },
  {
    html: `<style>.oracle-slid::before{content:"";position:absolute;left:50%;top:36px;width:160px;height:40px;transform:translateX(-50%);background:#e5e7eb}</style><div class="oracle-slid" style="position:relative;height:100%;overflow:hidden;background:#041e18"><p data-want="certain" style="${TEXT}position:absolute;left:150px;top:44px;color:#fff">On it</p><p data-want="pass" style="${TEXT}position:absolute;left:270px;top:44px;color:#fff">Beside it</p></div>`,
    name: "white line on a pale ::before bar that a translate centers, and a line where the bar would lie without it",
  },
  {
    html: `<style>.oracle-sunk::before{content:"";position:absolute;z-index:-1;inset:0;background:#fff}</style><div style="height:100%;overflow:auto;background:#0e0f11"><div style="position:relative;height:300px"><div style="${SMUDGE}top:14px;background:rgba(255,255,255,0.03)"></div><div class="oracle-sunk" style="position:relative;padding:20px"><p data-want="certain" style="${TEXT}color:#6c7079">Under the floor</p></div></div></div>`,
    name: "gray line over a faint blurred smudge in a dark scroller whose background hides a white ::before with a negative z-index",
  },
  {
    html: `<style>@keyframes oracle-roam{to{top:90px}}.oracle-roam::before{content:"";position:absolute;left:0;top:0;width:100%;height:16px;filter:blur(4px);background:#fff;animation:oracle-roam 4000s linear infinite}</style><div class="oracle-roam" style="position:relative;height:100%;overflow:hidden;background:#0e0f11"><div style="${SMUDGE}top:70px;height:50px;background:#3a3d44;filter:blur(3px)"></div><p data-want="review" style="${TEXT}position:absolute;left:20px;top:90px;color:#868b94">Glow on its way</p></div>`,
    name: "gray line over a blurred smudge, far from a blurred ::before glow that an animation moves toward it",
  },
  {
    html: `<p style="${TEXT}width:170px;padding:12px"><span data-want="pass" style="color:#222;background:linear-gradient(transparent 88%,#222 0)">Words with a thick line under them both</span></p>`,
    name: "dark words with a thick gradient underline in their own color that break over two lines",
  },
  {
    html: `<p style="${TEXT}width:170px;padding:12px"><span data-want="certain" style="color:#999;background:linear-gradient(transparent 60%,#ffe45c 0)">Words under a marker pen over two lines</span></p>`,
    name: "pale words with a marker pen gradient that break over two lines",
  },
  {
    html: `<p style="${TEXT}width:170px;padding:12px"><span data-want="pass" style="padding:2px 8px;border-radius:6px;border:2px solid #555;color:#fff;background:linear-gradient(90deg,#111,#444)">White words in one long box over two lines</span></p>`,
    name: "white words in a rounded box with a sideways gradient that breaks over two lines",
  },
  {
    html: `<p style="${TEXT}width:170px;padding:12px;background:#111"><span data-want="review" style="color:#fff;background:linear-gradient(90deg,#111 40%,#fff 0)">White words that lose their dark half here</span></p>`,
    name: "white words over a sideways gradient that is dark on the first line and white on the second",
  },
  {
    html: `<p style="${TEXT}width:170px;padding:12px;background:#111"><span data-want="certain" style="color:#fff;background:linear-gradient(90deg,#aaa,#fff)">White words on a pale box over two lines</span></p>`,
    name: "white words over a pale sideways gradient that breaks over two lines",
  },
  ...[0, 2].flatMap((from) => [
    {
      html: soaked(
        `<div style="position:absolute;inset:-40px;background:url(${LEAKY}) 0 0/cover;filter:blur(12px)"></div>`,
        soakedLines(from)
      ),
      name: `a blurred cover with a light band just below the text ${from}`,
    },
    {
      html: soaked(
        `<div style="position:absolute;inset:-40px;filter:blur(8px) saturate(1.3)"><img alt="" src="${LEAKY}" style="display:block;width:100%;height:100%"></div>`,
        soakedLines(from)
      ),
      name: `a picture in a blurred wrapper with a light band below the text ${from}`,
    },
  ]),
  ...[
    `<div style="position:absolute;inset:0;height:200px;background:url(${LEAKY}) 0 0/440px 200px;filter:blur(24px)"></div>`,
    `<div style="position:absolute;inset:0;height:200px;filter:blur(24px)"><div style="position:absolute;inset:0;background:url(${LEAKY}) 0 0/440px 200px"></div></div>`,
    `<div style="position:absolute;inset:0;height:200px;background:linear-gradient(#1c1c1c 112px,#fff 112px,#fff 152px,#1c1c1c 152px);filter:blur(24px)"></div>`,
  ].map((layer, at) => ({
    html: `<div style="position:relative;height:100%;overflow:hidden;background:#000">${layer}${placed("pass", [20, 8], "Featured track today", "#a5a5a5")}${placed("review", [20, 76], "Featured track today", "#a5a5a5")}${placed("certain", [200, 84], "Featured", "#777")}</div>`,
    name: `a blurred cover without a tint, with a light band below the text ${at}`,
  })),
  {
    html: soaked(
      `<div style="position:absolute;inset:-40px;background:url(${PHOTO}) 0 0/cover;opacity:0.5;filter:blur(20px) saturate(1.25)"></div><div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,0.9),rgba(0,0,0,0.9) 50%,rgba(0,0,0,0) 50%)"></div>`,
      `${placed("pass", [20, 48], "Featured", "#d4ff1f")}${placed("review", [200, 48], "Featured", "#9a9a9a")}`
    ),
    name: "an unreadable blurred cover under a dark half (beatstorapon.com)",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><style>.taped::before{content:"";position:absolute;left:50%;top:20px;width:150px;height:44px;background:rgba(40,40,40,0.55);transform:translateX(-50%) rotate(-4deg)}</style><div class="taped" style="position:absolute;inset:0;background:#f4efe2"></div>${placed("pass", [10, 72], "Beside the tape", "#333")}${placed("certain", [10, 94], "Beside the tape", "#aaa")}${placed("certain", [180, 30], "On tape", "#333")}${placed("certain", [180, 94], "Far below", "#aaa")}</div>`,
    name: "a strip of tape that is centered and turned on a card (beatstorapon.com)",
  },
  {
    html: `<div style="position:relative;height:100%;background:#fff"><style>.stuck::before{content:"";position:absolute;left:0;top:0;width:160px;height:50px;background:rgba(20,20,20,0.9);translate:40px 50%;transform:rotate(6deg)}</style><div class="stuck" style="position:absolute;inset:0;background:#f4efe2"></div>${placed("pass", [60, 40], "On tape", "#fff")}${placed("certain", [300, 40], "Off tape", "#fff")}</div>`,
    name: "a turned strip moved by translate",
  },
];

const CELL = { height: CELL_HEIGHT, width: CELL_WIDTH };

const QUIET: ReadonlySet<string> = new Set(["ok", "undecided", "unpainted"]);

const CLIPPED_SIDEWAYS = "Below a wrapper that clips sideways";

const UNPAINTED = server.browser === "webkit" ? [CLIPPED_SIDEWAYS] : [];

const measure = async (
  host: HTMLElement,
  texts: readonly HTMLElement[],
  need: (el: HTMLElement) => number
): Promise<Row[]> => {
  const engine = await audit("aa", [contrast]);

  await expect
    .poll(() => rechecksPending(), { interval: 100, timeout: 10_000 })
    .toBe(false);

  await engine.flushNow();

  const found = new Map(
    [...engine.issues.values()].map((issue) => [issue.el, issue])
  );
  const kept = texts.map((el) => replayKept(el));
  const lines = texts.map((el) => rectsOf(el));
  const letters = texts.map((el) => lettersOf(el));
  const sources = texts.map(
    (el) => el.closest(".case")?.innerHTML.slice(0, 900) ?? ""
  );

  engine.stop();
  host.className = "back";

  const back = await pixelsOf(host);

  for (const el of texts) {
    const span = document.createElement("span");

    span.append(...el.childNodes);
    el.append(span);
  }

  host.className = "fore";

  const fore = await pixelsOf(host);

  host.className = "glyphs";

  const glyphs = await pixelsOf(host);

  host.className = "boxes";

  const near = besideInk(back, glyphs, await pixelsOf(host));
  const turned = texts.filter((el) => el.closest(TURNED) !== null);

  for (const [at, el] of turned.entries()) {
    el.style.setProperty("--mark", `rgb(${markOf(at).join(",")})`);
  }

  host.className = "mask";

  const mask = turned.length > 0 ? await pixelsOf(host) : null;
  const origin = host.getBoundingClientRect();
  const scale = back.width / origin.width;

  return texts.map((el, at) => {
    const outcome = kept[at] ?? null;
    const replay =
      outcome === null
        ? null
        : ([cents(outcome.worst), cents(outcome.best)] as const);
    const tier = found.get(el)?.tier ?? "pass";
    const sampled = {
      back,
      fore,
      inked: null,
      mask:
        mask !== null && turned.includes(el)
          ? { at: turned.indexOf(el), data: mask }
          : null,
    };
    const rects = lines[at] ?? [];
    const truth = truthOf(sampled, rects, origin, scale);
    const closely = outcome !== null && outcome.spot !== null;
    const [lowest] = closely
      ? truthOf({ ...sampled, inked: near }, rects, origin, scale)
      : truth;
    const letter = Math.min(
      ...(letters[at] ?? [])
        .map((rect) => truthOf(sampled, [rect], origin, scale)[1])
        .filter((high) => high > 0),
      Number.POSITIVE_INFINITY
    );

    return {
      css: sources[at] ?? "",
      id: at,
      reason: found.get(el)?.reason ?? "",
      replay,
      tier,
      truth: [cents(lowest), cents(truth[1])],
      verdict: verdictOf(tier, replay, truth, {
        letter,
        lowest,
        need: need(el),
      }),
    };
  });
};

const SHEET =
  ".back [data-text]{-webkit-text-fill-color:transparent !important}.fore [data-text]>span{background:currentColor;-webkit-text-fill-color:transparent}.glyphs [data-text]>span{-webkit-text-fill-color:#0f0}.boxes [data-text]>span{background:#0f0;-webkit-text-fill-color:transparent}.mask [data-text]>span{background:var(--mark);-webkit-text-fill-color:transparent}";

const mount = (width: number, height: number, html: string): HTMLElement => {
  const host = document.createElement("div");
  const sheet = document.createElement("style");

  sheet.textContent = SHEET;
  host.style.cssText = `position:relative;width:${width}px;height:${height}px;background:#fff;`;
  host.innerHTML = html;
  document.body.style.margin = "0";
  document.body.replaceChildren(sheet, host);

  return host;
};

const LARGE = 24;

const LARGE_NEED = 3;

const named = (el: HTMLElement): string =>
  el.closest<HTMLElement>(".case")?.dataset.name ?? "";

const built = async (): Promise<{ rows: Row[]; texts: HTMLElement[] }> => {
  const cases = BUILT.filter(
    (item) => SHOTS_SHOW_BACKDROP || item.glass !== true
  );
  const height = cases.length * CELL.height;

  await page.viewport(CELL.width + 40, height + 40);

  const host = mount(
    CELL.width,
    height,
    cases
      .map(
        (item, at) =>
          `<div class="case" data-name="${item.name}" style="position:absolute;isolation:isolate;--top:${at * CELL.height}px;left:0;top:${at * CELL.height}px;width:${CELL.width}px;height:${CELL.height}px;">${item.html}</div>`
      )
      .join("")
  );
  const texts = [...host.querySelectorAll<HTMLElement>("[data-want]")];
  const boxes = [...host.querySelectorAll<HTMLElement>(".case")];

  for (const el of texts) {
    el.dataset.text = "";
  }

  await Promise.all(
    cases.map(async (item, at) => {
      const box = boxes[at];

      if (box !== undefined) {
        await item.ready?.(box);
      }
    })
  );

  await Promise.all(
    [BANDS, SPECKS, MURK].map(async (url) => {
      const img = new Image();

      img.src = url;
      await img.decode();
    })
  );

  const rows = await measure(host, texts, (el) =>
    leadingNumber(getComputedStyle(el).fontSize) >= LARGE ? LARGE_NEED : NEED
  );

  return { rows, texts };
};

describe("replayed contrast against painted pixels", () => {
  it("never decides against what the browser paints", async () => {
    const height = Math.ceil(CASES / COLUMNS) * HEIGHT;

    await page.viewport(COLUMNS * WIDTH + 40, height + 40);

    const draw = random(SEED);
    const host = mount(
      COLUMNS * WIDTH,
      height,
      Array.from({ length: CASES }, (_, id) => caseHtml(id, draw)).join("")
    );
    const rows = await measure(
      host,
      [...host.querySelectorAll<HTMLElement>("[data-text]")],
      () => NEED
    );

    await writeReport("replay-oracle", rows);

    expect([
      rows.length,
      rows.some((row) => row.replay !== null),
    ]).toStrictEqual([CASES, REPLAYS]);

    expect(
      rows.filter((row) => row.verdict !== "ok" && row.verdict !== "undecided")
    ).toStrictEqual([]);
  }, 180_000);

  it("never decides a page-builder pattern against what the browser paints", async () => {
    const { rows } = await built();

    await writeReport("replay-oracle-built", rows);

    expect(
      rows
        .filter((row) => !QUIET.has(row.verdict))
        .map(({ css, replay, truth, verdict }) =>
          [verdict, replay?.join(" to "), truth.join(" to "), css].join(": ")
        )
    ).toStrictEqual([]);

    expect(
      rows
        .filter((row) => row.verdict === "unpainted")
        .map((row) =>
          row.css.includes(CLIPPED_SIDEWAYS) ? CLIPPED_SIDEWAYS : row.css
        )
    ).toStrictEqual(UNPAINTED);
  }, 120_000);

  it.skipIf(!REPLAYS)(
    "decides page-builder patterns the way they paint",
    async () => {
      const { rows, texts } = await built();

      expect(
        texts.map((el, at) => `${named(el)}: ${rows[at]?.tier ?? ""}`)
      ).toStrictEqual(
        texts.map(
          (el) => `${named(el)}: ${el.dataset[ENGINE_WANT] ?? el.dataset.want}`
        )
      );
    },
    120_000
  );
});
