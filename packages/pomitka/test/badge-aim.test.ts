import { describe, expect, it } from "vitest";

import { ZERO, aimOf, project, snapMs, velocityOf } from "../src/ui/badge/aim";
import { BASE, DRAG_SAMPLE_MS } from "../src/ui/metrics";

const WIDTH = 720;
const HEIGHT = 450;

describe("badge aim", () => {
  it("lights the quadrant of the badge centre when the pointer is still", () => {
    expect(aimOf({ x: 664, y: 390 }, ZERO, WIDTH, HEIGHT)).toBe("bottom-right");

    expect(aimOf({ x: 166, y: 136 }, ZERO, WIDTH, HEIGHT)).toBe("top-left");
    expect(aimOf({ x: 406, y: 181 }, ZERO, WIDTH, HEIGHT)).toBe("top-right");
  });

  it("throws the badge to the far side on a fling", () => {
    expect(project(1000)).toBeCloseTo(999);

    expect(aimOf({ x: 500, y: 400 }, { x: -600, y: 0 }, WIDTH, HEIGHT)).toBe(
      "bottom-left"
    );
  });

  it("forgets samples older than the window, so a pause drops the fling", () => {
    const samples = [
      { t: 0, x: 600, y: 300 },
      { t: 20, x: 500, y: 300 },
    ];

    expect(velocityOf(samples, 20).x).toBeCloseTo(-5000);
    expect(velocityOf(samples, 20 + DRAG_SAMPLE_MS + 1)).toBe(ZERO);

    expect(
      velocityOf(
        [
          { t: 5, x: 1, y: 1 },
          { t: 5, x: 9, y: 9 },
        ],
        5
      )
    ).toBe(ZERO);
  });

  it("matches the snap to the release speed within the motion cap", () => {
    const from = { x: 300, y: 0 };

    expect(snapMs(from, ZERO)).toBe(240);
    expect(snapMs(from, { x: 300, y: 0 })).toBe(240);
    expect(snapMs(from, { x: -100_000, y: 0 })).toBe(BASE);

    expect(snapMs(from, { x: -7000, y: 0 })).toBeCloseTo(
      ((1 / 0.22) * 300) / 7,
      5
    );
  });
});
