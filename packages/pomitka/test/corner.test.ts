import { describe, expect, it } from "vitest";

import { CORNERS, isCorner, nearest, neighbour } from "../src/ui/shell/corner";

describe("corner", () => {
  it("picks the quadrant of a point", () => {
    expect([
      nearest(672, 402, 720, 450),
      nearest(150, 120, 720, 450),
      nearest(390, 165, 720, 450),
      nearest(10, 440, 720, 450),
    ]).toStrictEqual(["bottom-right", "top-left", "top-right", "bottom-left"]);
  });

  it("moves to the neighbouring corner with arrow keys", () => {
    expect([
      neighbour("bottom-right", "ArrowLeft"),
      neighbour("bottom-right", "ArrowUp"),
      neighbour("top-left", "ArrowLeft"),
      neighbour("top-left", "Enter"),
    ]).toStrictEqual(["bottom-left", "top-right", "top-left", "top-left"]);
  });

  it("accepts only the four corners", () => {
    expect([
      CORNERS.length,
      isCorner("top-right"),
      isCorner("middle"),
      isCorner(null),
    ]).toStrictEqual([4, true, false, false]);
  });
});
