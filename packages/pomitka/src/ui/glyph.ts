import { DOC } from "../core/doc";
import { indexed } from "../core/native";
import type { Glyph } from "./icon-data";

const PATHS = new WeakMap<Glyph, readonly Path2D[]>();

const svgOf = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Readonly<Record<string, string>>
): SVGElementTagNameMap[K] => {
  const node: SVGElementTagNameMap[K] = DOC.createSvg(document, tag);

  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }

  return node;
};

const widthAt = (glyph: Glyph, height: number): number =>
  Math.round((glyph.box[2] * height * 1000) / glyph.box[3]) / 1000;

const glyphOf = (
  glyph: Glyph,
  height: number,
  className = "glyph"
): SVGSVGElement => {
  const svg = svgOf("svg", {
    "aria-hidden": "true",
    class: className,
    fill: "none",
    height: String(height),
    stroke: "currentColor",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    viewBox: glyph.box.join(" "),
    width: String(widthAt(glyph, height)),
  });

  for (const [fill, stroke, d] of glyph.parts) {
    svg.append(
      svgOf("path", {
        d,
        ...(fill ? { fill: "currentColor" } : {}),
        ...(stroke === 0
          ? { stroke: "none" }
          : { "stroke-width": String(stroke) }),
      })
    );
  }

  return svg;
};

const pathsOf = (glyph: Glyph): readonly Path2D[] => {
  let paths = PATHS.get(glyph);

  if (paths === undefined) {
    paths = glyph.parts.map((part) => new Path2D(part[2]));
    PATHS.set(glyph, paths);
  }

  return paths;
};

const drawGlyph = (
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  glyph: Glyph,
  x: number,
  y: number,
  height: number,
  color: string
): void => {
  const [left, top, , boxHeight] = glyph.box;
  const scale = height / boxHeight;
  const paths = pathsOf(glyph);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-left, -top);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([]);

  for (const [index, [fill, stroke]] of indexed(glyph.parts)) {
    const path = paths[index];

    if (path === undefined) {
      continue;
    }

    if (fill) {
      ctx.fill(path);
    }

    if (stroke !== 0) {
      ctx.lineWidth = stroke;
      ctx.stroke(path);
    }
  }

  ctx.restore();
};

export { drawGlyph, glyphOf, svgOf };
