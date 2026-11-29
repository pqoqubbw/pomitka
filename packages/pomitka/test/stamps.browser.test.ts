import { describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { drawGlyph } from "../src/ui/glyph";
import { ICON_CONTRAST } from "../src/ui/icon-data";
import { createStamps } from "../src/ui/stamps";
import type { Paint2D, Surface2D } from "../src/ui/stamps";

const DPR = 2;
const SURFACE: Surface2D = {
  dpr: DPR,
  fonts: true,
  space: "srgb",
  theme: "light",
};
const SIZE = { h: 20, pad: 1.25, w: 20 };

const tile = (ctx: Paint2D) => {
  ctx.fillStyle = "#f6a5ff";
  ctx.beginPath();
  ctx.roundRect(0, 0, 20, 20, 5.5);
  ctx.fill();
  drawGlyph(ctx, ICON_CONTRAST, 4, 4, 12, "#75037c");
};

const pixels = (paint: (ctx: CanvasRenderingContext2D) => void): number[] => {
  const canvas = document.createElement("canvas");

  canvas.width = 120;
  canvas.height = 80;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (ctx === null) {
    throw new Error("no 2d context");
  }

  ctx.scale(DPR, DPR);
  ctx.translate(7, 5);
  paint(ctx);

  return [...ctx.getImageData(0, 0, canvas.width, canvas.height).data];
};

describe("stamps", () => {
  it("draws a stamp exactly where drawing it directly would land", () => {
    const stamps = createStamps();
    const direct = pixels((ctx) => {
      ctx.translate(10, 8);
      tile(ctx);
    });
    const stamped = pixels((ctx) => {
      const stamp = stamps.get(SURFACE, "contrast", SIZE, tile);

      if (stamp !== null) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        ctx.drawImage(
          stamp.image,
          Math.round((7 + 10) * DPR) - stamp.inset,
          Math.round((5 + 8) * DPR) - stamp.inset
        );
      }
    });

    const worst = Math.max(
      ...stamped.map((value, index) => Math.abs(value - (direct[index] ?? 0)))
    );

    const off = stamped.filter(
      (value, index) => Math.abs(value - (direct[index] ?? 0)) > 8
    ).length;

    const exact = server.browser !== "webkit";

    expect(
      exact ? { off, worst } : { off: off < 100, worst: worst <= 32 }
    ).toStrictEqual(exact ? { off: 0, worst: 0 } : { off: true, worst: true });
  });

  it("reuses a stamp and repaints after a theme change", () => {
    const stamps = createStamps();
    let paints = 0;

    const paint = () => {
      paints += 1;
    };

    stamps.get(SURFACE, "a", SIZE, paint);
    stamps.get(SURFACE, "a", SIZE, paint);
    stamps.get({ ...SURFACE, theme: "dark" }, "a", SIZE, paint);

    expect(paints).toBe(2);
  });

  it("drops the least recently used stamp at the limit", () => {
    const stamps = createStamps(2);
    let paints = 0;

    const paint = () => {
      paints += 1;
    };

    stamps.get(SURFACE, "a", SIZE, paint);
    stamps.get(SURFACE, "b", SIZE, paint);
    stamps.get(SURFACE, "a", SIZE, paint);
    stamps.get(SURFACE, "c", SIZE, paint);
    stamps.get(SURFACE, "a", SIZE, paint);
    stamps.get(SURFACE, "b", SIZE, paint);

    expect(paints).toBe(4);
  });
});
