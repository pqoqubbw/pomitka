import { COLOR_TOKEN, parseColor } from "./color";
import type { Rgba } from "./color";
import { DOC } from "./doc";
import { argsOfList } from "./layers";
import { leadingNumber } from "./number";

type Shade = {
  blur: number;
  color: Rgba;
  spread: number;
  x: number;
  y: number;
};

type Pulse = { frames: (readonly Shade[] | null)[]; inset: boolean };

const NAMED_COLOR = /#[\da-f]{3,8}\b|\b[a-z]{3,}\b(?!\()/iu;

const LENGTH =
  /^(?<count>[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?<unit>[a-z]*)$/iu;

const INSET = /\binset\b/iu;

const STEPS = 24;

const everlasting = ({ effect }: Animation): boolean =>
  effect?.getComputedTiming().activeDuration === Number.POSITIVE_INFINITY;

const sizeIn = (length: string, em: number): number => {
  const { count = "", unit = "" } = LENGTH.exec(length)?.groups ?? {};
  const value = count === "" ? Number.NaN : Number(count);

  if (unit === "px" || value === 0) {
    return value;
  }

  if (unit === "em") {
    return value * em;
  }

  return unit === "rem"
    ? value *
        leadingNumber(getComputedStyle(DOC.documentElement(document)).fontSize)
    : Number.NaN;
};

const shadeOf = (part: string, em: number): Shade | null => {
  const token =
    part.match(COLOR_TOKEN)?.[0] ?? NAMED_COLOR.exec(part)?.[0] ?? "";
  const parsed = parseColor(token);
  const sizes = part
    .replace(token, "")
    .trim()
    .split(/\s+/u)
    .map((length) => sizeIn(length, em));
  const [x = 0, y = 0, blur = 0, spread = 0] = sizes;

  return parsed === null ||
    parsed.outOfGamut ||
    sizes.length < 2 ||
    !sizes.every(Number.isFinite)
    ? null
    : { blur, color: parsed.rgba, spread, x, y };
};

const frameOf = (shadow: string, em: number): readonly Shade[] | null => {
  const shades =
    shadow === "none"
      ? []
      : argsOfList(shadow)
          .filter((part) => !INSET.test(part))
          .map((part) => shadeOf(part, em));

  return shades.every((shade) => shade !== null) ? shades : null;
};

const pulsesOf = (
  { fontSize }: CSSStyleDeclaration,
  animations: readonly Animation[]
): Pulse[] =>
  animations.flatMap(({ effect }): Pulse[] => {
    const keys = effect instanceof KeyframeEffect ? effect.getKeyframes() : [];
    const shadows = keys.flatMap(({ boxShadow }) =>
      typeof boxShadow === "string" ? [boxShadow] : []
    );

    if (shadows.length === 0) {
      return [];
    }

    const whole = [keys[0], keys.at(-1)].every(
      (key) => typeof key?.boxShadow === "string"
    );

    return [
      {
        frames: [
          ...shadows.map((shadow) => frameOf(shadow, leadingNumber(fontSize))),
          ...(whole ? [] : [null]),
        ],
        inset: shadows.some((shadow) => INSET.test(shadow)),
      },
    ];
  });

const pixels = (value: number): string =>
  `${Math.round(value * 1000) / 1000}px`;

const shadowOf = (shades: readonly Shade[]): string =>
  shades.length === 0
    ? "none"
    : shades
        .map(
          ({ blur, spread, x, y }) =>
            `rgb(0, 0, 0) ${[x, y, blur, spread].map(pixels).join(" ")}`
        )
        .join(", ");

const shadowsOf = (pulses: readonly Pulse[], now: string): string[] => [
  ...new Set(
    pulses.flatMap(({ frames }) =>
      frames.map((frame) => (frame === null ? now : shadowOf(frame)))
    )
  ),
];

const NO_SHADE: Shade = {
  blur: 0,
  color: { a: 0, b: 0, g: 0, r: 0 },
  spread: 0,
  x: 0,
  y: 0,
};

const between = (from: Shade, to: Shade, share: number): Shade => {
  const mix = (a: number, b: number): number => a + (b - a) * share;

  return {
    blur: mix(from.blur, to.blur),
    color: { ...from.color, a: mix(from.color.a, to.color.a) },
    spread: mix(from.spread, to.spread),
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
  };
};

type Caps = (shadow: string) => readonly number[] | null;

const strengths = (
  from: readonly Shade[],
  to: readonly Shade[],
  capsOf: Caps
): number[] => {
  const layers = Array.from(
    { length: Math.max(from.length, to.length) },
    (_, at) => [from[at] ?? NO_SHADE, to[at] ?? NO_SHADE] as const
  );
  const most = layers.map(() => 0);
  let last: { alphas: number[]; caps: readonly number[] | null } | null = null;

  for (let step = 0; step <= STEPS; step += 1) {
    const shades = layers.map(([a, b]) => between(a, b, step / STEPS));
    const now = {
      alphas: shades.map(({ color }) => color.a),
      caps: capsOf(shadowOf(shades)),
    };

    for (const at of layers.keys()) {
      const cap = Math.max(now.caps?.[at] ?? 1, last?.caps?.[at] ?? 0);
      const alpha = Math.max(now.alphas[at] ?? 0, last?.alphas[at] ?? 0);

      most[at] = Math.max(most[at] ?? 0, cap * alpha);
    }

    last = now;
  }

  return most;
};

const alike = (one: Rgba, other: Rgba): boolean =>
  one.r === other.r && one.g === other.g && one.b === other.b;

const peaksOf = (pulses: readonly Pulse[], capsOf: Caps): Rgba[][] | null => {
  const sheets: { peak: number; tones: Rgba[] }[] = [];

  for (const { frames } of pulses) {
    for (const [at, to] of frames.entries()) {
      const from = frames[Math.max(0, at - 1)];

      if (to === null || from === null || from === undefined) {
        return null;
      }

      for (const [layer, peak] of strengths(from, to, capsOf).entries()) {
        const sheet = sheets[layer] ?? { peak: 0, tones: [] };

        sheet.peak = Math.max(sheet.peak, peak);

        for (const tone of [from[layer]?.color, to[layer]?.color]) {
          if (
            tone !== undefined &&
            tone.a > 0 &&
            !sheet.tones.some((one) => alike(one, tone))
          ) {
            sheet.tones.push(tone);
          }
        }

        sheets[layer] = sheet;
      }
    }
  }

  return sheets
    .filter(({ peak }) => peak > 0)
    .map(({ peak, tones }) =>
      tones.flatMap((tone) => [
        { ...tone, a: 0 },
        { ...tone, a: peak },
      ])
    );
};

export type { Pulse };
export { everlasting, frameOf, peaksOf, pulsesOf, shadowsOf };
