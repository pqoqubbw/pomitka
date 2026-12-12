import { describe, expect, it } from "vitest";
import { page, server } from "vitest/browser";

import { leadingNumber } from "../src/core/number";
import { replayKept } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import { audit, REPLAYS } from "./helpers";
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

const hex = (draw: () => number): string =>
  [shade(draw), shade(draw), shade(draw)]
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("");

const picture = (draw: () => number): string => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='24'><rect width='20' height='24' fill='#${hex(draw)}'/><rect x='20' width='20' height='24' fill='#${hex(draw)}'/></svg>`;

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

const truthOf = (
  back: ImageData,
  fore: ImageData,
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
        const under = lumaAt(back, x, y);
        const over = lumaAt(fore, x, y);
        const ratio =
          (Math.max(under, over) + 0.05) / (Math.min(under, over) + 0.05);

        low = Math.min(low, ratio);
        high = Math.max(high, ratio);
      }
    }
  }

  return [low, high];
};

const verdictOf = (
  tier: string,
  replay: readonly [number, number] | null,
  truth: readonly [number, number],
  need: number
): string => {
  if (tier === "certain" && truth[1] >= need) {
    return "false-positive";
  }

  if (tier === "pass" && truth[0] < need) {
    return truth[1] === 1 ? "unpainted" : "missed";
  }

  if (
    replay !== null &&
    (replay[0] > truth[0] + SLACK || replay[1] < truth[1] - SLACK)
  ) {
    return "outside";
  }

  if (tier === "review" && (truth[0] >= need || truth[1] < need)) {
    return "undecided";
  }

  return "ok";
};

const rectsOf = (el: Element): DOMRect[] => {
  const range = document.createRange();

  range.selectNodeContents(el);

  return [...range.getClientRects()];
};

const cents = (value: number): number => Math.round(value * 100) / 100;

const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='80' height='40'><rect width='40' height='40' fill='#16324f'/><rect x='40' width='40' height='40' fill='#f2d492'/></svg>"
).replaceAll("'", "%27")}`;

const LINES = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='80' height='40'><path d='M0 20h80' stroke='#fff' stroke-opacity='0.2'/></svg>"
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

const TEXT = "margin:0;font:16px/24px Arial, sans-serif;";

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

const drawing = (inner: string): string =>
  `<svg viewBox="0 0 360 120" style="position:absolute;inset:0;width:100%;height:100%">${inner}</svg>`;

const GLOW = drawing(
  '<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"></feGaussianBlur></filter></defs><circle cx="80" cy="60" r="70" fill="#111" filter="url(#glow)"></circle>'
);

const HAZE = drawing(
  '<ellipse cx="80" cy="60" rx="90" ry="50" fill="#111" style="filter:blur(30px)"></ellipse>'
);

const PULSE = drawing(
  '<rect width="360" height="120" fill="#111"><animate attributeName="opacity" values="1;0;1" dur="4s" repeatCount="indefinite"></animate></rect>'
);

const REUSED = drawing(
  '<defs><rect id="plate" width="360" height="120" fill="#111"></rect></defs><use href="#plate"></use>'
);

const ended = (want: string, label: string): string =>
  `<p data-want="${want}" style="${TEXT}position:relative;padding:48px 12px;text-align:right;color:#fff">${label}</p>`;

const line = (want: string, label: string, color = "#fff"): string =>
  `<p data-want="${want}" style="${TEXT}position:relative;padding:48px 12px;color:${color}">${label}</p>`;

const BUILT: readonly { name: string; html: string; glass?: boolean }[] = [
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
    html: `<div style="padding:24px"><button type="button" data-want="certain" style="height:48px;padding:0 30px;border:0;border-radius:3px;color:#fff;font:500 14px/24px Arial, sans-serif;background:linear-gradient(45deg, #fe6b8b 30%, #ff8e53 90%);box-shadow:0 3px 5px 2px rgba(255, 105, 135, 0.3)">Styled button</button></div>`,
    name: "mui gradient button",
  },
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
      line("review", "Over a turned square")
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
      line("review", "Over a panel that leaves its clip")
    ),
    name: "text over an absolute panel that its static clipping parent does not clip",
  },
  {
    html: over(
      `<div style="position:absolute;inset:0;background:#111;mask-image:linear-gradient(#000, #000), linear-gradient(90deg, #000 50%, transparent 50%);mask-composite:exclude"></div>`,
      line("review", "Over a mask with two layers")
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
      line("review", "Over a wide gamut green", "#000")
    ),
    name: "text over a color outside sRGB",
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
      line("review", "A line that runs from the dark half to the pale")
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
];

const CELL = { height: 120, width: 360 };

const QUIET: ReadonlySet<string> = new Set(["ok", "undecided", "unpainted"]);

const CLIPPED_SIDEWAYS = "Below a wrapper that clips sideways";

const UNPAINTED = server.browser === "webkit" ? [CLIPPED_SIDEWAYS] : [];

const measure = async (
  host: HTMLElement,
  texts: readonly HTMLElement[],
  need: (el: HTMLElement) => number
): Promise<Row[]> => {
  const engine = await audit("aa", [contrast]);
  const found = new Map(
    [...engine.issues.values()].map((issue) => [issue.el, issue])
  );
  const kept = texts.map((el) => replayKept(el));
  const lines = texts.map((el) => rectsOf(el));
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
  const origin = host.getBoundingClientRect();
  const scale = back.width / origin.width;

  return texts.map((el, at) => {
    const outcome = kept[at] ?? null;
    const replay =
      outcome === null
        ? null
        : ([cents(outcome.worst), cents(outcome.best)] as const);
    const truth = truthOf(back, fore, lines[at] ?? [], origin, scale);
    const tier = found.get(el)?.tier ?? "pass";

    return {
      css: sources[at] ?? "",
      id: at,
      reason: found.get(el)?.reason ?? "",
      replay,
      tier,
      truth: [cents(truth[0]), cents(truth[1])],
      verdict: verdictOf(tier, replay, truth, need(el)),
    };
  });
};

const SHEET =
  ".back [data-text]{-webkit-text-fill-color:transparent !important}.fore [data-text]>span{background:currentColor;-webkit-text-fill-color:transparent}";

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
          `<div class="case" data-name="${item.name}" style="position:absolute;isolation:isolate;left:0;top:${at * CELL.height}px;width:${CELL.width}px;height:${CELL.height}px;">${item.html}</div>`
      )
      .join("")
  );
  const texts = [...host.querySelectorAll<HTMLElement>("[data-want]")];

  for (const el of texts) {
    el.dataset.text = "";
  }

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
        .map((row) => `${row.verdict}: ${row.css}`)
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
      ).toStrictEqual(texts.map((el) => `${named(el)}: ${el.dataset.want}`));
    },
    120_000
  );
});
