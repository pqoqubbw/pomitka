import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { contrastRatio, parseColor } from "../src/core/color";
import type { Rgba } from "../src/core/color";
import { contrast } from "../src/rules/contrast";
import { audit } from "./helpers";
import { writeReport } from "./report";

type Row = {
  id: number;
  css: string;
  pixelRatio: number;
  ours: { tier: string; ratio: number | null; fg: string; bg: string } | null;
  fgDelta: number | null;
  bgDelta: number | null;
  verdict: string;
};

const CASES = 240;
const COLUMNS = 8;
const WIDTH = 140;
const HEIGHT = 44;
const NEED = 7;
const TOLERANCE = 3;
const EPSILON = 1e-6;
const SEED = 20_261_120;

const MODULUS = 2_147_483_647;

const random = (seed: number): (() => number) => {
  let state = seed % MODULUS;

  return () => {
    state = (state * 16_807) % MODULUS;

    return (state - 1) / (MODULUS - 1);
  };
};

const colorCss = (draw: () => number, alpha: boolean): string => {
  const r = Math.floor(draw() * 256);
  const g = Math.floor(draw() * 256);
  const b = Math.floor(draw() * 256);
  const a = alpha ? Math.round((0.3 + draw() * 0.7) * 100) / 100 : 1;
  const style = Math.floor(draw() * 4);

  if (style === 0) {
    return `rgb(${r} ${g} ${b} / ${a})`;
  }

  if (style === 1) {
    const hex = [r, g, b, Math.round(a * 255)]
      .map((part) => part.toString(16).padStart(2, "0"))
      .join("");

    return `#${hex}`;
  }

  if (style === 2) {
    return `color-mix(in srgb, rgb(${r} ${g} ${b}) ${Math.round(a * 100)}%, transparent)`;
  }

  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

const caseHtml = (id: number, draw: () => number): string => {
  const depth = 1 + Math.floor(draw() * 4);
  let open = "";
  let close = "";

  for (let level = 0; level < depth; level += 1) {
    const bg =
      draw() < 0.75 ? `background:${colorCss(draw, draw() < 0.6)};` : "";
    const opacity =
      draw() < 0.3
        ? `opacity:${Math.round((0.4 + draw() * 0.6) * 100) / 100};`
        : "";

    open += `<div style="height:100%;${bg}${opacity}">`;
    close += "</div>";
  }

  const fg = colorCss(draw, draw() < 0.4);

  return `<div class="case" data-id="${id}" style="position:absolute;left:${(id % COLUMNS) * WIDTH}px;top:${Math.floor(id / COLUMNS) * HEIGHT}px;width:${WIDTH}px;height:${HEIGHT}px;">${open}<p data-id="${id}" style="position:relative;margin:0;height:100%;padding:12px 0 0 44px;box-sizing:border-box;font:16px/20px sans-serif;color:${fg}">Ag text<i style="position:absolute;left:6px;top:12px;width:16px;height:16px;background:currentColor"></i></p>${close}</div>`;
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

const at = (data: ImageData, x: number, y: number, scale: number): Rgba => {
  const index =
    (Math.round(y * scale) * data.width + Math.round(x * scale)) * 4;

  return {
    a: 1,
    b: (data.data[index + 2] ?? 0) / 255,
    g: (data.data[index + 1] ?? 0) / 255,
    r: (data.data[index] ?? 0) / 255,
  };
};

const delta = (css: string, pixel: Rgba): number | null => {
  const parsed = parseColor(css);

  if (!parsed) {
    return null;
  }

  return (
    Math.max(
      Math.abs(parsed.rgba.r - pixel.r),
      Math.abs(parsed.rgba.g - pixel.g),
      Math.abs(parsed.rgba.b - pixel.b)
    ) * 255
  );
};

const verdictOf = (
  tier: string | null,
  pixelRatio: number,
  deltas: readonly (number | null)[]
): string => {
  if (tier === "certain" && pixelRatio >= NEED + 0.05) {
    return "false-positive";
  }

  if (tier === null && pixelRatio < NEED - 0.15) {
    return "missed";
  }

  return deltas.some((value) => (value ?? 0) > TOLERANCE + EPSILON)
    ? "colour-mismatch"
    : "ok";
};

describe("contrast against painted pixels", () => {
  it("measures what the browser paints", async () => {
    await page.viewport(
      COLUMNS * WIDTH + 40,
      Math.ceil(CASES / COLUMNS) * HEIGHT + 40
    );

    const draw = random(SEED);
    const host = document.createElement("div");

    host.style.cssText = `position:relative;width:${COLUMNS * WIDTH}px;height:${Math.ceil(CASES / COLUMNS) * HEIGHT}px;background:#fff;`;

    host.innerHTML = Array.from({ length: CASES }, (_, id) =>
      caseHtml(id, draw)
    ).join("");

    document.body.style.margin = "0";
    document.body.replaceChildren(host);

    const engine = await audit("aaa", [contrast]);
    const found = new Map(
      [...engine.issues.values()]
        .filter((issue) => issue.rule === "contrast")
        .map((issue) => [issue.el, issue])
    );
    const image = await pixelsOf(host);
    const scale = image.width / host.getBoundingClientRect().width;
    const origin = host.getBoundingClientRect();
    const rows: Row[] = [];

    for (const p of host.querySelectorAll<HTMLElement>("p")) {
      const id = Number(p.dataset.id);
      const box = p.getBoundingClientRect();
      const x = box.left - origin.left;
      const y = box.top - origin.top;
      const bgPixel = at(image, x + 30, y + 22, scale);
      const fgPixel = at(image, x + 14, y + 20, scale);
      const pixelRatio = contrastRatio(fgPixel, bgPixel);
      const issue = found.get(p);
      const data = issue?.data ?? {};
      const ours = issue
        ? {
            bg: String(data.bg ?? ""),
            fg: String(data.fg ?? ""),
            ratio: typeof data.ratio === "number" ? data.ratio : null,
            tier: issue.tier,
          }
        : null;
      const fgDelta = ours && ours.fg !== "" ? delta(ours.fg, fgPixel) : null;
      const bgDelta = ours && ours.bg !== "" ? delta(ours.bg, bgPixel) : null;
      const verdict = verdictOf(ours?.tier ?? null, pixelRatio, [
        fgDelta,
        bgDelta,
      ]);

      rows.push({
        bgDelta,
        css: p.closest(".case")?.innerHTML.slice(0, 600) ?? "",
        fgDelta,
        id,
        ours,
        pixelRatio: Math.round(pixelRatio * 100) / 100,
        verdict,
      });
    }

    await writeReport("contrast-oracle", rows);

    expect(rows).toHaveLength(CASES);
    expect(rows.filter((row) => row.verdict !== "ok")).toStrictEqual([]);
  }, 120_000);
});
