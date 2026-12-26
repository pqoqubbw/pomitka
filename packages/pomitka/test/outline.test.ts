import { describe, expect, it } from "vitest";

import { joinedParts, outlineOf } from "../src/ui/chips/outline";

const line = (x: number, y: number, w: number, h = 18) => ({ h, w, x, y });

const corners = (parts: Parameters<typeof outlineOf>[0], off = 5): string[] =>
  outlineOf(parts, off).map(({ x, y }) => `${x},${y}`);

describe("the outline of a wrapped element", () => {
  it("keeps lines apart until their rings would cross", () => {
    const end = line(300, 0, 100);
    const start = line(0, 28, 120);
    const under = line(0, 28, 320);

    expect(joinedParts([end, start], 5.5)).toStrictEqual([[end], [start]]);
    expect(joinedParts([end, under], 5.5)).toStrictEqual([[end, under]]);

    expect(joinedParts([end, { ...under, y: 60 }], 5.5)).toStrictEqual([
      [end],
      [{ ...under, y: 60 }],
    ]);
  });

  it("walks around both lines at an even distance", () => {
    expect(corners([line(100, 0, 300), line(0, 28, 200)])).toStrictEqual([
      "405,-5",
      "405,23",
      "205,23",
      "205,51",
      "-5,51",
      "-5,23",
      "95,23",
      "95,-5",
    ]);
  });

  it("levels edges that differ by a hair and fills a notch too shallow to round", () => {
    expect(corners([line(0, 0, 300), line(0, 28, 298)])).toStrictEqual([
      "305,-5",
      "305,51",
      "-5,51",
      "-5,-5",
    ]);

    expect(
      corners([line(0, 0, 300), line(0, 10, 200, 8), line(0, 18, 280)])
    ).toStrictEqual(["305,-5", "305,23", "285,23", "285,41", "-5,41", "-5,-5"]);
  });
});
