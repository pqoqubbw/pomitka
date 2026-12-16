import { describe, expect, it } from "vitest";

import {
  WHITE,
  contrastRatio,
  deltaE2000,
  holdsAll,
  parseColor,
  toHex,
} from "../src/core/color";
import { spaceOf, suggestColor } from "../src/core/suggest";

const ratioOf = (fg: string, bg: string): number => {
  const a = parseColor(fg);
  const b = parseColor(bg);

  if (!a || !b) {
    throw new Error(`could not parse ${fg} or ${bg}`);
  }

  return contrastRatio(a.rgba, b.rgba);
};

const rgbaOf = (value: string) => parseColor(value)?.rgba ?? WHITE;

describe("contrast ratio", () => {
  it("matches the wcag reference values", () => {
    expect(ratioOf("rgb(0 0 0)", "rgb(255 255 255)")).toBeCloseTo(21, 5);

    expect(ratioOf("rgb(119 119 119)", "rgb(255 255 255)")).toBeCloseTo(
      4.48,
      2
    );

    expect(ratioOf("rgb(118 118 118)", "rgb(255 255 255)")).toBeCloseTo(
      4.54,
      2
    );
  });

  it("reads modern colour syntaxes the browser serialises", () => {
    expect(toHex(parseColor("oklch(0.6279 0.2577 29.23)")?.rgba ?? WHITE)).toBe(
      "#ff0000"
    );

    expect(toHex(parseColor("lab(54.29 80.81 69.89)")?.rgba ?? WHITE)).toBe(
      "#ff0000"
    );

    expect(toHex(parseColor("color(srgb 0 0.5 1)")?.rgba ?? WHITE)).toBe(
      "#0080ff"
    );
  });

  it("reads display-p3-linear as p3 primaries without a transfer curve", () => {
    expect(
      [
        "color(display-p3-linear 0.2 0.2 0.2)",
        "color(display-p3-linear 0.1 0.4 0.2)",
        "color(display-p3-linear 0.5 0.25 0.75)",
      ].map((color) => toHex(parseColor(color)?.rgba ?? WHITE))
    ).toStrictEqual(["#7c7c7c", "#33ac78", "#c586e6"]);

    expect(parseColor("color(display-p3-linear 1 0 0)")?.outOfGamut).toBe(true);

    expect(parseColor("color(display-p3-gamma 0.2 0.2 0.2)")).toBeNull();
  });

  it("reads hsl() and hwb() the browser keeps when a channel is none", () => {
    expect(toHex(parseColor("hsl(120 50% 50%)")?.rgba ?? WHITE)).toBe(
      "#40bf40"
    );

    expect(toHex(parseColor("hwb(120 10% 20%)")?.rgba ?? WHITE)).toBe(
      "#1acc1a"
    );

    expect(parseColor("hsl(none 0% 100% / 0.4)")?.rgba).toStrictEqual({
      a: 0.4,
      b: 1,
      g: 1,
      r: 1,
    });

    expect(toHex(parseColor("hwb(none 30% 70%)")?.rgba ?? WHITE)).toBe(
      "#4d4d4d"
    );

    expect(toHex(parseColor("hsl(-0.5turn 100% 50%)")?.rgba ?? WHITE)).toBe(
      "#00ffff"
    );
  });

  it("clamps lightness, chroma and legacy rgb channels as css does", () => {
    const pairs = [
      ["lab(120 10 10)", "lab(100 10 10)"],
      ["lab(-5 10 10)", "lab(0 10 10)"],
      ["lch(50 -20 30)", "lch(50 0 30)"],
      ["oklab(1.5 0 0)", "oklab(1 0 0)"],
      ["oklch(0.6 -0.1 30)", "oklch(0.6 0 30)"],
      ["rgb(300 -20 128)", "rgb(255 0 128)"],
    ] as const;

    expect(
      pairs.map(([raw, clamped]) => [
        parseColor(raw)?.rgba,
        parseColor(clamped)?.rgba,
      ])
    ).toStrictEqual(
      pairs.map(([, clamped]) => [
        parseColor(clamped)?.rgba,
        parseColor(clamped)?.rgba,
      ])
    );
  });

  it("rejects a color with a missing channel", () => {
    expect(parseColor("lab(50 20)")).toBeNull();
  });

  it("flags wide gamut, keeps alpha and rejects unknown input", () => {
    expect(parseColor("color(display-p3 1 0 0)")?.outOfGamut).toBe(true);
    expect(parseColor("rgba(10, 20, 30, 0.5)")?.rgba.a).toBe(0.5);
    expect(parseColor("not-a-colour")).toBeNull();
  });
});

describe("colour difference", () => {
  it("matches known ciede2000 values", () => {
    expect(
      deltaE2000(rgbaOf("rgb(255 255 255)"), rgbaOf("rgb(0 0 0)"))
    ).toBeCloseTo(100, 1);

    expect(
      deltaE2000(rgbaOf("rgb(255 0 0)"), rgbaOf("rgb(0 0 255)"))
    ).toBeCloseTo(52.88, 1);

    expect(deltaE2000(rgbaOf("rgb(51 51 51)"), rgbaOf("rgb(51 51 51)"))).toBe(
      0
    );
  });
});

describe("suggested color", () => {
  it("reaches the asked ratio with a margin", () => {
    for (const need of [3, 4.5, 7]) {
      const suggestion = suggestColor(
        "rgb(150 150 150)",
        "rgb(255 255 255)",
        need
      );

      expect(suggestion).not.toBeNull();

      expect(
        ratioOf(suggestion?.css ?? "", "rgb(255 255 255)")
      ).toBeGreaterThanOrEqual(need);
    }
  });

  it("gives up when no lightness reaches the ratio", () => {
    expect(suggestColor("rgb(120 120 120)", "rgb(128 128 128)", 7)).toBeNull();
  });

  it("writes the color in the format the page uses", () => {
    const cases = [
      ["rgb(167 171 177)", "hex"],
      ["oklch(0.72 0.01 258)", "oklch"],
      ["color(display-p3 0.66 0.67 0.69)", "p3"],
      ["lab(70 0 -4)", "lab"],
      ["lch(70 4 270)", "lch"],
      ["oklab(0.72 -0.002 -0.01)", "oklab"],
    ] as const;

    expect(
      cases.map(([authored, space]) => {
        const suggestion = suggestColor(
          authored,
          "rgb(255 255 255)",
          4.5,
          spaceOf(authored)
        );
        const css = suggestion?.css ?? "";
        const comparable = css.startsWith("#")
          ? `rgb(${[1, 3, 5].map((at) => Number.parseInt(css.slice(at, at + 2), 16)).join(" ")})`
          : css;

        return [
          space,
          spaceOf(authored),
          /^#[\da-f]{6}$/u.test(css) ||
            css.startsWith(space === "p3" ? "color(display-p3 " : `${space}(`),
          ratioOf(comparable, "rgb(255 255 255)") >= 4.5,
        ];
      })
    ).toStrictEqual(cases.map(([, space]) => [space, space, true, true]));
  });

  it("bounds a decoded image's million colors without overflowing the stack", () => {
    const backs = Array.from({ length: 1_000_000 }, (_, index) => ({
      a: 1,
      b: 1 - (index % 64) / 1000,
      g: 1,
      r: 1,
    }));

    expect([
      holdsAll([{ a: 1, b: 0, g: 0, r: 0 }], backs, 4.5),
      holdsAll(backs, [{ a: 1, b: 1, g: 1, r: 1 }], 4.5),
    ]).toStrictEqual([true, false]);
  });
});
