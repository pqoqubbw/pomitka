import { afterEach, describe, expect, it } from "vitest";

import { luminance, mixOklab } from "../src/core/color";
import type { Rgba } from "../src/core/color";
import { gradientHull, stopTones } from "../src/core/hull";

const STEPS = 2000;

const rgb = (r: number, g: number, b: number): Rgba => ({
  a: 1,
  b: b / 255,
  g: g / 255,
  r: r / 255,
});

const along = (
  from: Rgba,
  to: Rgba,
  blend: (from: Rgba, to: Rgba, t: number) => Rgba
): Rgba[] =>
  Array.from({ length: STEPS + 1 }, (_, step) => blend(from, to, step / STEPS));

const straight = (from: Rgba, to: Rgba, t: number): Rgba => ({
  a: 1,
  b: from.b + (to.b - from.b) * t,
  g: from.g + (to.g - from.g) * t,
  r: from.r + (to.r - from.r) * t,
});

const darkest = (colors: readonly Rgba[]): number =>
  Math.min(...colors.map(luminance));

const hullUnder = (background: string): Rgba[] => {
  const el = document.createElement("div");

  el.style.cssText = `width:400px;height:24px;background:${background}`;
  document.body.append(el);

  const box = el.getBoundingClientRect();

  const hull = gradientHull(
    getComputedStyle(el),
    box,
    new DOMRect(box.left + 4, box.top, box.width - 8, box.height)
  );

  return (hull ?? []).filter((color) => color.a > 0);
};

describe(gradientHull, () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("reaches the darkest blend between two of its samples", () => {
    const pink = rgb(249, 62, 185);
    const green = rgb(9, 251, 136);
    const hull = hullUnder(
      "linear-gradient(to right, rgb(249, 62, 185), rgb(9, 251, 136)) 0 0 / 100% 100%"
    );

    expect(darkest(hull)).toBeLessThanOrEqual(
      darkest(along(pink, green, straight))
    );
  });

  it("reaches the straight line Firefox paints across a short oklab segment", () => {
    const magenta = rgb(255, 0, 255);
    const green = rgb(0, 255, 0);
    const hull = hullUnder(
      "linear-gradient(to right in oklab, rgb(255, 0, 255) 40%, rgb(0, 255, 0) 41%)"
    );

    expect(darkest(hull)).toBeLessThanOrEqual(
      Math.min(
        darkest(along(magenta, green, straight)),
        darkest(along(magenta, green, mixOklab))
      )
    );
  });
});

describe(stopTones, () => {
  it("spans the channels an oklab blend reaches between its stops", () => {
    const tones = stopTones(
      "linear-gradient(in oklab, rgb(255, 0, 0), rgb(0, 0, 255))"
    );
    const curve = along(rgb(255, 0, 0), rgb(0, 0, 255), mixOklab);

    expect(
      Math.max(...(tones ?? []).map((tone) => tone.g))
    ).toBeGreaterThanOrEqual(Math.max(...curve.map((color) => color.g)));
  });
});
