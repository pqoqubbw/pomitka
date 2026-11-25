import { describe, expect, it } from "vitest";

import { drawIcon, spriteOf } from "../src/ui/icons";
import type { Icon } from "../src/ui/icons";

type Box = { bottom: number; left: number; right: number; top: number };

type Part = {
  d: string;
  dash: string | null;
  fill: boolean;
  stroke: number | null;
};

type Glyph = {
  height: number;
  id: string;
  parts: Part[];
  symbol: SVGSymbolElement;
  width: number;
};

type Container = { axes: "x" | "xy" | "y"; box: number };

type Render = { canvas: HTMLCanvasElement; scale: number };

const UNIT = 20;
const MARGIN = 2;
const LIMIT = 0.25;
const EPSILON = 0.05;
const STROKES = new Set([1.5]);
const STROKE_EXCEPTIONS: Record<string, number> = {
  "m-back": 1.313,
  "m-next": 1.313,
  "m-updown": 1.313,
};
const FILL_ROUNDING = 1;
const POINTER_STROKE = 1.25;

const CONTAINERS: Partial<Record<Icon, Container>> = {
  agents: { axes: "xy", box: 0 },
  diamond: { axes: "xy", box: 0 },
  fix: { axes: "xy", box: 0 },
  focus: { axes: "xy", box: 0 },
  gear: { axes: "xy", box: 0 },
  ignored: { axes: "xy", box: 0 },
  improve: { axes: "xy", box: 0 },
  level: { axes: "xy", box: 0 },
  media: { axes: "y", box: 0 },
  names: { axes: "y", box: 0 },
  plus: { axes: "xy", box: 0 },
  rings: { axes: "xy", box: 0 },
  targets: { axes: "xy", box: 0 },
  unsure: { axes: "xy", box: 0 },
};

const INTENTIONAL: Partial<Record<Icon, "x" | "xy" | "y">> = {
  motion: "x",
};

const glyphs = (): Glyph[] =>
  [...spriteOf().querySelectorAll("symbol")].map((symbol) => {
    const view = (symbol.getAttribute("viewBox") ?? "").split(" ").map(Number);
    const width = view[2] ?? 16;
    const height = view[3] ?? 16;

    return {
      height,
      id: symbol.id,
      parts: [...symbol.querySelectorAll("path")].map((path) => {
        const stroke = path.getAttribute("stroke-width");

        return {
          d: path.getAttribute("d") ?? "",
          dash: path.getAttribute("stroke-dasharray"),
          fill: path.getAttribute("fill") === "currentColor",
          stroke: stroke === null ? null : Number(stroke),
        };
      }),
      symbol,
      width,
    };
  });

const GLYPHS = glyphs();
const ICONS = GLYPHS.filter((glyph) => glyph.id.startsWith("i-"));

const nameOf = (glyph: Glyph): Icon => glyph.id.slice(2) as Icon;

const canvasOf = (glyph: Glyph, scale: number): Render => {
  const canvas = document.createElement("canvas");

  canvas.width = Math.round((glyph.width + MARGIN * 2) * scale);
  canvas.height = Math.round((glyph.height + MARGIN * 2) * scale);

  return { canvas, scale };
};

const context = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (ctx === null) {
    throw new TypeError("no 2d context");
  }

  return ctx;
};

const shapeOf = (d: string): Path2D => new Path2D(d);

const drawParts = (
  glyph: Glyph,
  parts: Part[],
  scale: number,
  solid = false
): Render => {
  const render = canvasOf(glyph, scale);
  const ctx = context(render.canvas);

  ctx.translate(MARGIN * scale, MARGIN * scale);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const part of parts) {
    const path = shapeOf(part.d);

    if (part.fill) {
      ctx.fill(path);
    }

    if (part.stroke !== null) {
      ctx.lineWidth = part.stroke;

      ctx.setLineDash(
        part.dash === null || solid ? [] : part.dash.split(" ").map(Number)
      );

      ctx.stroke(path);
    }
  }

  return render;
};

const drawCanvas = (glyph: Glyph, scale: number): Render => {
  const render = canvasOf(glyph, scale);

  drawIcon(
    context(render.canvas),
    nameOf(glyph),
    MARGIN * scale,
    MARGIN * scale,
    16 * scale,
    "#000"
  );

  return render;
};

const drawSvg = async (glyph: Glyph, scale: number): Promise<Render> => {
  const render = canvasOf(glyph, scale);
  const body = [...glyph.symbol.children]
    .map((node) => node.outerHTML)
    .join("");
  const size = `width="${render.canvas.width}" height="${render.canvas.height}"`;
  const box = `${-MARGIN} ${-MARGIN} ${glyph.width + MARGIN * 2} ${glyph.height + MARGIN * 2}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" ${size} color="#000" stroke="#000" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const image = new Image();

  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  context(render.canvas).drawImage(image, 0, 0);

  return render;
};

const alphaOf = (render: Render): Uint8ClampedArray => {
  const { canvas } = render;
  const { data } = context(canvas).getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  );
  const alpha = new Uint8ClampedArray(canvas.width * canvas.height);

  for (let i = 0; i < alpha.length; i += 1) {
    alpha[i] = data[i * 4 + 3] ?? 0;
  }

  return alpha;
};

const pixelBox = (render: Render): Box | null => {
  const { width, height } = render.canvas;
  const alpha = alphaOf(render);
  const box = { bottom: 0, left: width, right: 0, top: height };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if ((alpha[y * width + x] ?? 0) > 0) {
        box.bottom = Math.max(box.bottom, y + 1);
        box.left = Math.min(box.left, x);
        box.right = Math.max(box.right, x + 1);
        box.top = Math.min(box.top, y);
      }
    }
  }

  return box.right === 0 ? null : box;
};

const inkBox = (render: Render): Box => {
  const box = pixelBox(render);

  if (box === null) {
    throw new TypeError("no ink");
  }

  const at = (value: number) => value / render.scale - MARGIN;

  return {
    bottom: at(box.bottom),
    left: at(box.left),
    right: at(box.right),
    top: at(box.top),
  };
};

const round = (value: number): number => Math.round(value * 1000) / 1000;

const offsets = (inner: Box, outer: Box): { x: number; y: number } => ({
  x: round((inner.left - outer.left - (outer.right - inner.right)) / 2),
  y: round((inner.top - outer.top - (outer.bottom - inner.bottom)) / 2),
});

const drawCanvasOrSvg = (glyph: Glyph, scale: number): Render =>
  glyph.id.startsWith("i-")
    ? drawCanvas(glyph, scale)
    : drawParts(glyph, glyph.parts, scale);

const gridOffset = (glyph: Glyph, scale = UNIT): { x: number; y: number } =>
  offsets(inkBox(drawCanvasOrSvg(glyph, scale)), {
    bottom: glyph.height,
    left: 0,
    right: glyph.width,
    top: 0,
  });

const contentOffset = (
  glyph: Glyph,
  container: Container,
  scale = UNIT
): { x: number; y: number } => {
  const frame = glyph.parts[container.box];

  if (frame === undefined || frame.stroke === null) {
    throw new TypeError(`${glyph.id} has no stroked container`);
  }

  const outer = inkBox(drawParts(glyph, [frame], scale, true));
  const inset = frame.stroke;
  const inner = {
    bottom: outer.bottom - inset,
    left: outer.left + inset,
    right: outer.right - inset,
    top: outer.top + inset,
  };
  const content = inkBox(
    drawParts(
      glyph,
      glyph.parts.filter((_, index) => index !== container.box),
      scale
    )
  );

  return offsets(content, inner);
};

const flagged = (
  offset: { x: number; y: number },
  axes: "x" | "xy" | "y",
  limit: number
): boolean =>
  (axes.includes("x") && Math.abs(offset.x) > limit) ||
  (axes.includes("y") && Math.abs(offset.y) > limit);

const freeAxes = (name: Icon): "" | "x" | "xy" | "y" => {
  const skip = INTENTIONAL[name] ?? "";

  if (skip === "xy") {
    return "";
  }

  if (skip === "x") {
    return "y";
  }

  if (skip === "y") {
    return "x";
  }

  return "xy";
};

const mismatch = (a: Render, b: Render): number => {
  const left = alphaOf(a);
  const right = alphaOf(b);
  let ink = 0;
  let off = 0;

  for (let i = 0; i < left.length; i += 1) {
    const one = left[i] ?? 0;
    const two = right[i] ?? 0;

    if (one > 0 || two > 0) {
      ink += 1;
    }

    if (Math.abs(one - two) > 128) {
      off += 1;
    }
  }

  return off / Math.max(ink, 1);
};

describe("icons", () => {
  it("draws the same paths in the sprite and on canvas", async () => {
    const differ: string[] = [];

    for (const glyph of ICONS) {
      const canvas = drawCanvas(glyph, UNIT);
      const parts = drawParts(glyph, glyph.parts, UNIT);
      const svg = await drawSvg(glyph, UNIT);
      const exact = mismatch(canvas, parts);
      const raster = mismatch(canvas, svg);
      const a = inkBox(canvas);
      const b = inkBox(svg);
      const shift = Math.max(
        Math.abs(a.left - b.left),
        Math.abs(a.right - b.right),
        Math.abs(a.top - b.top),
        Math.abs(a.bottom - b.bottom)
      );

      if (exact > 0 || raster > 0.02 || shift > 0.1) {
        differ.push(`${glyph.id} ${exact} ${raster} ${shift}`);
      }
    }

    expect(differ).toStrictEqual([]);
  });

  it("uses the documented stroke widths", () => {
    const odd: string[] = [];

    for (const glyph of GLYPHS) {
      for (const part of glyph.parts) {
        if (part.stroke === null) {
          continue;
        }

        const allowed =
          STROKES.has(part.stroke) ||
          STROKE_EXCEPTIONS[glyph.id] === part.stroke ||
          (part.fill &&
            (part.stroke === FILL_ROUNDING || part.stroke === POINTER_STROKE));

        if (!allowed) {
          odd.push(`${glyph.id} ${part.stroke}`);
        }
      }
    }

    expect(odd).toStrictEqual([]);
  });

  it("keeps every icon inside its box", () => {
    const clipped: string[] = [];

    for (const glyph of GLYPHS) {
      const box = inkBox(drawCanvasOrSvg(glyph, UNIT));

      if (
        box.left < 0 ||
        box.top < 0 ||
        box.right > glyph.width ||
        box.bottom > glyph.height
      ) {
        clipped.push(glyph.id);
      }
    }

    expect(clipped).toStrictEqual([]);
  });

  it("centres every icon in its box", () => {
    const off: string[] = [];

    for (const glyph of GLYPHS) {
      const axes = glyph.id.startsWith("i-") ? freeAxes(nameOf(glyph)) : "xy";
      const offset = gridOffset(glyph);

      if (axes !== "" && flagged(offset, axes, LIMIT + EPSILON)) {
        off.push(`${glyph.id} ${offset.x} ${offset.y}`);
      }
    }

    expect(off).toStrictEqual([]);
  });

  it("centres the content inside its container", () => {
    const off: string[] = [];

    for (const glyph of ICONS) {
      const container = CONTAINERS[nameOf(glyph)];

      if (container === undefined) {
        continue;
      }

      const offset = contentOffset(glyph, container);

      if (flagged(offset, container.axes, LIMIT + EPSILON)) {
        off.push(`${glyph.id} ${offset.x} ${offset.y}`);
      }
    }

    expect(off).toStrictEqual([]);
  });

  it("stays balanced at 14px on 1x and 2x screens", () => {
    const off: string[] = [];

    for (const dpr of [1, 2]) {
      const scale = (14 / 16) * dpr;
      const pixel = 1 / scale;

      for (const glyph of ICONS) {
        const name = nameOf(glyph);
        const container = CONTAINERS[name];
        const axes = freeAxes(name);
        const grid = gridOffset(glyph, scale);

        if (axes !== "" && flagged(grid, axes, pixel)) {
          off.push(`${glyph.id} @${dpr}x grid ${grid.x} ${grid.y}`);
        }

        if (container !== undefined) {
          const inner = contentOffset(glyph, container, scale);

          if (flagged(inner, container.axes, pixel)) {
            off.push(`${glyph.id} @${dpr}x content ${inner.x} ${inner.y}`);
          }
        }
      }
    }

    expect(off).toStrictEqual([]);
  });
});
