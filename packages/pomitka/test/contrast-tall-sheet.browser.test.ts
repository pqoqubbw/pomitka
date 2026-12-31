import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "vitest/browser";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const drawn = (svg: string): string =>
  `data:image/svg+xml,${encodeURIComponent(svg)}`;

const PLATE = drawn(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 400" preserveAspectRatio="none"><rect width="60" height="400" fill="#16324f"/><rect x="60" width="60" height="400" fill="#f2d492"/></svg>'
);

const GLOW = drawn(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120"><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter><rect width="360" height="120" fill="#16324f"/><rect x="120" y="-60" width="400" height="300" fill="#f2d492" filter="url(#f)"/></svg>'
);

const DRAWS_TURNED = server.browser === "chromium";

const TALLEST = 16_384;

const ROWS = 24;

const COLUMN = `<div style="position:relative;width:120px;height:4000px"><img alt="" src="${PLATE}" style="position:absolute;inset:0;width:100%;height:100%"><p style="position:absolute;left:10px;top:0;margin:0;font:16px/25px monospace;color:#fff">${Array.from({ length: 160 }, () => "Go").join("<br>")}</p></div>`;

const SCENE = `<div style="position:relative;width:360px;height:120px;overflow:hidden;background:#08090a"><img alt="" src="${GLOW}" style="position:absolute;left:0;top:0;width:100%;height:100%;rotate:10deg;scale:1.6"><p class="pale" style="position:absolute;left:260px;top:10px;margin:0;font:16px/24px monospace;color:#fff">Go</p><p class="dark" style="position:absolute;left:260px;top:48px;margin:0;font:16px/24px monospace;color:#111">Go</p></div>`;

describe("text over a turned drawing with a filter", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it.runIf(DRAWS_TURNED)(
    "gets the same answer below many tall texts",
    async () => {
      document.body.innerHTML = `${COLUMN}${SCENE}`.repeat(ROWS);
      const heights: number[] = [];

      vi.stubGlobal(
        "OffscreenCanvas",
        new Proxy(OffscreenCanvas, {
          construct: (made, [width, height]: [number, number]) => {
            heights.push(height);

            return new made(width, height);
          },
        })
      );

      engine = await audit("aa", [contrast]);

      expect(
        [...engine.issues.values()].map(
          ({ el, tier }) => `${el.className}:${tier}`
        )
      ).toStrictEqual(Array.from({ length: ROWS }, () => "pale:certain"));

      expect(heights.filter((height) => height > TALLEST)).toStrictEqual([]);
    }
  );
});
