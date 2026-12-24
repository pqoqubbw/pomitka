import { afterEach, describe, expect, it } from "vitest";

import { luminance, mixOklab, parseColor } from "../src/core/color";
import type { Rgba } from "../src/core/color";
import { gradientHull, keptHull, stopTones } from "../src/core/hull";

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

const shaded = (color: Rgba): Rgba => ({
  a: 1,
  b: color.b * 0.4,
  g: color.g * 0.4,
  r: color.r * 0.4,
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

  it("bounds a scrim over an oklab blend whose sampled tones outgrow the color budget", () => {
    const blue = rgb(10, 20, 200);
    const orange = rgb(250, 180, 20);
    const hull = hullUnder(
      "linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.6)), linear-gradient(to right in oklab, rgb(10, 20, 200), rgb(250, 180, 20))"
    );
    const plain = along(blue, orange, mixOklab);

    expect([
      darkest(hull) <= darkest(plain.map(shaded)),
      Math.max(...hull.map(luminance)) >= Math.max(...plain.map(luminance)),
    ]).toStrictEqual([true, true]);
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

  it("spans the channels an oklab blend reaches from a stop outside srgb", () => {
    const wide = parseColor("color(display-p3 0.58 0 0.89)");
    const tones = stopTones(
      "linear-gradient(color(display-p3 0.58 0 0.89), rgb(185, 5, 12))"
    );
    const curve = [wide?.rgba, wide?.mapped, wide?.wide].flatMap((from) =>
      from === undefined ? [] : along(from, rgb(185, 5, 12), mixOklab)
    );

    expect(
      Math.max(...(tones ?? []).map((tone) => tone.g))
    ).toBeGreaterThanOrEqual(Math.max(...curve.map((color) => color.g)));
  });

  it("refuses an oklab blend from a stop outside srgb to a stop of another opacity", () => {
    expect(
      stopTones(
        "linear-gradient(color(display-p3 0.58 0 0.89 / 0.5), rgb(185, 5, 12))"
      )
    ).toBeNull();
  });

  it("keeps the tones of equal gradients over other colors apart", () => {
    const kept = new Map<string, Rgba[] | null>();
    const mesh = Array.from(
      { length: 9 },
      (_, at) =>
        `radial-gradient(circle at ${at * 11}% 50%, rgb(${at * 20} 40 200 / 0.1), transparent)`
    ).join(", ");
    const [light = 0, dark = 1] = ["rgb(255, 255, 255)", "rgb(17, 17, 17)"].map(
      (color) => {
        const el = document.createElement("div");

        el.style.cssText = `position:absolute;left:0;top:0;width:400px;height:24px;background:${mesh} ${color}`;
        document.body.append(el);

        const box = el.getBoundingClientRect();
        const hull = keptHull(getComputedStyle(el), { box, text: box }, kept);

        return darkest(hull ?? []);
      }
    );

    expect(light).toBeGreaterThan(dark + 0.1);
  });
});
