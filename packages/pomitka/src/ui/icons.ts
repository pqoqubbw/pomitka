import { DOC } from "../core/doc";

type Part = readonly ["f" | "s" | "d" | "j" | "k", string];

type Icon =
  | "agents"
  | "aria"
  | "check"
  | "contrast"
  | "copy"
  | "diamond"
  | "down"
  | "fix"
  | "focus"
  | "gear"
  | "hide"
  | "ignored"
  | "improve"
  | "input"
  | "layout"
  | "level"
  | "links"
  | "lock"
  | "media"
  | "modes"
  | "moon"
  | "motion"
  | "names"
  | "page"
  | "plus"
  | "pointer"
  | "refresh"
  | "rings"
  | "rules"
  | "search"
  | "structure"
  | "sun"
  | "targets"
  | "touch"
  | "unsure";

type Mark = "back" | "next" | "updown";

const ICONS: Record<Icon, readonly Part[]> = {
  agents: [
    [
      "s",
      "M4.75 2.75H11.25A2.5 2.5 0 0 1 13.75 5.25V10.75A2.5 2.5 0 0 1 11.25 13.25H4.75A2.5 2.5 0 0 1 2.25 10.75V5.25A2.5 2.5 0 0 1 4.75 2.75Z",
    ],
    ["s", "M5 6.25L7 8L5 9.75"],
    [
      "f",
      "M9 9H10.5A0.75 0.75 0 0 1 11.25 9.75V9.75A0.75 0.75 0 0 1 10.5 10.5H9A0.75 0.75 0 0 1 8.25 9.75V9.75A0.75 0.75 0 0 1 9 9Z",
    ],
  ],
  aria: [
    ["s", "M5.25 4.25L2.5 8L5.25 11.75M10.75 4.25L13.5 8L10.75 11.75"],
    ["f", "M6.25 8a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0 -3.5 0Z"],
  ],
  check: [["s", "M3.5 8.5L6.5 11.5L12.5 4.5"]],
  contrast: [
    ["s", "M2.25 8a5.75 5.75 0 1 0 11.5 0a5.75 5.75 0 1 0 -11.5 0Z"],
    ["f", "M8 2.25A5.75 5.75 0 0 1 8 13.75Z"],
  ],
  copy: [
    [
      "s",
      "M4 9.25H3.75A1.25 1.25 0 0 1 2.5 8V3.75A1.25 1.25 0 0 1 3.75 2.5H8A1.25 1.25 0 0 1 9.25 3.75V4",
    ],
    [
      "f",
      "M7.75 5.75H12A2 2 0 0 1 14 7.75V12A2 2 0 0 1 12 14H7.75A2 2 0 0 1 5.75 12V7.75A2 2 0 0 1 7.75 5.75Z",
    ],
  ],
  diamond: [
    [
      "s",
      "M7.43 1.82A.8.8 0 0 1 8.57 1.82L14.18 7.43A.8.8 0 0 1 14.18 8.57L8.57 14.18A.8.8 0 0 1 7.43 14.18L1.82 8.57A.8.8 0 0 1 1.82 7.43Z",
    ],
    ["f", "M6.1 8a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0Z"],
  ],
  down: [["s", "M4 6L8 10L12 6"]],
  fix: [
    ["s", "M2.25 8a5.75 5.75 0 1 0 11.5 0a5.75 5.75 0 1 0 -11.5 0Z"],
    ["f", "M5.75 8a2.25 2.25 0 1 0 4.5 0a2.25 2.25 0 1 0 -4.5 0Z"],
  ],
  focus: [
    [
      "s",
      "M5.75 2.25H10.25A3.5 3.5 0 0 1 13.75 5.75V10.25A3.5 3.5 0 0 1 10.25 13.75H5.75A3.5 3.5 0 0 1 2.25 10.25V5.75A3.5 3.5 0 0 1 5.75 2.25Z",
    ],
    [
      "f",
      "M6.75 5.25H9.25A1.5 1.5 0 0 1 10.75 6.75V9.25A1.5 1.5 0 0 1 9.25 10.75H6.75A1.5 1.5 0 0 1 5.25 9.25V6.75A1.5 1.5 0 0 1 6.75 5.25Z",
    ],
  ],
  gear: [
    [
      "s",
      "M6.17 3.67L6.56 1.56L9.44 1.56L9.83 3.67A4.7 4.7 0 0 1 10.83 4.25L12.86 3.53L14.3 6.03L12.66 7.42A4.7 4.7 0 0 1 12.66 8.58L14.3 9.97L12.86 12.47L10.83 11.75A4.7 4.7 0 0 1 9.83 12.33L9.44 14.44L6.56 14.44L6.17 12.33A4.7 4.7 0 0 1 5.17 11.75L3.14 12.47L1.7 9.97L3.34 8.58A4.7 4.7 0 0 1 3.34 7.42L1.7 6.03L3.14 3.53L5.17 4.25A4.7 4.7 0 0 1 6.17 3.67Z",
    ],
    ["f", "M6 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z"],
  ],
  hide: [
    [
      "s",
      "M5.25 2.25H10.75A3 3 0 0 1 13.75 5.25V10.75A3 3 0 0 1 10.75 13.75H5.25A3 3 0 0 1 2.25 10.75V5.25A3 3 0 0 1 5.25 2.25Z",
    ],
    [
      "f",
      "M9.25 8.25H10.5A1 1 0 0 1 11.5 9.25V10.5A1 1 0 0 1 10.5 11.5H9.25A1 1 0 0 1 8.25 10.5V9.25A1 1 0 0 1 9.25 8.25Z",
    ],
  ],
  ignored: [
    ["s", "M2.25 8a5.75 5.75 0 1 0 11.5 0a5.75 5.75 0 1 0 -11.5 0Z"],
    ["s", "M4.5 11.5L11.5 4.5"],
  ],
  improve: [
    [
      "s",
      "M7.47 2.53A.75.75 0 0 1 8.53 2.53L13.47 7.47A.75.75 0 0 1 13.47 8.53L8.53 13.47A.75.75 0 0 1 7.47 13.47L2.53 8.53A.75.75 0 0 1 2.53 7.47Z",
    ],
    ["f", "M6.25 8a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0 -3.5 0Z"],
  ],
  input: [
    [
      "s",
      "M5.5 5H3.75A2 2 0 0 0 1.75 7V9A2 2 0 0 0 3.75 11H5.5M10.5 5H12.25A2 2 0 0 1 14.25 7V9A2 2 0 0 1 12.25 11H10.5M6.5 2.5H9.5M8 2.5V13.5M6.5 13.5H9.5",
    ],
  ],
  layout: [
    ["s", "M2.25 9.5L8 12.5L13.75 9.5"],
    [
      "f",
      "M7.54 2.99A1 1 0 0 1 8.46 2.99L13.1 5.4A.7.7 0 0 1 13.1 6.6L8.46 9.01A1 1 0 0 1 7.54 9.01L2.9 6.6A.7.7 0 0 1 2.9 5.4Z",
    ],
  ],
  level: [
    [
      "s",
      "M5.75 2.25H10.25A3.5 3.5 0 0 1 13.75 5.75V10.25A3.5 3.5 0 0 1 10.25 13.75H5.75A3.5 3.5 0 0 1 2.25 10.25V5.75A3.5 3.5 0 0 1 5.75 2.25Z",
    ],
    ["f", "M6.75 5.375a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0 -2.5 0Z"],
    [
      "s",
      "M5.25 7.625Q8 8.375 10.75 7.625M8 8.125L6.5 11.125M8 8.125L9.5 11.125",
    ],
  ],
  links: [
    [
      "s",
      "M7 3.25H4.75A2 2 0 0 0 2.75 5.25V11.25A2 2 0 0 0 4.75 13.25H10.75A2 2 0 0 0 12.75 11.25V9M7.75 8.25L12.75 3.25M9.75 3.25H12.75V6.25",
    ],
  ],
  lock: [
    ["s", "M5.25 7.25V5.5A2.75 2.75 0 0 1 10.75 5.5V7.25"],
    [
      "f",
      "M5 7.25H11A2 2 0 0 1 13 9.25V12.25A2 2 0 0 1 11 14.25H5A2 2 0 0 1 3 12.25V9.25A2 2 0 0 1 5 7.25Z",
    ],
  ],
  media: [
    [
      "s",
      "M5.75 2.25H10.25A3.5 3.5 0 0 1 13.75 5.75V10.25A3.5 3.5 0 0 1 10.25 13.75H5.75A3.5 3.5 0 0 1 2.25 10.25V5.75A3.5 3.5 0 0 1 5.75 2.25Z",
    ],
    [
      "f",
      "M6.4 6.1A.6.6 0 0 1 7.3 5.6L10.05 7.5A.6.6 0 0 1 10.05 8.5L7.3 10.4A.6.6 0 0 1 6.4 9.9Z",
    ],
  ],
  modes: [
    ["s", "M1.5 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z"],
    ["f", "M8.77 3.58A4.75 4.75 0 1 1 8.77 12.42A5.5 5.5 0 0 0 8.77 3.58Z"],
  ],
  moon: [["j", "M7.21 2.05A6 6 0 1 0 13.95 8.79A4.9 4.9 0 0 1 7.21 2.05Z"]],
  motion: [
    ["s", "M1.75 6.75H4.75M2.75 9.25H5.25"],
    ["f", "M6.75 8a3.25 3.25 0 1 0 6.5 0a3.25 3.25 0 1 0 -6.5 0Z"],
  ],
  names: [
    [
      "s",
      "M2.25 5A2 2 0 0 1 4.25 3H9.9A2 2 0 0 1 11.4 3.68L13.8 6.9A1.8 1.8 0 0 1 13.8 9.1L11.4 12.32A2 2 0 0 1 9.9 13H4.25A2 2 0 0 1 2.25 11Z",
    ],
    [
      "f",
      "M6 6.75H8.5A1.25 1.25 0 0 1 9.75 8V8A1.25 1.25 0 0 1 8.5 9.25H6A1.25 1.25 0 0 1 4.75 8V8A1.25 1.25 0 0 1 6 6.75Z",
    ],
  ],
  page: [
    [
      "s",
      "M4.75 2.75H11.25A2.5 2.5 0 0 1 13.75 5.25V10.75A2.5 2.5 0 0 1 11.25 13.25H4.75A2.5 2.5 0 0 1 2.25 10.75V5.25A2.5 2.5 0 0 1 4.75 2.75Z",
    ],
    [
      "f",
      "M4.75 2.75H11.25A2.5 2.5 0 0 1 13.75 5.25V6.5H2.25V5.25A2.5 2.5 0 0 1 4.75 2.75Z",
    ],
  ],
  plus: [
    [
      "s",
      "M5.25 2.25H10.75A3 3 0 0 1 13.75 5.25V10.75A3 3 0 0 1 10.75 13.75H5.25A3 3 0 0 1 2.25 10.75V5.25A3 3 0 0 1 5.25 2.25Z",
    ],
    ["s", "M8 5.25V10.75M5.25 8H10.75"],
  ],
  pointer: [
    [
      "s",
      "M11.25 6.75V5.25A3 3 0 0 0 8.25 2.25H5.25A3 3 0 0 0 2.25 5.25V8.25A3 3 0 0 0 5.25 11.25H6.75",
    ],
    ["k", "M9 9L13.5 10.5L11.5 11.5L10.5 13.5Z"],
  ],
  refresh: [
    ["s", "M13.25 8.25A5.25 5.25 0 1 1 11.5 4.35"],
    ["j", "M13.6 2.15V5.85H9.9Z"],
  ],
  rings: [
    [
      "s",
      "M4.75 3.25H11.25A2.5 2.5 0 0 1 13.75 5.75V10.25A2.5 2.5 0 0 1 11.25 12.75H4.75A2.5 2.5 0 0 1 2.25 10.25V5.75A2.5 2.5 0 0 1 4.75 3.25Z",
    ],
    [
      "f",
      "M6 6H10A1 1 0 0 1 11 7V9A1 1 0 0 1 10 10H6A1 1 0 0 1 5 9V7A1 1 0 0 1 6 6Z",
    ],
  ],
  rules: [
    [
      "f",
      "M3.75 1.75H5.25A2 2 0 0 1 7.25 3.75V5.25A2 2 0 0 1 5.25 7.25H3.75A2 2 0 0 1 1.75 5.25V3.75A2 2 0 0 1 3.75 1.75Z",
    ],
    [
      "s",
      "M10.75 2.5H12.25A1.25 1.25 0 0 1 13.5 3.75V5.25A1.25 1.25 0 0 1 12.25 6.5H10.75A1.25 1.25 0 0 1 9.5 5.25V3.75A1.25 1.25 0 0 1 10.75 2.5Z",
    ],
    [
      "s",
      "M3.75 9.5H5.25A1.25 1.25 0 0 1 6.5 10.75V12.25A1.25 1.25 0 0 1 5.25 13.5H3.75A1.25 1.25 0 0 1 2.5 12.25V10.75A1.25 1.25 0 0 1 3.75 9.5Z",
    ],
    [
      "s",
      "M10.75 9.5H12.25A1.25 1.25 0 0 1 13.5 10.75V12.25A1.25 1.25 0 0 1 12.25 13.5H10.75A1.25 1.25 0 0 1 9.5 12.25V10.75A1.25 1.25 0 0 1 10.75 9.5Z",
    ],
  ],
  search: [
    ["s", "M2.25 7.25a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z"],
    ["s", "M11 11L13.75 13.75"],
  ],
  structure: [
    [
      "f",
      "M3.5 1.75H5.5A1.75 1.75 0 0 1 7.25 3.5V5.5A1.75 1.75 0 0 1 5.5 7.25H3.5A1.75 1.75 0 0 1 1.75 5.5V3.5A1.75 1.75 0 0 1 3.5 1.75Z",
    ],
    ["s", "M4.5 7.25V9.5A1.75 1.75 0 0 0 6.25 11.25H8.25"],
    [
      "s",
      "M10.5 9H12A1.5 1.5 0 0 1 13.5 10.5V12A1.5 1.5 0 0 1 12 13.5H10.5A1.5 1.5 0 0 1 9 12V10.5A1.5 1.5 0 0 1 10.5 9Z",
    ],
  ],
  sun: [
    ["f", "M5 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z"],
    [
      "s",
      "M8 1.5V2.75M8 13.25V14.5M1.5 8H2.75M13.25 8H14.5M3.4 3.4L4.29 4.29M11.71 11.71L12.6 12.6M3.4 12.6L4.29 11.71M11.71 4.29L12.6 3.4",
    ],
  ],
  targets: [
    [
      "s",
      "M2.75 5.5V4.75A2 2 0 0 1 4.75 2.75H5.5M10.5 2.75H11.25A2 2 0 0 1 13.25 4.75V5.5M13.25 10.5V11.25A2 2 0 0 1 11.25 13.25H10.5M5.5 13.25H4.75A2 2 0 0 1 2.75 11.25V10.5",
    ],
    ["f", "M5.25 8a2.75 2.75 0 1 0 5.5 0a2.75 2.75 0 1 0 -5.5 0Z"],
  ],
  touch: [
    [
      "s",
      "M6.75 2.25H9.25A2.5 2.5 0 0 1 11.75 4.75V11.25A2.5 2.5 0 0 1 9.25 13.75H6.75A2.5 2.5 0 0 1 4.25 11.25V4.75A2.5 2.5 0 0 1 6.75 2.25Z",
    ],
    [
      "s",
      "M2 5.75L1.25 6.88L2 8L1.25 9.13L2 10.25M14 5.75L14.75 6.88L14 8L14.75 9.13L14 10.25",
    ],
  ],
  unsure: [
    ["d", "M2.25 8a5.75 5.75 0 1 0 11.5 0a5.75 5.75 0 1 0 -11.5 0Z"],
    ["f", "M5.75 8a2.25 2.25 0 1 0 4.5 0a2.25 2.25 0 1 0 -4.5 0Z"],
  ],
};

const MARKS: Record<Mark, readonly [string, string]> = {
  back: ["0 0 6 12", "M5 2.75L1 6L5 9.25"],
  next: ["0 0 6 12", "M1 2.75L5 6L1 9.25"],
  updown: ["0 0 8 12", "M1.5 4.5L4 2L6.5 4.5M1.5 7.5L4 10L6.5 7.5"],
};

const STROKES = { d: 1.5, j: 1, k: 1.25, s: 1.5 } as const;
const DASH_PATTERN = [2.6, 2.42];
const DASH = DASH_PATTERN.join(" ");
const PATHS = new Map<string, Path2D>();

const svgOf = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>
): SVGElementTagNameMap[K] => {
  const node: SVGElementTagNameMap[K] = DOC.createSvg(document, tag);

  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }

  return node;
};

const PART_ATTRS = {
  d: { fill: "none", "stroke-dasharray": DASH, "stroke-width": "1.5" },
  f: { fill: "currentColor", stroke: "none" },
  j: { fill: "currentColor", "stroke-width": "1" },
  k: { fill: "currentColor", "stroke-width": "1.25" },
  s: { fill: "none", "stroke-width": "1.5" },
} as const;

const symbolOf = (id: string, box: string): SVGSymbolElement =>
  svgOf("symbol", { id, viewBox: box });

const spriteOf = (): SVGSVGElement => {
  const sprite = svgOf("svg", { "aria-hidden": "true", class: "sprite" });

  for (const [name, parts] of Object.entries(ICONS)) {
    const symbol = symbolOf(`i-${name}`, "0 0 16 16");

    for (const [mode, d] of parts) {
      symbol.append(svgOf("path", { d, ...PART_ATTRS[mode] }));
    }

    sprite.append(symbol);
  }

  for (const [name, [box, d]] of Object.entries(MARKS)) {
    const symbol = symbolOf(`m-${name}`, box);

    symbol.append(svgOf("path", { d, fill: "none", "stroke-width": "1.313" }));

    sprite.append(symbol);
  }

  return sprite;
};

const referenceOf = (
  href: string,
  width: number,
  height: number,
  className: string
): SVGSVGElement => {
  const svg = svgOf("svg", {
    "aria-hidden": "true",
    class: className,
    height: String(height),
    width: String(width),
  });

  svg.append(svgOf("use", { href }));

  return svg;
};

const iconOf = (name: Icon, size: number, className = "icon"): SVGSVGElement =>
  referenceOf(`#i-${name}`, size, size, className);

const markOf = (name: Mark, className = "mark"): SVGSVGElement =>
  referenceOf(`#m-${name}`, name === "updown" ? 8 : 6, 12, className);

const pathOf = (d: string): Path2D => {
  let path = PATHS.get(d);

  if (path === undefined) {
    path = new Path2D(d);
    PATHS.set(d, path);
  }

  return path;
};

const drawIcon = (
  ctx: CanvasRenderingContext2D,
  name: Icon,
  x: number,
  y: number,
  size: number,
  color: string
): void => {
  const scale = size / 16;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const [mode, d] of ICONS[name]) {
    const path = pathOf(d);

    if (mode === "f" || mode === "j" || mode === "k") {
      ctx.fill(path);
    }

    if (mode !== "f") {
      ctx.lineWidth = STROKES[mode];
      ctx.setLineDash(mode === "d" ? DASH_PATTERN : []);
      ctx.stroke(path);
    }
  }

  ctx.restore();
};

export type { Icon };
export { drawIcon, iconOf, markOf, spriteOf, svgOf };
