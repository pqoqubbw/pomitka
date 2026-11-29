import { describe, expect, it } from "vitest";
import { commands } from "vitest/browser";

import { drawGlyph, glyphOf } from "../src/ui/glyph";
import * as ICONS from "../src/ui/icon-data";
import type { Glyph } from "../src/ui/icon-data";

type Raster = { readonly alpha: Uint8ClampedArray; readonly width: number };

const SIZE = 48;
const SCALE = 2;
const LIMIT = 0.02;

const fileOf = (name: string): string =>
  `packages/pomitka/design/icons/${name.slice("ICON_".length).toLowerCase().replaceAll("_", "-")}.svg`;

const glyphs = async (): Promise<[string, string, Glyph][]> => {
  const list: [string, string, Glyph][] = [];

  for (const [name, glyph] of Object.entries(ICONS)) {
    const file = fileOf(name);

    list.push([file, await commands.readFile(file), glyph]);
  }

  return list;
};

const sized = (svg: string, glyph: Glyph): string => {
  const width = (SIZE * glyph.box[2]) / glyph.box[3];

  return svg.replace(
    "<svg ",
    `<svg width="${width}" height="${SIZE}" color="black" `
  );
};

const alphaOf = (ctx: OffscreenCanvasRenderingContext2D | null) => {
  const data = ctx?.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);

  return (data?.data ?? new Uint8ClampedArray()).filter(
    (_, index) => index % 4 === 3
  );
};

const rasterOf = async (svg: string, glyph: Glyph): Promise<Raster> => {
  const width = Math.ceil((SIZE * SCALE * glyph.box[2]) / glyph.box[3]);
  const canvas = new OffscreenCanvas(width, SIZE * SCALE);
  const ctx = canvas.getContext("2d");
  const image = new Image();

  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized(svg, glyph))}`;
  await image.decode();
  ctx?.drawImage(image, 0, 0, canvas.width, canvas.height);

  return { alpha: alphaOf(ctx), width };
};

const canvasOf = (glyph: Glyph): Raster => {
  const width = Math.ceil((SIZE * SCALE * glyph.box[2]) / glyph.box[3]);
  const canvas = new OffscreenCanvas(width, SIZE * SCALE);
  const ctx = canvas.getContext("2d");

  if (ctx !== null) {
    ctx.scale(SCALE, SCALE);
    drawGlyph(ctx, glyph, 0, 0, SIZE, "black");
  }

  return { alpha: alphaOf(ctx), width };
};

const difference = (a: Raster, b: Raster): number => {
  let changed = 0;
  let ink = 0;

  for (const [index, value] of a.alpha.entries()) {
    const other = b.alpha[index] ?? 0;

    changed += Math.abs(value - other);
    ink += Math.max(value, other);
  }

  return ink === 0 ? 1 : changed / ink;
};

describe("glyphs", () => {
  it("draws every icon in the dom exactly like its design file", async () => {
    for (const [file, svg, glyph] of await glyphs()) {
      const ours = new XMLSerializer().serializeToString(glyphOf(glyph, SIZE));
      const expected = await rasterOf(svg, glyph);
      const actual = await rasterOf(
        ours.replaceAll(/\s(?:width|height)="[^"]*"/gu, ""),
        glyph
      );

      expect({ file, off: difference(expected, actual) < LIMIT }).toStrictEqual(
        {
          file,
          off: true,
        }
      );
    }
  });

  it("draws every icon on canvas like its design file", async () => {
    for (const [file, svg, glyph] of await glyphs()) {
      const off = difference(await rasterOf(svg, glyph), canvasOf(glyph));

      expect({ file, off: off < LIMIT * 2 }).toStrictEqual({ file, off: true });
    }
  });

  it("tells two different icons apart", async () => {
    const all = await glyphs();
    const [[, contrast, glyph] = [], [, names] = []] = all.filter(
      ([file]) => file.endsWith("/contrast.svg") || file.endsWith("/names.svg")
    );

    if (contrast === undefined || names === undefined || glyph === undefined) {
      throw new Error("contrast.svg and names.svg are needed");
    }

    expect(
      difference(await rasterOf(contrast, glyph), await rasterOf(names, glyph))
    ).toBeGreaterThan(LIMIT * 10);
  });

  it("keeps the icon box in the svg it builds", () => {
    const chevron = glyphOf(ICONS.ICON_CHEVRON_RIGHT, 10);

    expect(chevron.getAttribute("viewBox")).toBe("3.5 0 5.75 12");
    expect(chevron.getAttribute("width")).toBe("4.792");
    expect(chevron.getAttribute("aria-hidden")).toBe("true");
  });
});
