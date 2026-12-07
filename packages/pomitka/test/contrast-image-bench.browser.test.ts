import { describe, expect, it } from "vitest";

import { noteImages, readImages } from "../src/core/pixels";
import type { RuleContext } from "../src/types";

const SIDE = 2000;

const sleep = async (ms: number): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

describe("background image decoding", () => {
  it("reads a 4 MP image in short slices", async () => {
    const canvas = new OffscreenCanvas(SIDE, SIDE);
    const paint = canvas.getContext("2d");

    if (paint !== null) {
      const fill = paint.createLinearGradient(0, 0, SIDE, SIDE);

      fill.addColorStop(0, "#123");
      fill.addColorStop(1, "#fed");
      paint.fillStyle = fill;
      paint.fillRect(0, 0, SIDE, SIDE);
    }

    const url = URL.createObjectURL(
      await canvas.convertToBlob({ type: "image/png" })
    );
    let longest = 0;
    let last = performance.now();
    let running = true;

    const tick = (): void => {
      const now = performance.now();

      longest = Math.max(longest, now - last);
      last = now;

      if (running) {
        setTimeout(tick, 0);
      }
    };

    setTimeout(tick, 0);
    await sleep(20);
    noteImages(`url("${url}")`);
    await readImages({} as RuleContext).next().value;
    await sleep(50);
    running = false;

    expect(longest).toBeLessThan(30);
  });
});
