import { afterEach, describe, expect, it, vi } from "vitest";

import {
  COVERED_REASON,
  MEDIA_REASON,
  ROUNDING_REASON,
} from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import { loadFonts } from "../src/ui/fonts";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";

const wall = (move: string, color: string, expects: string): string => `
  <section style="overflow: hidden; background: rgb(228, 227, 232)">
    <div style="height: 300px; -webkit-mask-image: linear-gradient(transparent 8%, #000 25%, #000 75%, transparent); mask-image: linear-gradient(transparent 8%, #000 25%, #000 75%, transparent)">
      <div style="transform: ${move}">
        <div style="height: 440px"></div>
        <div style="width: 300px; height: 60px; background: #fff; color: ${color}; font: 16px/20px Arial"><p style="margin: 0; padding: 10px" data-expect="${expects}">The angle we look at</p></div>
        <div style="height: 400px"></div>
      </div>
    </div>
  </section>`;

const pile = (extra: string): string => `
    <div>
      <div style="position: sticky; top: calc(100vh - 1200px)">
        <div style="height: 1200px; background: #fff; font: 15px/20px Arial">
          <div style="height: 500px"></div>
          <p style="margin: 0; color: rgb(125, 125, 125)" data-expect="contrast:${extra === "" ? "certain" : "review"}">What is Nowports</p>
          <p style="margin: 0; color: rgb(60, 60, 60)" data-expect="">Digital freight forwarder</p>
        </div>
      </div>
      <div style="position: sticky; top: 0">
        <div style="height: 1200px; background: #fff; font: 40px/50px Arial">${extra}
          <p style="margin: 0; padding: 40px; color: #112" data-expect="">Importing</p>
        </div>
      </div>
    </div>
    <div style="height: 900px"></div>`;

const overFixed = (place: string): string => `
    <div style="position: ${place}; inset: 0"><h1 style="width: 400px; margin: 0; font: 85px/80px Arial; word-break: break-all">Build Natural Language</h1></div>
    <div style="position: absolute; inset: 0; z-index: 400">
      <div style="width: 300px; height: 200px; margin: 50px auto; overflow: auto; background: #fff">
        <p style="margin: 0; padding: 60px 16px 0; font: 15px/20px Arial; color: rgb(24, 119, 242)" data-expect="contrast:certain">Cookie Policy</p>
        <p style="margin: 0; padding: 0 16px; font: 15px/20px Arial; color: rgb(5, 5, 5)" data-expect="">We use cookies</p>
      </div>
    </div>`;

const fadedRow = (color: string, side: string, padding: number): string => `
    <div style="position: relative; width: 400px; background: #fff; font: 16px/20px Arial">
      <div style="overflow-x: auto; display: flex; gap: 16px; padding-right: ${padding}px">
        ${["One", "Two", "Three", "Four"].map((name) => `<p style="flex: none; width: 170px; margin: 0; color: ${color}">${name} questions</p>`).join("")}
      </div>
      <div style="position: absolute; ${side}: 0; top: 0; width: 64px; height: 100%; background: linear-gradient(to ${side}, transparent, #fff)"></div>
    </div>`;

const appShell = (page: string, box: string, verdict: string): string => `
      <style>html { overflow: hidden } body { background: #fff } ${page}</style>
      <div style="${box}"><div style="height: 400px; overflow: auto">
        <div style="position: relative; display: grid; width: 380px; color: #fff; font: 16px/20px Arial">
          <div style="position: absolute; inset: 0; z-index: -2; background: rgb(170, 17, 17)"></div>
          <div style="z-index: 1"><p style="margin: 0; padding: 20px" data-expect="${verdict}">Fresh-roasted coffee</p></div>
        </div>
        <div style="height: 900px"></div>
      </div></div>`;

const darkColumn = (row: string): string =>
  `<table style="margin-left: 120px; border-collapse: collapse; font: 16px/20px Arial"><colgroup><col><col style="background: #1f2937"><col></colgroup><tbody><tr>${row}</tr></tbody></table>`;

const carriedStrip = (block: string): string => `
      <style>@keyframes carry { to { transform: translateX(-50%) } }</style>
      <div style="position: relative; overflow: hidden; width: 500px; background: #fff; font: 16px/20px Arial">
        <div style="position: absolute; left: 0; top: 0; height: 40px; ${block}"></div>
        <div style="position: relative; display: flex; width: max-content; animation: carry 4000s linear infinite">${'<span style="padding: 10px 60px; color: #666">Slack</span>'.repeat(8)}</div>
      </div>`;

const chat = (style: string, rows: string): string => `
  <div style="position: relative; width: 400px; height: 300px; background: #fff; color: #575757; font: 16px/20px Arial">
    <div style="height: 300px; overflow-y: auto; ${style}">${rows}</div>
    <div style="position: absolute; right: 0; bottom: 0; left: 0; height: 48px; background: linear-gradient(to top, #fff 30%, transparent)"></div>
  </div>`;

const OLDER = `<p style="margin: 0; padding: 14px 0">Older</p>`.repeat(14);

const NEWEST = `<p style="margin: 0; padding: 14px 0">Newest</p>`;

const CAPTIONS =
  `<section style="height: 300px; scroll-snap-align: start; display: flex; align-items: flex-end"><p style="margin: 0; padding-bottom: 10px">Caption</p></section>`.repeat(
    3
  );

const hemmed = (rows: string): string => `
  <style>.hem { position: relative; width: 400px; background: #fff; color: #575757; font: 16px/20px Arial } .hem::after { content: ""; position: absolute; right: 0; bottom: 0; left: 0; height: 48px; background: linear-gradient(to top, #fff 30%, transparent) }</style>
  <div class="hem"><div style="height: 300px; overflow-y: auto">${rows}</div></div>`;

const nudged = (shift: number): string => `
  <div style="width: 300px; height: 100px; background: #fff; color: #555; font: 16px/20px Arial; mask-image: linear-gradient(#000 40%, transparent)">
    <div style="transform: translateY(${shift}px); transition: transform 0.2s"><p style="margin: 0">One</p><p style="margin: 46px 0 0">Two</p><div style="height: 60px"></div></div>
  </div>`;

const edged = (inner: string, fade: string): string => `
  <div style="position: relative; width: 400px; background: #fff; color: #595959; font: 16px/20px Arial">${inner}<div style="position: absolute; ${fade}"></div></div>`;

const FOOT =
  "right: 0; bottom: 0; left: 0; height: 64px; background: linear-gradient(to top, #fff, transparent)";

const SIDE =
  "top: 0; right: 0; bottom: 0; width: 64px; background: linear-gradient(to left, #fff, transparent)";

const PROSE = `<p style="margin: 0 0 16px">${"The committee will publish the agenda a week before the meeting. ".repeat(24)}</p>`;

const GRID = Array.from(
  { length: 8 },
  (_, row) =>
    `<div data-x style="overflow-x: auto; display: flex">${Array.from({ length: 6 }, (__, cell) => `<p style="flex: none; width: 100px; margin: 0; padding: 20px 0">Cell ${row}${cell}</p>`).join("")}<div style="flex: none; width: 80px"></div></div>`
).join("");

const LONG_ROWS = [
  [
    `<div data-y style="height: 240px; overflow-y: auto">${PROSE}</div>`,
    FOOT,
    1,
  ],
  [
    `<div data-y style="height: 240px; overflow-y: auto">${PROSE}<div style="height: 80px"></div></div>`,
    FOOT,
    0,
  ],
  [
    `<pre data-x style="margin: 0; padding: 16px; overflow-x: auto"><code>${"pnpm add --save-dev pomitka ".repeat(4)}</code></pre>`,
    SIDE,
    1,
  ],
  [
    `<div data-y style="height: 300px; overflow-y: auto">${GRID}<div style="height: 80px"></div></div>`,
    SIDE,
    0,
  ],
] as const;

const TITLES = [
  "Alpha",
  "Bravo",
  "Charlie",
  "Delta",
  "Echo",
  "Fox",
  "Golf",
  "Hotel",
];

const fadedList = (list: string): string => `
  <div style="width: 320px; height: 240px; overflow: hidden; background: #fff; color: #595959; font: 16px/20px Arial; mask-image: linear-gradient(to bottom, #000 40%, transparent)">
    <div style="${list}">${TITLES.map((name) => `<p style="margin: 0; padding: 10px 16px">${name}</p>`).join("")}</div>
  </div>`;

const stories = (shift: string): string => `
  <div style="width: 500px; height: 200px; overflow: hidden; background: #fff; color: #595959; font: 16px/20px Arial; mask-image: linear-gradient(to bottom, #000 40%, transparent)">
    <p style="margin: 0; padding: 20px 0 100px">Latest stories</p>
    <div style="overflow: hidden"><div style="display: flex; transform: translate3d(${shift}, 0px, 0px)">${TITLES.slice(
      0,
      5
    )
      .map(
        (name) =>
          `<p style="flex: none; width: 240px; margin: 0; padding: 20px 0 40px">${name}</p>`
      )
      .join("")}</div></div>
  </div>`;

const tape = (track: string): string => `
  <div style="width: 600px; overflow: hidden; color: #595959; font: 16px/20px Arial; mask-image: linear-gradient(to right, transparent, #000 20%, #000 80%, transparent)">
    <div style="display: flex; width: max-content; ${track}">${["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Fox"].map((name) => `<span style="flex: none; width: 150px; padding: 10px 0; text-align: center">${name}</span>`).join("")}</div>
  </div>`;

const swiper = (
  wrapper: string,
  color = "#595959",
  edge = "transparent"
): string => `
      <style>.wrap { display: flex; width: 100%; ${wrapper} }</style>
      <div style="width: 500px; overflow: hidden; background: #fff; color: ${color}; font: 16px/20px Arial; mask-image: linear-gradient(to left, ${edge}, #000 120px)">
        <div class="wrap">${TITLES.map((name) => `<p style="flex: none; box-sizing: border-box; width: 125px; margin: 0; padding: 10px 40px">${name}</p>`).join("")}</div>
      </div>`;

const raisedCount = (width: number, words: string): string => `
  <style>.jobs { display: block; color: #004d4a; font: 600 17px/24px Arial } .jobs::after { content: "5"; position: relative; top: -14px; display: inline-block; width: 14px; height: 14px; padding: 4px; background: #222 }</style>
  <div style="padding: 20px; background: #fff"><a class="jobs" style="width: ${width}px">${words}</a></div>`;

const dawning = (width: string, before: string): string => `
  <style>.night { position: relative; isolation: isolate; width: ${width}; padding: 40px 0; } .night::before { content: ""; position: absolute; inset: -20px 0; z-index: -2; background: #071a5c; opacity: 0; transition: opacity 0.9s; ${before} }</style>
  <div style="background: #fdfdfe"><section class="night"><p style="margin: 0; color: rgba(255, 255, 255, 0.8); font: 14px/20px Arial">The patient</p></section></div>`;

const askedAbout = async (html: string): Promise<string[]> => {
  document.body.innerHTML = html;

  const engine = await audit("aa", [contrast]);
  const found = [...engine.issues.values()].map(
    ({ el, tier }) => `${el.textContent}: ${tier}`
  );

  engine.stop();

  return found;
};

const tightHeading = (color: string, border: string, verdict: string): string =>
  `<div style="width: 480px; background: #fff"><h1 style="margin: 0; font: 700 48px/48px Arial"><span style="color: ${color}" data-expect="${verdict}">Your org changed this morning. </span><span style="background: linear-gradient(96deg, rgb(108, 61, 244), rgb(220, 62, 150)); -webkit-background-clip: text; background-clip: text; color: transparent; border-bottom: ${border}">Your spreadsheet didn't.</span></h1></div>`;

const GLOW =
  "radial-gradient(circle, rgba(45, 115, 255, 0.18), rgba(0, 0, 0, 0) 62%)";

const still = (fill: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 120;
  canvas.height = 120;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = fill;
    paint.fillRect(0, 0, 120, 120);
  }

  return canvas.toDataURL("image/png");
};

const corner = (fill: string): string => `url("${still(fill)}")`;

const gridTile = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 40;
  canvas.height = 40;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgb(246, 246, 243)";
    paint.fillRect(0, 0, 40, 40);
    paint.fillStyle = "rgb(230, 230, 225)";
    paint.fillRect(0, 0, 40, 1);
    paint.fillRect(0, 0, 1, 40);
  }

  return `url("${canvas.toDataURL("image/png")}")`;
};

const slim = (fill: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 60;
  canvas.height = 120;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = fill;
    paint.fillRect(0, 0, 60, 120);
  }

  return `url("${canvas.toDataURL("image/png")}")`;
};

const halves = (left: string, right: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 880;
  canvas.height = 480;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = left;
    paint.fillRect(0, 0, 440, 480);
    paint.fillStyle = right;
    paint.fillRect(440, 0, 440, 480);
  }

  return canvas.toDataURL("image/png");
};

const DRAWING =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Crect width='4' height='4' fill='%23e6e6e6'/%3E%3C/svg%3E";

const glowSvg = (inside: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 720 720" preserveAspectRatio="none" fill="none">${inside}</svg>`
  )}`;

const SOFT_GLOW = glowSvg(
  '<g opacity="0.32" filter="url(#f)"><circle cx="360" cy="360" r="90" fill="#93e8ff"/></g><defs><filter id="f" x="0" y="0" width="720" height="720" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="134"/></filter></defs>'
);

const PULSING_GLOW = glowSvg(
  '<circle cx="360" cy="360" r="200" fill="#93e8ff" opacity="0.32"><animate attributeName="opacity" values="0.32;1;0.32" dur="2s" repeatCount="indefinite"/></circle>'
);

const SOLID_DOT = glowSvg('<circle cx="360" cy="360" r="300" fill="#fff"/>');

const portrait = (top: string, bottom: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 96;
  canvas.height = 96;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = bottom;
    paint.fillRect(0, 0, 96, 96);
    paint.fillStyle = top;
    paint.fillRect(24, 8, 48, 48);
  }

  return canvas.toDataURL("image/png");
};

const haze = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 200;
  canvas.height = 200;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    const glow = paint.createRadialGradient(100, 100, 0, 100, 100, 100);

    glow.addColorStop(0, "rgba(108, 71, 255, 0.6)");
    glow.addColorStop(1, "rgba(108, 71, 255, 0)");
    paint.fillStyle = glow;
    paint.fillRect(0, 0, 200, 200);
  }

  return canvas.toDataURL("image/png");
};

const teamCard = (picture: string, lines: string): string =>
  `<a class="vc-card" href="#"><img class="vc-avatar" alt="" src="${picture}"><img class="vc-blur" alt="" src="${picture}"><div class="vc-meta">${lines}</div></a>`;

const UNPLAYED = 'data-expect-webkit="contrast:review"';

const SEEN_FAILS = 'data-expect="contrast:certain"';

const FAILS = `${SEEN_FAILS} ${UNPLAYED}`;

const SVG_UNDRAWN = 'data-expect-firefox="contrast:review"';

const fade = (
  id: string,
  [y1, y2]: readonly [number, number],
  [solid, clear]: readonly [number, number]
): string =>
  `<svg class="lin-mask" viewBox="0 0 448 248" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0%" stop-color="#08090A"></stop><stop offset="${solid}%" stop-color="#08090A"></stop><stop offset="${clear}%" stop-color="#08090A" stop-opacity="0"></stop></linearGradient></defs><rect width="448" height="248" fill="url(#${id})"></rect></svg>`;

const ctaOf = (
  stops: readonly [string, string],
  label: string,
  want: string,
  ink = "oklch(100% 0 0)"
): string =>
  `<a class="rd-cta" href="#${label.toLowerCase().replaceAll(" ", "-")}" style="background-image: linear-gradient(in oklab 180deg, ${stops[0]} 0%, ${stops[1]} 100%)"><div ${want} style="color: ${ink}">${label}</div></a>`;

type Diff = { theme: string; ink: string; want: string; code: string };

const diffCard = ({ theme, ink, want, code }: Diff): string =>
  `<div class="rd-card ${theme}"><div class="rd-inset"></div><div class="rd-diff" style="width: 575px"></div><div class="rd-diff" style="width: 61px"></div><div class="rd-num" ${want} style="color: ${ink}">52</div><div class="rd-code"><pre><code><span class="line">${code}</span></code></pre></div></div>`;

type Card = { back: string; band?: string; ring: string; sunk: string };

const MENTHA_LIGHT: Card = {
  back: "rgb(249, 249, 249)",
  ring: "rgba(255, 255, 255, 0.8) 0 0 0 1px inset",
  sunk: "rgb(240, 240, 240)",
};

const MENTHA_DARK: Card = {
  back: "rgb(25, 25, 25)",
  ring: "rgba(255, 255, 255, 0.16) 0 0 0 1px inset",
  sunk: "rgb(17, 17, 17)",
};

const codeLines = (color: string, count: number): string =>
  Array.from(
    { length: count },
    (_, line) =>
      `<span style="color: ${color}">const row${line} = use(${line});</span>`
  ).join("\n");

const collapsed = (
  { back, band, ring, sunk }: Card,
  lines: string,
  verdict = ""
): string => `
  <style>
    .cb-card { position: relative; display: flex; flex-direction: column; overflow: hidden; contain: layout paint; border-radius: 6px; background: ${back}; }
    .cb-card::after { content: ""; pointer-events: none; position: absolute; inset: 0; border-radius: inherit; box-shadow: ${ring}; }
    .cb-card::before { content: ""; pointer-events: none; position: absolute; left: 0; right: 0; bottom: 0; height: 30px; background: ${band ?? "transparent"}; }
    .cb-view { min-height: 0; flex: 1; max-height: 288px; overflow-x: auto; overflow-y: hidden; }
    .cb-pre { position: relative; margin: 0; padding: 4px 12px 4px 44px; overflow-x: auto; overflow-y: hidden; font: 500 13px/28px monospace; white-space: pre; color: ${band === undefined ? "inherit" : "rgb(180, 180, 180)"}; }
  </style>
  <div style="display: flex; flex-direction: column; gap: 4px; width: 720px; padding: 4px; background: ${sunk}; font: 14px/20px sans-serif">
    <div class="cb-card"><div class="cb-view" id="cb-view" role="group"><pre class="cb-pre"${verdict === "" ? "" : ` data-expect="${verdict}"`}>${lines}</pre></div></div>
    <button type="button" aria-controls="cb-view" aria-expanded="false" style="all: unset; color: ${back === MENTHA_DARK.back ? "rgb(255, 255, 255)" : "rgb(17, 17, 17)"}">Show all lines</button>
  </div>
  <div style="position: relative; height: 900px; background: ${sunk}"><div style="position: absolute; inset: 0; background-image: radial-gradient(rgb(128, 128, 128) 1px, transparent 1px); background-size: 8px 8px"></div></div>`;

const bordered = (wash: string, rows: string): string => `
  <div style="width: 236px; padding: 1px; border-radius: 7px; background: rgb(255, 255, 255) linear-gradient(in oklab, rgb(204, 230, 255), rgb(235, 235, 235))">
    <div style="border-radius: 6px; ${wash}">
      <div style="position: relative; display: flex; flex-direction: column; justify-content: flex-end; height: 200px; padding: 8px; border-radius: 6px; background-image: linear-gradient(in oklab, rgb(235, 245, 255) 0%, rgba(0, 0, 0, 0) 50%); font: 500 14px/20px sans-serif">${rows}</div>
    </div>
  </div>`;

const pillOf = (id: string, color: string, fill = "fill"): string =>
  `<div class="pill ${fill}" style="color: ${color}"><span id="${id}">New</span></div>`;
const heroOf = (back: string, banner: string, pills: string): string => `
  <div style="position: relative; isolation: isolate; width: 800px; height: 120px; background: ${back}">
    <div style="position: absolute; inset: 0; z-index: 0"><canvas width="800" height="120" style="position: absolute; inset: 0; width: 800px; height: 120px"></canvas></div>
    <div style="position: relative; z-index: ${banner}; display: flex; gap: 16px; padding: 40px 200px">${pills}</div>
  </div>`;

const mixPill = (fill: string, color: string, mark = ""): string =>
  `<div class="mix ${fill}" style="color: ${color}"><b ${mark} style="position: relative">New</b></div>`;
const capPill = (inner: string, color = "rgb(160, 200, 255)"): string =>
  `<div class="cap" style="color: ${color}">${inner}</div>`;

const barePill = (mark: string, mode: string, ink: string, fill = ""): string =>
  `<div class="lone" style="color: ${ink}; --mode: ${mode}; ${fill}"><b ${mark} style="position: relative">New</b></div>`;

const sunkCard = (
  id: string,
  wrap: string,
  ink: string,
  card = "position: relative"
): string =>
  `<div style="width: 300px; padding: 16px; margin: 8px; ${wrap}">
    <div style="${card}; z-index: -1; padding: 8px; background: rgb(255, 255, 255)">
      <p id="${id}" style="margin: 0; color: ${ink}; font: 16px/24px sans-serif">Custom rules</p>
    </div>
  </div>`;

const VEIL = "background: rgba(0, 0, 0, 0.6)";

const TOOLS = ["Slack", "Notion", "Stripe", "Linear", "GitHub", "Figma"];

const DIM = ' data-expect="contrast:certain"';

const UNSURE = ' data-expect="contrast:review"';

const toolChips = (marks: Record<string, string> = {}, copies = 2): string =>
  Array.from({ length: copies }, (_, copy) =>
    ["Gmail", ...TOOLS]
      .map((tool) => {
        const mark = copy === 0 ? (marks[tool] ?? "") : ' aria-hidden="true"';

        return `<div${mark}>${tool}</div>`;
      })
      .join("")
  ).join("");

const sunkMenu = (id: string, place: string, ink: string): string =>
  `<header style="position: relative; z-index: 50; margin-bottom: 60px">
    <div style="position: relative; height: 64px; background: rgb(255, 255, 255)">
      <nav style="position: absolute; left: 0; right: 0; ${place}; z-index: -1; padding: 8px 16px; background: rgb(244, 244, 245)">
        <a id="${id}" href="#pricing" style="color: ${ink}; font: 16px/24px sans-serif">Pricing</a>
      </nav>
    </div>
  </header>`;

const sunkSeen = (engine: Engine): unknown[][] =>
  [...engine.issues.values()]
    .map(({ data, el, reason, tier }) => [
      el.id,
      tier,
      reason ?? data?.bg,
      data?.ratio,
    ])
    .toSorted((a, b) => String(a[0]).localeCompare(String(b[0])));

const CHIP_RING =
  "rgba(255, 255, 255, 0.145) 0 0 0 1px, rgba(0, 0, 0, 0.04) 0 4px 8px 0, rgb(0, 0, 0) 0 0 0 1px";
const chipOf = (id: string, style: string, text: string): string =>
  `<div style="display: flex; padding: 8px 12px; border-radius: 8px; width: fit-content; font: 13px/19.5px monospace; ${style}"><span id="${id}">${text}</span></div>`;
const stackOf = (chips: string): string =>
  `<div style="background: rgb(0, 0, 0); padding: 40px"><div style="display: flex; flex-direction: column; gap: 8px; width: 149px">${chips}</div></div>`;

const CORNER_MASK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath d='M8 0V1H3C1.9 1 1 1.9 1 3V8H0V0H8Z'/%3E%3C/svg%3E\")";

const codePanel = (
  under: string,
  ring: string,
  num: string,
  line: string
): string =>
  `<div class="sm-hero">
    <svg class="sm-grid" viewBox="0 0 560 320" fill="none"><path d="M0 40H560M0 140H560M0 240H560M100 0V320M300 0V320" stroke="rgb(242, 242, 240)" stroke-width="0.5"></path></svg>
    <span class="sm-dot"></span>
    ${under}
    <div class="sm-panel">
      <div class="sm-glass">
        <div class="sm-col">
          <div class="sm-head"></div>
          <div class="sm-port">
            <div class="sm-scroll">
              <div class="sm-nums">${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => `<div ${num}>${n}</div>`).join("")}</div>
              <div class="sm-code">${["import os", "import sys", "", "def main():", '    key = os.environ["API_KEY"]', "    run(key, language='en', operating_point='enhanced', max_delay=2.0)", "", "if __name__ == '__main__':", "    main()"].map((text) => `<div ${text === "" ? "" : line}>${text || "&nbsp;"}</div>`).join("")}</div>
            </div>
          </div>
        </div>
        <div class="sm-ring" style="${ring}"></div>
      </div>
    </div>
  </div>`;

const SM_STYLE = `<style>
  .sm-hero { position: relative; width: 560px; padding: 40px 0; background: rgb(255, 255, 255); }
  .sm-grid { position: absolute; left: 0; top: 0; width: 560px; height: 320px; }
  .sm-dot { position: absolute; left: 300px; top: 150px; width: 2px; height: 2px; border-radius: 50%; background: rgb(41, 163, 131); opacity: 0.75; box-shadow: rgba(41, 163, 131, 0.65) 0 0 5px 1.5px; animation: sm-drift 4s linear infinite; }
  .sm-slab { position: absolute; left: 60px; top: 120px; width: 200px; height: 60px; background: rgb(20, 20, 20); }
  @keyframes sm-drift { to { transform: translateY(100px); } }
  .sm-comet { position: absolute; left: 160px; top: 0; width: 40px; height: 24px; border-radius: 12px; background: rgb(20, 20, 20); animation: sm-fall 30s linear infinite; }
  @keyframes sm-fall { to { transform: translateY(300px); } }
  .sm-panel { position: relative; z-index: 3; margin: 0 40px; transform: translate(0px, 0px); }
  .sm-glass { position: relative; border-radius: 6px; background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(4px); box-shadow: rgba(0, 0, 0, 0.1) 0 1px 3px; }
  .sm-col { display: flex; flex-direction: column; border-radius: inherit; }
  .sm-head { height: 40px; }
  .sm-port { position: relative; height: 160px; overflow: hidden; border-radius: 0 0 6px 6px; }
  .sm-scroll { display: flex; height: 100%; overflow: auto; padding-top: 8px; box-sizing: border-box; font: 14.4px/24px monospace; }
  .sm-nums { flex-shrink: 0; width: 32px; padding: 0 12px 0 24px; text-align: right; color: rgba(0, 8, 48, 0.27); }
  .sm-code { white-space: pre; color: rgb(33, 32, 28); }
  .sm-ring { position: absolute; inset: -1px; border: 1px solid rgba(25, 21, 1, 0.29); border-radius: 7px; pointer-events: none; }
</style>`;

const NAMES = ["Ada", "Grace", "Alan", "Edsger", "Barbara"];

const edgeNames = (): string =>
  ["<div>", '<div aria-hidden="true">']
    .flatMap((tag) => NAMES.map((name) => `${tag}${name}</div>`))
    .join("");

const CASES: readonly { name: string; html: string }[] = [
  {
    html: `
      <style>
        .ck-band { position: relative; overflow: hidden; height: 160px; background: rgb(19, 19, 22); font: 15px/22px sans-serif; }
        .ck-glow { position: absolute; left: 0; top: -100px; width: 400px; height: 400px; }
        .ck-copy { position: relative; margin: 0; padding: 50px 24px 0; }
      </style>
      <div class="ck-band">
        <img class="ck-glow" alt="" src="${haze()}">
        <p class="ck-copy" ${UNPLAYED} style="color: rgb(230, 230, 240)">Plans for every stage</p>
      </div>
      <div class="ck-band">
        <img class="ck-glow" alt="" src="${haze()}">
        <p class="ck-copy" ${FAILS} style="color: rgb(90, 80, 140)">Plans for every stage</p>
      </div>
      <div class="ck-band" style="background: rgb(90, 90, 90)">
        <img class="ck-glow" alt="" src="${haze()}" style="mix-blend-mode: overlay">
        <p class="ck-copy" data-expect="contrast:review" style="color: rgb(255, 255, 255)">Plans for every stage</p>
      </div>`,
    name: "clerk.com text over a see-through glow image is replayed with the image's own alpha, and a glow that blends with overlay stays for review",
  },
  {
    html: `
      <style>
        .vc-root { position: relative; z-index: 1; display: flex; gap: 16px; padding: 16px; background: rgba(0, 0, 0, 0.1); backdrop-filter: blur(4px); font: 14px/20px sans-serif; }
        .vc-card { position: relative; display: block; width: 220px; padding: 8px; overflow: hidden; border-radius: 16px; background: rgba(0, 0, 0, 0.4); transform: translateX(0); text-decoration: none; }
        .vc-avatar { display: block; width: 204px; height: 220px; border-radius: 12px; filter: grayscale(1); object-fit: cover; }
        .vc-blur { position: absolute; z-index: -1; left: -8px; top: -8px; width: 236px; height: 244px; filter: blur(32px) grayscale(1) saturate(2); transform: scale(1.1); }
        .vc-meta { padding: 6px 8px; }
        .vc-meta p { margin: 0; }
      </style>
      <div style="background: rgb(10, 10, 10)">
        <div class="vc-root">
          ${teamCard(portrait("rgb(120, 110, 100)", "rgb(40, 44, 48)"), `<p ${UNPLAYED} data-expect-firefox="contrast:review" style="color: rgb(237, 237, 237)">Mery Kaftar</p><p ${FAILS} data-expect-firefox="contrast:review" style="color: rgb(70, 70, 70)">Designer</p>`)}
          ${teamCard(portrait("rgb(40, 44, 48)", "rgb(250, 250, 250)"), '<p data-expect="contrast:review" style="color: rgb(237, 237, 237)">Rauno Freiberg</p>')}
        </div>
      </div>`,
    name: "vercel.com/design team cards: the blurred, scaled copy of the avatar under the name is replayed from its own pixels inside the glass, and a light avatar whose glow reaches the name keeps it for review",
  },
  {
    html: `
      <style>
        .cc-hero { position: relative; overflow: clip; height: 220px; background: rgb(0, 16, 21); font: 16px/22px sans-serif; }
        .cc-glow { position: absolute; left: -120px; top: -260px; width: 720px; height: 720px; object-fit: contain; }
        .cc-copy { position: relative; margin: 0; padding: 60px 32px 0; }
        .cc-copy p { margin: 0 0 12px; }
      </style>
      <div class="cc-hero">
        <img class="cc-glow" alt="" src="${SOFT_GLOW}">
        <div class="cc-copy">
          <p ${UNPLAYED} ${SVG_UNDRAWN} style="color: rgb(160, 164, 180)">Rebuild the tools you use every day</p>
          <p ${FAILS} ${SVG_UNDRAWN} style="color: rgb(64, 68, 80)">47 stages</p>
        </div>
      </div>
      <div class="cc-hero">
        <img class="cc-glow" alt="" src="${PULSING_GLOW}">
        <div class="cc-copy">
          <p data-expect="contrast:review" style="color: rgb(133, 136, 153)">Learn about TCP servers</p>
        </div>
      </div>
      <div class="cc-hero">
        <img class="cc-glow" alt="" src="${SOLID_DOT}">
        <div class="cc-copy">
          <p ${FAILS} ${SVG_UNDRAWN} style="color: rgb(170, 170, 170)">Build your own Redis</p>
        </div>
      </div>`,
    name: "codecrafters.io copy over a glow drawn by an SVG image with a blur filter is replayed from the drawing itself, a glow that animates stays for review, and a solid shape under light text fails",
  },
  {
    html: `
      <style>
        .lf-wrap { position: relative; background: rgb(237, 237, 232); }
        .lf-grid { overflow-x: clip; }
        .lf-article { padding: 24px 32px; background: rgb(246, 246, 243) ${gridTile()} 0 0 / 40px 40px; font: 14px/20px sans-serif; }
        .lf-article::before { content: ""; position: absolute; inset: 0; background-image: radial-gradient(50vmax, rgba(246, 246, 243, 0.15), rgba(246, 246, 243, 0.85)); }
        .lf-prose { position: relative; }
      </style>
      <div class="lf-wrap">
        <div class="lf-grid">
          <article class="lf-article">
            <div class="lf-prose">
              <a href="#" style="color: rgb(64, 64, 57)">Models</a>
              <span ${SEEN_FAILS} style="color: rgb(170, 170, 165)">Updated last week</span>
            </div>
          </article>
        </div>
      </div>`,
    name: "langfuse.com docs text over a grid pattern under a ::before glow whose containing block lies outside an overflow-x clip is replayed without that clip",
  },
  {
    html: `
      <style>
        .ph-desk { position: relative; height: 400px; font: 15px/20px sans-serif; }
        .ph-paper { position: absolute; inset: 0; background: linear-gradient(rgb(253, 238, 205), rgb(255, 254, 244)); }
        .ph-window { position: relative; height: 380px; overflow: hidden; border-radius: 8px; background: rgb(211, 218, 198); }
        .ph-view { height: 100%; overflow: scroll; }
      </style>
      <div class="ph-desk">
        <div class="ph-paper"></div>
        <div class="ph-window">
          <div class="ph-view">
            <div style="height: 900px; padding-top: 30px">
              <p data-expect="contrast:certain" style="color: rgb(101, 103, 94)">Pineapple</p>
              <p style="color: rgb(64, 66, 58)">No pineapple</p>
            </div>
          </div>
        </div>
      </div>
      <div class="ph-desk">
        <div class="ph-paper"></div>
        <div class="ph-window">
          <div style="position: absolute; left: 0; top: 40px; width: 200px; height: 80px; background: rgb(20, 20, 20)"></div>
          <div class="ph-view" style="position: relative">
            <div style="height: 900px; padding-top: 30px">
              <p data-expect="contrast:review" style="color: rgb(48, 50, 44)">Over a dark blob</p>
            </div>
          </div>
        </div>
      </div>`,
    name: "posthog.com/careers text in a scroller of a window over a desktop wallpaper is judged on the window",
  },
  {
    html: `
      <style>
        .lf-callout { position: relative; width: 560px; margin-bottom: 12px; padding: 16px 24px; background: repeating-linear-gradient(315deg, rgb(246, 246, 243), rgb(246, 246, 243) 2px, rgb(236, 226, 205) 4px, rgb(246, 246, 243) 4px, rgb(246, 246, 243) 6px); font: 14px/20px sans-serif; }
        .lf-callout::before { content: ""; position: absolute; inset: -1px; z-index: 10; pointer-events: none; background: rgb(64, 64, 57); mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath d='M0 0H8V1H1V8H0Z'/%3E%3C/svg%3E") 0 0 / 8px 8px no-repeat, url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath d='M0 0H8V1H1V8H0Z'/%3E%3C/svg%3E") 100% 100% / 8px 8px no-repeat; }
        .lf-corner { position: absolute; left: 0; top: 0; font: 10px/12px sans-serif; }
      </style>
      <div class="lf-callout">
        <span style="color: rgb(61, 61, 56)">Retry failed requests on another connection</span>
        <span data-expect="contrast:certain" style="color: rgb(180, 180, 175)">Draft</span>
        <span data-expect="contrast:review" class="lf-corner" style="color: rgb(61, 61, 56)">Tip</span>
      </div>`,
    name: "langfuse.com callout corner marks drawn by a masked ::before stay out of the replay for text clear of the mask tiles, and text under a tile stays for review",
  },
  {
    html: `
      <style>
        .hf-grid { position: relative; display: grid; grid-template-columns: repeat(2, 260px); gap: 12px; padding: 40px; background: rgb(255, 255, 255); font: 16px/24px sans-serif; }
        .hf-glow { position: absolute; inset: 120px 0 0; height: 50%; transform: rotate(6deg); border-radius: 50%; background: linear-gradient(rgba(236, 72, 153, 0.1), rgb(255, 255, 255) 50%, rgba(59, 130, 246, 0.1)); filter: blur(40px); }
        .hf-card { position: relative; height: 180px; padding: 20px; border-radius: 26px; background: rgba(255, 255, 255, 0.8); }
        .hf-card p { margin: 0; color: rgb(106, 114, 130); }
      </style>
      <div class="hf-grid">
        <div class="hf-glow"></div>
        <div class="hf-card"><p ${UNPLAYED}>State-of-the-art AI models</p></div>
        <div class="hf-card" style="background: rgba(255, 255, 255, 0.1)"><p data-expect="contrast:review">Python client</p></div>
      </div>`,
    name: "huggingface.co card text over a blurred glow is judged with the glow's blur error damped by the card fill",
  },
  {
    html: `
      <style>
        .ctan-foot { padding: 12px 16px; background-color: rgb(136, 136, 136); background-image: -webkit-linear-gradient(top, rgb(221, 221, 221), rgb(136, 136, 136)); font: 13px/22px sans-serif; }
        .ctan-foot a { display: inline-block; padding: 0 16px; border-radius: 4px; background-color: rgb(204, 204, 204); background-image: -webkit-linear-gradient(top, rgb(255, 255, 255), rgb(204, 204, 204)); color: rgb(66, 66, 133); text-decoration: none; }
        .ctan-foot span { color: rgb(110, 110, 110); }
        .ctan-foot b { font-weight: 400; color: rgb(66, 66, 133); }
      </style>
      <div class="ctan-foot">
        <a ${UNPLAYED} href="#">Guest Book</a>
        <span ${FAILS}>Hosted by DANTE</span>
      </div>
      <div class="ctan-foot" style="background-image: -webkit-linear-gradient(top, rgb(136, 136, 136), rgb(30, 30, 30))">
        <b ${FAILS}>Mirrors</b>
      </div>`,
    name: "ctan.org buttons and footer on prefixed -webkit-linear-gradient backgrounds are replayed: links on the light end pass, gray text on the dark end fails",
  },
  {
    html: `
      <style>
        .pb-desk { position: relative; height: 400px; font: 15px/20px sans-serif; }
        .pb-paper { position: absolute; inset: 0; background: linear-gradient(rgb(253, 238, 205), rgb(255, 254, 244)); }
        .pb-window { position: relative; height: 380px; overflow: hidden; border-radius: 8px; background: rgb(211, 218, 198); }
        .pb-fade { position: relative; height: 100%; overflow: hidden; mask-image: linear-gradient(to bottom, transparent 0, #000 32px, #000 calc(100% - 32px), transparent); }
        .pb-view { height: 100%; overflow: scroll; }
      </style>
      <div class="pb-desk">
        <div class="pb-paper"></div>
        <div class="pb-window">
          <div class="pb-fade">
            <div class="pb-view">
              <div style="height: 900px; padding-top: 60px">
                <p data-expect="contrast:certain" style="color: rgb(101, 103, 94)">Dec 10, 2026</p>
                <p style="color: rgb(64, 66, 58)">Most teams assume headcount is the bottleneck</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="pb-desk">
        <div class="pb-paper"></div>
        <div class="pb-window">
          <div class="pb-fade">
            <div class="pb-view">
              <div style="height: 900px">
                <p data-expect="contrast:review" style="margin: 0; padding-top: 4px; color: rgb(64, 66, 58)">Under the fade for good</p>
              </div>
            </div>
          </div>
        </div>
      </div>`,
    name: "posthog.com/blog text in a scroller under a scroll fade of the window is judged without the fade where it can scroll clear of it",
  },
  {
    html: `
      <style>
        .rd-row { display: flex; flex-wrap: wrap; gap: 16px; padding: 16px; background: rgb(255, 255, 255); }
        .rd-cta { display: flex; align-items: center; justify-content: center; width: 156px; height: 49px; border-radius: 7px; background-color: rgb(252, 252, 252); box-shadow: rgba(255, 255, 255, 0.06) 0 0 1px 1px inset, rgba(0, 0, 0, 0.1) 0 1.5px 2px, oklch(61% 0.175 237.3) 0 0 0 1px; text-decoration: none; }
        .rd-cta > div { font: 500 17px/145% sans-serif; }
      </style>
      <div class="rd-row">
        ${ctaOf(["oklab(67.6% -0.076 -0.180)", "oklab(64.2% -0.086 -0.201)"], "View GitHub", FAILS)}
        ${ctaOf(["oklab(52% -0.06 -0.2)", "oklab(49% -0.07 -0.21)"], "Read docs", UNPLAYED)}
        ${ctaOf(["oklch(61% 0.34 260)", "oklch(61% 0.34 260)"], "Sign in", 'data-expect="contrast:review"')}
        ${ctaOf(["oklch(50% 0.32 185)", "oklch(50% 0.32 185)"], "Get started", 'data-expect="contrast:review"')}
        ${ctaOf(["oklab(50% -0.05 -0.22)", "oklab(47% -0.06 -0.23)"], "Pricing", UNPLAYED, "oklch(95% 0.12 100)")}
      </div>`,
    name: "react.doctor buttons on gradients between colors outside srgb fail only when both the clipped and the gamut-mapped reading fail, and a label in such a color passes when both pass",
  },
  {
    html: `
      <style>
        .rd-card { position: relative; width: 740px; height: 200px; margin-bottom: 16px; border: 1px solid color(display-p3 0.918 0.918 0.918); border-radius: 8px; background-color: color(display-p3 0.979 0.979 0.979); font: 13px/23.29px monospace; }
        .rd-inset { position: absolute; left: 134px; top: 20px; width: 575px; height: 150px; border: 1px solid color(display-p3 0.918 0.918 0.918); border-radius: 11px; background-color: color(display-p3 1 1 1 / 0.66); }
        .rd-diff { position: absolute; left: 134px; top: 65px; height: 31px; background-color: color(display-p3 0 1 0.357 / 0.05); }
        .rd-num { position: absolute; left: 151px; top: 69px; }
        .rd-code { position: absolute; left: 218px; top: 69px; }
        .rd-code pre { margin: 0; font: inherit; color: rgb(36, 41, 46); }
        .rd-card.dark { border-color: rgb(14, 16, 17); background-color: color(display-p3 0.028 0.031 0.035); }
        .rd-card.dark .rd-inset { border-color: rgb(14, 16, 17); background-color: rgba(12, 13, 14, 0.66); }
        .rd-card.dark pre { color: rgb(225, 228, 232); }
      </style>
      ${diffCard({ code: '<span>&lt;</span><span style="color: rgb(111, 66, 193)">className</span>', want: SEEN_FAILS, ink: "color(display-p3 0 0 0 / 0.4)", theme: "light" })}
      ${diffCard({ code: "<span>&lt;</span>", want: "", ink: "color(display-p3 0 0 0 / 0.75)", theme: "light" })}
      ${diffCard({ code: `<span>&lt;</span><span style="color: rgb(133, 232, 157)">section</span>`, want: "", ink: "rgba(255, 255, 255, 0.53)", theme: "dark" })}`,
    name: "react.doctor diff row: a highlight in a color outside srgb painted by an earlier sibling under the line number and the code is judged through the replay",
  },
  {
    html: `
      <style>
        html { background: oklch(50% 0.32 185); }
        .rd-link { display: inline-block; padding: 12px 16px; filter: brightness(1.05); font: 500 17px/145% sans-serif; color: rgb(255, 255, 255); text-decoration: none; }
      </style>
      <a class="rd-link" href="#ci" data-expect="contrast:review">Learn more about CI</a>`,
    name: "react.doctor hovered link straight on a page canvas in a color outside srgb is left for review when only the clipped reading fails",
  },
  {
    html: `${bordered(
      "background: rgb(255, 255, 255)",
      `<p data-expect="contrast:certain" style="margin: 0; color: rgb(180, 180, 180)">Custom Rules</p><p style="margin: 0; color: rgb(23, 23, 23)">Bot Protection</p>`
    )}${bordered(
      "background: rgb(255, 255, 255); opacity: 0.9",
      `<p ${UNPLAYED} style="margin: 0; color: rgb(23, 23, 23)">Custom Rules</p>`
    )}`,
    name: "vercel.com card with a gradient border: a wash that fades out over an opaque card hides the border gradient below",
  },
  {
    html: `
      <table style="border-collapse: collapse; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <colgroup><col><col style="background: rgb(238, 242, 255)"></colgroup>
        <tr>
          <th style="padding: 12px">Starter</th>
          <th style="padding: 12px"><div style="display: inline-block; padding: 2px 8px; border-radius: 9999px; background: rgb(17, 24, 39); color: rgb(255, 255, 255)">Most popular</div></th>
        </tr>
      </table>`,
    name: "pricing table badge on its own fill in a highlighted column",
  },
  {
    html: `
      <table style="border-spacing: 0; background: rgb(255, 255, 255); color: rgb(110, 110, 110); font: 14px/20px sans-serif">
        <colgroup><col span="2"><col style="background: rgb(40, 40, 40)"><col></colgroup>
        <thead><tr><th rowspan="2">Feature</th><th>Free</th><th data-expect="contrast:certain">Pro</th><th>Team</th></tr>
        <tr><td>0</td><td data-expect="contrast:certain">10</td><td>20</td></tr></thead>
        <tbody>
          <tr><th>Seats</th><td>1</td><td style="color: rgb(230, 230, 230)">5</td><td>9</td></tr>
          <tr><th>Logs</th><td>1</td><td style="background: rgb(255, 255, 255)">5</td><td>9</td></tr>
          <tr><th>Notes</th><td colspan="2">Across both plans</td><td>9</td></tr>
          <tr><th>Backups</th><td>1</td><td colspan="2" data-expect="contrast:certain">On both plans</td></tr>
          <tr style="background: rgba(0, 0, 0, 0.04)"><th>Support</th><td>Mail</td><td data-expect="contrast:review">Chat</td><td>Phone</td></tr>
        </tbody>
      </table>`,
    name: "prisma.io pricing table with one painted column",
  },
  {
    html: `
      <table style="border-spacing: 0; background: rgb(255, 255, 255); color: rgb(60, 60, 60); font: 14px/20px sans-serif">
        <colgroup><col style="width: 200px"><col style="width: 240px; background: rgb(30, 30, 40)"></colgroup>
        ${["rgb(240, 240, 240)", "rgb(80, 80, 80)"]
          .map(
            (color, at) =>
              `<tr><th>Seats</th><td style="position: relative; padding: 16px; color: ${color}"><span aria-hidden="true" style="position: absolute; inset: 0; background: radial-gradient(circle at 100% 0, rgba(128, 128, 128, 0.9) 0, rgba(128, 128, 128, 0) 30px)"></span><span ${at === 0 ? UNPLAYED : 'data-expect="contrast:certain"'} style="position: relative">Unlimited</span></td></tr>`
          )
          .join("")}
      </table>`,
    name: "a glow in the corner of a cell in a painted column",
  },
  {
    html: `
      <style>
        .hc { border-spacing: 0; margin-bottom: 8px; background: rgb(255, 255, 255); color: rgb(55, 65, 81); font: 14px/20px sans-serif; }
        .hc .gone { display: none; }
        .hc .lit { color: rgb(255, 255, 255); }
        .hc .blue { background: rgb(29, 78, 216); }
      </style>
      <table class="hc"><colgroup><col><col><col class="blue"></colgroup><tr><td>Seats</td><td class="gone">10</td><td>Alpha</td></tr></table>
      <table class="hc"><colgroup><col><col><col class="blue"></colgroup><tr><td>Seats</td><td class="gone">10</td><td class="lit" data-expect="contrast:certain">Alpha</td></tr></table>
      <table class="hc"><colgroup><col><col class="blue"></colgroup><tr><td class="gone">Seats</td><td>Alpha</td><td class="lit">Beta</td></tr></table>
      <table class="hc"><colgroup><col><col class="gone"><col class="blue"></colgroup><tr><td>Seats</td><td class="gone">10</td><td class="lit">Alpha</td></tr></table>
      <table class="hc"><colgroup><col><col class="blue"></colgroup><tbody style="display: block; overflow: auto; height: 40px"><tr><td>Seats</td><td data-expect="contrast:review">Alpha</td></tr></tbody></table>
      <table class="hc"><colgroup><col><col class="blue"></colgroup><tr><td>Seats</td><td class="lit" data-expect="contrast:review" style="display: flex">Alpha</td></tr></table>`,
    name: "pricing table that hides a cell at small widths, with a painted column",
  },
  {
    html: `
      <style>body { background: linear-gradient(rgb(255, 255, 255) 0%, rgb(249, 250, 251) 20%); }</style>
      <div style="mix-blend-mode: multiply; padding: 16px; font: 14px/20px sans-serif">
        <p ${UNPLAYED} style="margin: 0; color: rgb(55, 65, 81)">Trusted by growing teams</p>
        <p ${FAILS} style="margin: 0; color: rgb(170, 175, 185)">Learn more</p>
      </div>`,
    name: "gocardless.com page in one multiply layer over a body with an opaque gradient",
  },
  {
    html: `
      <style>
        @keyframes ef-run { to { transform: translateX(-50%); } }
        .ef-port { position: relative; overflow: hidden; width: 600px; margin-bottom: 12px; background: rgb(255, 255, 255); color: rgb(58, 59, 60); font: 14px/20px sans-serif; }
        .ef-row { display: flex; width: max-content; animation: ef-run 4000s linear infinite; }
        .ef-row div { flex: none; width: 130px; padding: 16px 0; }
        .ef-port > i { position: absolute; z-index: 1; inset: 0 auto 0 0; width: 100px; background: linear-gradient(90deg, rgb(255, 255, 255), rgba(255, 255, 255, 0)); }
        .ef-port > i + i { inset: 0 0 0 auto; background: linear-gradient(270deg, rgb(255, 255, 255), rgba(255, 255, 255, 0)); }
        .ef-pseudo::before, .ef-pseudo::after { content: ""; position: absolute; z-index: 1; inset: 0 auto 0 0; width: 100px; background: linear-gradient(90deg, rgb(255, 255, 255), rgba(255, 255, 255, 0)); }
        .ef-pseudo::after { inset: 0 0 0 auto; background: linear-gradient(270deg, rgb(255, 255, 255), rgba(255, 255, 255, 0)); }
      </style>
      <div class="ef-port"><i></i><i></i><div class="ef-row">${edgeNames()}</div></div>
      <div class="ef-port ef-pseudo"><div class="ef-row">${edgeNames()}</div></div>
      <div class="ef-port"><i style="width: 340px"></i><i style="width: 340px"></i><div class="ef-row"><div data-expect="contrast:review">Ada</div><div>Grace</div><div aria-hidden="true">Ada</div><div aria-hidden="true">Grace</div></div></div>`,
    name: "prisma.io testimonials that a loop carries under fades at both edges",
  },
  {
    html: `
      <style>
        @keyframes hp-ring { from { stroke-dashoffset: 1px; } to { stroke-dashoffset: 0px; } }
        .hp-ring { animation: hp-ring 6838ms cubic-bezier(0.37, 0, 0.63, 1) both; }
        .hp-ring.held { animation-play-state: paused; }
      </style>
      <ol style="margin: 0; padding: 40px; list-style: none; background: rgb(255, 255, 255); font: 22px/26px sans-serif">
        <li style="position: relative; width: 614px">
          <button type="button" style="all: unset; position: relative; display: block; width: 100%; overflow: hidden; padding: 20px 24px; box-sizing: border-box; border-radius: 22px; background: rgb(255, 255, 255)">
            <span style="display: block; color: rgb(36, 36, 36)">Stop chasing a time over email</span>
            <span data-expect="contrast:certain" style="display: block; color: rgb(170, 170, 170); font-size: 16px; line-height: 22px">Four people, three time zones</span>
          </button>
          <span aria-hidden="true" style="pointer-events: none; position: absolute; inset: 0; z-index: 1">
            <svg aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible">
              <defs><clipPath id="hp-0"><rect height="103" width="311" x="307" y="-4"></rect></clipPath><clipPath id="hp-1"><rect height="103" width="311" x="-4" y="-4"></rect></clipPath></defs>
              <path class="hp-ring" clip-path="url(#hp-0)" d="M307 2H592A20 20 0 0 1 612 22V73A20 20 0 0 1 592 93H307" fill="none" pathLength="1" stroke="rgb(214, 214, 216)" stroke-dasharray="1 2" stroke-linecap="round" stroke-width="4"></path>
              <path class="hp-ring held" clip-path="url(#hp-1)" d="M307 2H22A20 20 0 0 0 2 22V73A20 20 0 0 0 22 93H307" fill="none" pathLength="1" stroke="rgb(214, 214, 216)" stroke-dasharray="1 2" stroke-linecap="round" stroke-width="4"></path>
            </svg>
          </span>
        </li>
      </ol>`,
    name: "cal.com story rows under a progress ring whose dashes run along the card edge",
  },
  {
    html: `
      <style>
        @keyframes hp-blink { 50% { visibility: hidden; } }
        .hp-blink { animation: hp-blink 1s steps(1) infinite; }
      </style>
      <ol style="margin: 0; padding: 40px; list-style: none; background: rgb(255, 255, 255); font: 22px/26px sans-serif">
        <li style="position: relative; width: 614px">
          <button type="button" style="all: unset; position: relative; display: block; width: 100%; overflow: hidden; padding: 20px 24px; box-sizing: border-box; border-radius: 22px; background: rgb(255, 255, 255)">
            <span data-expect="contrast:review" style="display: block; color: rgb(36, 36, 36)">Stop chasing a time over email</span>
            <span data-expect="contrast:certain" style="display: block; color: rgb(170, 170, 170); font-size: 16px; line-height: 22px">Four people, three time zones</span>
          </button>
          <span aria-hidden="true" style="pointer-events: none; position: absolute; inset: 0; z-index: 1">
            <svg aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible">
              <path class="hp-blink" d="M307 2H592A20 20 0 0 1 612 22V73A20 20 0 0 1 592 93H307" fill="none" stroke="rgb(214, 214, 216)" stroke-linecap="round" stroke-width="4"></path>
            </svg>
          </span>
        </li>
      </ol>`,
    name: "cal.com story rows under a ring that blinks through visibility, whose half reaches only the longer row",
  },
  {
    html: `
      <div style="background: rgb(26, 188, 156); padding: 8px; font: 35px Arial, sans-serif">
        <a href="#donate" data-expect="contrast:review" style="color: rgb(255, 255, 255); text-decoration: none; text-shadow: rgb(19, 140, 116) 0 0 4px">Donate</a>
      </div>
      <div style="background: rgb(26, 188, 156); padding: 8px; font: 35px Arial, sans-serif">
        <a href="#shop" style="color: rgb(255, 255, 255); text-decoration: none; text-shadow: rgb(0, 0, 0) 0 0 1px, rgb(0, 0, 0) 0 0 1px">Shop</a>
      </div>
      <div style="background: rgb(115, 115, 115); font: 16px sans-serif">
        <p style="margin: 0; color: rgb(0, 0, 0); text-shadow: white 0 0 3px">haloed</p>
        <p data-expect="contrast:review" style="margin: 0; color: rgb(0, 0, 0); font-weight: 300; text-shadow: white 0 0 3px">haloed</p>
      </div>`,
    name: "fsf.org Donate with a 4 px halo that reaches well under half its color beside the glyphs, and a halo around a light weight whose stems are too thin to estimate",
  },
  {
    html: `
      <div style="width: 300px; padding: 8px; background-color: rgb(255, 255, 255); background-image: linear-gradient(rgb(255, 255, 255) 5%, rgb(246, 246, 246) 100%); font: 12px sans-serif">
        <a href="#top" data-expect="contrast:certain" style="color: rgb(0, 153, 215); text-shadow: rgb(255, 255, 255) 0 1px 0">back to top</a>
      </div>
      <div style="width: 300px; padding: 8px; background-color: rgb(255, 255, 255); background-image: linear-gradient(rgb(255, 255, 255) 5%, rgb(246, 246, 246) 100%); font: 12px sans-serif">
        <a href="#top" data-expect="contrast:review" style="color: rgb(0, 153, 215); text-shadow: rgb(0, 0, 0) 0 1px 0">back to top</a>
      </div>
      <div style="width: 300px; padding: 8px; background-color: rgb(255, 255, 255); background-image: linear-gradient(rgb(255, 255, 255) 5%, rgb(246, 246, 246) 100%); font: 12px sans-serif">
        <a href="#top" data-expect="contrast:review" style="color: rgb(0, 153, 215); text-shadow: rgba(0, 0, 0, 0.8) 0 1px 3px, rgba(0, 0, 0, 0.8) 0 1px 3px">back to top</a>
      </div>`,
    name: "docs.lob.com back to top link fails over every tone of its gradient even with its white shadow at full strength, while a crisp dark outline could carry it, and so could two soft shadows that stack darker than either alone",
  },
  {
    html: `
      <style>
        .mask { overflow: hidden; height: 22.7px; font: 17.6px/21.12px sans-serif }
        .mask span { display: block; height: 22.7px }
      </style>
      <div style="padding: 12px; background: rgb(201, 182, 255)">
        <div class="mask"><span style="color: rgb(49, 49, 49); text-shadow: rgb(49, 49, 49) 0 26.4px 0">SEE OPEN ROLES</span></div>
      </div>
      <div style="padding: 12px; background: rgb(51, 153, 255)">
        <div class="mask"><span data-expect="contrast:certain" style="color: rgb(255, 255, 255); text-shadow: rgb(0, 0, 0) 0 26.4px 0">SEE OPEN ROLES</span></div>
      </div>
      <div style="padding: 12px; background: rgb(201, 182, 255)">
        <div class="mask" style="overflow: visible"><span data-expect="contrast:review" style="color: rgb(49, 49, 49); text-shadow: rgb(49, 49, 49) 0 26.4px 0">SEE OPEN ROLES</span></div>
      </div>
      <div style="padding: 12px; background: rgb(201, 182, 255)">
        <div class="mask"><span data-expect="contrast:review" style="color: rgb(49, 49, 49); text-shadow: rgb(49, 49, 49) 0 26.4px 0">SEE OPEN ROLES</span><span>ROLL</span></div>
      </div>`,
    name: "mdhub.ai rolling button label whose text shadow copy sits a line below inside a box that clips it, unlike a box that shows it or can scroll it into view",
  },
  {
    html: `
      <div style="padding: 12px; background: rgb(0, 0, 0); font: 500 13px/20px sans-serif">
        <span style="color: rgb(255, 255, 255); -webkit-text-stroke: 1.3px rgb(0, 0, 0); paint-order: stroke">Five launches in five days</span>
      </div>
      <div style="padding: 12px; background: rgb(0, 0, 0); font: 500 13px/20px sans-serif">
        <span data-expect="contrast:certain" style="color: rgb(80, 80, 80); -webkit-text-stroke: 1.3px rgb(0, 0, 0); paint-order: stroke">Five launches in five days</span>
      </div>
      <div style="padding: 12px; background: rgb(0, 0, 0); font: 500 13px/20px sans-serif">
        <span data-expect="contrast:review" style="color: rgb(80, 80, 80); -webkit-text-stroke: 1.3px rgb(255, 255, 255); paint-order: stroke">Five launches in five days</span>
      </div>
      <div style="padding: 12px; background: rgb(0, 0, 0); font: 500 13px/20px sans-serif">
        <span data-expect="contrast:review" style="color: rgb(255, 255, 255); -webkit-text-stroke: 1.3px rgb(0, 0, 0)">Five launches in five days</span>
      </div>`,
    name: "attio.com banner text with a stroke painted under its fill, judged like a crisp halo, while a stroke drawn over the fill stays open",
  },
  {
    html: `
      <div style="padding: 12px; background: rgb(167, 241, 117); font: 500 16px/24px sans-serif">
        <span style="color: rgb(14, 19, 24); text-shadow: rgba(57, 70, 96, 0.14) 0 0 1px, rgba(43, 53, 74, 0.3) 0 2px 12px">Free for individuals</span>
      </div>
      <div style="padding: 12px; background: rgb(120, 120, 120); font: 500 16px/24px sans-serif">
        <span data-expect="contrast:review" style="color: rgb(255, 255, 255); text-shadow: rgba(0, 0, 0, 0.8) 0 0 1px, rgba(255, 255, 255, 0.3) 0 2px 12px">Free for individuals</span>
      </div>`,
    name: "affinity.serif.com button label with two shadow colors that pass in every mix, unlike a dark and a light shadow that pull the backdrop both ways",
  },
  {
    html: `
      <section style="padding: 12px; background: rgb(16, 16, 16); font: 18px/25px sans-serif">
        <div style="position: relative; z-index: 50">
          <p style="margin: 0; width: fit-content; color: rgb(181, 189, 201); mix-blend-mode: screen; -webkit-text-stroke: 1.8px rgb(0, 0, 0); paint-order: stroke">Agents + automations</p>
        </div>
      </section>
      <section style="padding: 12px; background: rgb(255, 255, 255); font: 18px/25px sans-serif">
        <p data-expect="contrast:certain" style="margin: 0; color: rgb(200, 200, 200); mix-blend-mode: screen">Agents + automations</p>
      </section>
      <section style="padding: 12px; background: rgb(40, 40, 40); font: 18px/25px sans-serif">
        <p data-expect="contrast:review" style="margin: 0; color: rgb(255, 255, 255); mix-blend-mode: multiply">Agents + automations</p>
      </section>`,
    name: "attio.com links blended with screen over a flat dark section, judged both blended and isolated, so only a verdict both agree on stands",
  },
  {
    html: `
      <div style="width: 300px; padding: 20px; background-image: linear-gradient(rgb(0, 0, 0), rgb(40, 40, 40))">
        <div style="opacity: 0.45"><p data-expect="contrast:review" style="margin: 0; color: rgb(255, 255, 255); font: 16px/24px sans-serif">Custom rules</p></div>
      </div>
      <div style="width: 300px; padding: 20px; background-image: linear-gradient(rgb(0, 0, 0), rgb(40, 40, 40))">
        <div style="opacity: 0.9"><p style="margin: 0; color: rgb(255, 255, 255); font: 16px/24px sans-serif">Custom rules</p></div>
      </div>`,
    name: "text faded by a wrapper with opacity over a gradient is not cleared by the gradient's tones at full strength, and a light fade that still passes is",
  },
  {
    html: `
      <div style="background: rgb(250, 249, 248); font: 12px sans-serif; text-align: center">
        <article style="position: relative; padding-top: 120px">
          <div style="pointer-events: none; position: absolute; left: 50%; top: 0; height: 320px; width: 672px; transform: translateX(-50%); border-radius: 9999px; background: ${GLOW}; filter: blur(64px)"></div>
          <div style="position: relative; height: 330px"></div>
          <div data-expect="contrast:review" style="position: relative; margin-top: 24px; color: rgb(113, 113, 122)">Apr 16, 2026</div>
          <div style="position: relative; margin-top: 260px; color: rgb(113, 113, 122)">Back to blog</div>
        </article>
      </div>`,
    name: "cosine.sh date below a blurred glow whose box ends above it",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); font: 12px sans-serif">
        <div style="position: relative; overflow: hidden; height: 200px">
          <div style="position: absolute; inset: 0; background: rgb(147, 197, 253); filter: blur(64px)"></div>
        </div>
        <p data-expect="contrast:certain" style="position: relative; margin: 10px 0 0; color: rgb(119, 119, 119)">Clipped glow above</p>
      </div>`,
    name: "a blurred glow clipped by its parent never reaches text below the parent",
  },
  {
    html: `
      <div style="position: relative; isolation: isolate; background: rgb(255, 255, 255); padding: 40px; font: 12px sans-serif">
        <div style="position: absolute; z-index: -1; left: 0; top: 0; width: 400px; height: 120px; background: ${GLOW}; filter: blur(64px)"></div>
        <div style="margin-top: 140px; padding: 16px; background: rgb(255, 255, 255)">
          <p data-expect="contrast:certain" style="margin: 0; color: rgb(119, 119, 119)">Card under the glow layer</p>
        </div>
      </div>`,
    name: "a blurred glow behind an opaque card leaves the card text measured",
  },
  {
    html: `
      <style>
        .uscb-bg { position: relative; padding: 20px 48px; background: rgb(255, 255, 255); font: 16px sans-serif }
        .uscb-bg::before { content: ""; position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 1; background-color: rgb(231, 234, 237); background-image: url(""); }
        .uscb-fg { position: relative; z-index: 2 }
      </style>
      <div class="uscb-bg">
        <div class="uscb-fg">
          <h2 style="margin: 0; color: rgb(19, 19, 19); font-size: 30px">Need help with a survey?</h2>
          <p style="margin: 0; color: rgb(51, 51, 51)">Find answers to your questions about surveys.</p>
          <a href="#help" data-expect="contrast:certain" style="color: rgb(43, 116, 183)">Get Survey Help</a>
        </div>
      </div>
      <div style="padding: 20px; background: rgb(231, 234, 237) url(''); font: 16px sans-serif">
        <a href="#data" data-expect="contrast:certain" style="color: rgb(43, 116, 183)">Explore data</a>
      </div>`,
    name: "census.gov text over a pseudo-element whose background image is an empty url",
  },
  {
    html: `
      <div style="background: rgb(255, 255, 255); font: 20px sans-serif">
        <div class="hr-acc_item" role="button" tabindex="0" aria-expanded="false">
          <p class="hr-acc_h-inactive" data-expect="contrast:certain" style="margin: 0; color: rgb(138, 136, 133); cursor: pointer">Meetings protection</p>
          <div class="hr-acc_panel" style="height: 0; overflow: hidden"><p class="hr-acc_blurb-text">Detect synthetic voices and faces in real time.</p></div>
        </div>
        <div class="hr-acc_item" role="button" tabindex="0" aria-expanded="false" aria-disabled="true">
          <p class="hr-acc_h-inactive" style="margin: 0; color: rgb(138, 136, 133)">KYC + account onboarding</p>
        </div>
        <ul style="margin: 0; padding: 0; list-style: none">
          <li class="page-inactive" data-expect="contrast:review" style="color: rgb(138, 136, 133)">Next</li>
        </ul>
      </div>`,
    name: "resemble.ai collapsed accordion header with an inactive class inside an operable button",
  },
  {
    html: `
      <div role="tablist" style="display: flex; gap: 16px; background: rgb(255, 255, 255); font: 14px sans-serif">
        <div class="q-tab q-tab--active" role="tab" tabindex="0" aria-selected="true" style="color: rgb(25, 25, 25); cursor: pointer">Mails</div>
        <div class="q-tab q-tab--inactive" role="tab" tabindex="-1" aria-selected="false" data-expect="contrast:certain" style="color: rgb(138, 136, 133); cursor: pointer">Alarms</div>
        <div class="q-tab q-tab--inactive" role="tab" tabindex="-1" aria-selected="false" data-expect="contrast:review" style="color: rgb(138, 136, 133)">Movies</div>
        <div class="q-tab q-tab--inactive" role="tab" tabindex="-1" aria-selected="false" aria-disabled="true" style="color: rgb(138, 136, 133); cursor: pointer">Archive</div>
      </div>`,
    name: "quasar.dev unselected tab with an inactive class and a roving tabindex",
  },
  {
    html: `
      <div style="display: flex; background: rgb(255, 255, 255); font: 14px sans-serif">
        ${["1", "2", "3", "4"]
          .map(
            (digit, index) =>
              `<div data-expect="contrast:certain" style="box-sizing: border-box; width: 32px; height: 32px; border: solid rgb(229, 229, 229); border-width: 1px 1px 1px ${index === 0 ? 1 : 0}px; color: rgb(138, 136, 133); transition: all 0.15s">${digit}</div>`
          )
          .join("")}
      </div>`,
    name: "shadcn.com one-time code digits, each in its own bordered slot",
  },
  {
    html: `
      <div style="position: relative; overflow-x: clip; min-height: 600px; background: rgb(255, 255, 255)">
        <div style="pointer-events: none; position: absolute; inset: 0"><canvas style="position: fixed; inset: 0; width: 100%; height: 100%"></canvas></div>
        <div style="position: relative; background: rgb(255, 255, 255); padding: 40px 24px; font: 16px sans-serif">
        <section style="display: flex; flex-direction: column; gap: 16px">
          <p style="margin: 0; color: rgb(24, 24, 27); font: 700 11px monospace">Latest Blocks</p>
          <div style="border-bottom: 1px solid rgb(228, 228, 231); background: oklab(0.999994 0.0000455677 0.0000200868 / 0.8); backdrop-filter: blur(8px)">
            <div style="display: grid; grid-template-columns: 120px 48px 1fr; gap: 16px; padding: 8px 24px; color: rgb(159, 159, 169); font: 10px monospace; text-transform: uppercase">
              <span data-expect="contrast:certain">Height</span><span data-expect="contrast:certain">Txs</span><span data-expect="contrast:certain">Gas</span>
            </div>
            <div style="padding: 10px 24px; color: rgb(24, 24, 27); font: 12.5px monospace">102,575,953</div>
          </div>
          <div style="background: oklab(0.999994 0.0000455677 0.0000200868 / 0.8); backdrop-filter: blur(8px)">
            <div style="padding: 8px 24px; color: rgb(113, 113, 122); font: 16px sans-serif">Block time</div>
          </div>
        </section>
        </div>
      </div>`,
    name: "docs.avax.network header row on an 80% white fill under a backdrop blur, failing on any backdrop",
  },
  {
    html: `
      <div style="position: relative; min-height: 400px; font: 16px sans-serif">
        <canvas style="position: absolute; inset: 0; width: 100%; height: 100%"></canvas>
        <div style="position: relative; margin: 40px; background: rgba(255, 255, 255, 0.3); backdrop-filter: blur(8px)">
          <div data-expect="contrast:review" style="padding: 8px 24px; color: rgb(221, 221, 221)">Pending</div>
          <div data-expect="contrast:certain" style="padding: 8px 24px; color: rgb(180, 180, 180)">Height</div>
        </div>
      </div>`,
    name: "a translucent blurred bar over a canvas keeps text that clears a dark backdrop in review",
  },
  {
    html: `
      <style>
        .mw-body a.external { color: rgb(51, 102, 187); background-image: linear-gradient(transparent, transparent), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12'%3E%3Cpath fill='%23fff' stroke='%2336c' d='M1.5 4.518h5.982V10.5H1.5z'/%3E%3Cpath fill='%2336c' d='M5.765 1H11v5.39L9.427 7.937l-1.31-1.31L5.393 9.35l-2.69-2.688 2.81-2.808L4.2 2.544z'/%3E%3C/svg%3E"); background-position: center right; background-repeat: no-repeat; padding-right: 13px; }
      </style>
      <div class="mw-body" style="background: rgb(255, 255, 255); font: 14px sans-serif">
        <ul><li><a class="external text" href="#pr808">TDE/tdebase#808</a></li></ul>
      </div>`,
    name: "wiki.trinitydesktop.org external link icon that sits in the link's right padding",
  },
  {
    html: `
      <div class="navbar_component" style="position: fixed; top: 0; left: 0; right: 0; z-index: 1000; font: 14px sans-serif">
        <div class="navbar_announcement-banner">
          <section style="background: rgb(223, 31, 94)">
            <a class="ann-banner_component" href="#boomi" style="display: block; padding: 8px 16px; background: rgb(255, 36, 182); text-decoration: none">
              <div class="ann-banner_text" data-expect="contrast:certain" style="color: rgb(255, 255, 255)">Elementary is joining Boomi</div>
            </a>
          </section>
        </div>
        <div style="height: 64px; background: rgb(255, 255, 255)"></div>
      </div>
      <div class="iubenda-cs-banner" style="position: fixed; inset: 0; z-index: 99999998; pointer-events: none; display: flex; align-items: flex-end">
        <div class="iubenda-cs-container" style="position: relative; width: 280px; margin: 16px; pointer-events: auto">
          <div style="padding: 16px; border-radius: 8px; background: rgb(255, 255, 255); box-shadow: rgba(0, 0, 0, 0.1) 0 4px 16px; color: rgb(51, 51, 51); font: 14px sans-serif">We use cookies to improve your experience.</div>
        </div>
      </div>
      <div style="height: 3000px; background: rgb(249, 247, 247)"></div>`,
    name: "elementary-data.com fixed announcement bar beside a fixed bottom-left cookie card that can never reach it",
  },
  {
    html: `
      <div style="position: fixed; top: 0; left: 0; right: 0; z-index: 1000; font: 14px sans-serif">
        <a href="#boomi" style="display: block; padding: 8px 16px; background: rgb(255, 36, 182); text-decoration: none">
          <div data-expect="contrast:review" style="color: rgb(255, 255, 255)">Elementary is joining Boomi</div>
        </a>
      </div>
      <div class="iubenda-cs-banner iubenda-cs-top" style="position: fixed; inset: 0; z-index: 99999998; pointer-events: none">
        <div style="position: relative; width: 280px; margin: 4px 16px; pointer-events: auto">
          <div style="padding: 16px; border-radius: 8px; background: rgba(255, 255, 255, 0.9); color: rgb(51, 51, 51); font: 14px sans-serif">We use cookies to improve your experience.</div>
        </div>
      </div>
      <div style="height: 3000px; background: rgb(249, 247, 247)"></div>`,
    name: "a fixed top cookie card over a fixed announcement bar stays cover",
  },
  {
    html: `
      <div style="padding: 40px 16px; background: rgb(0, 5, 20); color: rgb(255, 255, 255); font: 700 32px sans-serif">
        <div style="position: relative">
          <h2 style="margin: 0; width: 360px">Real breaches. Real companies.</h2>
          <div class="home-breaches__ellipse" style="position: absolute; z-index: -1; left: 240px; top: 30px; width: 300px; height: 300px; border-radius: 50%; background-image: linear-gradient(rgba(173, 0, 0, 0.25) 20.28%, rgba(0, 26, 109, 0.25)); filter: blur(50px)"></div>
        </div>
        <div style="position: relative; margin-top: 200px">
          <div style="position: absolute; left: 100px; top: 0">
            <div class="home-product-tag__bg-ellipse" style="display: inline-block; width: 65px; height: 36px; background: rgb(41, 90, 190); filter: blur(39px)"></div><div class="home-product-tag__bg-ellipse is--teal" style="display: inline-block; width: 65px; height: 36px; background: rgb(0, 190, 170); filter: blur(39px)"></div>
          </div>
          <h2 style="position: relative; margin: 0; padding-top: 60px">The Credential Security Platform</h2>
        </div>
      </div>`,
    name: "gitguardian.com headings beside blurred glows whose colors stay known",
  },
  {
    html: `
      <div style="display: grid; row-gap: 40px; width: 320px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <div style="position: relative; display: flex; flex-direction: column">
          <p data-expect="contrast:certain" style="margin: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; color: rgb(153, 153, 153)">Together with a research lab we tested how coding agents read documentation, which pages they open first, where they give up, and what they need to finish a task without help from a person. We then rewrote the pages that failed most often and measured again, page by page, until every agent finished.</p>
        </div>
        <div style="position: relative; display: flex; flex-direction: column">
          <div style="position: relative; height: 180px; overflow: hidden">
            <img alt="" src="${still("rgb(20, 20, 20)")}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">
          </div>
        </div>
      </div>`,
    name: "mintlify.com blog excerpt whose clamped lines run under the next card's image",
  },
  {
    html: `
      <div style="display: grid; row-gap: 40px; width: 320px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <div style="position: relative; display: flex; flex-direction: column">
          <p data-expect="contrast:certain" style="margin: 0; overflow: clip; height: 40px; color: rgb(153, 153, 153)">Together with a research lab we tested how coding agents read documentation, which pages they open first, where they give up, and what they need to finish a task without help from a person. We then rewrote the pages that failed most often and measured again, page by page, until every agent finished.</p>
        </div>
        <div style="position: relative; display: flex; flex-direction: column">
          <div style="position: relative; height: 180px; overflow: hidden">
            <img alt="" src="${still("rgb(20, 20, 20)")}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">
          </div>
        </div>
      </div>`,
    name: "an excerpt cut by overflow clip whose hidden lines run under the next card's image",
  },
  {
    html: `
      <div style="position: relative; width: 320px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <p data-expect="contrast:review" style="margin: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; color: rgb(153, 153, 153)">Together with a research lab we tested how coding agents read documentation, which pages they open first, where they give up, and what they need to finish a task without help from a person. We then rewrote the pages that failed most often and measured again, page by page, until every agent finished.</p>
        <img alt="" src="${still("rgb(20, 20, 20)")}" style="position: absolute; left: 0; top: 24px; width: 120px; height: 30px">
      </div>`,
    name: "a clamped excerpt whose shown second line sits under another box stays cover",
  },
  {
    html: `
      <div style="position: relative; width: 400px; height: 400px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span data-expect="contrast:certain" style="position: absolute; left: 250px; top: 340px; color: rgb(153, 153, 153)">November 21, 2026</span>
        <span data-expect="contrast:certain" style="position: absolute; left: 60px; top: 92px; color: rgb(153, 153, 153)">On the line</span>
        <svg aria-hidden="true" viewBox="0 0 400 400" fill="none" style="position: absolute; inset: 0; width: 400px; height: 400px; pointer-events: none">
          <g style="color: rgba(0, 0, 0, 0.05)">
            <path d="M 0 400 Q 0 0 400 0" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"></path>
            <path d="M 0 380 Q 20 20 380 0" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"></path>
          </g>
        </svg>
      </div>`,
    name: "mintlify.com card text inside the box of a decorative curve whose stroke runs far away",
  },
  {
    html: `
      <div style="position: relative; width: 400px; height: 200px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span data-expect="contrast:certain" style="position: absolute; left: 20px; top: 40px; color: rgb(153, 153, 153)">Faint line across</span>
        <span data-expect="contrast:review" style="position: absolute; left: 220px; top: 40px; color: rgb(118, 118, 118)">Dark line across</span>
        <span data-expect="contrast:review" style="position: absolute; left: 220px; top: 140px; color: rgb(130, 130, 130)">Black line across</span>
        <svg aria-hidden="true" viewBox="0 0 400 200" fill="none" style="position: absolute; inset: 0; width: 400px; height: 200px; pointer-events: none">
          <path d="M 0 50 L 400 50" stroke="rgba(0, 0, 0, 0.05)" stroke-width="1"></path>
          <path d="M 200 150 L 400 150" stroke="rgb(0, 0, 0)" stroke-width="1"></path>
        </svg>
      </div>`,
    name: "mintlify.com text crossed by a faint decorative stroke is judged with the stroke on and off",
  },
  {
    html: `
      <div style="position: relative; width: 400px; height: 200px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span data-expect="contrast:certain" style="position: absolute; left: 20px; top: 40px; color: rgb(130, 130, 130)">Outside the band</span>
        <span data-expect="contrast:review" style="position: absolute; left: 20px; top: 140px; color: rgb(130, 130, 130)">Inside the band</span>
        <svg aria-hidden="true" viewBox="0 0 400 200" fill="none" style="position: absolute; inset: 0; width: 400px; height: 200px; pointer-events: none">
          <defs>
            <mask id="sweep-band">
              <rect x="0" y="0" width="400" height="200" fill="#000"></rect>
              <rect x="0" y="120" width="400" height="80" fill="#fff"></rect>
            </mask>
          </defs>
          <g mask="url(#sweep-band)">
            <path d="M 0 50 L 400 50" stroke="rgb(0, 0, 0)" stroke-width="1.15"></path>
            <path d="M 0 150 L 400 150" stroke="rgb(0, 0, 0)" stroke-width="1.15"></path>
          </g>
        </svg>
      </div>`,
    name: "mintlify.com text under a dark stroke that a mask hides outside its band",
  },
  {
    html: collapsed(MENTHA_LIGHT, codeLines("rgb(74, 74, 74)", 30)),
    name: "mintlify.design collapsed code block, light, lines below the cut sit on the card, not on the inset ring at its edge",
  },
  {
    html: collapsed(MENTHA_DARK, codeLines("rgb(180, 180, 180)", 30)),
    name: "mintlify.design collapsed code block, dark, lines below the cut sit on the card, not on the inset ring at its edge",
  },
  {
    html: collapsed(
      MENTHA_LIGHT,
      `${codeLines("rgb(74, 74, 74)", 12)}\n<span data-expect="contrast:certain" style="color: rgb(170, 170, 170)">hidden faint line</span>`
    ),
    name: "mintlify.design collapsed code block keeps judging a faint line below the cut against the card",
  },
  {
    html: collapsed(
      { ...MENTHA_DARK, band: "rgb(255, 255, 255)" },
      `${codeLines("rgb(180, 180, 180)", 9)}\n<span data-expect="contrast:certain">last line on the band</span>\n${codeLines("rgb(180, 180, 180)", 20)}`
    ),
    name: "mintlify.design collapsed code block, trap: a line still in view stays judged on a band its card paints at the edge",
  },
  {
    html: collapsed(
      { ...MENTHA_DARK, band: "rgb(255, 255, 255)" },
      Array.from(
        { length: 30 },
        (_, line) => `const row${line} = use(${line});`
      ).join("\n"),
      "contrast:review"
    ),
    name: "mintlify.design collapsed code block, trap: plain code in one text node across the cut stays judged on the band",
  },
  {
    html: `
      <style>html { height: 100%; overflow-x: clip } body { margin: 0; overflow-x: clip; background: rgb(250, 249, 248) }</style>
      <div style="overflow-x: clip; background: rgb(250, 249, 248)">
        <div style="height: 3000px"></div>
        <a data-expect="contrast:${REPLAYS ? "certain" : "review"}" href="#features" style="display: inline-flex; align-items: center; height: 52px; padding: 0 24px; border-radius: 80px; background-image: linear-gradient(104deg, rgb(1, 69, 186), rgb(0, 97, 226) 48%, rgb(75, 156, 246)); color: rgb(255, 255, 255); font: 600 16px/24px sans-serif; text-decoration: none">Learn more</a>
      </div>`,
    name: "cosine.sh gradient button below the fold of a page whose root clips only sideways is judged on its gradient, not on the page",
  },
  {
    html: `
      <div style="position: relative; width: 480px; background: rgb(250, 250, 251); font: 12px/18px sans-serif">
        <span style="position: fixed; inset: 0; z-index: -10; pointer-events: none"></span>
        <span style="position: absolute; inset: 0; overflow: hidden; pointer-events: none"></span>
        <table style="width: 100%; border-collapse: collapse; background: rgb(255, 255, 255)">
          <tbody>
            <tr style="border-bottom: 1px solid rgb(229, 231, 235)">
              <td style="overflow: hidden; padding: 12px">
                <a href="#partner" style="position: relative; z-index: 10; display: inline-block; padding: 2px 8px; border-radius: 999px; background: rgba(8, 145, 178, 0.07); color: rgb(14, 116, 144); font-weight: 600; text-decoration: none">Partner</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>`,
    name: "docs.sqd.dev badge with a faint tint in a table, over page-wide decoration holders that paint nothing",
  },
  {
    html: `
      <style>html { background: rgb(9, 11, 12) }</style>
      <div style="position: relative; color: rgb(229, 231, 235); font: 14px/20px sans-serif">
        <span style="position: fixed; inset: 0; z-index: -10; pointer-events: none"></span>
        <nav style="position: sticky; top: 0; width: 280px; padding: 12px">
          <a href="#create" style="display: flex; align-items: center; gap: 8px; color: rgb(209, 213, 219); text-decoration: none">
            <span style="padding: 1px 4px; border-radius: 4px; background: oklab(0.800349 -0.160317 0.0862818 / 0.2); color: rgb(74, 222, 128); font: 700 8.8px/14px sans-serif">POST</span>
            Create a pipeline
          </a>
        </nav>
      </div>`,
    name: "docs.goldsky.com method pill with a tint straight on the page color, over a page-wide decoration holder that paints nothing",
  },
  {
    html: `
      <style>body { margin: 0; background: rgb(247, 247, 248) }</style>
      <header style="position: fixed; top: 20px; right: 60px; left: 60px; z-index: 4; height: 56px; font: 550 16px/16px sans-serif">
        <div style="position: absolute; inset: 0; border-radius: 16px; background: rgba(255, 255, 255, 0.88); box-shadow: rgba(37, 8, 53, 0.04) 0 8px 16px -4px"></div>
        <a href="#login" style="position: relative; display: flex; align-items: center; width: max-content; height: 48px; margin: 4px; padding: 4px 12px; box-sizing: border-box; border-radius: 12px; background: rgba(34, 10, 51, 0.05); color: rgb(34, 10, 51); text-decoration: none">Log in</a>
      </header>`,
    name: "whimsical.com header button with a faint tint over the header's translucent bar",
  },
  {
    html: `
      <div style="position: relative; display: grid; overflow: clip; width: 405px; padding: 53px 80px; border-radius: 12px; background: oklch(0.9547 0.0095 119.58 / 0.12); font: 12px/16px sans-serif">
        <div style="position: relative; display: flex; flex-direction: column; gap: 17px">
          <div style="height: 31px; border-radius: 8px; background: oklch(0.2482 0.0129 331.51); box-shadow: oklch(0 0 0 / 0.1) 0 5px 11px 0, oklch(0 0 0 / 0.09) 0 19px 19px 0, oklch(0 0 0 / 0.05) 0 44px 26px 0"></div>
          <div style="position: relative; overflow: clip; padding: 9px 6px; border-radius: 8px; background: oklch(0.2482 0.0129 331.51); color: oklch(0.9559 0.1251 121.48)">
            <ul style="margin: 0; padding: 0; list-style: none">
              <li style="padding: 8px"><span data-expect="contrast:certain" style="opacity: 0.4">Sound Alert</span></li>
            </ul>
          </div>
        </div>
      </div>`,
    name: "cerrion.com dimmed label on an opaque panel fails though the shadow of an earlier block falls under the panel",
  },
  {
    html: `
      <div style="display: flex; width: 600px; font: 16px/24px sans-serif">
        <aside style="order: 2; width: 150px">
          <div style="position: fixed; left: 460px; top: 0; bottom: 0; width: 100%; overflow: auto">
            <a href="#top" style="display: block; position: relative; width: 120px; padding: 4px; background: rgba(0, 101, 218, 0.08); color: rgb(0, 101, 218)">On this page</a>
          </div>
        </aside>
        <div style="position: relative; order: 1; width: 440px">
          <div style="overflow-x: auto; white-space: nowrap; background: rgb(236, 238, 242)">
            <a href="#pnpm" style="color: rgb(53, 56, 65)">pnpm</a>
          </div>
        </div>
      </div>`,
    name: "biomejs.dev tab label in a scrolling tab list passes beside a fixed table of contents that order puts last",
  },
  {
    html: `
      <div style="position: relative; isolation: isolate; width: 420px; height: 72px; background: rgb(10, 12, 20); font: 16px/24px sans-serif">
        <div style="position: absolute; inset: 0; background: rgb(22, 24, 34)"></div>
        <div style="position: relative; opacity: 0.7"><div style="padding: 20px"><a href="#investors" style="color: rgb(255, 255, 255)">Investors</a></div></div>
      </div>
      <div style="position: relative; isolation: isolate; width: 420px; height: 72px; background: rgb(10, 12, 20); font: 16px/24px sans-serif">
        <div style="position: absolute; inset: 0; background: rgb(200, 200, 200)"></div>
        <div style="position: relative; opacity: 0.7"><div style="padding: 20px"><a href="#company" data-expect="contrast:${REPLAYS ? "certain" : "review"}" style="color: rgb(255, 255, 255)">Company</a></div></div>
      </div>`,
    name: "planet.com nav link in a wrapper at 70% opacity passes over a dark panel and not over a pale one",
  },
  {
    html: `
      <div style="position: relative; isolation: isolate; width: 420px; height: 72px; font: 16px/24px sans-serif">
        <div style="position: absolute; left: 0; top: 0; width: 360px; height: 36px; border-bottom: 1px dashed rgb(234, 234, 234)"></div>
        <p style="position: relative; margin: 0; padding-top: 24px; color: rgb(23, 23, 23)">Marketing operations manager</p>
      </div>`,
    name: "vercel.com careers text passes across a faint dashed guide line of an earlier box",
  },
  {
    html: `
      <p style="width: 300px; margin: 0; font: 16px/24px sans-serif; color: rgb(55, 53, 47)"><span>Contiguity in time or place links one </span><span style="border-bottom: 1px solid rgba(55, 53, 47, 0.4)">idea to the next one in a long wrapped line</span><span> and so on to the end.</span></p>`,
    name: "heptabase.com paragraph passes beside its own inline link with a bottom border",
  },
  {
    html: `
      <div style="width: 420px; padding: 8px; background: rgb(10, 10, 10); font: 16px/24px sans-serif">
        <ul style="margin: 0; width: 330px; color: rgb(229, 229, 229)">
          <li style="position: relative"><code style="background: rgba(255, 255, 255, 0.05)">ori doctor</code> then <code style="background: rgba(255, 255, 255, 0.05)">harness setup codex and more words here to wrap</code></li>
        </ul>
      </div>`,
    name: "openrouter.ai wrapped inline code passes beside another translucent inline code on its lines",
  },
  {
    html: `
      <div style="position: relative; isolation: isolate; width: 420px; height: 72px; background: rgb(8, 15, 28); font: 16px/24px sans-serif">
        <div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.7)"></div>
        <div style="position: relative; z-index: 1; margin: 10px; padding: 10px; background: linear-gradient(rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.02))"><h5 style="margin: 0; font: inherit; color: rgb(255, 255, 255)">Starter</h5></div>
      </div>
      <div style="position: relative; isolation: isolate; width: 420px; height: 72px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.7)"></div>
        <div style="position: relative; z-index: 1; margin: 10px; padding: 10px; background: linear-gradient(rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.02))"><h5 data-expect="contrast:${REPLAYS ? "certain" : "review"}" style="margin: 0; font: inherit; color: rgb(34, 34, 34)">Free</h5></div>
      </div>`,
    name: "termius.com card title above a black dialog veil passes on a dark page and not on a light one",
  },
  {
    html: `
      <div style="position: relative; isolation: isolate; width: 420px; height: 72px; background: rgb(16, 16, 16); font: 16px/24px sans-serif">
        <div style="position: absolute; inset: 0; background: radial-gradient(circle, rgba(45, 115, 255, 0.25), rgba(0, 0, 0, 0) 62%)"></div>
        <div style="position: relative; margin: 10px; padding: 10px; background: rgba(255, 255, 255, 0.05)"><p style="margin: 0; color: rgb(238, 238, 238)">New</p></div>
      </div>
      <div style="position: relative; isolation: isolate; width: 420px; height: 72px; background: rgb(16, 16, 16); font: 16px/24px sans-serif">
        <div style="position: absolute; inset: 0; background: radial-gradient(circle, rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.8))"></div>
        <div style="position: relative; margin: 10px; padding: 10px; background: rgba(255, 255, 255, 0.05)"><p data-expect="contrast:${REPLAYS ? "certain" : "review"}" style="margin: 0; color: rgb(238, 238, 238)">Beta</p></div>
      </div>`,
    name: "docs.jup.ag badge on a tinted card passes over a faint glow and not over a bright one",
  },
  {
    html: `
      <style>
        .rzp-hero::before { content: ""; position: absolute; z-index: -1; top: -160px; left: 560px; width: 600px; height: 300px; transform: skewY(30deg) rotate(30deg); transform-origin: 0 0; background: linear-gradient(45deg, rgb(15, 27, 140), rgb(14, 30, 105) 50%); }
        .rzp-sub::after { content: ""; position: absolute; top: 18px; right: 4px; width: 6px; height: 6px; border-right: 2px solid rgb(34, 34, 34); border-bottom: 2px solid rgb(34, 34, 34); transform: rotate(45deg); }
      </style>
      <div style="position: relative; isolation: isolate; overflow: hidden; width: 600px; height: 288px; background: rgb(255, 255, 255); font: 16px/20px sans-serif">
        <nav style="position: relative; z-index: 2; display: flex; justify-content: space-between; height: 48px; padding: 0 40px 0 20px; align-items: center">
          <span class="rzp-sub" style="position: relative; padding-right: 24px"><a href="#products" style="color: rgb(34, 34, 34)">Products</a></span>
          <a href="#login" data-expect="contrast:review" style="color: rgb(255, 255, 255)">Log In</a>
        </nav>
        <div class="rzp-hero" style="position: relative; height: 240px"></div>
      </div>`,
    name: "razorpay.com nav link over the skewed backdrop of the hero below is left for review, and a link clear of it or beside a rotated chevron passes",
  },
  {
    html: `
      <div style="position: relative; width: 240px; height: 64px; padding: 8px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <button type="button" style="position: relative; width: 24px; height: 24px; padding: 0; border: 0; background: none; color: rgb(162, 180, 203); font: inherit"><span style="position: absolute; overflow: hidden; width: 1px; height: 1px; padding: 8px 4px; white-space: nowrap; clip: rect(1px, 1px, 1px, 1px)">Show sub-pages of Getting Started</span></button>
        <span data-expect="contrast:certain" style="position: absolute; top: 40px; left: 8px; clip: rect(0px, 200px, 20px, 0px); color: rgb(162, 180, 203)">Getting Started</span>
      </div>`,
    name: "vaadin.com toggle label clipped to nothing by a one pixel clip rect is not judged, and a clip that leaves the text in view is",
  },
  {
    html: `
      <style>
        @keyframes lin-settle { from { clip-path: inset(0 8px round 12px); scale: 0.98; } to { clip-path: inset(0 0 round 0); scale: 1; } }
        .lin-frame, .lin-wipe::before { animation: lin-settle linear both; animation-timeline: scroll(root); }
        .lin-wipe::before { content: ""; position: absolute; inset: 0; background: rgb(240, 240, 240); }
      </style>
      <div class="lin-frame" style="position: relative; width: 420px; padding: 16px; background: rgb(8, 9, 10); font: 16px/24px sans-serif">
        <a href="#pricing" style="color: rgb(138, 143, 152)">Pricing</a>
        <p data-expect="contrast:certain" style="margin: 0; color: rgb(98, 102, 109)">Powering more than 50,000 companies</p>
      </div>
      <div class="lin-wipe" style="position: relative; width: 420px; padding: 16px; background: rgb(8, 9, 10); font: 16px/24px sans-serif">
        <p data-expect="contrast:review" style="position: relative; margin: 0; color: rgb(138, 143, 152)">Customers</p>
      </div>`,
    name: "linear.app text inside a page frame whose clip follows the scroll is judged, and text over a backdrop that the same clip wipes is left for review",
  },
  {
    html: `
      <style>
        .lin-card { position: relative; width: 440px; height: 240px; margin-bottom: 8px; background: rgb(8, 9, 10); font: 16px/24px sans-serif; }
        .lin-art { position: absolute; inset: 0; }
        .lin-art img { display: block; width: 440px; height: 240px; }
        .lin-mask { position: absolute; inset: -4px; z-index: 0; width: 448px; height: 248px; }
        .lin-caption { position: relative; padding: 160px 24px 0; }
        .lin-caption p { margin: 0; color: rgb(138, 143, 152); white-space: nowrap; }
        .lin-badge { position: absolute; top: 110px; z-index: 1; padding: 2px 8px; border-radius: 4px; background: rgba(94, 106, 210, 0.2); backdrop-filter: blur(8px); color: rgb(130, 143, 255); font-size: 10px; }
      </style>
      <div class="lin-card">
        <div class="lin-art"><img alt="" src="${DRAWING}">${fade("lin-up", [1, 0], [40, 80])}</div>
        <div class="lin-caption"><p ${UNPLAYED}>Documents. Turn ideas into specs</p></div>
      </div>
      <div class="lin-card">
        <div class="lin-art"><img alt="" src="${halves("rgb(20, 22, 24)", "rgb(230, 230, 230)")}">${fade("lin-down", [0, 1], [10, 30])}</div>
        <div class="lin-badge" style="left: 60px" ${UNPLAYED}>Beta</div>
        <div class="lin-badge" style="left: 300px" ${FAILS}>Coming soon</div>
        <div class="lin-caption">
          <p ${UNPLAYED}>Linear Code</p>
          <p style="margin-left: 240px" ${FAILS}>Workbench</p>
          <p data-expect="contrast:${REPLAYS ? "certain" : "review"}">A cloud coding agent that already knows your codebase</p>
        </div>
      </div>`,
    name: "linear.app card caption is judged through the svg fade and by the pixels of the screenshot under it, and a line whose words sit on pale pixels fails",
  },
  {
    html: `
      <style>
        .lin-root, .lin-near { position: relative; width: 440px; }
        .lin-root::before, .lin-near::before { content: ""; position: absolute; left: 0; right: 0; height: 900px; background: rgb(255, 255, 255); }
        .lin-root::before { top: -900px; }
        .lin-near::before { top: 0; }
        .lin-tile { position: relative; width: 440px; height: 240px; background: rgb(8, 9, 10); font: 16px/24px sans-serif; }
        .lin-tile .lin-art { position: absolute; inset: 0; }
        .lin-tile img { display: block; width: 440px; height: 240px; }
        .lin-tile .lin-mask { position: absolute; inset: -4px; z-index: 0; width: 448px; height: 248px; }
        .lin-tile p { position: relative; margin: 0; padding: 160px 24px 0; color: rgb(138, 143, 152); white-space: nowrap; }
      </style>
      <div class="lin-root">
        <div class="lin-tile">
          <div class="lin-art"><img alt="" src="${DRAWING}">${fade("lin-far", [1, 0], [40, 80])}</div>
          <p ${UNPLAYED}>Documents. Turn ideas into specs</p>
        </div>
      </div>
      <div class="lin-near">
        <div class="lin-tile">
          <div class="lin-art"><img alt="" src="${DRAWING}">${fade("lin-close", [1, 0], [40, 80])}</div>
          <p ${UNPLAYED}>Workbench. A cloud IDE for all your agents</p>
        </div>
      </div>`,
    name: "linear.app caption under a page root whose pseudo-element paints a block above the page or under the card is judged",
  },
  {
    html: `
      <style>
        .vc-grid { position: relative; width: 440px; background: rgb(0, 0, 0); }
        .vc-grid::before { content: ""; position: absolute; inset: -1px 0 0 -1px; border: 1px solid rgb(31, 31, 31); }
        .vc-card { position: relative; display: block; overflow: hidden; width: 440px; height: 120px; margin-bottom: 8px; border-radius: 6px; background: rgb(10, 10, 10); font: 14px/20px sans-serif; }
        .vc-card::after { content: ""; position: absolute; inset: 0; z-index: 10; border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 6px; }
        .vc-shade::after { background: rgba(0, 0, 0, 0.6); }
        .vc-card img { position: absolute; left: 0; top: 0; display: block; width: 440px; height: 120px; }
        .vc-card p { position: relative; margin: 0; padding: 80px 16px 0; }
        .vc-pill { position: absolute; left: 16px; top: 16px; display: inline-flex; padding: 0 10px; font: 500 12px/24px sans-serif; }
        .vc-pill::before { content: ""; position: absolute; inset: 0; border-radius: 99px; background: oklch(0.27 0.0713857 255.879); mix-blend-mode: screen; }
      </style>
      <div class="vc-grid">
        <a class="vc-card" href="#sandbox"><img alt="" src="${halves("rgb(10, 10, 10)", "rgb(40, 40, 40)")}"><div class="vc-pill"><span ${UNPLAYED} style="color: rgb(82, 168, 255)">New</span></div><p ${UNPLAYED} style="color: rgb(161, 161, 161)">The safest way to run code</p></a>
        <a class="vc-card" href="#drop"><img alt="" src="${halves("rgb(10, 10, 10)", "rgb(40, 40, 40)")}"><div class="vc-pill"><span data-expect="contrast:review" style="color: rgb(40, 60, 110)">Soon</span></div><p ${FAILS} style="color: rgb(100, 100, 100)">Faint under the ring</p></a>
        <a class="vc-card vc-shade" href="#flags"><img alt="" src="${halves("rgb(10, 10, 10)", "rgb(40, 40, 40)")}"><p data-expect="contrast:review" style="color: rgb(161, 161, 161)">Shaded by a sheet</p></a>
      </div>`,
    name: "vercel.com card over a photo is judged through the ring its ::after draws above the content, the badge tint blended over the label and the grid frame of an ancestor, and text a sheet dims is left for review",
  },
  {
    html: `
      <style>
        .rd-layout { width: 440px; margin-bottom: 12px; border-radius: 8px; overflow: hidden; background: rgb(228, 231, 235); -webkit-mask-image: -webkit-radial-gradient(rgb(255, 255, 255), rgb(255, 255, 255)); }
        .rd-code { margin: 1px; padding: 12px; background: rgb(255, 255, 255); font: 14px/24px monospace; }
        .rd-fade { -webkit-mask-image: radial-gradient(rgb(255, 255, 255), rgba(255, 255, 255, 0)); mask-image: radial-gradient(rgb(255, 255, 255), rgba(255, 255, 255, 0)); }
      </style>
      <div class="rd-layout"><div class="rd-code"><span style="color: rgb(111, 66, 193)">MyButton</span> <span data-expect="contrast:certain" style="color: rgb(170, 170, 170)">// note</span></div></div>
      <div class="rd-layout rd-fade"><div class="rd-code"><span ${FAILS} style="color: rgb(111, 66, 193)">MyApp</span></div></div>`,
    name: "react.dev code sandbox inside a layout that carries the one-color mask used to round corners in Safari is judged as if it had no mask, and text under a mask that does fade is judged by the pixels it leaves",
  },
  {
    html: `
      <style>
        .bw-cta { position: relative; overflow: hidden; width: 440px; border-radius: 8px; background: linear-gradient(rgb(23, 93, 220), rgb(13, 29, 77)); color: rgb(255, 255, 255); font: 14px/20px sans-serif; }
        .bw-copy { position: relative; z-index: 10; padding: 24px; }
        .bw-copy p { margin: 0; }
        .bw-art { position: absolute; inset: 0; z-index: 0; overflow: hidden; border-radius: 8px; }
        .bw-art picture { display: block; height: 100%; }
        .bw-art img { width: 100%; height: 100%; object-fit: cover; }
      </style>
      <section class="bw-cta"><div class="bw-copy"><p ${UNPLAYED}>#1 in customer satisfaction</p><p ${FAILS} style="color: rgb(70, 76, 96)">Fall 2026 Grid Report</p></div><div class="bw-art"><picture><source srcset="${still("rgb(16, 24, 60)")}" type="image/png"><img alt="" src="${still("rgb(16, 24, 60)")}"></picture></div></section>`,
    name: "bitwarden.com banner text over a background photo wrapped in a picture element is judged by the pixels of the photo",
  },
  {
    html: `
      <style>
        .mt-root { position: relative; overflow: hidden; width: 320px; max-height: 120px; }
        .mt-root::after { content: ""; position: absolute; z-index: 1; inset: 60px 0 0; height: 60px; background-image: linear-gradient(0deg, rgb(248, 249, 250) 0%, rgb(248, 249, 250) 25%, rgba(0, 0, 0, 0) 100%); pointer-events: none; }
        .mt-view { overflow: scroll; scrollbar-width: none; }
        .mt-code { display: block; width: max-content; padding: 0 12px; background: rgb(248, 249, 250); color: rgb(36, 41, 47); font: 13px/20px monospace; white-space: pre; }
        .mt-code span { display: block; }
      </style>
      <div class="mt-root"><div class="mt-view"><code class="mt-code"><span>import { useState } from 'react'; import { Button, Group, Text } from '@mantine/core';</span><span data-expect="contrast:certain" style="color: rgb(170, 175, 180)">// faint above the fade</span><span>function Demo() {</span><span data-expect="contrast:review">const [value, setValue] = useState('');</span><span>return value;</span><span>}</span><span>export default Demo;</span><span>// end</span></code></div></div>`,
    name: "mantine.dev collapsed code block that scrolls sideways under the fade of its Expand code row is asked about where the fade covers it, and judged as plain text above the fade",
  },
  {
    html: `
      <style>
        .vg-map { position: relative; isolation: isolate; width: 440px; height: 140px; margin-bottom: 12px; background: rgb(10, 10, 10); color: rgb(237, 237, 237); font: 14px/20px sans-serif; }
        .vg-map::before { content: ""; position: absolute; inset: 0; z-index: 10; padding: 1px; background: linear-gradient(rgb(46, 46, 46), rgb(0, 0, 0)); mask-image: linear-gradient(rgb(0, 0, 0) 0 0), linear-gradient(rgb(0, 0, 0) 0 0); mask-clip: content-box, border-box; mask-composite: exclude; pointer-events: none; }
        .vg-map svg { position: absolute; left: 0; top: 0; overflow: visible; }
        .vg-whole::before { mask-composite: add; }
        .vg-map span { position: absolute; }
      </style>
      <div class="vg-map"><svg width="440" height="140"><path d="M 30 26 H 300 V 110" fill="none" stroke="rgb(90, 90, 90)" stroke-width="2"></path></svg><span style="left: 20px; top: 16px">App</span><span data-expect="contrast:certain" style="left: 270px; top: 86px; color: rgb(70, 70, 70)">Degraded</span></div>
      <div class="vg-map"><svg width="200" height="60"><path d="M 30 26 H 300 V 110" fill="none" stroke="rgb(200, 200, 200)" stroke-width="6"></path></svg><span data-expect="contrast:review" style="left: 270px; top: 86px">Anthropic</span></div>
      <div class="vg-map vg-whole"><span data-expect="contrast:review" style="left: 20px; top: 4px; color: rgb(118, 118, 118)">Under a border that is not cut out</span></div>`,
    name: "vercel.com/ai-gateway labels over a connector drawing in an svg with visible overflow, inside a panel whose masked border shows only a ring, are judged as plain text while the drawing stays inside the svg box, and asked about when a light stroke leaves the box and runs under them",
  },
  {
    html: `
      <style>
        .ab-page { position: relative; width: 440px; padding: 16px; background: rgb(13, 15, 20); color: rgb(255, 255, 255); font: 16px/24px sans-serif; }
        .ab-page::before { content: ""; position: fixed; inset: 0; z-index: 11; background: rgb(13, 15, 20); opacity: 0; pointer-events: none; transition: opacity 0.4s; }
        .ab-hero { position: relative; }
        .ab-hero img { position: absolute; inset: 0; width: 100%; height: 100%; }
        .ab-hero p { position: relative; margin: 0; padding: 12px; }
      </style>
      <div class="ab-page"><div class="ab-hero">
        <img alt="" src="${halves("rgb(13, 15, 20)", "rgb(40, 30, 70)")}">
        <p ${UNPLAYED}>The web framework for content-driven websites</p>
        <p ${FAILS} style="color: rgb(90, 90, 100)">Astro powers the world's fastest marketing sites</p>
      </div></div>`,
    name: "astro.build text over a picture is judged by the pixels of the picture although the page has a full-screen ::before for page transitions, because the overlay rests at opacity 0",
  },
  {
    html: `
      <style>
        .ab-page { position: relative; width: 440px; padding: 16px; background: rgb(13, 15, 20); color: rgb(255, 255, 255); font: 16px/24px sans-serif; }
        .ab-page::before { content: ""; position: fixed; inset: 0; z-index: 11; background: rgb(13, 15, 20); opacity: 0.9; pointer-events: none; }
        .ab-hero { position: relative; }
        .ab-hero img { position: absolute; inset: 0; width: 100%; height: 100%; }
        .ab-hero p { position: relative; margin: 0; padding: 12px; }
      </style>
      <div class="ab-page"><div class="ab-hero">
        <img alt="" src="${halves("rgb(13, 15, 20)", "rgb(40, 30, 70)")}">
        <p data-expect="contrast:review">The web framework for content-driven websites</p>
      </div></div>`,
    name: "astro.build text is asked about while the full-screen ::before of a page transition is painted over it",
  },
  {
    html: `
      <style>
        .md-nav { position: relative; display: flex; gap: 8px; width: 440px; margin-bottom: 12px; padding: 8px; background: rgb(24, 25, 27); font: 14px/20px sans-serif; }
        .md-nav button { all: unset; position: relative; display: flex; align-items: center; gap: 2px; padding: 8px; color: rgb(255, 255, 255); }
        .md-nav button::after { content: ""; width: 20px; height: 20px; margin-right: -4px; background: rgb(255, 255, 255); mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5 8l5 5 5-5' fill='none' stroke='black' stroke-width='2'/%3E%3C/svg%3E"); mask-size: cover; }
        .md-nav img { position: absolute; inset: 0; width: 100%; height: 100%; }
        .md-pull button::after { margin: 0 -4px 0 -30px; }
      </style>
      <nav class="md-nav"><button type="button"><span>HTML</span></button><button type="button"><span data-expect="contrast:certain" style="color: rgb(80, 80, 84)">CSS</span></button></nav>
      <nav class="md-nav"><img alt="" src="${halves("rgb(24, 25, 27)", "rgb(44, 45, 50)")}"><button type="button"><span ${UNPLAYED}>JavaScript</span></button><button type="button"><span ${FAILS} style="color: rgb(80, 80, 84)">Web APIs</span></button></nav>
      <nav class="md-nav md-pull"><button type="button"><span data-expect="contrast:review">Learn</span></button></nav>`,
    name: "developer.mozilla.org menu buttons whose chevron is an ::after in the flex row with a negative margin on the side away from the label are judged as plain text, over a picture too, and asked about when the margin pulls the chevron onto the label",
  },
  {
    html: `
      <style>
        .gh-plans { display: flex; gap: 48px; width: 440px; margin-bottom: 12px; padding: 24px; background: linear-gradient(rgb(13, 17, 23), rgb(22, 27, 34)); color: rgb(240, 246, 252); font: 16px/24px sans-serif; }
        .gh-plan { position: relative; display: grid; flex: 1; }
        .gh-plan::before { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 1px; margin-left: -24px; background: rgb(38, 44, 40); mask-image: linear-gradient(rgb(0, 0, 0), rgba(0, 0, 0, 0.4)); }
        .gh-plan p { margin: 0; color: rgb(145, 152, 161); }
        .gh-bar .gh-plan::before { left: 60px; width: 40px; margin-left: -58px; background: rgb(200, 205, 210); }
      </style>
      <div class="gh-plans"><div class="gh-plan"><b>Pro</b><p>For everyday coding</p></div><div class="gh-plan"><b>Max</b><p data-expect="contrast:certain" style="color: rgb(70, 76, 84)">For sustained work</p></div></div>
      <div class="gh-plans gh-bar"><div class="gh-plan"><b data-expect="contrast:review">Pro+</b><p data-expect="contrast:review">For complex work</p></div></div>`,
    name: "github.com/features/copilot plan names beside a masked ::before divider that a negative margin moves into the gap are judged on the section gradient, and asked about when the margin moves a masked bar onto them",
  },
  {
    html: `
      <style>
        .st-stat { position: relative; width: 300px; margin-bottom: 12px; color: rgb(6, 27, 49); font: 14px/20px sans-serif; }
        .st-stat img { position: absolute; inset: 0; width: 100%; height: 100%; }
        .st-stat p { position: relative; margin: 0; padding: 12px; }
        .st-stat a { position: relative; color: inherit; text-decoration: none; }
        .st-stat a::before { content: ""; position: absolute; top: 19.5px; left: 0; width: 100%; height: 1.5px; background: rgb(100, 128, 178); transform: scaleX(0); transform-origin: left; transition: transform 0.5s; }
        .st-card { position: relative; padding: 12px; font-size: 16px; line-height: 22.4px; }
        .st-card h4, .st-card p { display: inline; position: static; margin: 0; padding: 0; font: inherit; }
        .st-card h4::after { content: " "; }
        .st-card p { color: rgb(80, 97, 122); }
        .st-on a::before { top: 8px; height: 6px; transform: scaleX(1); }
      </style>
      <div class="st-stat"><img alt="" src="${halves("rgb(246, 249, 252)", "rgb(225, 232, 240)")}">
        <p ${UNPLAYED}>99.999% <a href="#uptime" ${UNPLAYED}>historical uptime</a> <a href="#status" ${FAILS} style="color: rgb(100, 128, 178)">for Stripe services</a></p>
        <div class="st-card"><h4 ${UNPLAYED}>Stripe Atlas.</h4><p data-expect="contrast:review">Incorporate and get everything you need to fundraise, bank, and accept payments in two business days.</p></div>
      </div>
      <div class="st-stat st-on"><img alt="" src="${halves("rgb(246, 249, 252)", "rgb(225, 232, 240)")}">
        <p ${UNPLAYED}>135+ <a href="#currencies" data-expect="contrast:review">currencies supported</a></p>
      </div>`,
    name: "stripe.com links over a picture whose hover underline is a ::before scaled to zero width, next to an inline heading that ends in an ::after space, are judged by the pixels of the picture, and asked about once the underline bar is drawn across them",
  },
  {
    html: `
      <style>
        .wp-refs { width: 300px; margin: 0 0 12px; background: rgb(255, 255, 255); color: rgb(32, 33, 34); font: 14px/22.4px sans-serif; }
        .wp-refs a { padding-right: 14.4px; background: ${corner("rgb(51, 102, 204)")} no-repeat right center / 12.34px auto; color: rgb(51, 102, 204); text-decoration: none; }
        .wp-refs .wp-lock { background: ${slim("rgb(51, 102, 204)")} no-repeat calc(100% - 1.44px) center / contain; }
        .wp-on a { padding-right: 0; background-position: left center; }
        .wp-on .wp-lock { background-position: calc(100% - 1.44px) center; }
        .wp-on .wp-doc { background-size: auto; }
        .wp-mark::after { content: ""; position: absolute; inset: 0; background: rgba(51, 102, 204, 0.9); }
        .wp-rest::after { opacity: 0; }
      </style>
      <p class="wp-refs">Owsley, C. (2013). <a href="#measuring">"Measuring contrast sensitivity and its use in research and clinical trials"</a>. <i>Philosophical Transactions of the Royal Society of London</i>. <a href="#faint" data-expect="contrast:certain" style="color: rgb(150, 170, 220)">"Contrast sensitivity and the detection of gratings"</a>. PMC <a class="wp-lock" href="#pmc">3744596</a>.</p>
      <p class="wp-refs wp-on">Pelli, D. (2013). <a href="#vision" data-expect="contrast:review">"Measuring contrast sensitivity with letter charts and gratings"</a>. PMC <a class="wp-lock" href="#lock" data-expect="contrast:review">3744596</a>.</p>
      <p class="wp-refs wp-on"><a class="wp-doc" href="#doc" data-expect="contrast:review">Archived copy of the original report</a></p>
      <p class="wp-refs" style="position: relative"><a class="wp-mark" href="#vision" data-expect="contrast:certain">Vision Research</a> <i data-expect="contrast:review">Journal of Physiology</i></p>
      <p class="wp-refs" style="position: relative"><a class="wp-mark wp-rest" href="#rest">Vision Research</a> <i>Journal of Physiology</i></p>`,
    name: "en.wikipedia.org reference links whose external-link icon is a no-repeat background in the padding after the text are judged as plain text when the link wraps over two lines and when the icon is sized with contain, and asked about when the icon lies on the text or the link next to them spreads an ::after over the line that is not at opacity 0",
  },
  {
    html: `
      <style>
        .hu-page { width: 400px; padding: 16px; background: rgb(3, 7, 18); }
        .hu-card { position: relative; display: flex; align-items: center; justify-content: center; height: 256px; margin-bottom: 12px; background: rgba(255, 255, 255, 0.04); }
        .hu-glow { position: absolute; inset: 35%; border-radius: 9999px; background: rgba(255, 255, 255, 0.15); filter: blur(40px); }
        .hu-menu { color: rgb(255, 255, 255); font: 11px/24px sans-serif; text-align: center; }
        .hu-hot .hu-glow { background: rgb(255, 255, 255); }
        .hu-dim .hu-glow { background: rgb(3, 7, 18); }
      </style>
      <div class="hu-page">
        <div class="hu-card"><div class="hu-glow"></div><div class="hu-menu"><div>Payment successful</div><div style="color: rgba(255, 255, 255, 0.6)">Products</div><kbd data-expect="contrast:certain" style="color: rgba(255, 255, 255, 0.25)">Ctrl D</kbd></div></div>
        <div class="hu-card hu-hot"><div class="hu-glow"></div><div class="hu-menu"><div data-expect="contrast:review">Payment successful</div></div></div>
        <div class="hu-card hu-dim"><div class="hu-glow"></div><div class="hu-menu"><div data-expect="contrast:review" style="color: rgba(255, 255, 255, 0.5)">Products</div></div></div>
      </div>`,
    name: "headlessui.com card labels under a blurred glow are judged by the glow the browser draws, and a label that an opaque glow lightens or dims in places is asked about instead of passing on the card color",
  },
  {
    html: `
      <style>
        .hf-grid { position: relative; width: 440px; padding: 24px 16px; background: rgb(255, 255, 255); color: rgb(0, 0, 0); font: 14px/20px sans-serif; }
        .hf-glow { position: absolute; top: 20px; left: 0; width: 66%; height: 100%; background-image: linear-gradient(to right bottom, oklab(0.87 0.0045783 -0.0648386 / 0.8) 0%, oklab(0.936 0.0304823 0.0097381 / 0.6) 50%, oklch(0.985 0.002 247.839) 100%); filter: blur(40px); rotate: -2deg; translate: 0 24px; }
        .hf-cols { display: flex; gap: 16px; }
        .hf-col { position: relative; width: 300px; }
        .hf-col + .hf-col { width: 124px; }
        .hf-col h2, .hf-col h4 { margin: 0 0 8px; font: inherit; }
      </style>
      <div class="hf-grid"><div class="hf-glow"></div><div class="hf-cols"><div class="hf-col"><h2 ${UNPLAYED}>Models</h2><h4 ${UNPLAYED}>Qwen/Qwen4-35B-A3B</h4><div ${FAILS} style="color: oklch(0.707 0.022 261.325)">Updated 5 days ago</div><div data-expect="contrast:review" style="color: rgb(110, 110, 118)">Text Generation</div></div><div class="hf-col"><h2 ${UNPLAYED}>Spaces</h2><h4 ${UNPLAYED}>Wan2.2 Animate</h4><div ${FAILS} style="color: oklch(0.707 0.022 261.325)">Running</div></div></div></div>`,
    name: "huggingface.co list titles over a blurred, tilted glow whose first gradient stop lies just outside srgb are judged over every tone of the glow, also in the column that only the soft edge of the glow reaches, the gray dates fail on all of them, and a label that holds on white but not on the glow is asked about",
  },
  {
    html: `
      <style>
        .fz-page { width: 480px; padding: 40px 20px; background: rgb(255, 250, 248); font: 14px/20px sans-serif; }
        .fz-stack { position: relative; height: 170px; }
        .fz-ticket { position: absolute; inset: 0; isolation: isolate; transform: matrix(0.997564, -0.0697565, 0.0697565, 0.997564, 0, 0); }
        .fz-shade { position: absolute; z-index: -10; inset: 28px 8px -12px 2px; background: oklab(0 0 0 / 0.07); filter: blur(30px); }
        .fz-art { position: absolute; inset: 0; width: 100%; height: 100%; }
        .fz-copy { position: absolute; left: 60px; top: 40px; }
        .fz-copy h2, .fz-copy p { margin: 0; font: inherit; }
      </style>
      <div class="fz-page"><div class="fz-stack"><div class="fz-ticket"><div class="fz-shade"></div><img class="fz-art" alt="" src="${halves("rgb(255, 255, 255)", "rgb(250, 244, 240)")}"><div class="fz-copy"><h2 ${UNPLAYED}>Find your next team.</h2><p ${UNPLAYED} style="color: rgb(105, 105, 105)">Looking for a role? Apply once.</p><p ${FAILS} style="color: rgb(150, 150, 150)">Hiring engineers? Tell us what your team needs.</p></div></div></div></div>`,
    name: "fonzi.ai hero copy inside a ticket turned by four degrees is judged over the ticket picture and its soft shadow in the ticket's own coordinates, and a paler line on the same ticket fails",
  },
  {
    html: `
      <style>
        .bs-page { overflow: hidden; margin-top: 62px; height: 60px; font: 14px/20px sans-serif; }
        .bs-head { position: fixed; top: 0; left: 0; z-index: 99; width: 440px; }
        .bs-promo { position: relative; z-index: 2; overflow: hidden; height: 62px; background: rgb(33, 66, 135) linear-gradient(90deg, rgb(65, 33, 113) 0, rgb(33, 66, 135) 20%, rgb(33, 66, 135) 80%, rgb(65, 33, 113)); }
        .bs-col { float: left; width: 100%; }
        .bs-col::before { content: ""; position: absolute; z-index: 0; top: 1px; left: 200px; width: 320px; height: 100px; border-radius: 100px; opacity: 0.2; background-image: linear-gradient(52.583deg, rgb(225, 220, 255) 10%, rgb(87, 124, 229) 58%); transform: matrix(-0.707107, 0.707107, 0.707107, 0.707107, 0, 0); }
        .bs-col a { position: relative; display: flex; justify-content: flex-end; gap: 12px; padding: 21px 60px; text-decoration: none; }
      </style>
      <div class="bs-page"><div class="bs-head"><div class="bs-promo"><div class="bs-col"><a href="#free"><span ${FAILS} style="color: rgb(90, 110, 160)">Test on real devices</span><span ${UNPLAYED} style="color: rgb(255, 255, 255)">Register for free</span></a></div></div></div></div>`,
    name: "browserstack.com banner link in a fixed header is judged over the header's own fill, not over the page under a wrapper that clips its overflow but cannot clip a fixed box",
  },
  {
    html: `
      <style>
        .bl-paper { position: relative; isolation: isolate; width: 440px; padding: 16px; background: rgb(249, 247, 240); color: rgb(34, 21, 18); font: 13px/20px sans-serif; }
        .bl-paper p { margin: 0; }
        .bl-cover { position: relative; overflow: hidden; padding: 16px; background: rgb(108, 42, 45); color: rgb(246, 243, 232); }
        .bl-tag { padding: 8px; background: rgb(243, 235, 220); color: rgb(226, 85, 58); font-size: 28px; line-height: 32px; }
      </style>
      <section class="bl-paper">
        <p style="color: rgba(34, 21, 18, 0.74)">Voice agents for the enterprise</p>
        <p data-expect="contrast:certain" style="color: rgb(200, 195, 185)">Research preview</p>
        <div class="bl-cover"><span>Text to speech</span></div>
        <div class="bl-tag"><span data-expect="contrast:review">Live</span></div>
        <p style="margin-top: 1600px">Start building</p>
      </section>
      <div aria-hidden="true" style="position:fixed;inset:0;pointer-events:none;z-index:99999;opacity:0.035;background-image:url(&quot;data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E&quot;);background-repeat:repeat;background-size:256px 256px"></div>`,
    name: "bland.ai copy under a fixed grain layer at three and a half percent opacity keeps its verdict, because the layer cannot move any color further than its opacity, and a label within that margin of the threshold stays for review",
  },
  {
    html: `
      <style>
        .bl-paper { position: relative; isolation: isolate; width: 440px; padding: 16px; background: rgb(249, 247, 240); color: rgb(34, 21, 18); font: 13px/20px sans-serif; }
        .bl-paper p { margin: 0; }
        .bl-cover { position: relative; overflow: hidden; padding: 16px; background: rgb(108, 42, 45); color: rgb(246, 243, 232); }
        .bl-tag { padding: 8px; background: rgb(243, 235, 220); color: rgb(226, 85, 58); font-size: 28px; line-height: 32px; }
      </style>
      <section class="bl-paper">
        <p data-expect="contrast:review" style="color: rgba(34, 21, 18, 0.74)">Voice agents for the enterprise</p>
        <p data-expect="contrast:review" style="color: rgb(200, 195, 185)">Research preview</p>
        <div class="bl-cover"><span data-expect="contrast:review">Text to speech</span></div>
        <div class="bl-tag"><span data-expect="contrast:review">Live</span></div>
        <p data-expect="contrast:review" style="margin-top: 1600px">Start building</p>
      </section>
      <div aria-hidden="true" style="position:fixed;inset:0;pointer-events:none;z-index:99999;opacity:0.5;background-image:url(&quot;data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E&quot;);background-repeat:repeat;background-size:256px 256px"></div>`,
    name: "the same grain layer at half opacity leaves every line for review, the failing one included",
  },
  {
    html: `
      <svg width="0" height="0" style="position: absolute"><filter id="rv-noise"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch"/></filter><filter id="rv-goo"><feGaussianBlur in="SourceGraphic" stdDeviation="8"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7"/></filter></svg>
      <section style="position: relative; isolation: isolate; width: 440px; padding: 20px; background: rgb(255, 109, 25); color: rgb(96, 22, 22); font: 16px/24px sans-serif">
        <span data-expect="contrast:review">Agents finish a fix in minutes</span>
        <span style="color: rgb(20, 4, 4)">Undo is a fire drill</span>
        <div style="position: absolute; inset: 0; z-index: 9999; mix-blend-mode: multiply; opacity: 0.035; pointer-events: none; filter: url(#rv-noise)"></div>
      </section>
      <section style="position: relative; width: 440px; padding: 20px; background: rgb(255, 109, 25); color: rgb(96, 22, 22); font: 16px/24px sans-serif">
        <span>Changes nobody can see</span>
        <div style="position: absolute; inset: 0; pointer-events: none; filter: url(#rv-goo)"></div>
      </section>`,
    name: "ravion.com copy under an empty layer whose SVG filter makes noise of its own stays for review near the threshold, and a filter that only bends what the layer holds changes nothing",
  },
  {
    html: `
      <svg width="0" height="0" style="position: absolute"><filter id="rw-flood"><feFlood flood-color="#fff" flood-opacity=".7"/></filter><filter id="rw-grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4"/></filter></svg>
      <section style="position: relative; width: 440px; padding: 20px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <p data-expect="contrast:review" style="margin: 0; color: rgb(102, 102, 102)">Words under a flood</p>
        <p data-expect="contrast:review" style="margin: 0; color: rgb(17, 17, 17)">Dark words under a flood</p>
        <div style="position: absolute; inset: 0; filter: url(#rw-flood)"></div>
      </section>
      <section style="position: relative; width: 440px; padding: 20px; background: rgb(10, 11, 14); font: 16px/24px sans-serif">
        <p data-expect="contrast:review" style="margin: 0; color: rgb(122, 122, 128)">Words under strong grain</p>
        <p data-expect="contrast:review" style="margin: 0; color: rgb(139, 139, 144)">Paler words under strong grain</p>
        <div style="position: absolute; inset: 0; opacity: 0.4; filter: url(#rw-grain)"></div>
      </section>`,
    name: "ravion.com copy stays for review under a strong layer that only its SVG filter paints, a flood or a grain",
  },
  {
    html: `
      <style>
        .cb-nav { position: relative; width: 256px; height: 160px; background: rgb(255, 255, 255); color: rgb(82, 82, 82); font: 14px/32px sans-serif; }
        .cb-scroll { height: 100%; overflow-y: auto; }
        .cb-list { margin: 0; padding: 0 0 48px; list-style: none; }
        .cb-list li { height: 32px; padding: 0 16px; }
        .cb-fade { position: absolute; right: 0; bottom: 0; left: 0; height: 48px; pointer-events: none; background-image: linear-gradient(to top, rgb(255, 255, 255), rgba(0, 0, 0, 0)); }
      </style>
      <nav class="cb-nav"><div class="cb-scroll"><ul class="cb-list"><li>Introduction</li><li>Accordion</li><li>Breadcrumb</li><li>Button</li><li>Checkbox</li><li>Code snippet</li><li>Combo box</li><li>Content switcher</li><li>Data table</li><li>Date picker</li><li>Dropdown</li><li>File uploader</li></ul></div><div class="cb-fade"></div></nav>`,
    name: "svelte.carbondesignsystem.com side navigation links keep their verdict under the fade at the foot of their scroller, because each of them scrolls clear of it",
  },
  {
    html: `
      <style>
        .nw-box { position: relative; overflow: hidden; width: 440px; height: 320px; background: rgb(245, 245, 245); color: rgb(23, 23, 23); font: 14px/24px sans-serif; }
        .nw-box p { margin: 0; padding: 8px 16px 0; }
        .nw-fade { position: absolute; z-index: 10; inset: 0; pointer-events: none; background-image: linear-gradient(oklab(0 0 0 / 0) calc(100% - 120px), rgb(245, 245, 245) 100%); }
      </style>
      <div class="nw-box"><p>Style React Native with Tailwind</p><p data-expect="contrast:certain" style="color: rgb(170, 170, 170)">Works on every platform</p><p style="margin-top: 180px" data-expect="contrast:review">Read the quick start</p><div class="nw-fade"></div></div>`,
    name: "nativewind.dev copy under the clear part of a gradient that fades the foot of its box keeps its verdict, and a line inside the fade stays for review",
  },
  {
    html: `
      <style>
        .ap-slide { position: relative; width: 440px; height: 150px; margin-bottom: 12px; font: 17px/24px sans-serif; }
        .ap-card { display: grid; }
        .ap-card::before { content: ""; position: absolute; inset: 0; z-index: 0; background: rgb(245, 245, 247); clip-path: inset(1px round 30px); }
        .ap-copy { position: absolute; top: 32px; left: 32px; }
        .ap-copy h2, .ap-copy p { margin: 0; font: inherit; }
      </style>
      <div class="ap-slide"><div class="ap-card"><div class="ap-copy">
        <h2 ${UNPLAYED} style="color: rgb(29, 29, 31)">iPhone Duo</h2>
        <p ${FAILS} style="color: rgb(118, 118, 118)">Hello, hello.</p>
        <a ${UNPLAYED} href="#buy" style="color: rgb(0, 102, 204)">Buy</a>
      </div></div></div>`,
    name: "apple.com/iphone card whose fill is a ::before at z-index 0 on a box that is not positioned is judged over that fill, so a line that passes on the white page fails on the card",
  },
  {
    html: `
      <style>
        .sh-glow { position: relative; overflow: hidden; width: 440px; height: 200px; margin-bottom: 12px; background: rgb(4, 30, 24); font: 16px/24px sans-serif; }
        .sh-glow::before { content: ""; position: absolute; z-index: 0; top: 20px; left: -120px; width: 480px; height: 176px; border-radius: 9999px; rotate: -20deg; background-image: radial-gradient(rgba(12, 60, 49, 0.5), rgba(0, 0, 0, 0)); }
        .sh-glow p { position: relative; margin: 0; padding: 24px 24px 0; }
      </style>
      <section class="sh-glow">
        <p ${UNPLAYED} style="color: rgb(255, 255, 255)">High-intent shoppers</p>
        <p ${FAILS} style="color: rgb(60, 90, 80)">Based on an external study</p>
      </section>`,
    name: "shopify.com section copy over a glow that is a ::before turned by twenty degrees is judged over the turned glow, and a dim line on the same section fails",
  },
  {
    html: `
      <style>
        .sh-band { width: 440px; margin-bottom: 12px; padding: 16px; background: rgb(2, 9, 10); }
        .sh-tabs { background-image: linear-gradient(90deg, rgb(95, 213, 182), rgb(103, 189, 196)); -webkit-background-clip: text; background-clip: text; font: 330 32px/1 sans-serif; }
        .sh-tabs span { color: rgb(113, 113, 122); }
      </style>
      <section class="sh-band"><div class="sh-tabs" role="tablist"><span role="tab" style="color: rgb(255, 255, 255)">Sell everywhere.</span><span role="tab"> Online and in person.</span><span role="tab" data-expect="contrast:certain" style="color: rgb(60, 60, 66)"> Locally.</span></div></section>
      <section class="sh-band" style="background: rgb(255, 255, 255)"><div class="sh-tabs" role="tablist"><span role="tab">Across AI.</span><span role="tab" data-expect="contrast:certain" style="color: rgb(200, 200, 205)"> On social.</span></div></section>`,
    name: "shopify.com tab labels with their own color inside a heading whose gradient is clipped to its text are judged against the band behind the heading, not against the gradient",
  },
  {
    html: `
      <style>
        .cl-fade { width: 300px; margin-bottom: 12px; background: rgb(247, 247, 248); color: rgb(19, 19, 22); font: 13px/20px sans-serif; mask-image: linear-gradient(rgba(0, 0, 0, 0) 0%, rgb(255, 255, 255) 30%, rgb(255, 255, 255) 70%, rgba(0, 0, 0, 0) 100%); }
        .cl-port { position: relative; height: 240px; overflow: hidden; }
        .cl-list { margin: 0; padding: 0; list-style: none; }
        .cl-list li { height: 20px; padding: 10px 12px; }
      </style>
      <div class="cl-fade"><div class="cl-port"><ul class="cl-list" style="transform: translateY(-80px)">
        <li>Sara</li><li>Paul</li><li>Theo</li><li>Guillermo</li><li>Patrick</li><li>Lee</li><li>Zeno</li><li data-expect="contrast:certain" style="color: rgb(150, 150, 150)">Mitchell</li><li>Dane</li><li>Cassidy</li>
      </ul></div></div>
      <div class="cl-fade"><div class="cl-port"><ul class="cl-list">
        <li data-expect="contrast:certain">Theo</li><li>Guillermo</li><li>Patrick</li><li>Lee</li><li>Zeno</li><li data-expect="contrast:certain">Mitchell</li>
      </ul></div></div>`,
    name: "clerk.com testimonials that a script slides through the fade of a mask are judged without the fade, and the same list at rest fails where the fade leaves too little",
  },
  {
    html: `
      <style>
        @keyframes mb-marquee { to { transform: translate(-50%); } }
        @keyframes mb-gapped { to { transform: translateX(calc(-100% - var(--gap))); } }
        @keyframes mb-ticker { to { transform: translateY(-50%); } }
        @keyframes mb-sway { 50% { transform: translateX(-20px); } }
        @keyframes mb-hold { from, to { transform: translateX(0); } }
        @keyframes mb-inch { to { transform: translateX(-20px); } }
        @keyframes mb-pulse { 50% { transform: scale(1.04); } }
        .mb-band { overflow: hidden; width: 600px; margin-bottom: 12px; background: rgb(11, 11, 12); color: rgb(242, 238, 230); font: 700 17px/25.5px sans-serif; }
        .mb-mask { display: flex; mask-image: linear-gradient(90deg, rgba(0, 0, 0, 0), rgb(0, 0, 0) 10%, rgb(0, 0, 0) 90%, rgba(0, 0, 0, 0)); }
        .mb-row { display: flex; flex: none; width: max-content; gap: 14px; margin-left: -60px; }
        .mb-row div { flex: none; padding: 16px 22px; border: 1px solid rgb(31, 31, 34); border-radius: 18px; background: rgb(20, 20, 22); }
        .mb-card { flex: none; overflow: hidden; width: 300px; }
        .mb-card .mb-row { margin-left: 0; color: rgb(150, 150, 150); }
        .mb-card .mb-row div { padding: 16px 3px; border-radius: 4px; }
      </style>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-marquee 4000s linear infinite">${toolChips({ Slack: `${DIM} style="color: rgb(70, 70, 72)"` })}</div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-marquee 4000s linear infinite paused">${toolChips()}</div></div></section>
      <section class="mb-band"><div class="mb-mask" style="--gap: 14px; gap: var(--gap)">
        <div class="mb-row" style="animation: mb-gapped 4000s linear infinite"><div>Gmail</div><div>Slack</div><div>Notion</div></div>
        <div class="mb-row" aria-hidden="true" style="margin-left: 0; animation: mb-gapped 4000s linear infinite"><div>Gmail</div><div>Slack</div><div>Notion</div></div>
        <div class="mb-row" aria-hidden="true" style="margin-left: 0; animation: mb-gapped 4000s linear infinite"><div>Gmail</div><div>Slack</div><div>Notion</div></div>
      </div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-marquee 4000s linear infinite">${toolChips({ Gmail: DIM }, 1)}</div></div></section>
      <section class="mb-band"><div class="mb-mask">
        <div class="mb-card" style="width: 40px"><div class="mb-row" style="animation: mb-marquee 4000s linear infinite"><div data-expect="contrast:certain">Go</div><div>Js</div><div aria-hidden="true">Go</div><div aria-hidden="true">Js</div></div></div>
        <div class="mb-card"><div class="mb-row" style="animation: mb-marquee 4000s linear infinite"><div>Go</div><div>Js</div><div aria-hidden="true">Go</div><div aria-hidden="true">Js</div></div></div>
      </div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-marquee 4000s steps(8) infinite">${toolChips({ Gmail: UNSURE })}</div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-marquee 4000s linear infinite, mb-hold 4000s linear infinite alternate">${toolChips({ Gmail: DIM })}</div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="flex-direction: column; animation: mb-ticker 4000s linear infinite">
        <div data-expect="contrast:certain">Gmail</div><div data-expect="contrast:certain">Slack</div>
      </div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-marquee 4000s linear infinite alternate">${toolChips({ Gmail: DIM })}</div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-sway 4000s linear infinite">${toolChips({ Gmail: DIM })}</div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-inch 4000s linear infinite">${toolChips({ Gmail: DIM }, 1)}</div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-pulse 4000s linear -1000s infinite">${toolChips({ Gmail: DIM }, 1)}</div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row" style="animation: mb-marquee 4000s linear infinite">
        <div>Free shipping on every order over fifty dollars this week, returns within thirty days, support around the clock</div><div aria-hidden="true">Free shipping on every order over fifty dollars this week, returns within thirty days, support around the clock</div>
      </div></div></section>
      <section class="mb-band" style="height: 60px"><div style="overflow-y: auto; height: 60px"><div style="height: 200px"></div><div class="mb-mask" style="overflow: hidden; height: 160px; mask-image: linear-gradient(rgba(0, 0, 0, 0), rgb(0, 0, 0) 10%, rgb(0, 0, 0) 90%, rgba(0, 0, 0, 0))"><div class="mb-row" style="flex-direction: column; margin: -12px 0 0; animation: mb-ticker 4000s linear infinite">
        <div>Gmail</div><div>Slack</div><div>Notion</div><div aria-hidden="true">Gmail</div><div aria-hidden="true">Slack</div><div aria-hidden="true">Notion</div>
      </div></div></div></section>
      <section class="mb-band"><div class="mb-mask"><div class="mb-row">
        <div data-expect="contrast:certain">Gmail</div><div>Slack</div><div>Notion</div>
      </div></div></section>`,
    name: "marblism.com tool chips that a looping one-way animation carries through the fade at the edges of a mask are judged where the mask hides them least, running or paused, in one track with a copy of itself or in copies that each move by their own width, and a chip that never leaves the fade keeps failing: in a track without a copy, in a track that moves by less than the chip is wide, inside a card that clips it, under a second animation that holds the track, in a ticker that moves along the fade, in a track that turns back, sways or pulses in place and in a row at rest, while a track that moves in steps is left for review, a line longer than the box is judged by the part in view and a ticker inside a scroller is not cut by a clipping box above that scroller",
  },
  {
    html: `
      <style>
        @keyframes pw-rise { from { transform: none; } to { transform: translateY(-50%); } }
        .pw-wall { overflow: hidden; width: 280px; height: 240px; margin-bottom: 12px; background: rgb(255, 255, 255); color: rgb(24, 20, 28); font: 500 16px/24px sans-serif; mask-image: linear-gradient(rgb(0, 0, 0) 80%, rgba(0, 0, 0, 0) 100%), linear-gradient(to top, rgb(0, 0, 0) 80%, rgba(0, 0, 0, 0) 100%); mask-composite: intersect; }
        .pw-track { display: flex; flex-direction: column; animation: pw-rise 90s linear infinite paused; }
        .pw-track p { flex: none; height: 126px; margin: 0; padding: 0 16px; box-sizing: border-box; }
        .pw-track p:last-child { margin-bottom: var(--rest); }
      </style>
      <div class="pw-wall"><div class="pw-track" style="--rest: 44px"><p>Armin</p><p>Dana</p><p>Joe</p><p>Armin</p><p>Dana</p><p>Joe</p></div></div>
      <div class="pw-wall"><div class="pw-track" style="--rest: 260px"><p data-expect="contrast:certain">Armin</p><p>Dana</p><p>Joe</p><p>Armin</p><p>Dana</p><p>Joe</p></div></div>`,
    name: "pulumi.com testimonial wall that waits on pause until it is in view is judged by the copy that rides through the clear part, even when the copy stands 22 px off the length of the loop, and a copy far off that length does not count",
  },
  {
    html: `
      <style>
        body { background: rgb(14, 15, 17); }
        .nf-band { width: 440px; background-image: linear-gradient(rgb(14, 15, 17) 80%, rgba(14, 15, 17, 0.9)); font: 14px/28px sans-serif; }
        .nf-links { position: relative; padding: 12px 24px 16px; background: linear-gradient(270deg, rgba(22, 140, 255, 0), rgba(22, 140, 255, 0.75) 28%, rgba(64, 248, 174, 0)) 50% 0 / 100% 2px no-repeat; }
        .nf-links::before { content: ""; position: absolute; z-index: -1; top: 0; left: 50%; width: 100%; height: 20px; transform: translate(-50%, -50%); filter: blur(6px); background-image: linear-gradient(270deg, rgba(22, 140, 255, 0), rgba(22, 140, 255, 0.1) 28%, rgba(41, 216, 255, 0.1), rgba(64, 248, 174, 0.1) 72%, rgba(64, 248, 174, 0)); }
        .nf-links b { display: block; color: rgb(154, 158, 167); }
        .nf-links a { display: block; color: rgb(108, 112, 121); text-decoration: none; }
      </style>
      <footer><div class="nf-band"><section class="nf-links">
        <b ${UNPLAYED}>Features</b>
        <a href="#sandboxes" ${FAILS}>Sandboxes</a>
        <a href="#agents" ${FAILS}>Cloud agents</a>
        <a href="#gpu" ${FAILS}>GPU workloads</a>
      </section></div></footer>`,
    name: "northflank.com footer links fail on the band's own color under a glow that a ::before blurs and centers on the band's top edge below the band's gradient, in the haze of the glow and far below it",
  },
  {
    html: `
      <style>
        .vc-panel { position: relative; isolation: isolate; overflow: hidden; width: 440px; height: 120px; border-radius: 2px; background: rgb(10, 10, 10); font: 14px/20px sans-serif; }
        .vc-panel::before { content: ""; position: absolute; inset: 0; z-index: 10; padding: 1px; border-radius: 2px; background: linear-gradient(rgb(46, 46, 46), rgb(0, 0, 0)); mask-image: linear-gradient(rgb(0, 0, 0) 0 0), linear-gradient(rgb(0, 0, 0) 0 0); mask-clip: content-box, border-box; mask-composite: exclude; pointer-events: none; }
        .vc-panel img { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0.1; }
        .vc-panel button { all: unset; position: relative; z-index: 10; display: block; padding: 0 16px; }
        .vc-panel p { position: relative; margin: 0; padding: 16px 16px 0; }
      </style>
      <div class="vc-panel">
        <img alt="" src="${halves("rgb(10, 10, 10)", "rgb(40, 40, 40)")}">
        <button type="button"><span style="color: rgb(237, 237, 237)">Availability</span></button>
        <button type="button"><span data-expect="contrast:certain" style="color: rgb(90, 90, 90)">Latency</span></button>
        <p style="color: rgb(161, 161, 161)">Provider degraded?</p>
      </div>`,
    name: "vercel.com/ai-gateway panel whose gradient border is a ::before cut out by two mask layers at the z-index of its tabs is judged with the tabs above the border and the caption under it",
  },
  {
    html: `
      <style>
        .rp-frame { position: relative; width: 460px; border-radius: 12px; background: rgb(13, 13, 13); transform: scale(0.882353); transform-origin: 0 0; font: 14px/20px sans-serif; color: rgb(250, 250, 250); }
        .rp-frame::after { content: ""; position: absolute; inset: 0; padding: 1px; border-radius: 12px; background-image: linear-gradient(rgba(255, 255, 255, 0.18), transparent 57%); mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0); mask-clip: content-box, border-box; mask-origin: content-box, border-box; mask-composite: exclude; pointer-events: none; }
        .rp-list { position: relative; margin: 0; padding: 24px; }
        .rp-card { position: relative; isolation: isolate; padding: 12px; border: 1px solid transparent; border-radius: 16px; background: rgb(22, 22, 22); }
        .rp-card::before { content: ""; position: absolute; inset: -1px; padding: 1px; border-radius: 16px; background-image: linear-gradient(rgba(255, 255, 255, 0.14), transparent 75%); mask-image: linear-gradient(#fff 0 0), linear-gradient(#fff 0 0); mask-clip: content-box, border-box; mask-origin: content-box, border-box; mask-composite: exclude; pointer-events: none; }
        .rp-card p { margin: 0; }
        .rp-card span { padding: 2px 6px; border-radius: 6px; background: rgba(255, 255, 255, 0.055); }
      </style>
      <div class="rp-frame"><div class="rp-list"><div class="rp-card">
        <p>Call the climbing gym</p>
        <p data-expect="contrast:certain" style="color: rgb(90, 90, 90)">Two gyms, a third in January</p>
        <span>Today</span>
      </div></div></div>`,
    name: "roma.app cards inside a scaled window are judged under gradient borders that a pseudo-element of the card and one of the window cut out with two mask layers",
  },
  {
    html: `
      <style>
        .vc-models { position: relative; width: 440px; margin-bottom: 12px; background: rgb(0, 0, 0); color: rgb(161, 161, 161); font: 14px/20px sans-serif; }
        .vc-rows { position: relative; overflow-x: auto; }
        .vc-rows a { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 0 8px; color: inherit; text-decoration: none; }
        .vc-rows b { color: rgb(237, 237, 237); font-weight: 500; }
        .vc-rows s { color: rgb(143, 143, 143); }
        .vc-off { padding: 4px 8px; background: rgb(237, 237, 237); color: rgb(10, 10, 10); font-size: 12px; }
        .vc-more { position: absolute; inset: auto 0 0; z-index: 10; display: flex; justify-content: center; align-items: center; height: 52px; background-image: linear-gradient(to top, rgb(0, 0, 0) 25%, rgba(0, 0, 0, 0) 100%); }
        .vc-more button { height: 32px; padding: 0 10px; border: 0; border-radius: 99px; background: rgb(10, 10, 10); color: rgb(237, 237, 237); font: 500 14px sans-serif; box-shadow: 0 0 0 1px rgb(46, 46, 46); }
        .vc-sheen { background-image: linear-gradient(rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0)); }
        .vc-edge { background: linear-gradient(to top, rgb(0, 0, 0), rgba(0, 0, 0, 0)) no-repeat left bottom / 100% 12px; }
      </style>
      <div class="vc-models">
        <div class="vc-rows">
          <a href="#kimi"><b>Kimi K3</b><span class="vc-off">-10%</span><s>$1.00/M</s><b>$0.90/M</b><span>Text</span></a>
          <a href="#glm"><b data-expect="contrast:review">GLM 5.2</b><span class="vc-off" data-expect="contrast:review">-25%</span><s>$0.75/M</s><b>$0.56/M</b><span>Vision</span><i data-expect="contrast:certain" style="color: rgb(70, 70, 70)">Faint</i></a>
        </div>
        <div class="vc-more"><button type="button">Show more</button></div>
      </div>
      <div class="vc-models">
        <div class="vc-rows">
          <a href="#qwen"><b>Qwen 4</b><span>Image</span></a>
          <a href="#nova"><b>Nova 3</b><span>Audio</span></a>
        </div>
        <div class="vc-more vc-sheen"></div>
      </div>
      <div class="vc-models">
        <div class="vc-rows">
          <a href="#flux"><b>Flux 3</b><span>Image</span></a>
          <a href="#veo"><b>Veo 5</b><span>Video</span></a>
        </div>
        <div class="vc-more vc-edge"></div>
      </div>`,
    name: "vercel.com model table whose last row sits under the gradient of a Show more bar is left for review unless it fails on its own, and a row under a sheen that cannot hurt it or beside a gradient placed clear of it passes",
  },
  {
    html: `
      <style>
        .lin-shot { position: relative; width: 440px; height: 272px; margin-top: 0.4px; background: rgb(8, 9, 10); font: 16px/24px sans-serif; }
        .lin-shot img { position: absolute; left: 0; top: 32px; display: block; width: 440px; height: 240px; }
        .lin-chip { position: absolute; left: 24px; top: 40px; z-index: 1; padding: 2px 8px; border-radius: 4px; background: rgba(94, 106, 210, 0.2); backdrop-filter: blur(8px); color: rgb(130, 143, 255); font-size: 10px; }
      </style>
      <div class="lin-shot">
        <img alt="" src="${halves("rgb(20, 22, 24)", "rgb(230, 230, 230)")}">
        <div class="lin-chip" ${UNPLAYED}>Beta</div>
      </div>`,
    name: "linear.app frosted badge beside the top edge of a screenshot that starts partway into a pixel is judged by the screenshot's pixels",
  },
  {
    html: `
      <style>
        .lin-pane { position: relative; width: 440px; height: 120px; background: rgb(8, 9, 10); font: 16px/24px sans-serif; }
        .lin-pane p { position: absolute; left: 20px; top: 54px; margin: 0; color: rgb(247, 248, 248); font-weight: 700; }
        .lin-tag { position: absolute; left: 24px; top: 36px; z-index: 1; padding: 2px 8px; border-radius: 4px; background: rgba(94, 106, 210, 0.2); backdrop-filter: blur(8px); color: rgb(130, 143, 255); font-size: 10px; }
      </style>
      <div class="lin-pane">
        <p data-expect="contrast:review">Workbench</p>
        <div class="lin-tag" data-expect="contrast:review">Beta</div>
      </div>`,
    name: "linear.app frosted badge with a caption behind its lower edge is left for review, because the blur smears the caption under the label",
  },
  {
    html: `
      <style>
        .lin-hero { position: relative; overflow: clip visible; width: 440px; height: 240px; margin-bottom: 8px; background: rgb(8, 9, 10); }
        .lin-stage { position: relative; height: 80px; pointer-events: none; }
        .lin-stage img { position: absolute; left: 0; top: 0; display: block; width: 440px; height: 240px; }
        .lin-copy { position: relative; padding: 0 8px; }
        .lin-title { margin: 0; color: rgb(247, 248, 248); font: 500 24px/24px sans-serif; letter-spacing: -0.48px; white-space: pre-line; }
        .lin-word { display: inline-block; translate: 0px; }
        .lin-tight .lin-word + .lin-word { margin-left: -24px; }
      </style>
      <section class="lin-hero">
        <div class="lin-stage"><img alt="" src="${halves("rgb(20, 22, 24)", "rgb(230, 230, 230)")}"></div>
        <div class="lin-copy">
          <h1 class="lin-title"><span class="lin-word" ${UNPLAYED}>Turn</span> <span class="lin-word" ${UNPLAYED}>customer</span>
<span class="lin-word" ${UNPLAYED}>signals</span> <span class="lin-word" ${UNPLAYED}>into</span></h1>
          <h2 class="lin-title" style="margin-left: 232px"><span class="lin-word" ${FAILS}>what</span> <span class="lin-word" ${FAILS}>you</span>
<span class="lin-word" ${FAILS}>build</span> <span class="lin-word" ${FAILS}>next</span></h2>
          <h3 class="lin-title lin-tight"><span class="lin-word" data-expect="contrast:review">Signals</span><span class="lin-word" data-expect="contrast:review">Signals</span></h3>
        </div>
      </section>`,
    name: "linear.app/signals heading split into inline-block words is judged word by word over the picture behind it, and words whose glyphs run into each other are left for review",
  },
  {
    html: `
      <style>
        .hs-band { position: relative; width: 520px; height: 120px; margin-bottom: 8px; font: 16px/24px sans-serif; }
        .hs-note { position: absolute; left: 16px; top: 8px; z-index: 1; width: 300px; height: 90px; margin: 0; color: rgb(74, 68, 65); }
        .hs-line { position: absolute; left: 16px; top: 60px; margin: 0; }
        .hs-band img { position: absolute; left: 0; top: 0; display: block; width: 520px; height: 120px; }
      </style>
      <div class="hs-band"><img alt="" src="${halves("rgb(250, 248, 247)", "rgb(20, 22, 24)")}"><p class="hs-note" ${UNPLAYED} style="overflow: auto">Short banner</p><p class="hs-line" ${UNPLAYED} style="color: rgb(74, 68, 65)">Working across teams</p></div>`,
    name: "helpscout.com text under a scroll box that has nothing to scroll, whose words stay clear of it",
  },
  {
    html: `
      <style>
        .lin-page { position: relative; width: 440px; height: 518px; background: rgb(235, 235, 235); }
        .lin-bar { position: absolute; left: 0; right: 0; height: 72px; isolation: isolate; font: 14px/20px sans-serif; }
        .lin-bar::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(rgb(8, 9, 10) 0%, rgba(0, 0, 0, 0) 100%); pointer-events: none; }
        .lin-bar a { position: absolute; left: 16px; color: rgb(247, 248, 248); text-decoration: none; }
        .lin-over::before { z-index: auto; }
        .lin-flow::before { position: static; display: block; height: 72px; }
        .lin-scrim::before { content: none; }
        .lin-scrim::after { content: ""; position: absolute; inset: 0; background: linear-gradient(rgb(8, 9, 10) 0%, rgba(0, 0, 0, 0) 100%); }
        .lin-worded::before { content: "New"; }
        .lin-sunk a { z-index: -2; }
      </style>
      <div class="lin-page">
        <header class="lin-bar" style="top: 0">
          <a href="#product" style="top: 2px">Product</a>
          <a href="#pricing" style="top: 50px" data-expect="contrast:certain">Pricing</a>
        </header>
        <header class="lin-bar lin-over" style="top: 74px"><a href="#customers" style="top: 2px; position: static" data-expect="contrast:review">Customers</a></header>
        <header class="lin-bar lin-worded" style="top: 148px"><a href="#docs" style="top: 2px; left: 80px" data-expect="contrast:review">Docs</a></header>
        <header class="lin-bar lin-sunk" style="top: 222px"><a href="#blog" style="top: 2px" data-expect="contrast:review">Blog</a></header>
        <header class="lin-bar lin-over" style="top: 296px"><a href="#method" style="top: 2px">Method</a></header>
        <header class="lin-bar lin-flow" style="top: 370px"><a href="#changelog" style="top: 2px" data-expect="contrast:review">Changelog</a></header>
        <header class="lin-bar lin-scrim" style="top: 444px"><span data-expect="contrast:review" style="color: rgb(247, 248, 248)">Contact</span></header>
      </div>`,
    name: "linear.app header link over the gradient its bar paints from a pseudo-element under its content is judged through that gradient, and a pseudo-element that paints above the link or carries text is left for review",
  },
  {
    html: `
      <style>
        .doc-column { position: relative; width: 448px; height: 248px; overflow: hidden; background: rgb(8, 9, 10); font: 15px/20px sans-serif; }
        .doc-sheet { position: relative; isolation: isolate; margin: 0 24px; height: 320px; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; background: rgb(20, 21, 22); color: rgb(247, 248, 248); }
        .doc-bar { position: relative; z-index: 2; padding: 12px 16px 0; color: rgb(138, 143, 152); }
        .doc-body { overflow: hidden; padding: 0 16px; }
        .doc-label { display: block; opacity: 0.8; padding: 8px 0; color: rgb(138, 143, 152); }
        .doc-box { position: relative; opacity: 0.8; padding: 8px 12px; border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 12px; background: rgb(22, 23, 24); }
        .doc-column .lin-mask { position: absolute; inset: 0; z-index: 0; width: 448px; height: 248px; pointer-events: none; }
      </style>
      <div class="doc-column">
        <div class="doc-sheet">
          <div class="doc-bar"><span ${UNPLAYED}>Restricted</span></div>
          <div class="doc-body">
            <span class="doc-label" ${FAILS}>Trigger</span>
            <div class="doc-box"><span ${UNPLAYED}>Schedule</span></div>
            <span class="doc-label" ${FAILS}>Instructions</span>
            <div class="doc-box"><strong data-expect="contrast:review">Beta readiness</strong></div>
            <span class="doc-label" data-expect="contrast:review">How should it appear?</span>
          </div>
        </div>
        ${fade("doc-fade", [1, 0], [26, 62])}
      </div>`,
    name: "linear.app/documents rows of a document card under an svg fade that hides the last one",
  },
  {
    html: `
      <style>
        .lid-column { position: relative; width: 448px; overflow: hidden; background: rgb(8, 9, 10); font: 15px/20px sans-serif; }
        .lid-sheet { position: relative; isolation: isolate; margin: 0 24px; padding: 8px 16px; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; background: rgb(20, 21, 22); color: rgb(247, 248, 248); }
        .lid-row { padding: 8px 0; }
        .lid-row > span { opacity: 0.8; }
        .lid-fade { position: absolute; left: 0; right: 0; bottom: 0; z-index: 1; height: 60px; pointer-events: none; }
        .lid-column .lin-mask { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
      </style>
      <div class="lid-column">
        <div class="lid-sheet">
          <div class="lid-row"><span data-expect="contrast:review" style="padding: 2px 8px; border-radius: 4px; background: rgba(94, 106, 210, 0.2); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); opacity: 1">Beta</span></div>
          <div class="lid-row"><span data-expect="contrast:review" style="opacity: 1">Inside a wrapped fade</span></div>
          <div class="lid-fade">${fade("lid-fade", [1, 0], [0, 100])}</div>
        </div>
      </div>`,
    name: "linear.app/documents text and a frosted badge under a fade that sits in a wrapper of its own inside the card",
  },
  {
    html: `
      <div style="background: rgb(4, 3, 32); padding-bottom: 200px">
        <nav style="height: 88px; padding: 16px 24px 0; background-image: linear-gradient(rgb(5, 6, 36) 5%, rgba(5, 6, 36, 0) 100%)">
          <div style="height: 72px; background: rgba(42, 50, 117, 0.5); backdrop-filter: blur(74px) saturate(1.6)">
            <a href="#cluster" data-expect-webkit="contrast:review" style="display: inline-block; padding: 16px 24px; color: rgb(255, 255, 255); font: 15px / 40px sans-serif">DeepCluster</a>
          </div>
        </nav>
      </div>`,
    name: "deepinfra.com nav link on a glass bar with a blur wider than the replay window",
  },
  {
    html: `
      <div style="background: rgb(4, 3, 32); padding-bottom: 200px">
        <nav style="position: relative; height: 88px; padding: 16px 24px 0; background-image: linear-gradient(rgb(5, 6, 36) 5%, rgba(5, 6, 36, 0) 100%)">
          <div style="position: absolute; left: 250px; top: 16px; width: 200px; height: 72px; background: rgb(255, 255, 255)"></div>
          <div style="position: relative; height: 72px; background: rgba(42, 50, 117, 0.5); backdrop-filter: blur(74px) saturate(1.6)">
            <a href="#cluster" data-expect="contrast:review" style="display: inline-block; padding: 16px 24px; color: rgb(255, 255, 255); font: 15px / 40px sans-serif">DeepCluster</a>
          </div>
        </nav>
      </div>`,
    name: "deepinfra.com nav link on a glass bar with a wide blur over a white block near the text",
  },
  {
    html: `
      <div style="background: rgb(11, 11, 12)">
        <header style="position: sticky; top: 0; z-index: 60; padding: 24px; background: rgba(11, 11, 12, 0.82); backdrop-filter: blur(24px) saturate(1.5)">
          <button type="button" data-expect-webkit="contrast:review" style="border: 0; background: none; color: rgb(163, 158, 149); font: 15px sans-serif">AI Employees</button>
        </header>
        <div style="height: 300px"></div>
        <div style="height: 600px; background: rgb(255, 255, 255)"></div>
      </div>`,
    name: "marblism.com sticky glass header judged where it rests, over the dark page",
  },
  {
    html: `
      <div style="background: rgb(11, 11, 12)">
        <header style="position: sticky; top: 0; z-index: 60; padding: 24px; background: rgba(11, 11, 12, 0.5); backdrop-filter: blur(24px) saturate(1.5)">
          <button type="button" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="border: 0; background: none; color: rgb(163, 158, 149); font: 15px sans-serif">AI Employees</button>
        </header>
        <div style="height: 200px; margin-top: -80px; background: rgb(255, 255, 255)"></div>
        <div style="height: 600px"></div>
      </div>`,
    name: "marblism.com sticky glass header that rests over a white band",
  },
  {
    html: `
      <style>body { background-image: linear-gradient(rgb(242, 238, 235), rgb(249, 249, 249)) }</style>
      <div style="position: absolute; top: 0; left: 0; width: 100%; height: 400px; background: rgb(230, 228, 226)"></div>
      <div style="position: fixed; top: 0; left: 0; right: 0; z-index: 9; background: rgba(255, 255, 255, 0.4); backdrop-filter: blur(16px)">
        <a href="#lab" data-expect-webkit="contrast:review" style="display: block; padding: 4px 24px; color: rgb(11, 31, 48); font: 15px / 24px sans-serif">Cloud Lab</a>
      </div>
      <div style="height: 1200px"></div>`,
    name: "ginkgo.bio fixed glass nav at the top edge of a page with a gradient background",
  },
  {
    html: `${SM_STYLE}${codePanel("", "", FAILS, "")}`,
    name: "speechmatics.com code lines in a clear scroller on a glass card over a faint grid are judged over everything under the scroller",
  },
  {
    html: `${SM_STYLE}${codePanel('<div class="sm-slab"></div>', "", FAILS, 'data-expect="contrast:review" style="color: rgb(110, 110, 110)"')}${codePanel("", "inset: 50px -1px 12px", 'data-expect="contrast:review"', "")}`,
    name: "speechmatics.com code panel over a dark slab, or with a ring that crosses the lines, stays undecided",
  },
  {
    html: `${SM_STYLE}${codePanel("", "inset: 60px 20px 12px", FAILS, "")}`,
    name: "speechmatics.com line numbers that scroll out from under a ring are judged there",
  },
  {
    html: `${SM_STYLE}${codePanel('<div class="sm-comet"></div>', "", FAILS, 'data-expect="contrast:review" style="color: rgb(100, 100, 100)"')}`,
    name: "speechmatics.com code panel with a dark dot that is away now but drifts under the lines stays undecided",
  },
  {
    html: `
      <style>
        .lf-box { position: relative; width: 420px; margin-bottom: 16px; border: 1px solid rgb(207, 207, 201); background: rgb(246, 246, 243); font: 14px/28px sans-serif; }
        .lf-box::before { content: ""; position: absolute; inset: -1px; z-index: 10; pointer-events: none; background: rgb(64, 64, 57); mask-image: ${CORNER_MASK}, ${CORNER_MASK}; mask-position: 0 0, 100% 100%; mask-size: 8px 8px; mask-repeat: no-repeat; }
        .lf-box.tiled::before { mask-repeat: repeat; }
        .lf-box td { padding: 8px 16px; color: rgb(61, 61, 56); }
        .lf-box td.faint { color: rgb(170, 170, 165); }
        .lf-corner { position: absolute; left: 0; top: 0; font: 10px/10px sans-serif; color: rgb(61, 61, 56); }
      </style>
      <div class="lf-box"><table><tr><td>Provider</td><td class="faint" data-expect="contrast:certain">API key</td></tr></table></div>
      <div class="lf-box"><span class="lf-corner" data-expect="contrast:review">ab</span><table><tr><td>Authentication</td></tr></table></div>
      <div class="lf-box tiled"><table><tr><td data-expect="contrast:review">OpenAI Responses</td></tr></table></div>`,
    name: "langfuse.com corner box: a pseudo-element masked down to corner tiles paints nothing over the table text away from the corners",
  },
  {
    html: `
      <style>
        .kth-item { display: flex; align-items: center; gap: 4px; padding: 8px; border: 0; background: rgb(255, 255, 255); font: 16px/24px sans-serif; color: rgb(0, 0, 97); }
        .kth-item::after { content: ""; width: 20px; height: 20px; background: rgb(0, 0, 97); mask-image: ${CORNER_MASK}; mask-size: cover; rotate: 90deg; }
        .kth-item.faint { color: rgb(160, 160, 180); }
        .kth-item.wide::after { width: 8px; height: 60px; mask-image: none; }
        .ax-label { display: flex; gap: 8px; padding: 8px; background: rgb(255, 255, 255); font: 14px/24px sans-serif; color: rgb(26, 26, 26); }
        .ax-label::before { content: ""; position: relative; top: 2px; bottom: -2px; width: 16px; height: 16px; border-radius: 50%; background: rgb(178, 178, 178); }
        .ax-label.shifted::before { top: 0; bottom: 0; left: 30px; background: rgb(26, 26, 26); }
      </style>
      <button class="kth-item"><span>Utbildning</span></button>
      <button class="kth-item faint"><span data-expect="contrast:certain">Forskning</span></button>
      <button class="kth-item wide"><span data-expect="contrast:review">Samverkan</span></button>
      <label class="ax-label"><span>Compare</span></label>
      <label class="ax-label shifted"><span data-expect="contrast:review">Compare</span></label>`,
    name: "kth.se menu chevron turned in its own square and arcteryx.com radio dot nudged down stay beside the label in their row",
  },
  {
    html: `
      <style>
        .dz-window { padding: 16px; background: rgb(250, 250, 250); font: 16px/24px sans-serif; color: rgb(24, 24, 27); }
        .dz-window::before { content: ""; display: block; width: 12px; height: 12px; margin-bottom: 16px; border-radius: 50%; opacity: 0.3; box-shadow: rgb(24, 24, 27) 22px 0 0; }
        .dz-card { position: relative; padding: 16px; background: rgb(255, 255, 255); transform: translateX(0); }
        .dz-card.lifted { transform: translateY(-36px); }
        .dz-card.sheer { background: none; }
        .dz-card .faint { color: rgb(170, 170, 175); }
      </style>
      <div class="dz-window"><div class="dz-card"><h2>Design system</h2><p class="faint" data-expect="contrast:certain">Semantic colors</p></div></div>
      <div class="dz-window"><div class="dz-card lifted"><h2>Design system</h2><p class="faint" data-expect="contrast:certain">Semantic colors</p></div></div>
      <div class="dz-window"><div class="dz-card lifted sheer"><p class="faint" data-expect="contrast:certain">Semantic colors</p></div></div>
      <div class="dz-window"><div class="dz-card lifted sheer" style="transform: translateY(-58px)"><p class="faint" data-expect="contrast:review">Semantic colors</p></div></div>`,
    name: "daisyui.com mockup window: an identity transform on the card keeps its text in the flow beside the window dots",
  },
  {
    html: `
      <style>
        .rm-page { position: relative; width: 1000px; height: 520px; background: rgb(255, 255, 255); }
        .rm-content { position: relative; zoom: 1.40625; width: 700px; height: 360px; }
        .rm-shape { position: absolute; left: 0; top: 20px; width: 700px; height: 300px; z-index: 301; border-radius: 8px; background: rgb(0, 0, 0); }
        .rm-widget { position: absolute; left: 39px; width: 179px; height: 18px; z-index: 302; }
        .rm-scaled { display: flex; width: 179px; height: 18px; zoom: 0.711111; transform: scale(1.40625); transform-origin: 0 0; }
        .rm-scaled.uneven { transform: scale(1.2); }
        .rm-widget p { margin: 0; font: 500 12px/18px sans-serif; }
      </style>
      <article class="rm-page"><div class="rm-content">
        <div class="rm-shape"></div>
        <div class="rm-widget" style="top: 60px"><div class="rm-scaled"><p><span ${UNPLAYED} style="color: rgb(255, 255, 255)">Company</span></p></div></div>
        <div class="rm-widget" style="top: 120px"><div class="rm-scaled"><p><a data-expect="contrast:certain" href="#" style="color: rgba(255, 255, 255, 0.4)">Templates</a></p></div></div>
        <div class="rm-widget" style="top: 180px"><div class="rm-scaled uneven"><p><span data-expect="contrast:review" style="color: rgb(255, 255, 255)">Product</span></p></div></div>
      </div></article>`,
    name: "readymag.com footer: a widget layer zoomed as a whole holds text whose own zoom and scale cancel out, so the links are replayed in the layer's coordinates, and a widget scaled a second time keeps its text for review",
  },
  {
    html: `
      <style>
        .bn-hero { position: relative; width: 480px; height: 120px; margin-bottom: 8px; overflow: hidden; }
        .bn-art { position: absolute; inset: 0; background: linear-gradient(rgb(60, 20, 90), rgb(20, 30, 80)); }
        .bn-art.pale { background: rgb(240, 240, 240); }
        .bn-fog { position: absolute; inset: 0; background: rgb(17, 17, 20); mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='5' fill='black'/%3E%3C/svg%3E"); mask-size: 100% 100%; }
        .bn-fog.blended { mix-blend-mode: multiply; }
        .bn-line { position: relative; z-index: 10; margin: 0; padding: 40px 16px; font: 600 20px/28px sans-serif; color: rgb(255, 255, 255); }
      </style>
      <div class="bn-hero"><div class="bn-art"><div class="bn-fog"></div></div><p ${UNPLAYED} class="bn-line">What will you build today?</p></div>
      <div class="bn-hero"><div class="bn-art pale"><div class="bn-fog"></div></div><p data-expect="contrast:review" class="bn-line">Over a pale art</p></div>
      <div class="bn-hero"><div class="bn-art"><div class="bn-fog" style="background: rgb(240, 240, 240)"></div><div class="bn-fog"></div></div><p data-expect="contrast:review" class="bn-line">Under two masked fogs</p></div>
      <div class="bn-hero"><div class="bn-art"><div class="bn-fog"></div><div style="position: absolute; inset: 0; background: rgb(200, 200, 200); mix-blend-mode: multiply"></div></div><p data-expect="contrast:review" class="bn-line">Under a blended layer</p></div>
      <div class="bn-hero"><div class="bn-art"><div class="bn-fog blended"></div></div><p data-expect="contrast:review" class="bn-line">Under a blended fog</p></div>
      <div class="bn-hero"><div class="bn-art pale"><div class="bn-fog" style="background: rgb(17, 17, 20)"><p data-expect="contrast:review" class="bn-line">Inside the fog</p></div></div></div>`,
    name: "bolt.new hero: a fog under an image mask is bounded by the scene without it and with it whole, and two masked layers, a blend mode or text inside the fog keep the text for review",
  },
  {
    html: `
      <div style="position: relative; background: rgb(255, 255, 255); font: 14px/20px sans-serif; color: rgb(90, 90, 90)">
        <p>How to build a product team</p>
        <span style="position: absolute; top: 0; left: 0; width: 300px; height: 60px; opacity: 0.0001; pointer-events: none"><span style="display: block; height: 60px; background: rgb(60, 60, 60); backdrop-filter: blur(7px)"></span></span>
      </div>
      <div style="position: relative; background: rgb(255, 255, 255); font: 14px/20px sans-serif; color: rgb(90, 90, 90)">
        <p data-expect="contrast:review">How to build a product team</p>
        <span style="position: absolute; top: 0; left: 0; width: 300px; height: 60px; opacity: 0.4; pointer-events: none"><span style="display: block; height: 60px; background: rgb(60, 60, 60); backdrop-filter: blur(7px)"></span></span>
      </div>`,
    name: "mixpanel.com closed menu that keeps a trace of opacity over the page",
  },
  {
    html: `
      <style>
        .ra-button { all: unset; display: inline-block; margin: 8px; padding: 6px 14px; border-radius: 8px; background: oklch(0.981187 0.125245 284.23); box-shadow: oklch(0.851751 0.200392 284.23) 0 -1px 0 0 inset, oklch(0.911434 0.175343 284.23) 0 0 0 1px inset, rgba(255, 255, 255, 0.8) 0 2px 0 0 inset, oklch(0.952045 0.150294 284.23) 0 -8px 8px -2px inset; font: 500 14px/20px Arial; }
      </style>
      <button class="ra-button" style="color: oklch(0.296725 0.25049 284.23)" ${UNPLAYED}>Today</button>
      <button class="ra-button" style="color: oklch(0.75 0.25 284.23)" ${SEEN_FAILS} ${UNPLAYED}>Tomorrow</button>`,
    name: "react-aria.adobe.com button whose text, fill and inner shadows are all outside srgb is judged by both ways a screen can show them",
  },
];

const DOCTOR_FILL =
  "background-color: rgb(252, 252, 252); background-image: linear-gradient(in oklab 180deg, oklab(67.6% -0.076 -0.18) 0%, oklab(64.2% -0.086 -0.201) 100%)";

const doctorButton = (
  mark: string,
  wrap: string,
  ink = "rgb(255, 255, 255)"
): string =>
  `<div style="${wrap}; display: flex; margin-bottom: 12px">
    <a style="display: flex; align-items: center; height: 49px; padding: 0 28px; border-radius: 7px; ${DOCTOR_FILL}"><div ${mark} style="color: ${ink}; font: 500 17px/25px sans-serif">View GitHub</div></a>
  </div>`;

const glowLine = (id: string, ink: string): string =>
  `<div style="position: relative; width: 360px; height: 120px; margin-bottom: 12px; background: rgb(250, 250, 250)">
    <div style="position: absolute; left: 0; top: 0; width: 360px; height: 120px; background: rgb(225, 230, 250); filter: blur(12px)"></div>
    <div id="${id}" style="position: absolute; left: 57px; top: 50px; color: ${ink}; font: 13px/23px sans-serif">52 lines</div>
  </div>`;

const doctorTerminal = (mark: string, wrap: string): string =>
  `<div style="${wrap}; margin-bottom: 12px">
    <div style="height: 120px; padding: 4px 0 0 32px; overflow: hidden; mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 100%), linear-gradient(to right, #000 calc(100% - 96px), transparent 100%); mask-composite: intersect; font: 19px/28px sans-serif">
      <div data-expect="contrast:review" style="color: rgb(66, 66, 66)">Performance <span ${mark} style="color: rgb(255, 149, 0)">55</span></div>
    </div>
  </div>`;

const grainOf = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 8;
  canvas.height = 8;

  const paint = canvas.getContext("2d");

  for (let at = 0; at < 64; at += 1) {
    if (paint !== null) {
      paint.fillStyle = `rgba(255, 255, 255, ${(at % 5) / 50})`;
      paint.fillRect(at % 8, Math.floor(at / 8), 1, 1);
    }
  }

  return canvas.toDataURL("image/png");
};

const shaderBand = (
  id: string,
  shades: readonly string[],
  want: string
): string => `
  <main style="position: relative; z-index: 1; overflow: clip; width: 900px; height: 420px; background: rgb(1, 1, 1)">
    <div style="pointer-events: none; position: absolute; z-index: 1; box-sizing: border-box; left: -100px; top: 300px; width: 700px; height: 900px; rotate: 315deg; transform-origin: 0% 0%; border-inline: 0.5px solid oklab(0.51 0 0 / 0.2)">
      <div style="position: relative; isolation: isolate; width: 100%; height: 100%">
        <canvas data-shades="${shades.join("|")}" width="350" height="450" style="position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; contain: strict; overflow: clip"></canvas>
      </div>
    </div>
    <div style="pointer-events: none; position: absolute; inset: 0; z-index: 5"><div style="position: absolute; inset: 0; opacity: 0.25; background: url('${grainOf()}') 0 0 / 8px 8px repeat"></div></div>
    <div style="position: relative; z-index: 10; padding: 200px 120px">
      <p id="${id}" ${want} style="margin: 0; font: 16px/24px sans-serif; color: lab(59.79 0 0)">Paper desktop unlocks a new design workflow</p>
    </div>
  </main>`;

const turnedShader = (id: string, shades: readonly string[]): string => `
  <main style="position: relative; z-index: 1; overflow: clip; width: 900px; height: 420px; background: rgb(1, 1, 1)">
    <div style="pointer-events: none; position: absolute; z-index: 1; box-sizing: border-box; left: -100px; top: 300px; width: 700px; height: 900px; rotate: 315deg; transform-origin: 0% 0%">
      <div style="position: relative; isolation: isolate; width: 100%; height: 100%">
        <canvas data-shades="${shades.join("|")}" width="350" height="450" style="position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%"></canvas>
      </div>
    </div>
    <div style="position: relative; z-index: 10; padding: 200px 120px">
      <p id="${id}" style="margin: 0; font: 16px/24px sans-serif; color: rgb(85, 85, 85)">Paper desktop unlocks a new design workflow</p>
    </div>
  </main>`;

const olderLine = (tag: string, size: string): string =>
  `<${tag} data-expect="contrast:certain" style="margin: 0; flex: none; ${size}; color: rgb(153, 153, 153)">Older message</${tag}>`;

const SHADER_MS = 40;

const RHYTHM = [0, 1, 1, 0, 1, 0, 0];

const shaderLoop = (canvas: HTMLCanvasElement): number => {
  const shades = (canvas.dataset.shades ?? "").split("|");
  const paint = canvas.getContext("2d");
  let step = 0;

  const frame = (): void => {
    if (paint !== null) {
      paint.fillStyle = shades[RHYTHM[step % RHYTHM.length] ?? 0] ?? "";
      paint.fillRect(0, 0, canvas.width, canvas.height);
    }

    step += 1;
  };

  frame();

  return window.setInterval(frame, SHADER_MS);
};

const ringed = (ring: string, color: string, expects: string): string => `
  <div class="${ring}" style="position: relative; height: 60px; padding: 20px; background: #fff">
    <p style="margin: 0; font: 14px/20px Arial; color: ${color}" data-expect="${expects}">Scheduling activity</p>
  </div>`;

describe("contrast on more rows taken from real pages", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES)("$name", async ({ html }) => {
    document.body.innerHTML = `<section>${html}</section>`;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("designsystem.digital.gov label parked left of a scroller start is out of reach, and text scrolled out of view above stays judged", async () => {
    document.body.innerHTML = `<section>
      <div style="height: 200px; overflow: hidden auto; background: rgb(255, 255, 255)">
        <div style="position: relative; height: 600px; font: 12px/14px sans-serif">
          <span style="position: absolute; left: -15000px; top: 40px; color: rgb(250, 250, 250)">View on GitHub</span>
        </div>
      </div>
      <div id="scrolled" style="height: 200px; overflow: hidden auto; background: rgb(255, 255, 255)">
        <div style="height: 900px; font: 14px/20px sans-serif">
          <p data-expect="contrast:certain" style="margin: 0; color: rgb(170, 170, 170)">Scrolled past</p>
        </div>
      </div>
      <div id="sideways" style="width: 300px; overflow: auto hidden; background: rgb(255, 255, 255)">
        <div style="width: 1200px; font: 14px/20px sans-serif">
          <p data-expect="contrast:certain" style="margin: 0; width: 200px; color: rgb(170, 170, 170)">Scrolled aside</p>
        </div>
      </div>
    </section>`;

    document.querySelector("#scrolled")?.scrollTo(0, 400);
    document.querySelector("#sideways")?.scrollTo(600, 0);

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("chat history in a column-reverse scroller and a row-reverse strip stays judged where it starts above or left of the scroller", async () => {
    document.body.innerHTML = `<section style="font: 14px/20px sans-serif">
      <div style="height: 200px; overflow: auto; display: flex; flex-direction: column-reverse; background: rgb(255, 255, 255)">
        ${Array.from({ length: 6 }, () => olderLine("p", "height: 60px")).join("")}
      </div>
      <div style="width: 300px; overflow: auto; display: flex; flex-direction: row-reverse; background: rgb(255, 255, 255)">
        ${Array.from({ length: 3 }, () => olderLine("span", "width: 200px")).join("")}
      </div>
      <div style="width: 300px; height: 100px; overflow: auto; writing-mode: vertical-rl; background: rgb(255, 255, 255)">
        <div style="block-size: 900px"></div><p data-expect="contrast:certain" style="margin: 0; color: rgb(153, 153, 153)">Far line</p>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("paper.design fixed footer that page content covers until the page is scrolled to the end is judged on the footer", async () => {
    document.body.innerHTML = `<section>
      <main style="position: relative; z-index: 1; overflow: hidden; height: 1600px; background: rgb(252, 252, 250)"><div style="position: absolute; inset: 0; z-index: 0; background-image: ${corner("rgba(0, 0, 0, 0.1)")}; background-size: 8px 8px"></div></main>
      <footer style="clip-path: border-box; overflow: hidden; height: 1400px; background: rgb(252, 252, 250)">
        <div style="position: fixed; left: 100px; top: 120px; isolation: isolate">
          <h4 data-expect="contrast:certain" style="margin: 0; font: 500 14px/28px sans-serif; color: color(srgb 0.094 0.094 0.094 / 0.5)">Tools</h4>
          <h4 style="margin: 0; font: 500 14px/28px sans-serif; color: rgb(24, 24, 24)">Community</h4>
          <div style="position: relative; width: 120px">
            <div style="position: absolute; inset: 0; background-image: ${corner("rgb(236, 236, 236)")}; background-size: 4px 4px"></div>
            <h4 data-expect="contrast:review" style="position: relative; margin: 0; font: 500 14px/28px sans-serif; color: color(srgb 0.094 0.094 0.094 / 0.5)">Compare</h4>
          </div>
        </div>
      </footer>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["border-box", "contrast:certain"],
    ["padding-box", "contrast:certain"],
    ["inset(0px)", "contrast:certain"],
    ["polygon(0 0, 100% 0, 100% 100%, 0 100%)", "contrast:certain"],
    ["circle(50%)", "contrast:review"],
    ["inset(0px) content-box", "contrast:review"],
    ["inset(-760px 0px 0px)", "contrast:review"],
  ])(
    "paper.design footer clipped by %s keeps its fixed backdrop off the page above it",
    async (clip, outside) => {
      document.body.innerHTML = `<section style="background: rgb(236, 234, 228)">
        <main style="position: relative; z-index: 1; height: 900px">
          <h2 data-expect="${outside}" style="margin: 0; padding-top: 200px; font: 500 40px/48px sans-serif; color: rgb(145, 145, 145)">a fully connected canvas</h2>
        </main>
        <footer style="clip-path: ${clip}; overflow: hidden; height: 700px; border: 4px solid rgb(236, 234, 228); padding: 12px; background: rgb(255, 255, 255)">
          <p data-expect="contrast:review" style="margin: 0; font: 16px/24px sans-serif; color: rgb(160, 160, 160)">Inside the footer</p>
          <div style="position: fixed; inset: 0; background: rgb(20, 20, 20)"></div>
        </footer>
      </section>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("a fixed label on a right-to-left page that scrolls sideways out from under page content is judged", async () => {
    document.documentElement.dir = "rtl";

    document.body.innerHTML = `<section>
      <div style="position: fixed; left: 20px; top: 40px">
        <p data-expect="contrast:certain" style="margin: 0; font: 14px/28px sans-serif; color: rgb(153, 153, 153)">Behind the page</p>
      </div>
      <main style="position: absolute; z-index: 1; left: 0; top: 0; width: 400vw; height: 120px; background: rgb(255, 255, 255)"></main>
      <div style="width: 300vw; height: 10px"></div>
    </section>`;

    try {
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      document.documentElement.removeAttribute("dir");
    }
  });

  it("a fixed label under page content that covers it at every scroll offset stays hidden", async () => {
    document.body.innerHTML = `<section>
      <div style="position: fixed; left: 100px; top: 40px">
        <p style="margin: 0; font: 14px/28px sans-serif; color: rgb(153, 153, 153)">Behind the page</p>
      </div>
      <main style="position: relative; z-index: 1; overflow: hidden; height: 2400px; background: rgb(255, 255, 255)"></main>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("mintlify.design collapsed code block scrolled by a script keeps the lines above the cut on the card", async () => {
    document.body.innerHTML = `<section>${collapsed(MENTHA_DARK, codeLines("rgb(180, 180, 180)", 30))}</section>`;
    document.querySelector("#cb-view")?.scrollTo(0, 140);
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("docs.unsloth.ai link under a flat translucent image reports the colors seen through it", async () => {
    const veil =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";

    document.body.innerHTML = `<section>
      <style>
        .lid { position: relative; display: grid; width: 245px; height: 56px; }
        .lid::before { content: ""; position: relative; z-index: 10; grid-area: 1 / 1; background: url("${veil}") 0 0 / cover; }
        .lid > div { position: relative; grid-area: 1 / 1; padding: 16px 40px; background: rgb(255, 255, 255); }
        .lid a { position: relative; z-index: 5; color: rgb(85, 180, 140); font: 16px / 24px sans-serif; }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 8px"><div class="lid"><div><a id="win" href="#win">Windows</a></div></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);

    const running = engine;

    await vi.waitFor(
      async () => {
        expect(running.loading()).toBe(false);
        await running.flushNow();
        expect(running.loading()).toBe(false);
      },
      { interval: 50, timeout: 6000 }
    );

    const [issue] = [...engine.issues.values()];

    expect([issue?.tier, issue?.data?.ratio, issue?.data?.bg]).toStrictEqual([
      "certain",
      1.55,
      "rgb(255 255 128)",
    ]);
  });

  it("mintlify.com testimonial text over a photo card passes where the scrim is dark enough for any photo, and names the photo, not cover, where it is not", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 480px; height: 360px; background: rgb(250, 248, 245); font: 14px/20px sans-serif">
        <button type="button" style="all: unset; display: inline-block; width: 100%; height: 100%">
          <img alt="" src="${DRAWING}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">
          <div style="position: absolute; inset: 0; background-image: linear-gradient(to top, rgba(0, 0, 0, 0.9), rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0))"></div>
          <div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 24px">
            <p id="quote" style="margin: 0; color: rgb(255, 255, 255)">Matt Palmer</p>
          </div>
          <div style="position: absolute; left: 0; right: 0; top: 0; padding: 24px">
            <p id="role" style="margin: 0; color: rgb(255, 255, 255)">Head of Developer Relations</p>
          </div>
        </button>
        <span style="pointer-events: none; position: absolute; inset: 0; z-index: 10; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1)"></span>
      </div>
      <div style="position: relative; width: 480px; height: 60px; background: rgb(250, 248, 245); font: 14px/20px sans-serif">
        <p id="boxed" style="margin: 0; padding: 20px 0 0; color: rgb(255, 255, 255)">Photo over the text</p>
        <img alt="" src="${still("rgb(20, 20, 20)")}" style="position: absolute; left: 0; top: 16px; width: 60px; height: 30px">
      </div>
      <div style="position: relative; width: 480px; height: 60px; background: rgb(30, 30, 30); font: 14px/20px sans-serif">
        <img alt="" src="${still("rgb(90, 90, 90)")}" style="position: absolute; left: 0; top: 0; width: 80px; height: 60px">
        <div style="position: absolute; left: 80px; top: 0; width: 80px; height: 60px; background: rgb(200, 200, 200)"></div>
        <p id="split" style="position: relative; margin: 0; padding: 20px 0 0; color: rgb(255, 255, 255)">A photo and a pale panel under the text</p>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}:${issue.reason ?? ""}`)
        .toSorted()
    ).toStrictEqual([
      `boxed:review:${COVERED_REASON}`,
      ...(REPLAYS ? [] : [`quote:review:${MEDIA_REASON}`]),
      `role:review:${MEDIA_REASON}`,
      REPLAYS ? "split:certain:" : `split:review:${COVERED_REASON}`,
    ]);
  });

  it("a translucent svg fill over passing text is judged like a div veil", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255); font: 16px sans-serif">
        <p id="svg-veil" style="margin: 0; color: rgb(0, 0, 0)">Under an svg veil</p>
        <svg aria-hidden="true" width="300" height="60" style="position: absolute; inset: 0; pointer-events: none"><rect width="300" height="60" fill="rgba(255, 255, 255, 0.5)"></rect></svg>
      </div>
      <div style="position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255); font: 16px sans-serif">
        <p id="div-veil" style="margin: 0; color: rgb(0, 0, 0)">Under a div veil</p>
        <div style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.5)"></div>
      </div>
      <div style="position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255); font: 16px sans-serif">
        <p id="faint-veil" style="margin: 0; color: rgb(0, 0, 0)">Under a faint svg veil</p>
        <svg aria-hidden="true" width="300" height="60" style="position: absolute; inset: 0; pointer-events: none"><rect width="300" height="60" fill="rgba(255, 255, 255, 0.05)"></rect></svg>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted()
    ).toStrictEqual(["div-veil:review", "svg-veil:review"]);
  });

  it("text crossed by an animated faint stroke stays review", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 400px; height: 100px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span id="still" style="position: absolute; left: 20px; top: 40px; color: rgb(153, 153, 153)">Faint line across</span>
        <svg aria-hidden="true" viewBox="0 0 400 100" fill="none" style="position: absolute; inset: 0; width: 400px; height: 100px; pointer-events: none">
          <path id="drawn" d="M 0 50 L 400 50" stroke="rgba(0, 0, 0, 0.05)" stroke-width="1"></path>
        </svg>
      </div>
    </section>`;

    document
      .querySelector("#drawn")
      ?.animate(
        [{ stroke: "rgba(0, 0, 0, 0.05)" }, { stroke: "rgb(0, 0, 0)" }],
        {
          duration: 60_000,
        }
      );

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map((issue) => `${issue.el.id}:${issue.tier}`)
    ).toStrictEqual(["still:review"]);
  });

  it("a dot subpath between long strokes still counts as ink", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 400px; height: 320px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span id="dotted" style="position: absolute; left: 90px; top: 140px; color: rgb(130, 130, 130)">Dot on it</span>
        <svg aria-hidden="true" viewBox="0 0 400 320" fill="none" style="position: absolute; inset: 0; width: 400px; height: 320px; pointer-events: none">
          <path d="M 0 2 L 400 2 M 100 150 h .01 M 0 318 L 400 318" stroke="rgb(0, 0, 0)" stroke-width="12" stroke-linecap="round"></path>
        </svg>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map((issue) => `${issue.el.id}:${issue.tier}`)
    ).toStrictEqual(["dotted:review"]);
  });

  it("a mask in alpha mode shows what its black rect would hide", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative; width: 400px; height: 200px; background: rgb(255, 255, 255); font: 14px/20px sans-serif">
        <span id="alpha" style="position: absolute; left: 20px; top: 40px; color: rgb(130, 130, 130)">Alpha mask</span>
        <span id="luma" style="position: absolute; left: 20px; top: 140px; color: rgb(130, 130, 130)">Luminance mask</span>
        <svg aria-hidden="true" viewBox="0 0 400 200" fill="none" style="position: absolute; inset: 0; width: 400px; height: 200px; pointer-events: none">
          <defs><mask id="all-black"><rect x="0" y="0" width="400" height="200" fill="#000"></rect></mask></defs>
          <g mask="url(#all-black)" style="mask-mode: alpha"><path d="M 0 50 L 400 50" stroke="rgb(0, 0, 0)" stroke-width="2"></path></g>
          <g mask="url(#all-black)"><path d="M 0 150 L 400 150" stroke="rgb(0, 0, 0)" stroke-width="2"></path></g>
        </svg>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted()
    ).toStrictEqual(["alpha:review", "luma:certain"]);
  });

  it.each([0, 380])(
    "text in a hidden scroll box keeps one verdict at scrollLeft %i",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <div id="box" style="position: relative; width: 200px; overflow: hidden; white-space: nowrap; font: 16px/24px sans-serif">
          <div style="position: relative; width: 600px; height: 24px; background: linear-gradient(to right, rgb(255, 255, 255) 300px, rgb(17, 17, 17) 300px)">
            <p id="wide" style="position: relative; margin: 0; width: 600px; color: rgb(136, 136, 136)">${"Wide line of text that runs on. ".repeat(3)}</p>
          </div>
        </div>
      </section>`;

      const box = document.querySelector("#box");

      if (box !== null) {
        box.scrollLeft = scroll;
      }

      engine = await audit("aa", [contrast]);

      expect(
        [...engine.issues.values()]
          .filter((issue) => issue.el.id === "wide")
          .map((issue) => issue.tier)
      ).toStrictEqual(["review"]);
    }
  );

  it("linear.app/workbench muted headline words with a faint glow are judged by the glow that shows beside the glyphs", async () => {
    await loadFonts();

    document.body.innerHTML = `<section>
      <style>
        .wb-title { margin: 0; padding: 24px; background: rgb(8, 9, 10); font: 590 48px/50.4px pomitka-sans; letter-spacing: -0.96px; color: rgb(138, 143, 152); }
        .wb-title span { display: inline-block; text-shadow: rgba(255, 255, 255, 0.3) 0 0 2px; }
        .wb-dim { color: rgb(98, 102, 109); }
        .wb-title .wb-run { display: inline; }
      </style>
      <h1 class="wb-title"><span>cloud</span> <span>IDE</span> <span>all</span></h1>
      <h1 class="wb-title wb-dim"><span data-expect="contrast:review">cloud</span> <span data-expect="contrast:review">IDE</span> <span data-expect="contrast:review">all</span></h1>
      <h1 class="wb-title" style="width: 260px"><span class="wb-run" data-expect="contrast:review">A cloud IDE for all</span></h1>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([0, 160])(
    "reshaped.so sidebar items under a fixed header fade keep their verdicts at inner scrollTop %i",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .rs-side { position: fixed; top: 60px; left: 16px; width: 248px; height: 400px; overflow: hidden; font: 700 14px/20px sans-serif; background: rgb(255, 255, 255); }
          .rs-side::before { content: ""; position: fixed; top: 0; width: 248px; height: 140px; z-index: 9; background: rgb(255, 255, 255); }
          .rs-side::after { content: ""; position: fixed; top: 140px; width: 248px; height: 40px; z-index: 9; background: linear-gradient(rgb(255, 255, 255), rgba(0, 0, 0, 0)); }
          .rs-scroll { position: relative; height: 100%; overflow-y: auto; }
          .rs-menu { position: relative; display: flex; flex-direction: column; gap: 20px; padding: 104px 8px 1200px; }
        </style>
        <div class="rs-side"><div class="rs-scroll" id="rs-scroll"><div class="rs-menu">
          <div data-expect="contrast:review" style="color: rgb(31, 31, 31)">Getting Started</div>
          <div style="color: rgb(31, 31, 31)">Overview</div>
          <div style="color: rgb(97, 97, 97)">Our principles</div>
          <div data-expect="contrast:certain" style="color: rgb(170, 170, 170)">Integrations</div>
          <div style="color: rgb(31, 31, 31)">Releases</div>
        </div></div></div>
      </section>`;

      document.querySelector("#rs-scroll")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 100, 250])(
    "sidebar items in a zoomed panel under a fixed header fade stay review at inner scrollTop %i, where scroll offsets and page rects use different units",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .zm-side { position: fixed; top: 60px; left: 16px; width: 248px; height: 400px; overflow: hidden; font: 700 14px/20px sans-serif; background: rgb(255, 255, 255); zoom: 1.25; }
          .zm-side::before { content: ""; position: fixed; top: 0; left: 16px; width: 248px; height: 140px; z-index: 9; background: rgb(255, 255, 255); }
          .zm-side::after { content: ""; position: fixed; top: 140px; left: 16px; width: 248px; height: 40px; z-index: 9; background: linear-gradient(rgb(255, 255, 255), rgba(0, 0, 0, 0)); }
          .zm-scroll { position: relative; height: 100%; overflow-y: auto; }
          .zm-menu { display: flex; flex-direction: column; gap: 20px; padding: 24px 8px 1200px; }
        </style>
        <div class="zm-side"><div class="zm-scroll" id="zm-scroll"><div class="zm-menu">
          <div data-expect="contrast:review" style="color: rgb(31, 31, 31)">Getting Started</div>
          <div data-expect="contrast:review" style="color: rgb(170, 170, 170)">Integrations</div>
          <div data-expect="contrast:review" style="color: rgb(31, 31, 31)">Releases</div>
        </div></div></div>
      </section>`;

      document.querySelector("#zm-scroll")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 80.5, 160])(
    "a label that escapes an inner scroller keeps its verdict under a fixed header at scrollTop %f",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .es-side { position: fixed; top: 60px; left: 16px; width: 248px; height: 400px; overflow: hidden; font: 700 14px/20px sans-serif; background: rgb(255, 255, 255); }
          .es-side::before { content: ""; position: fixed; top: 0; width: 248px; height: 140px; z-index: 9; background: rgb(255, 255, 255); }
          .es-scroll { height: 100%; overflow-y: auto; }
        </style>
        <div class="es-side"><div class="es-scroll" id="es-scroll">
          <div style="height: 1600px"></div>
          <div data-expect="contrast:review" style="position: absolute; top: 20px; left: 8px; color: rgb(170, 170, 170)">Escaped label</div>
        </div></div>
      </section>`;

      document.querySelector("#es-scroll")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 200])(
    "rows hidden below a fixed panel's scroll box at rest stay clear of a bar under the panel at scrollTop %i",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .bar-side { position: fixed; top: 0; left: 0; width: 248px; height: 300px; overflow-y: auto; background: rgb(255, 255, 255); font: 14px/20px sans-serif; }
          .bar-side::after { content: ""; position: fixed; top: 300px; left: 0; width: 248px; height: 80px; z-index: 9; background: rgba(255, 255, 255, 0.85); }
        </style>
        <div class="bar-side" id="bar-side"><div style="padding: 0 8px 600px">
          ${Array.from({ length: 18 }, (_, row) => `<div style="color: rgb(110, 110, 110)">Row ${row}</div>`).join("")}
        </div></div>
      </section>`;

      document.querySelector("#bar-side")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 120])(
    "clipped sidebar labels stay clear of a fixed veil their hidden overflow reaches at scrollTop %i",
    async (scroll) => {
      document.body.innerHTML = `<section>
        <style>
          .cl-side { position: fixed; top: 0; left: 0; width: 248px; height: 300px; background: rgb(255, 255, 255); font: 14px/20px sans-serif; }
          .cl-side::after { content: ""; position: fixed; top: 0; left: 200px; width: 48px; height: 300px; z-index: 9; background: rgba(255, 255, 255, 0.75); }
          .cl-scroll { height: 100%; overflow-y: auto; }
          .cl-row { display: flex; padding: 0 8px; }
          .cl-label { width: 150px; overflow: hidden; white-space: nowrap; color: rgb(90, 90, 90); }
        </style>
        <div class="cl-side"><div class="cl-scroll" id="cl-scroll"><div style="padding-bottom: 900px">
          <div class="cl-row"><div class="cl-label">Integrations and connected workspace apps</div></div>
          <div class="cl-row"><div class="cl-label" style="text-overflow: ellipsis">Integrations and connected workspace apps</div></div>
        </div></div></div>
      </section>`;

      document.querySelector("#cl-scroll")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("lilypond.org text off two no-repeat corner images that an absolute body hands to the canvas", async () => {
    document.body.innerHTML = `<section><style>html { background: none; } body { position: absolute; top: 0; left: 100px; width: 280px; margin: 0; background-color: rgb(245, 252, 242); background-image: ${corner("rgb(120, 140, 120)")}, ${corner("rgb(60, 80, 60)")}; background-position: 100% 0%, 0% 0%; background-repeat: no-repeat, no-repeat; }</style>
      <p style="margin: 40px 0 0 30px; font: 16px sans-serif"><a href="#gnu" style="color: rgb(12, 81, 171)">GNU</a></p>
      <p style="margin: 300px 0 0 30px; font: 16px sans-serif"><a href="#de" style="color: rgb(12, 81, 171)">Deutsch</a></p>
    </section>`;

    try {
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      document.body.replaceChildren();
    }
  });

  it("vercel.com pill whose fill screens over an empty banner is judged on that fill, not on the canvas below", async () => {
    document.body.innerHTML = `<section>
      <style>
        .pill { position: relative; display: inline-flex; border-radius: 33554400px; padding: 2px 10px; font: 500 12px/24px sans-serif; }
        .pill > span { position: relative; }
        .pill.fill::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: rgb(10, 40, 80); mix-blend-mode: screen; }
        .pill.flat::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: rgb(10, 40, 80); }
        .pill > i { position: absolute; inset: 0; border-radius: inherit; background: rgb(10, 40, 80); mix-blend-mode: screen; }
      </style>
      ${heroOf("rgb(0, 0, 0)", "74", `${pillOf("screened", "rgb(82, 168, 255)")}${pillOf("screened-dim", "rgb(20, 60, 120)")}${pillOf("flat", "rgb(82, 168, 255)", "flat")}<div class="pill" style="color: rgb(82, 168, 255)"><i></i><span id="sibling">New</span></div>`)}
      ${heroOf("rgb(0, 0, 0)", "auto", pillOf("open", "rgb(82, 168, 255)"))}
      <div style="position: relative; isolation: isolate; width: 800px; height: 120px; background: rgb(255, 255, 255)">
        <div style="position: relative; z-index: 74; display: flex; gap: 16px; padding: 40px 200px">${pillOf("white", "rgb(82, 168, 255)")}${pillOf("white-dim", "rgb(20, 60, 120)")}</div>
      </div>
      <div style="background: rgb(255, 255, 255); padding: 40px 200px">
        <div style="will-change: scroll-position; display: flex">${pillOf("loose", "rgb(82, 168, 255)")}</div>
      </div>
    </section>`;

    for (const canvas of document.querySelectorAll("canvas")) {
      const paint = canvas.getContext("2d");

      if (paint !== null) {
        paint.fillStyle = "rgb(0, 0, 0)";
        paint.fillRect(0, 0, 800, 120);
        paint.fillStyle = "rgb(255, 255, 255)";
        paint.fillRect(380, 0, 40, 120);
      }
    }

    engine = await audit("aa", [contrast]);

    const running = engine;

    await vi.waitFor(
      async () => {
        expect(running.loading()).toBe(false);
        await running.flushNow();
        expect(running.loading()).toBe(false);
      },
      { interval: 50, timeout: 6000 }
    );

    expect(
      [...engine.issues.values()]
        .map(
          (issue) =>
            `${issue.el.id}:${issue.tier}:${issue.reason ?? issue.data?.bg ?? ""}`
        )
        .toSorted()
    ).toStrictEqual([
      "loose:certain:rgb(255 255 255)",
      ...(REPLAYS ? [] : [`open:review:${MEDIA_REASON}`]),
      "screened-dim:certain:rgb(10 40 80)",
      ...(REPLAYS ? [] : [`sibling:review:${MEDIA_REASON}`]),
      "white-dim:certain:rgb(10 40 80)",
    ]);
  });

  it("a blended pill fill shows its own color inside a sticky header, a turned wrapper and a flex item with z-index, which isolate it like any stacking context", async () => {
    document.body.innerHTML = `<section>
      <style>
        .mix { position: relative; display: inline-flex; padding: 4px 12px; font: 500 14px/24px sans-serif; }
        .mix::before { content: ""; position: absolute; inset: 0; background: rgb(10, 40, 80); }
        .mix.lighten::before { mix-blend-mode: lighten; }
        .mix.screen::before { mix-blend-mode: screen; }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 20px">
        <div style="position: sticky; top: 0">${mixPill("lighten", "rgb(160, 200, 255)")}${mixPill("screen", "rgb(20, 60, 120)", `data-expect="contrast:certain"`)}</div>
        <div style="rotate: 0deg">${mixPill("lighten", "rgb(160, 200, 255)")}</div>
        <div style="display: flex"><div style="z-index: 1">${mixPill("lighten", "rgb(160, 200, 255)")}</div></div>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a positioned pseudo-element fill paints above the backgrounds of the boxes between its host and positioned text, a sunk one is no floor on a host that only hints will-change: scroll-position, and a card with z-index -1 that its wrapper's opaque background hides reports nothing", async () => {
    document.body.innerHTML = `<section>
      <style>
        .cap { position: relative; display: inline-flex; padding: 4px 12px; font: 500 14px/24px sans-serif; }
        .cap::before { content: ""; position: absolute; inset: 0; background: rgb(10, 40, 80); }
        .cap.low { will-change: scroll-position; }
        .cap.low::before { z-index: -1; }
      </style>
      <div style="background: rgb(255, 255, 255); padding: 20px">
        ${capPill(`<b style="position: relative">New</b>`)}
        ${capPill(`<div style="background: rgba(255, 255, 255, 0.5)"><b style="position: relative">New</b></div>`)}
        ${capPill(`<div style="background: rgb(255, 255, 255)"><b style="position: relative">New</b></div>`)}
        ${capPill(`<div style="background: rgb(255, 255, 255)"><b data-expect="contrast:certain" style="position: relative">New</b></div>`, "rgb(20, 60, 120)")}
        <div class="cap low" style="color: rgb(160, 200, 255)"><b data-expect="contrast:certain">New</b></div>
      </div>
      <div style="padding: 30px; background: rgb(255, 255, 255) linear-gradient(in oklab, rgb(0, 0, 0), rgb(40, 40, 40))">
        <div style="position: relative; z-index: -1; background: rgb(255, 255, 255)">
          <div style="position: relative; height: 120px; padding: 8px; background-image: linear-gradient(in oklab, rgb(235, 245, 255) 0%, rgba(0, 0, 0, 0) 50%); font: 500 14px/20px sans-serif">
            <p style="margin: 0; color: rgb(23, 23, 23)">Custom Rules</p>
          </div>
        </div>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a blended pill fill on a page with no html or body background shows its own color, because the blend finds nothing painted under it", async () => {
    document.body.innerHTML = `<section>
      <style>
        .lone { position: relative; display: inline-flex; padding: 4px 12px; margin: 8px; font: 500 14px/24px sans-serif; }
        .lone::before { content: ""; position: absolute; inset: 0; background: var(--fill, rgb(10, 40, 80)); mix-blend-mode: var(--mode); }
      </style>
      ${barePill(`data-expect="contrast:certain"`, "screen", "rgb(20, 60, 120)")}
      ${barePill("", "screen", "rgb(160, 200, 255)")}
      ${barePill(`data-expect="contrast:certain"`, "lighten", "rgb(20, 60, 120)")}
      ${barePill(`data-expect="contrast:certain" data-expect-webkit="contrast:review"`, "difference", "rgb(20, 60, 120)")}
      ${barePill(`data-expect="contrast:certain"`, "exclusion", "rgb(20, 60, 120)")}
      ${barePill(`data-expect="contrast:certain"`, "screen", "rgb(20, 60, 120)", "--fill: rgba(10, 40, 80, 0.6)")}
      <div style="display: inline-block; background: rgb(255, 255, 255)">
        ${barePill("", "screen", "rgb(20, 60, 120)")}
        ${barePill(`data-expect="contrast:certain"`, "screen", "rgb(160, 200, 255)")}
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect([
      getComputedStyle(document.documentElement).backgroundColor,
      getComputedStyle(document.body).backgroundColor,
      ...mismatches(engine, "aa"),
    ]).toStrictEqual(["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"]);
  });

  it("text in a card with z-index -1 is judged under the background of a wrapper that paints over the card, and not when the wrapper holds the card in its own stacking context, paints nothing, or the card is not positioned so its z-index does not apply", async () => {
    document.body.innerHTML = `<section>
      ${sunkCard("dimmed", "background: rgba(0, 0, 0, 0.6)", "rgb(23, 23, 23)")}
      ${sunkCard("washed", "background: rgba(255, 255, 255, 0.7)", "rgb(90, 90, 90)")}
      ${sunkCard("held", "position: relative; z-index: 0; background: rgba(0, 0, 0, 0.6)", "rgb(23, 23, 23)")}
      ${sunkCard("clear", "", "rgb(23, 23, 23)")}
      ${sunkCard("unplaced", "background: rgba(0, 0, 0, 0.6)", "rgb(23, 23, 23)", "opacity: 0.99")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map(({ data, el, reason, tier }) => [
        el.id,
        tier,
        reason ?? data?.bg,
        data?.ratio,
      ])
    ).toStrictEqual(
      REPLAYS
        ? [
            ["dimmed", "certain", "rgb(102 102 102)", 3.46],
            ["washed", "certain", "rgb(255 255 255)", 1.57],
          ]
        : [
            ["dimmed", "review", COVERED_REASON, "?"],
            ["washed", "review", COVERED_REASON, "?"],
          ]
    );
  });

  it("text in a card with z-index -1 stays in review when the wrapper that paints over it is outside the part of the page a replay copies: a sticky card, a wrapper that scrolls and a card that scrolls", async () => {
    document.body.innerHTML = `<section>
      ${sunkCard("stuck", VEIL, "rgb(23, 23, 23)", "position: sticky; top: 0")}
      ${sunkCard("rolled", `${VEIL}; height: 100px; overflow: auto`, "rgb(23, 23, 23)", "position: relative; height: 300px")}
      ${sunkCard("rolling", VEIL, "rgb(23, 23, 23)", "position: relative; height: 12px; overflow: auto")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(sunkSeen(engine)).toStrictEqual([
      ["rolled", "review", COVERED_REASON, "?"],
      ["rolling", "review", COVERED_REASON, "?"],
      ["stuck", "review", COVERED_REASON, "?"],
    ]);
  });

  it("text in a fixed card with z-index -1 gets one verdict at every scroll offset: covered by the wrapper it rests under, also after an inner scroller moved that wrapper away, and never by a wrapper whose scroller ends above the card", async () => {
    document.body.innerHTML = `<section>
      <div id="shell" style="height: 300px; overflow: auto">
        ${sunkCard("reached", `${VEIL}; height: 150px`, "rgb(23, 23, 23)", "position: fixed; top: 50px; left: 40px")}
        <div style="height: 1000px"></div>
      </div>
      <div id="far" style="height: 100px; overflow: auto">
        ${sunkCard("missed", `${VEIL}; height: 1000px`, "rgb(23, 23, 23)", "position: fixed; top: 600px; left: 400px")}
      </div>
      ${sunkCard("pinned", `${VEIL}; height: 200px`, "rgb(23, 23, 23)", "position: fixed; top: 450px; left: 40px")}
      <div style="height: 3000px"></div>
    </section>`;

    const expected = [
      REPLAYS
        ? ["pinned", "certain", "rgb(102 102 102)", 3.46]
        : ["pinned", "review", COVERED_REASON, "?"],
      ["reached", "review", COVERED_REASON, "?"],
    ];

    engine = await audit("aa", [contrast]);

    const rested = sunkSeen(engine);

    engine.stop();
    window.scrollTo(0, 500);
    document.querySelector("#shell")?.scrollTo(0, 400);
    document.querySelector("#far")?.scrollTo(0, 300);
    engine = await audit("aa", [contrast]);

    const scrolled = sunkSeen(engine);

    window.scrollTo(0, 0);

    expect([rested, scrolled]).toStrictEqual([expected, expected]);
  });

  it("a body with overflow-x hidden and no height, and a display: contents box with overflow hidden, clip nothing, so a wrapper inside them still covers its card with z-index -1, fixed or below the fold", async () => {
    document.body.style.cssText =
      "height: 0 !important; min-height: 0 !important; overflow-x: hidden";

    document.body.innerHTML = `<section style="position: absolute; top: 0; left: 0; right: 0">
      <div style="display: contents; overflow: hidden">
        ${sunkCard("boxless", `${VEIL}; height: 200px`, "rgb(23, 23, 23)", "position: fixed; top: 40px; left: 40px")}
      </div>
      <div style="height: 1500px"></div>
      ${sunkCard("folded", VEIL, "rgb(23, 23, 23)")}
    </section>`;

    engine = await audit("aa", [contrast]);

    const seen = sunkSeen(engine);
    const tall = document.body.getBoundingClientRect().height;

    document.body.style.cssText = "";

    expect([tall, ...seen]).toStrictEqual(
      REPLAYS
        ? [
            0,
            ["boxless", "certain", "rgb(102 102 102)", 3.46],
            ["folded", "certain", "rgb(102 102 102)", 3.46],
          ]
        : [
            0,
            ["boxless", "review", COVERED_REASON, "?"],
            ["folded", "review", COVERED_REASON, "?"],
          ]
    );
  });

  it("a blended pill fill over a see-through html background stays in review, because Chromium and WebKit blend it with the bare background color and Firefox with that color over white, and it is decided again once the background is opaque", async () => {
    document.body.innerHTML = `<section>
      <style>
        .lone { position: relative; display: inline-flex; padding: 4px 12px; margin: 8px; font: 500 14px/24px sans-serif; }
        .lone::before { content: ""; position: absolute; inset: 0; background: rgb(10, 40, 80); mix-blend-mode: var(--mode); }
      </style>
      ${barePill(`id="dark"`, "screen", "rgb(20, 60, 120)")}
      ${barePill(`id="light"`, "screen", "rgb(160, 200, 255)")}
    </section>`;

    document.documentElement.style.background = "rgba(0, 0, 0, 0.3)";
    engine = await audit("aa", [contrast]);

    const sheer = sunkSeen(engine);

    engine.stop();
    document.documentElement.style.background = "rgb(255, 255, 255)";
    engine = await audit("aa", [contrast]);

    const solid = sunkSeen(engine);

    document.documentElement.style.background = "";

    expect([sheer, solid]).toStrictEqual([
      [
        ["dark", "review", "a blend mode is applied", "?"],
        ["light", "review", "a blend mode is applied", "?"],
      ],
      [["light", "certain", "rgb(255 255 255)", 1.72]],
    ]);
  });

  it("text with z-index -1 that an opaque ancestor hides completely reports nothing, a rounded one leaves it in review and never fails it at 1:1, a menu that hangs out below its bar is judged on its own background, and absolutely positioned text past the clipped part of the ancestor is not called hidden", async () => {
    document.body.innerHTML = `<section>
      ${sunkCard("hidden", "background: rgb(255, 255, 255)", "rgb(23, 23, 23)")}
      ${sunkCard("rounded", "background: rgb(255, 255, 255); border-radius: 12px", "rgb(23, 23, 23)")}
      ${sunkMenu("tucked", "top: 0", "rgb(23, 23, 23)")}
      ${sunkMenu("dropped", "top: 64px", "rgb(153, 153, 153)")}
      <div style="position: relative; height: 160px">
        <div style="height: 40px; overflow: hidden">
          <div style="height: 200px; background: rgb(255, 255, 255)">
            <p id="past" style="position: absolute; top: 100px; left: 0; z-index: -1; margin: 0; background: rgb(255, 255, 255); color: rgb(153, 153, 153); font: 16px/24px sans-serif">Custom rules</p>
          </div>
        </div>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(sunkSeen(engine)).toStrictEqual([
      ["dropped", "certain", "rgb(244 244 245)", 2.59],
      ["past", "review", COVERED_REASON, "?"],
      ["rounded", "review", COVERED_REASON, "?"],
    ]);
  });

  it("absolutely positioned text with z-index -1 whose containing block lies outside the scroller that holds the painting wrapper stays in review at every scroll offset, not only once the wrapper has scrolled under it", async () => {
    document.body.innerHTML = `<section>
      <div style="position: relative">
        <div id="shell" style="height: 120px; overflow: auto">
          <div style="height: 200px"></div>
          <div style="height: 200px; ${VEIL}">
            <p id="escaped" style="position: absolute; top: 0; left: 0; z-index: -1; margin: 0; background: rgb(255, 255, 255); color: rgb(23, 23, 23); font: 16px/24px sans-serif">Custom rules</p>
          </div>
        </div>
      </div>
    </section>`;

    const expected = [["escaped", "review", COVERED_REASON, "?"]];

    engine = await audit("aa", [contrast]);

    const rested = sunkSeen(engine);

    engine.stop();
    document.querySelector("#shell")?.scrollTo(0, 200);
    engine = await audit("aa", [contrast]);

    expect([rested, sunkSeen(engine)]).toStrictEqual([expected, expected]);
  });

  it("an ancestor's shadow counts as paint over text with z-index -1 that hangs out of the ancestor's box, and a fixed card whose wrapper is scrolled out of a short scroller at rest, or a card in a collapsed panel, reports nothing", async () => {
    document.body.innerHTML = `<section>
      <div style="margin: 60px; width: 200px; height: 100px; background: rgb(255, 255, 255); box-shadow: 0 0 0 40px rgba(0, 0, 0, 0.6)">
        <p id="shaded" style="position: absolute; z-index: -1; margin: 110px 0 0; background: rgb(255, 255, 255); color: rgb(23, 23, 23); font: 16px/24px sans-serif">Custom rules</p>
      </div>
      <div style="height: 100px; overflow: auto">
        <div style="height: 500px"></div>
        ${sunkCard("away", `${VEIL}; height: 200px`, "rgb(23, 23, 23)", "position: fixed; top: 400px; left: 400px")}
      </div>
      <div style="max-height: 0; overflow: hidden">
        ${sunkCard("folded", VEIL, "rgb(23, 23, 23)")}
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(sunkSeen(engine)).toStrictEqual([
      REPLAYS
        ? ["shaded", "certain", "rgb(102 102 102)", 3.46]
        : ["shaded", "review", COVERED_REASON, "?"],
    ]);
  });

  it("vercel.com tilted chips: a neighbor's shadow ring counts only where its turned box reaches the glyphs", async () => {
    document.body.innerHTML = `<section>
      ${stackOf(
        `${chipOf("ip", `position: relative; z-index: 1; rotate: 1deg; background: rgb(10, 10, 10); color: rgb(161, 161, 161); box-shadow: ${CHIP_RING}`, "198.51.100.227")}
        ${chipOf("tls", "rotate: -10deg; background: rgb(42, 19, 20); color: rgb(229, 72, 77); border: 1px solid rgb(103, 30, 33)", "t13d1726h2")}
        ${chipOf("path", `position: relative; z-index: 2; transform: translateX(24px) rotate(4deg); background: rgb(10, 10, 10); color: rgb(161, 161, 161); box-shadow: ${CHIP_RING}`, "/wp-admin")}
        ${chipOf("geo", `rotate: -5deg; background: rgb(10, 10, 10); color: rgb(161, 161, 161); box-shadow: ${CHIP_RING}`, "continent=europe")}`
      )}
      ${stackOf(
        `${chipOf("lit", "position: relative; z-index: 2; rotate: 4deg; background: rgb(10, 10, 10); color: rgb(161, 161, 161); box-shadow: rgb(255, 255, 255) 0 0 0 24px", "/wp-admin")}
        ${chipOf("lit-under", "rotate: -5deg; background: rgb(10, 10, 10); color: rgb(161, 161, 161)", "continent=europe")}`
      )}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted()
    ).toStrictEqual(["lit-under:review", "tls:certain"]);
  });

  it("react.doctor: a blur of 0px left by an entrance animation and a scale of 1 change nothing, so the button, a darker label at 3.56:1 on it and the line failing under the terminal's fade are still decided", async () => {
    document.body.innerHTML = `<section style="padding: 20px; background: rgb(255, 255, 255)">
      ${doctorButton(`data-expect="contrast:certain" data-expect-webkit="contrast:review"`, "filter: blur(0px); transform: translateY(0); will-change: transform, opacity, filter")}
      ${doctorButton(`data-expect="contrast:certain" data-expect-webkit="contrast:review"`, "filter: blur(0px)", "rgb(62, 62, 62)")}
      ${doctorButton(`data-expect="contrast:review"`, "filter: blur(1px)")}
      ${doctorTerminal(`data-expect="contrast:certain"`, "scale: 1")}
      ${doctorTerminal("", "scale: 0.9")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("react.doctor: a failing link over a white layer that is a sibling of its own box reports the backdrop that is painted, not the card fill under the layer", async () => {
    document.body.innerHTML = `<section style="padding: 20px; background: rgb(255, 255, 255)">
      <div style="position: relative; width: 360px; height: 200px; border-radius: 8px; background: rgb(250, 250, 250)">
        <div style="position: absolute; left: 0; top: 0; width: 360px; height: 170px; border-radius: 8px; background-image: linear-gradient(rgb(255, 255, 255), rgb(255, 255, 255))"></div>
        <div style="position: absolute; left: 40px; top: 40px; width: 300px; height: 120px; border-radius: 11px; background: rgba(255, 255, 255, 0.66)"></div>
        <a id="docs" href="#docs" style="position: absolute; left: 80px; top: 120px; color: rgb(68, 147, 248); font: 14px/23px sans-serif">See docs</a>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map(({ data, el, tier }) => [
        el.id,
        tier,
        data?.bg,
        data?.ratio,
      ])
    ).toStrictEqual([
      REPLAYS
        ? ["docs", "certain", "rgb(255 255 255)", 3.09]
        : ["docs", "certain", "rgb(250 250 250)", 2.96],
    ]);
  });

  it("react.doctor: a line number that fails by a hair over tinted rows of a diff reports the ratio that is painted as within rounding, not a doubt about a cover", async () => {
    document.body.innerHTML = `<section style="padding: 20px; background: rgb(255, 255, 255)">
      <div style="position: relative; width: 360px; height: 200px; border-radius: 8px; background: rgb(250, 250, 250)">
        <div style="position: absolute; left: 0; top: 0; width: 360px; height: 170px; border-radius: 8px; background-image: linear-gradient(rgb(255, 255, 255), rgb(255, 255, 255))"></div>
        <div style="position: absolute; left: 40px; top: 40px; width: 300px; height: 120px; border-radius: 11px; background: rgba(255, 255, 255, 0.66)"></div>
        <div style="position: absolute; left: 40px; top: 96px; width: 300px; height: 31px; background: color(display-p3 0 1 0.357 / 0.05)"></div>
        <div id="num" style="position: absolute; left: 57px; top: 100px; color: rgba(0, 0, 0, 0.53); font: 13px/23px sans-serif">52</div>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map(({ data, el, reason, tier }) => [
        el.id,
        tier,
        reason,
        data?.ratio,
      ])
    ).toStrictEqual([
      ["num", "review", REPLAYS ? ROUNDING_REASON : COVERED_REASON, 4.38],
    ]);
  });

  it("a line under a blurred glow is called within rounding only when its painted colors are two levels or less from the threshold, and a line further off keeps the doubt about the glow", async () => {
    document.body.innerHTML = `<section style="padding: 20px; background: rgb(255, 255, 255)">
      ${glowLine("near", "rgb(104, 104, 104)")}
      ${glowLine("far", "rgb(112, 112, 112)")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map(({ data, el, reason, tier }) => [
        el.id,
        tier,
        reason,
        data?.ratio,
      ])
    ).toStrictEqual([
      REPLAYS
        ? ["near", "review", ROUNDING_REASON, 4.48]
        : ["near", "review", COVERED_REASON, "?"],
      ["far", "review", COVERED_REASON, "?"],
    ]);
  });

  it("paper.design text that fails over a shader canvas in a turned wrapper reports the colors the canvas showed", async () => {
    document.body.innerHTML = `<section>${turnedShader("dim", ["rgb(40, 40, 60)", "rgb(50, 50, 70)"])}</section>`;

    const loops = [...document.querySelectorAll("canvas")].map(shaderLoop);

    try {
      engine = await audit("aa", [contrast]);

      const found = [...engine.issues.values()].find(
        (issue) => issue.el?.id === "dim"
      );

      expect([found?.tier, found?.data?.bg, found?.data?.ratio]).toStrictEqual([
        "certain",
        "rgb(37 37 57)",
        2,
      ]);
    } finally {
      for (const loop of loops) {
        window.clearInterval(loop);
      }
    }
  });

  it("paper.design text over a shader canvas in a turned wrapper is judged by every frame the canvas showed under it", async () => {
    document.body.innerHTML = `<section>
      ${shaderBand("dark", ["rgb(0, 0, 0)", "rgb(20, 20, 24)"], "")}
      ${shaderBand("bright", ["rgb(230, 230, 230)", "rgb(250, 250, 250)"], FAILS)}
      ${shaderBand("swing", ["rgb(0, 0, 0)", "rgb(250, 250, 250)"], 'data-expect="contrast:review"')}
    </section>`;

    const loops = [...document.querySelectorAll("canvas")].map(shaderLoop);

    try {
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      for (const loop of loops) {
        window.clearInterval(loop);
      }
    }
  });

  it("circuithub.com steps that scroll over a sticky dark stage get one answer at every scroll position", async () => {
    document.body.innerHTML = `
      <style>
        .story { position: relative; background: rgb(232, 234, 236); }
        .stage { position: sticky; z-index: 0; top: 0; height: 100vh; overflow: hidden; }
        .mask { position: absolute; inset: 20px; background: rgb(17, 24, 39); }
        .shade { position: absolute; inset: 0; background-image: linear-gradient(90deg, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.25)); }
        .steps { position: relative; z-index: 1; margin-top: -100vh; }
        .steps section { height: 120vh; padding: 60px; box-sizing: border-box; }
        .steps p { color: rgb(255, 255, 255); }
      </style>
      <div style="height: 300px"></div>
      <section class="story">
        <div class="stage"><div class="mask"><div class="shade"></div></div></div>
        <div class="steps">
          <section><p data-expect="contrast:review">First step</p></section>
          <section>
            <p data-expect="contrast:review">Every board takes its own route</p>
            <p data-expect="contrast:review" style="color: rgb(60, 60, 60)">Dark words on the pale section</p>
            <div style="position: relative; background: rgb(255, 255, 255)"><p style="color: rgb(60, 60, 60)">A solid card</p></div>
          </section>
          <section><p data-expect="contrast:review">Third step</p></section>
        </div>
      </section>
      <div style="height: 900px"></div>`;

    engine = await audit("aa", [contrast]);

    const seen = [mismatches(engine, "aa")];

    try {
      for (const top of [700, 1500, 0]) {
        window.scrollTo(0, top);
        engine.rescan();

        await new Promise((resolve) => {
          setTimeout(resolve, 700);
        });

        await engine.flushNow();
        seen.push(mismatches(engine, "aa"));
      }
    } finally {
      window.scrollTo(0, 0);
    }

    expect(seen).toStrictEqual([[], [], [], []]);
  });

  it("places gradient stops that lie before the box (zingbus.com)", async () => {
    document.body.innerHTML = `
      <div style="position: relative; width: 900px; height: 120px; background: linear-gradient(rgb(0, 89, 162) -62.08%, rgb(70, 171, 235) 172.27%)">
        <div style="position: absolute; top: 33px; left: 100px; width: 312px; color: #fff; font: 600 22px/22px Arial" data-expect="contrast:review">Revolutionize travel with green initiatives!</div>
        <span style="position: absolute; top: 90px; left: 500px; color: #fff; font: 700 18px/20px Arial" data-expect="contrast:certain">18L</span>
      </div>
      <p style="width: 300px; height: 60px; margin: 0; color: #333; font: 16px/20px Arial; background: #fff; -webkit-mask-image: linear-gradient(transparent -300%, #000 100%); mask-image: linear-gradient(transparent -300%, #000 100%)">Masked words</p>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.runIf(REPLAYS)(
    "reports the painted colors of a failing text under a translucent layer (vooma.ai)",
    async () => {
      document.body.innerHTML = `
      <main style="position: relative; height: 200px; background: rgb(248, 250, 240)">
        <section style="height: 200px; background: linear-gradient(90deg, rgb(70, 70, 70), rgb(90, 90, 90))"></section>
        <nav style="position: absolute; z-index: 10; top: 20px; left: 20px"><p style="margin: 0; opacity: 0.5; color: rgb(248, 250, 240); font: 14px/20px Arial">Solutions</p></nav>
        <div style="position: absolute; z-index: 11; inset: 0; background: rgba(0, 0, 0, 0.1)"></div>
      </main>`;

      engine = await audit("aa", [contrast]);

      const [issue] = engine.issues.values();

      expect(issue).toMatchObject({
        data: { bg: "rgb(63 63 63)", fg: "rgb(143 144 140)" },
        tier: "certain",
      });
    }
  );

  it("fades the shadow a filter drops by its distance to the text (yummysuperapp.com, cityfurnish.com)", async () => {
    const soft = "drop-shadow(0 22px 34px rgba(5, 39, 30, 0.28))";
    const lined = [
      "1px 0 0 #fff",
      "-1px 0 0 #fff",
      "0 1px 0 #fff",
      "0 -1px 0 #fff",
      "0 3px 4px rgba(24, 24, 32, 0.12)",
      "0 10px 18px rgba(24, 24, 32, 0.1)",
    ]
      .map((drop) => `drop-shadow(${drop})`)
      .join(" ");

    document.body.innerHTML = `
      <main style="position: relative; height: 420px; background: #fff; font: 15px/20px Arial">
        <div style="position: absolute; left: 0; top: 0; width: 300px; height: 200px; filter: ${soft}; background: #05271e"></div>
        <p style="position: absolute; left: 0; top: 310px; margin: 0; color: rgb(91, 91, 102)" data-expect="">La IA escribe por ti</p>
        <p style="position: absolute; left: 0; top: 226px; margin: 0; color: rgb(110, 110, 110)" data-expect="contrast:review">Too close to tell</p>
        <div style="position: absolute; left: 400px; top: 0; width: 40px; height: 40px; filter: ${lined}; background: #4a36b3"></div>
        <p style="position: absolute; left: 470px; top: 10px; margin: 0; color: rgb(18, 18, 26)" data-expect="">2 lakh+ users</p>
      </main>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("follows a shadow a filter drops for three times its blur", async () => {
    document.body.innerHTML = `
      <main style="position: relative; height: 200px; background: #fff; font: 15px/20px Arial">
        <div style="position: absolute; left: 0; top: 0; width: 300px; height: 60px; filter: drop-shadow(0 0 20px #000); background: #000"></div>
        <p style="position: absolute; left: 0; top: 96px; margin: 0; color: rgb(118, 118, 118)" data-expect="contrast:review">Dimmed by the tail</p>
        <p style="position: absolute; left: 0; top: 130px; margin: 0; color: rgb(118, 118, 118)" data-expect="">Past the tail</p>
      </main>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a card a script slides under a fading mask where the mask is clear (cortex.io)", async () => {
    document.body.innerHTML = [
      wall("translateY(-425px)", "rgb(9, 8, 15)", ""),
      wall("translateY(-425px)", "rgb(170, 170, 170)", "contrast:certain"),
    ].join("");

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("bounds a shadow a filter drops from the text or a box around it (cortex.io, guesty.com)", async () => {
    document.body.innerHTML = `
      <section style="padding: 20px; background: rgb(4, 3, 10); font: 500 36px/36px Arial; white-space: nowrap">
        <h1 style="margin: 0; font: inherit; color: rgb(236, 234, 244); filter: drop-shadow(0 0 48px rgba(255, 255, 255, 0.6))" data-expect="">Give your engineers</h1>
        <h2 style="margin: 0; font: inherit; color: rgb(236, 234, 244); filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.6))" data-expect="contrast:review">Give your engineers</h2>
        <h3 style="margin: 0; font: inherit; color: rgb(60, 60, 70); filter: drop-shadow(0 0 48px rgba(255, 255, 255, 0.1))" data-expect="contrast:certain">Give your engineers</h3>
      </section>
      <section style="padding: 20px; background: #fff; font: 22px/30px Arial">
        <div style="filter: drop-shadow(rgba(84, 161, 138, 0.18) 0 0 2px)"><p style="margin: 0; color: rgb(16, 16, 16)" data-expect="">1-3 listings</p></div>
        <div style="filter: drop-shadow(rgba(84, 161, 138, 0.18) 0 0 2px)"><p style="margin: 0; color: rgb(115, 115, 115)" data-expect="contrast:review">1-3 listings</p></div>
        <div style="filter: drop-shadow(rgba(84, 161, 138, 0.18) 0 0 2px)"><p style="margin: 0; color: rgb(190, 190, 190)" data-expect="contrast:certain">1-3 listings</p></div>
      </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("knows that a sticky deck stands still when html and body both hide their overflow (exlyapp.com)", async () => {
    const root = document.documentElement;

    root.style.overflow = "hidden auto";
    document.body.style.overflow = "hidden auto";

    document.body.innerHTML = `
      <div style="height: 400px; padding: 20px; background: #fff; font: 500 20px/24px Arial">
        <p style="margin: 0; color: rgb(146, 137, 208)" data-expect="contrast:certain">courses sold</p>
        <p style="margin: 0; color: rgb(40, 40, 60)" data-expect="">creators strong</p>
      </div>
      <div style="position: relative">
        <div style="position: sticky; top: 0; z-index: 1; height: 100vh; overflow: hidden">
          <div style="position: absolute; inset: 0; z-index: 1; transform: translate(0, 0); background: radial-gradient(#fff, #e5eeff)">Designed for a wide range</div>
          <div style="position: absolute; inset: 0; z-index: 2; opacity: 0; transform: translateX(-300px); background: radial-gradient(#fff, #e5eeff)">Establish your brand</div>
        </div>
      </div>
      <div style="height: 1500px"></div>`;

    try {
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      root.style.overflow = "";
      document.body.style.overflow = "";
    }
  });

  it("judges text in a sticky section that an opaque section covers whole later (nowports.com)", async () => {
    document.body.innerHTML = pile("");

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    engine.stop();

    document.body.innerHTML = pile(
      '<b style="position: absolute; top: -40px; left: 0; width: 200px; height: 30px; background: rgba(0, 0, 0, 0.5)"></b>'
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("passes a card a fade at the edge of its row covers only until the row scrolls (jointaro.com)", async () => {
    await expect(
      askedAbout(fadedRow("rgb(87, 87, 87)", "right", 80))
    ).resolves.toStrictEqual([]);

    await expect(
      askedAbout(fadedRow("rgb(87, 87, 87)", "left", 0))
    ).resolves.toStrictEqual(["One questions: review"]);

    await expect(
      askedAbout(
        fadedRow("rgb(87, 87, 87)", "right", 80).replace(
          "overflow-x: auto",
          "overflow-x: hidden"
        )
      )
    ).resolves.toStrictEqual(["Three questions: review"]);

    await expect(
      askedAbout(fadedRow("rgb(170, 170, 170)", "right", 80))
    ).resolves.toContain("One questions: certain");
  });

  it("judges text in an app shell over the section color at z-index -2, unless a box in between paints over it (craftcoffee.com)", async () => {
    const cases = [
      appShell("", "", REPLAYS ? "" : "contrast:review"),
      appShell("html { background: #fff }", "", "contrast:certain"),
      appShell("", "background: #fff", "contrast:certain"),
      appShell("", "background: rgba(255, 255, 255, 0.5)", "contrast:review"),
    ];

    for (const html of cases) {
      document.body.innerHTML = html;
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);

      engine.stop();
    }
  });

  it("counts an out-of-flow or non-cell child of a row as one column", async () => {
    document.body.innerHTML = [
      darkColumn(
        `<th style="position: absolute; left: 0; width: 110px; background: #fff">Seats</th><td style="color: #e5e7eb" data-expect="">Basic plan</td><td style="color: #666" data-expect="">Pro plan</td>`
      ),
      darkColumn(
        `<th style="position: absolute; left: 0; width: 110px; background: #fff">Seats</th><td style="color: #666" data-expect="contrast:certain">Basic plan</td>`
      ),
      darkColumn(
        `<td style="display: block; background: #fff">a</td><td style="display: block; background: #fff">b</td><td style="color: #666" data-expect="contrast:certain">Pro plan</td>`
      ),
    ].join("");

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about text over a see-through card whose wrapper drops a shadow, and judges text beside it", async () => {
    document.body.innerHTML = `
      <div style="position: relative; height: 200px; background: #fff; font: 16px/20px Arial">
        <div style="position: absolute; left: 20px; top: 20px; width: 300px; height: 160px; filter: drop-shadow(0 0 10px #000)"><div style="width: 300px; height: 60px; background: rgba(0, 0, 0, 0.45)"></div></div>
        <p style="position: absolute; left: 60px; top: 25px; margin: 0; color: #fff" data-expect="contrast:review">Over the glass card</p>
        <p style="position: absolute; left: 60px; top: 150px; margin: 0; color: #444" data-expect="">Under the glass card</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about a sticky title that stays above the sections sliding under it", async () => {
    document.body.innerHTML = `
      <div>
        <h2 style="position: sticky; top: 24px; z-index: 2; margin: 0; font: 700 18px/24px Arial; color: #333" data-expect="contrast:review">How it works</h2>
        <section style="position: sticky; top: 0; height: 500px; background: #fff"></section>
        <section style="position: sticky; top: 0; height: 500px; background: #101828"></section>
      </div>
      <div style="height: 1500px"></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a list a stylesheet centers under a fade where it stands", async () => {
    for (const place of ["class", "style", "eased"]) {
      document.body.innerHTML = `
        <style>.centered { transform: translateY(-50%) } .eased { transform: translateY(-50%); transition: all 0.2s }</style>
        <div style="position: relative; width: 300px; height: 160px; -webkit-mask-image: linear-gradient(#000 40%, transparent); mask-image: linear-gradient(#000 40%, transparent)">
          <div ${place === "style" ? `style="transform: translate3d(0, -50%, 0)"` : `class="${place === "class" ? "centered" : "eased"}"`} id="list"><p style="margin: 0; color: #666" data-expect="">Row one</p><p style="margin: 80px 0 0; color: #666" data-expect="contrast:certain">Row two</p></div>
        </div>`;

      const list = document.querySelector<HTMLElement>("#list");

      list?.style.setProperty("position", "absolute");
      list?.style.setProperty("top", "50%");
      list?.style.setProperty("font", "16px/20px Arial");

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);

      engine.stop();
    }
  });

  it("asks about a row that a loop carries over a dark block or under a wide veil", async () => {
    await expect(
      askedAbout(carriedStrip("width: 220px; background: #222"))
    ).resolves.toContain("Slack: review");

    await expect(
      askedAbout(
        carriedStrip(
          "width: 225px; z-index: 2; background: rgba(255, 255, 255, 0.7)"
        )
      )
    ).resolves.toContain("Slack: review");

    await expect(
      askedAbout(
        carriedStrip(
          "width: 160px; z-index: 2; background: linear-gradient(to right, #fff, transparent)"
        )
      )
    ).resolves.toStrictEqual([]);
  });

  it("asks about the row that rests under a fade when no scroll takes it out", async () => {
    const reversed = "display: flex; flex-direction: column-reverse";

    for (const [style, rows, expected] of [
      ["", OLDER + NEWEST, ["Newest: review"]],
      ["box-sizing: border-box; padding-bottom: 60px", OLDER + NEWEST, []],
      [reversed, NEWEST + OLDER, ["Newest: review"]],
      ["scroll-snap-type: y mandatory", CAPTIONS, ["Caption: review"]],
    ] as const) {
      await expect(askedAbout(chat(style, rows))).resolves.toStrictEqual(
        expected
      );
    }
  });

  it("gives text in nested scrollers under a fade one answer, whatever is scrolled", async () => {
    const list = `<div style="height: 200px">Intro</div><div style="height: 120px; overflow-y: auto">${OLDER}${NEWEST}</div>`;
    const code = `<div style="height: 256px">Intro</div><pre style="margin: 0; overflow-x: auto; font: inherit"><code>${"npm install ".repeat(12)}</code></pre>`;
    const more = `<div style="height: 200px"></div>`;

    for (const [rows, expected] of [
      [list + more, 0],
      [list, 1],
      [code + more, 0],
      [code, 1],
    ] as const) {
      const counts: number[] = [];

      for (const top of [0, 60, 9999]) {
        document.body.innerHTML = chat("", rows);

        document
          .querySelector("[style*='height: 300px; overflow']")
          ?.scrollTo(0, top);

        const run = await audit("aa", [contrast]);

        counts.push(run.issues.size);
        run.stop();
      }

      expect(counts).toStrictEqual([expected, expected, expected]);
    }
  });

  it("asks about a slid row under a fade that no slide can clear", async () => {
    for (const mask of [
      "mask: linear-gradient(#000, #000) top / 100% calc(100% - 80px) no-repeat, linear-gradient(#000, transparent) bottom / 100% 80px no-repeat",
      "mask-image: radial-gradient(ellipse at top, #000 40%, transparent 72%)",
      "mask-image: linear-gradient(170deg, #000 50%, transparent 85%)",
    ]) {
      for (const shift of ["0px", "-150px"]) {
        const asked = await askedAbout(`
          <div style="width: 600px; height: 240px; overflow: hidden; background: #fff; color: #595959; font: 16px/20px Arial; ${mask}">
            <div style="height: 180px"></div>
            <div style="overflow: hidden"><div style="display: flex; width: max-content; will-change: transform; transform: translate3d(${shift}, 0px, 0px)">${TITLES.map((name) => `<span style="flex: none; width: 150px; padding: 10px 0; text-align: center">${name}</span>`).join("")}</div></div>
          </div>`);

        expect(asked).toHaveLength(1);

        expect(asked[0]).toMatch(/review$/u);
      }
    }
  });

  it("asks about a list that a finished reveal left with an identity transform", async () => {
    for (const reveal of [
      "opacity: 1; transform: translateY(0px); transition: opacity 0.6s ease, transform 0.6s ease",
      "transform: scale(1); transition: transform 0.3s",
    ]) {
      await expect(askedAbout(fadedList(reveal))).resolves.toStrictEqual([
        "Charlie: review",
      ]);
    }
  });

  it("asks about the last rows under a fade that the wrapper draws with a pseudo-element", async () => {
    await expect(askedAbout(hemmed(OLDER + NEWEST))).resolves.toStrictEqual([
      "Newest: review",
    ]);

    await expect(
      askedAbout(hemmed(`${OLDER}${NEWEST}<div style="height: 60px"></div>`))
    ).resolves.toStrictEqual([]);
  });

  it("judges long text by its first and last line and a row by the scroller that moves it past the fade", async () => {
    for (const [inner, edge, expected] of LONG_ROWS) {
      const counts: number[] = [];

      for (const to of [0, 60, 9999]) {
        document.body.innerHTML = edged(inner, edge);

        for (const el of document.querySelectorAll("[data-x], [data-y]")) {
          el.scrollTo(
            Number(el.matches("[data-x]")) * to,
            Number(el.matches("[data-y]")) * to
          );
        }

        const run = await audit("aa", [contrast]);

        counts.push(run.issues.size);
        run.stop();
      }

      expect(counts).toStrictEqual([expected, expected, expected]);
    }
  });

  it("keeps a mask on content nothing proves to slide past it", async () => {
    for (const list of ["", "transform: none", "will-change: transform"]) {
      await expect(askedAbout(fadedList(list))).resolves.toStrictEqual([
        "Delta: certain",
        "Echo: certain",
        "Fox: certain",
      ]);
    }

    await expect(
      askedAbout(fadedList("transform: translate(0px, 0px)"))
    ).resolves.toStrictEqual(["Charlie: review"]);

    await expect(
      askedAbout(tape("text-transform: capitalize"))
    ).resolves.toStrictEqual(["Alpha: certain", "Delta: certain"]);
  });

  it("asks about the last slide of a carousel that rests under a fade until a swipe (nahdionline.com)", async () => {
    await expect(
      askedAbout(
        swiper(
          "transform: translate3d(0px, 0, 0); transition-property: transform"
        )
      )
    ).resolves.toStrictEqual(["Delta: review"]);

    await expect(
      askedAbout(
        swiper(
          "transform: translate3d(0px, 0, 0); transition-property: transform",
          "#999"
        )
      )
    ).resolves.toStrictEqual([
      "Alpha: certain",
      "Bravo: certain",
      "Charlie: certain",
      "Delta: certain",
    ]);

    await expect(
      askedAbout(swiper("transform: translate3d(0px, 0, 0)"))
    ).resolves.toStrictEqual(["Delta: certain"]);

    await expect(
      askedAbout(swiper("transition-property: transform"))
    ).resolves.toStrictEqual(["Delta: certain"]);
  });

  it("keeps its answer about slides that nothing moves or that pass under all of the fade", async () => {
    await expect(
      askedAbout(swiper("transform: translateZ(0); transition: transform 0.3s"))
    ).resolves.toStrictEqual(["Delta: certain"]);

    await expect(
      askedAbout(
        swiper(
          "transform: translate3d(0px, 0, 0); transition-property: transform",
          "#000",
          "rgba(0, 0, 0, 0.8)"
        )
      )
    ).resolves.toStrictEqual([]);
  });

  it("asks about the last rows under a fade whose transition covers every property", async () => {
    const rows = TITLES.map(
      (name) => `<p style="margin: 0; padding: 10px">${name}</p>`
    ).join("");

    for (const [property, expected] of [
      ["all", ["Golf: review"]],
      ["opacity", []],
    ] as const) {
      await expect(
        askedAbout(`
          <style>.ab-list { position: relative; width: 400px; background: #fff; color: #595959; font: 16px/20px Arial; }
          .ab-list::after { content: ""; position: absolute; ${FOOT}; pointer-events: none; transition: ${property} 0.3s; }</style>
          <div class="ab-list"><div style="height: 240px; overflow-y: auto">${rows}</div></div>`)
      ).resolves.toStrictEqual(expected);
    }
  });

  it("keeps a fade that runs across the way the row slides", async () => {
    for (const shift of ["0px", "-240px"]) {
      const asked = await askedAbout(stories(shift));

      expect(asked).toHaveLength(3);

      expect(asked.every((line) => line.endsWith("certain"))).toBe(true);
    }
  });

  it("lifts the mask from a row a script slides wherever the row stands", async () => {
    for (const track of [
      "transform: translate3d(0, 0, 0); will-change: transform",
      "transform: translateX(-0.5px); will-change: transform",
      "transform: translateX(-10px)",
      "transform: translate3d(16px, 0, 0); transition-property: transform",
      "transform: translateX(-140px)",
      "translate: calc(0% - 140px) 0; transition: translate 0.3s",
    ]) {
      await expect(askedAbout(tape(track))).resolves.toStrictEqual([]);
    }

    await expect(askedAbout(tape(""))).resolves.toStrictEqual([
      "Alpha: certain",
      "Delta: certain",
    ]);

    for (const track of [
      "will-change: transform",
      "translate: 0px; transition: translate 0.3s",
      "transform: matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); transition: opacity 1s, transform 1s",
    ]) {
      await expect(askedAbout(tape(track))).resolves.toStrictEqual([
        "Alpha: review",
      ]);
    }
  });

  it("reads a check mark before a list item that holds a closed tooltip (sender.net)", async () => {
    await expect(
      askedAbout(`
        <style>.perk { display: flex; align-items: center; gap: 8px; color: #5a5a66 } .perk::before { content: ""; flex: none; width: 16px; height: 16px; background: #222 }</style>
        <ul style="margin: 0; padding: 0; width: 560px; background: #fff; font: 16px/25px Arial">
          <li class="perk">Free plan <span style="position: relative; display: block; width: 20px; height: 20px"><span style="position: absolute; left: 32px; top: 0; width: 200px; visibility: hidden">2500 contacts</span></span></li>
        </ul>`)
    ).resolves.toStrictEqual([]);
  });

  it("reads a raised count after a word on one line, and asks when the words wrap (lise.de)", async () => {
    await expect(
      askedAbout(raisedCount(200, "Careers"))
    ).resolves.toStrictEqual([]);

    await expect(
      askedAbout(raisedCount(120, "Careers in many cities"))
    ).resolves.toStrictEqual(["Careers in many cities: review"]);

    await expect(askedAbout(raisedCount(70, "Careers"))).resolves.toStrictEqual(
      ["Careers: review"]
    );
  });

  it("asks about light text in a section whose dark background fades in once it is reached (vinta.com.br)", async () => {
    await expect(askedAbout(dawning("100%", ""))).resolves.toStrictEqual([
      "The patient: review",
    ]);

    await expect(
      askedAbout(dawning("100%", "transition: none"))
    ).resolves.toStrictEqual(["The patient: certain"]);

    await expect(askedAbout(dawning("400px", ""))).resolves.toStrictEqual([
      "The patient: certain",
    ]);

    await expect(
      askedAbout(dawning("100%", "background: #eee"))
    ).resolves.toStrictEqual(["The patient: certain"]);
  });

  it.runIf(REPLAYS)(
    "does not take a file named highlight.svg for a system color (knock.com)",
    async () => {
      const mark = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 325 45" id="mark.highlight"><path d="M0 5h325v30H0z" fill="#fde68a"/></svg>')}`;

      await expect(
        askedAbout(`
        <div style="position: relative; padding: 20px; background: #fff"><div style="position: absolute; top: 20px; left: 20px; width: 112px; height: 32px; background: url(&quot;${mark}&quot;) center / 100% auto no-repeat"></div>
          <h1 style="position: relative; margin: 0; color: #11316b; font: 500 48px/56px Arial">Together</h1></div>`)
      ).resolves.toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS)(
    "skips a fixed bar that has no height (netdata.cloud)",
    async () => {
      await expect(
        askedAbout(`
        <style>body::before { content: ""; position: fixed; inset: 0 0 auto; height: env(safe-area-inset-top, 0px); z-index: 80; background: #05080a } body { background: #05080a }</style>
        <section style="position: relative; overflow: hidden; padding: 20px; color: #a1aea8; font: 14px/20px Arial"><svg style="position: absolute; inset: 0; width: 300px; height: 60px"><rect width="300" height="60" fill="#454" /></svg><div style="position: relative">OpenTelemetry-native</div></section>`)
      ).resolves.toStrictEqual(["OpenTelemetry-native: certain"]);
    }
  );

  it("does not take a shift of a few pixels for a slide that lifts a mask", async () => {
    await expect(askedAbout(nudged(8))).resolves.toStrictEqual(["Two: review"]);

    await expect(askedAbout(nudged(-60))).resolves.toStrictEqual([]);
  });

  it("asks about a table column under rows that start with a counter", async () => {
    await expect(
      askedAbout(
        `<style>.counted tr::before { content: "1" }</style><div class="counted">${darkColumn(`<td style="color: #e5e7eb">Basic</td><td style="color: #444">Free</td>`)}</div>`
      )
    ).resolves.toStrictEqual(["Basic: review", "Free: review"]);
  });

  it("asks about text over a pseudo-element whose wrapper drops a shadow", async () => {
    for (const paint of [
      'content: ""; background: rgba(0, 0, 0, 0.45)',
      "content: linear-gradient(#555, #555)",
    ]) {
      await expect(
        askedAbout(`
        <style>.pane { position: relative; width: 300px; height: 60px } .pane::before { ${paint}; position: absolute; inset: 0 }</style>
        <div style="position: relative; height: 120px; background: #fff; font: 16px/20px Arial">
          <div style="position: absolute; left: 20px; top: 20px; filter: drop-shadow(0 0 10px rgba(0, 0, 0, 0.4))"><div class="pane"></div></div>
          <p style="position: absolute; left: 40px; top: 40px; margin: 0; color: #fff">Label</p>
        </div>`)
      ).resolves.toStrictEqual(["Label: review"]);
    }
  });

  it("keeps a heading clear of the gradient words that follow it on tight lines (teamgather.co)", async () => {
    document.body.innerHTML = [
      tightHeading("rgb(29, 28, 31)", "0", ""),
      tightHeading("rgb(170, 170, 170)", "0", "contrast:certain"),
      tightHeading(
        "rgb(29, 28, 31)",
        "8px solid rgb(40, 40, 40)",
        "contrast:review"
      ),
    ].join("");

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges text on an opaque scroller by its own floor, whatever the page paints under it (wit.ai)", async () => {
    for (const place of ["fixed", "absolute"]) {
      document.body.innerHTML = overFixed(place);

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);

      engine.stop();
    }
  });

  it("does not count a cookie window that drops its shadow through a wrapper as cover (striga.com)", async () => {
    document.body.innerHTML = `
      <p style="margin: 0; padding: 20px; font: 12px/16px Arial; color: rgb(124, 124, 124); background: #f8f8f7" data-expect="contrast:certain">Local rails in 80+ countries</p>
      <p style="margin: 0; padding: 20px; font: 12px/16px Arial; color: rgb(60, 60, 60); background: #f8f8f7" data-expect="">Money settles in seconds</p>
      <div style="height: 3000px"></div>
      <div style="position: fixed; inset: 0; z-index: 9; pointer-events: none; filter: drop-shadow(rgba(0, 0, 0, 0.05) 0 4px 12px)">
        <div style="position: fixed; right: 20px; bottom: 20px; width: 270px; height: 180px; overflow: auto; background: #fff; clip-path: inset(0 round 12px)">
          <p style="font: 12px/16px Arial; color: #222" data-expect="">This site uses cookies</p>
          <button style="border: 0; background: #1a1a1a; color: #fff" data-expect="">Accept</button>
        </div>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.runIf(REPLAYS)(
    "reads a fixed picture behind text in a wrapper that clips sideways (alpaca.markets)",
    async () => {
      const lines = encodeURIComponent(
        '<svg width="100%" height="100%" viewBox="0 0 800 900" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="50" x2="50" y2="900" stroke="#e3ddcc"/></svg>'
      );

      document.body.innerHTML = `
        <div style="position: relative; isolation: isolate; overflow-x: clip">
          <div style="position: fixed; inset: 0; z-index: -30; background: rgb(252, 251, 250)"></div>
          <div style="position: fixed; inset: 0; z-index: -10; background: url(&quot;data:image/svg+xml,${lines}&quot;) 50% 0 / 800px 900px repeat-y"></div>
          <p style="margin: 0; padding: 20px; font: 600 40px Arial; color: rgb(40, 38, 37)" data-expect="">Agent first</p>
          <p style="margin: 0; padding: 20px; font: 16px Arial; color: rgb(130, 130, 130)" data-expect="contrast:certain">Set up in minutes</p>
          <div style="height: 3000px"></div>
        </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS)(
    "reads a fixed fill inside a clipped wrapper that scrolls with the text (hypermile.ai)",
    async () => {
      const root = document.documentElement;

      root.style.overflow = "hidden auto";
      document.body.style.overflow = "hidden";

      document.body.innerHTML = `
        <div style="position: relative">
          <div style="position: absolute; inset: 0; clip-path: inset(0)"><div style="position: fixed; inset: 0; background: rgb(62, 48, 113)"></div></div>
          <div style="position: relative; padding: 40px 20px">
            <p style="margin: 0; font: 700 39px Arial; color: #fff" data-expect="">State of the art</p>
            <p style="margin: 0; font: 16px Arial; color: rgb(110, 110, 140)" data-expect="contrast:certain">Fuel saved per truck</p>
          </div>
          <div style="height: 3000px"></div>
        </div>`;

      try {
        engine = await audit("aa", [contrast]);

        expect(mismatches(engine, "aa")).toStrictEqual([]);
      } finally {
        root.style.overflow = "";
        document.body.style.overflow = "";
      }
    }
  );

  it("judges a table past the scroll shadows its shell pins to its edges (ant.design)", async () => {
    document.body.innerHTML = `
      <style>
        .shell { overflow: auto }
        .shell::before, .shell::after { content: ""; position: fixed; z-index: 1; top: 0; bottom: 0; width: 6px }
        .shell::before { left: 0 }
        .shell::after { right: 0; background: linear-gradient(270deg, rgba(0, 0, 0, 0.1), transparent) }
        .shell td { padding: 16px; font: 14px/20px Arial; color: rgba(0, 0, 0, 0.88) }
      </style>
      <div style="transform: translate(0, 0); width: 500px; background: #fff"><div class="shell"><table style="width: 900px"><tr>
        <td data-expect="">bordered</td>
        <td style="color: rgb(150, 150, 150)" data-expect="contrast:certain">boolean</td>
        <td data-expect="">false</td>
      </tr></table></div></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a truncated header by the part before its column divider (ant.design)", async () => {
    document.body.innerHTML = `
      <style>
        .cut { position: relative; padding: 16px; font: 600 14px/20px Arial; text-align: left; overflow: hidden; white-space: nowrap; text-overflow: ellipsis }
        .cut::before { content: ""; position: absolute; top: 50%; right: 0; width: 1px; height: 22px; background: #f0f0f0; transform: translateY(-50%) }
      </style>
      <table style="table-layout: fixed; width: 300px; background: #fafafa"><tr>
        <th class="cut" style="color: rgba(0, 0, 0, 0.88)" data-expect="">Long column long column</th>
        <th class="cut" style="color: rgb(150, 150, 150)" data-expect="contrast:certain">Long column long column</th>
      </tr></table>
      <div style="display: flex; position: relative; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; width: 124px; height: 36px; padding: 0 64px 0 12px; font: 500 14px/36px Arial; color: #fff; background: linear-gradient(90deg, #1d4ed8 0 150px, #fff 150px)" data-expect="contrast:certain" data-expect-webkit="contrast:review">Annual report draft for review</div>
      <div style="position: relative; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; width: 124px; height: 36px; padding: 0 64px 0 12px; font: 500 14px/36px Arial; color: #fff; background: linear-gradient(90deg, #1d4ed8 0 150px, #fff 150px)"><div data-expect="contrast:certain" data-expect-webkit="contrast:review">Annual report draft for review</div></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a border ring in a mockup scaled by a transform (sully.ai)", async () => {
    document.body.innerHTML = `
      <style>
        .thin::after, .thick::after { content: ""; position: absolute; inset: 0; box-sizing: border-box; border: 1px solid #e4e7e5; pointer-events: none }
        .thick::after { border-width: 24px; border-color: #777 }
      </style>
      <div style="width: 500px; transform: scale(1.12); transform-origin: 0 0">
        ${ringed("thin", "#5b666a", "")}
        ${ringed("thin", "rgb(150, 150, 150)", "contrast:certain")}
        ${ringed("thick", "#5b666a", "contrast:review")}
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
