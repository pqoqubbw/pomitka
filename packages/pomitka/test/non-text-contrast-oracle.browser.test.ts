import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { contrastRatio, parseColor } from "../src/core/color";
import type { Rgba } from "../src/core/color";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Issue } from "../src/types";
import { audit } from "./helpers";
import { writeReport } from "./report";

type Row = {
  id: number;
  kind: string;
  css: string;
  pixelRatio: number;
  ours: { tier: string; ratio: number | null; fg: string; bg: string } | null;
  fgDelta: number | null;
  bgDelta: number | null;
  verdict: string;
};

type Probe = { fg: [number, number]; bg: [number, number] };

const CASES = 240;
const COLUMNS = 8;
const WIDTH = 120;
const HEIGHT = 56;
const NEED = 3;
const TOLERANCE = 3;
const MISS_MARGIN = 0.15;
const SEED = 20_261_121;
const MODULUS = 2_147_483_647;

const PROBES: Record<string, Probe> = {
  box: { bg: [6, 28], fg: [24, 28] },
  fill: { bg: [6, 28], fg: [32, 28] },
  icon: { bg: [26, 28], fg: [44, 28] },
};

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

  return draw() < 0.5
    ? `rgb(${r} ${g} ${b} / ${a})`
    : `rgba(${r}, ${g}, ${b}, ${a})`;
};

const nearColor = (base: number, draw: () => number): string => {
  const spread = Math.floor(draw() * 120) - 60;
  const channel = (value: number): number =>
    Math.max(0, Math.min(255, value + spread + Math.floor(draw() * 20) - 10));

  return `rgb(${channel(base)} ${channel(base)} ${channel(base)})`;
};

const layers = (draw: () => number): { open: string; close: string } => {
  const depth = 1 + Math.floor(draw() * 3);
  let open = "";
  let close = "";

  for (let level = 0; level < depth; level += 1) {
    const bg =
      draw() < 0.75 ? `background:${colorCss(draw, draw() < 0.5)};` : "";
    const opacity =
      draw() < 0.2
        ? `opacity:${Math.round((0.5 + draw() * 0.5) * 100) / 100};`
        : "";

    open += `<div style="height:100%;${bg}${opacity}">`;
    close += "</div>";
  }

  return { close, open };
};

const iconHtml = (id: number, draw: () => number): string => {
  const base = Math.floor(draw() * 256);
  const back =
    draw() < 0.6 ? `background:${colorCss(draw, draw() < 0.3)};` : "";
  const color = draw() < 0.7 ? nearColor(base, draw) : colorCss(draw, true);

  return `<button type="button" data-id="${id}" data-kind="icon" aria-label="Icon ${id}" style="position:absolute;left:20px;top:12px;display:block;width:48px;height:32px;padding:0;border:0;margin:0;${back}color:${color}"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="position:absolute;left:16px;top:8px;display:block"><rect width="16" height="16"/></svg></button>`;
};

const boxHtml = (id: number, draw: () => number): string => {
  const base = Math.floor(draw() * 256);
  const border = draw() < 0.7 ? nearColor(base, draw) : colorCss(draw, true);
  const fill = draw() < 0.5 ? "transparent" : colorCss(draw, draw() < 0.3);

  return `<button type="button" role="checkbox" aria-checked="false" data-id="${id}" data-kind="box" aria-label="Box ${id}" style="position:absolute;left:20px;top:16px;display:block;width:24px;height:24px;padding:0;margin:0;box-sizing:border-box;border:8px solid ${border};background:${fill}"></button>`;
};

const caseHtml = (id: number, draw: () => number): string => {
  const { open, close } = layers(draw);
  const control = draw() < 0.5 ? iconHtml(id, draw) : boxHtml(id, draw);

  return `<div class="case" style="position:absolute;left:${(id % COLUMNS) * WIDTH}px;top:${Math.floor(id / COLUMNS) * HEIGHT}px;width:${WIDTH}px;height:${HEIGHT}px;">${open}<div style="position:relative;height:100%">${control}</div>${close}</div>`;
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
  if (tier === "certain" && pixelRatio >= NEED) {
    return "false-positive";
  }

  if (tier === null && pixelRatio < NEED - MISS_MARGIN) {
    return "missed";
  }

  return deltas.some((value) => Math.round(value ?? 0) > TOLERANCE)
    ? "colour-mismatch"
    : "ok";
};

const oursOf = (issue: Issue | undefined): Row["ours"] => {
  if (!issue) {
    return null;
  }

  const data = issue.data ?? {};

  return {
    bg: String(data.bg ?? ""),
    fg: String(data.fg ?? ""),
    ratio: typeof data.ratio === "number" ? data.ratio : null,
    tier: issue.tier,
  };
};

const rowOf = (
  control: HTMLElement,
  issue: Issue | undefined,
  image: ImageData,
  origin: DOMRect
): Row => {
  const scale = image.width / origin.width;
  const kind = control.dataset.kind ?? "icon";
  const box = control.parentElement?.getBoundingClientRect() ?? origin;

  const pixel = (name: string, side: "fg" | "bg"): Rgba => {
    const probe = PROBES[name] ?? { bg: [0, 0], fg: [0, 0] };

    return at(
      image,
      box.left - origin.left + probe[side][0],
      box.top - origin.top + probe[side][1],
      scale
    );
  };

  const part = kind === "box" && issue?.data?.part === "fill" ? "fill" : kind;
  const fgPixel = pixel(part, "fg");
  const bgPixel = pixel(part, "bg");
  const pixelRatio =
    kind === "box"
      ? Math.max(
          contrastRatio(pixel("box", "fg"), bgPixel),
          contrastRatio(pixel("fill", "fg"), bgPixel)
        )
      : contrastRatio(fgPixel, bgPixel);
  const ours = oursOf(issue);
  const fgDelta = ours && ours.fg !== "" ? delta(ours.fg, fgPixel) : null;
  const bgDelta = ours && ours.bg !== "" ? delta(ours.bg, bgPixel) : null;

  return {
    bgDelta,
    css: control.closest(".case")?.innerHTML.slice(0, 700) ?? "",
    fgDelta,
    id: Number(control.dataset.id),
    kind,
    ours,
    pixelRatio: Math.round(pixelRatio * 100) / 100,
    verdict: verdictOf(ours?.tier ?? null, pixelRatio, [fgDelta, bgDelta]),
  };
};

describe("non-text contrast against painted pixels", () => {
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

    const engine = await audit("aa", [nonTextContrast]);
    const found = new Map(
      [...engine.issues.values()].map((issue) => [issue.el, issue])
    );
    const image = await pixelsOf(host);
    const origin = host.getBoundingClientRect();
    const rows: Row[] = [];

    for (const control of host.querySelectorAll<HTMLElement>("[data-id]")) {
      rows.push(rowOf(control, found.get(control), image, origin));
    }

    engine.stop();
    await writeReport("non-text-contrast-oracle", rows);

    const wrong = rows.filter((row) => row.verdict !== "ok");

    expect(rows).toHaveLength(CASES);
    expect(wrong).toStrictEqual([]);
  }, 120_000);
});
