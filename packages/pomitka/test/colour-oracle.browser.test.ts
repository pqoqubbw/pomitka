import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { over, parseColor, premultiply, WHITE } from "../src/core/color";
import type { Rgba } from "../src/core/color";
import { writeReport } from "./report";

const SIZE = 24;
const COLUMNS = 20;
const TOLERANCE = 3;
const MODULUS = 2_147_483_647;
const SEED = 4_242_424;

const NAMED = [
  "rebeccapurple",
  "tomato",
  "slategray",
  "transparent",
  "currentcolor",
  "Canvas",
  "CanvasText",
  "LinkText",
  "GrayText",
  "ButtonFace",
];

const random = (seed: number): (() => number) => {
  let state = seed % MODULUS;

  return () => {
    state = (state * 16_807) % MODULUS;

    return (state - 1) / (MODULUS - 1);
  };
};

const pick = <T>(draw: () => number, list: readonly T[]): T =>
  list[Math.floor(draw() * list.length)] ?? (list[0] as T);

const n = (draw: () => number, max: number, digits = 0): number =>
  Math.round(draw() * max * 10 ** digits) / 10 ** digits;

const syntaxes: readonly ((draw: () => number) => string)[] = [
  (draw) =>
    `#${Math.floor(draw() * 0xf_ff)
      .toString(16)
      .padStart(3, "0")}`,
  (draw) =>
    `#${Math.floor(draw() * 0xff_ff_ff_ff)
      .toString(16)
      .padStart(8, "0")}`,
  (draw) =>
    `rgb(${n(draw, 255)} ${n(draw, 255)} ${n(draw, 255)} / ${n(draw, 1, 2)})`,
  (draw) =>
    `rgba(${n(draw, 255)}, ${n(draw, 255)}, ${n(draw, 255)}, ${n(draw, 1, 2)})`,
  (draw) => `hsl(${n(draw, 360)} ${n(draw, 100)}% ${n(draw, 100)}%)`,
  (draw) => `hwb(${n(draw, 360)} ${n(draw, 60)}% ${n(draw, 40)}%)`,
  (draw) => `lab(${n(draw, 100)} ${n(draw, 160) - 80} ${n(draw, 160) - 80})`,
  (draw) => `lch(${n(draw, 100)} ${n(draw, 100)} ${n(draw, 360)})`,
  (draw) =>
    `oklab(${n(draw, 1, 2)} ${n(draw, 0.6, 3) - 0.3} ${n(draw, 0.6, 3) - 0.3})`,
  (draw) => `oklch(${n(draw, 1, 2)} ${n(draw, 0.3, 3)} ${n(draw, 360)})`,
  (draw) =>
    `color(${pick(draw, ["srgb", "srgb-linear", "display-p3", "a98-rgb", "rec2020", "prophoto-rgb", "xyz-d65"])} ${n(draw, 1, 3)} ${n(draw, 1, 3)} ${n(draw, 1, 3)})`,
  (draw) =>
    `color-mix(in ${pick(draw, ["srgb", "oklab", "oklch", "hsl", "lab"])}, rgb(${n(draw, 255)} 0 0) ${n(draw, 100)}%, rgb(0 ${n(draw, 255)} ${n(draw, 255)}))`,
  (draw) =>
    `rgb(from rgb(${n(draw, 255)} ${n(draw, 255)} ${n(draw, 255)}) r g b / ${n(draw, 1, 2)})`,
  (draw) => `light-dark(rgb(${n(draw, 255)} 0 0), rgb(0 0 ${n(draw, 255)}))`,
  (draw) => pick(draw, NAMED),
];

const pixel = (data: ImageData, x: number, y: number, scale: number): Rgba => {
  const index =
    (Math.round(y * scale) * data.width + Math.round(x * scale)) * 4;

  return {
    a: 1,
    b: (data.data[index + 2] ?? 0) / 255,
    g: (data.data[index + 1] ?? 0) / 255,
    r: (data.data[index] ?? 0) / 255,
  };
};

const imageOf = async (el: HTMLElement): Promise<ImageData> => {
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

describe("colour parsing against painted pixels", () => {
  it("reads every syntax the browser serialises", async () => {
    const count = 300;
    const draw = random(SEED);
    const host = document.createElement("div");

    await page.viewport(
      COLUMNS * SIZE + 40,
      Math.ceil(count / COLUMNS) * SIZE + 40
    );

    host.style.cssText = `position:relative;width:${COLUMNS * SIZE}px;height:${Math.ceil(count / COLUMNS) * SIZE}px;background:#fff;color:#123456;`;

    const colours = Array.from({ length: count }, () =>
      pick(draw, syntaxes)(draw)
    );

    for (const [index, colour] of colours.entries()) {
      const cell = document.createElement("i");

      cell.style.cssText = `position:absolute;left:${(index % COLUMNS) * SIZE}px;top:${Math.floor(index / COLUMNS) * SIZE}px;width:${SIZE}px;height:${SIZE}px;`;
      cell.style.setProperty("background-color", colour);
      host.append(cell);
    }

    document.body.style.margin = "0";
    document.body.replaceChildren(host);

    const image = await imageOf(host);
    const scale = image.width / host.getBoundingClientRect().width;
    const rows = colours.map((colour, index) => {
      const cell = host.children[index];
      const computed = cell ? getComputedStyle(cell).backgroundColor : "";
      const parsed = parseColor(computed);
      const painted = pixel(
        image,
        (index % COLUMNS) * SIZE + SIZE / 2,
        Math.floor(index / COLUMNS) * SIZE + SIZE / 2,
        scale
      );

      if (!parsed) {
        return { colour, computed, verdict: "unparsed" };
      }

      const ours = over(premultiply(parsed.rgba), WHITE);
      const delta =
        Math.max(
          Math.abs(ours.r - painted.r),
          Math.abs(ours.g - painted.g),
          Math.abs(ours.b - painted.b)
        ) * 255;
      let verdict = "ok";

      if (delta > TOLERANCE) {
        verdict = parsed.outOfGamut ? "wide-gamut" : "mismatch";
      }

      return { colour, computed, delta: Math.round(delta), verdict };
    });

    await writeReport("colour-oracle", rows);

    expect(rows).toHaveLength(count);
    expect(rows.filter((row) => row.verdict !== "ok")).toStrictEqual([]);
  }, 60_000);
});
