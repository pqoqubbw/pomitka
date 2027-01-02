import { hasPrefix } from "./affix";
import { playingOn } from "./animated";
import { parseColor } from "./color";
import type { Rgba } from "./color";
import { flatSheet, sheetsFor } from "./css-rules";
import type { FlatSheet } from "./css-rules";
import { DOC } from "./doc";
import { argsOfList, wordsOf } from "./layers";
import { indexed, times } from "./native";
import { leadingNumber } from "./number";
import { WIN } from "./win";

type Drop = { blur: number; spread: number; x: number; y: number };

type Shade = Drop & {
  alpha: number;
  legacy: boolean;
  tones: readonly Rgba[];
};

type Rim = { color: Rgba; reach: number };

type Pulse = { frames: (readonly Shade[] | null)[]; rims: readonly Rim[] };

type Keys = Readonly<Record<string, unknown>>;

const TERM =
  /(?<op>[+-]?)\s*(?<count>[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?<unit>[a-z]*)/giu;

const LENGTH = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?[a-z]*$/iu;

const SUM = /^(?:-webkit-)?calc\((?<sum>[^()*/]*)\)$/iu;

const MATHS = /^(?:-webkit-)?(?:calc|clamp|max|min)\(/iu;

const LEGACY = /^(?:#|rgba?\(|hsla?\(|[a-z]+$)/iu;

const STEPS = 24;

const TIMING: ReadonlySet<string> = new Set([
  "composite",
  "computedOffset",
  "easing",
  "offset",
]);

const UNFADING: ReadonlySet<string> = new Set(["<angle>", "<color>"]);

const EXTREMES: readonly Rgba[] = [
  { a: 1, b: 0, g: 0, r: 0 },
  { a: 1, b: 1, g: 1, r: 1 },
];

const UNREAD = "rgb(0, 0, 0) 0px 0px 0px 40px";

const NO_SHADE: Shade = {
  alpha: 0,
  blur: 0,
  legacy: true,
  spread: 0,
  tones: [],
  x: 0,
  y: 0,
};

const everlasting = ({ effect }: Animation): boolean =>
  effect?.getComputedTiming().activeDuration === Number.POSITIVE_INFINITY;

const UNITS: Readonly<Record<string, (em: number) => number>> = {
  em: (em) => em,
  px: () => 1,
  rem: () =>
    leadingNumber(getComputedStyle(DOC.documentElement(document)).fontSize),
  vh: () => WIN.innerHeight / 100,
  vw: () => WIN.innerWidth / 100,
};

const unitIn = (unit: string, em: number): number =>
  UNITS[unit.toLowerCase()]?.(em) ?? Number.NaN;

const sizeIn = (word: string, em: number): number => {
  const sum = LENGTH.test(word) ? word : SUM.exec(word)?.groups?.sum;

  if (sum === undefined) {
    return Number.NaN;
  }

  let size = 0;

  for (const { groups } of sum.matchAll(TERM)) {
    const { count = "", op = "", unit = "" } = groups ?? {};
    const value = Number(count);

    size +=
      (op === "-" ? -1 : 1) * (value === 0 ? 0 : value * unitIn(unit, em));
  }

  return size;
};

const paintOf = (
  word: string,
  { color }: CSSStyleDeclaration
): Omit<Shade, keyof Drop> => {
  const token = word.toLowerCase() === "currentcolor" ? color : word;
  const parsed = parseColor(token);

  if (parsed === null) {
    return { alpha: 1, legacy: true, tones: EXTREMES };
  }

  return {
    alpha: parsed.rgba.a,
    legacy: LEGACY.test(token),
    tones: [parsed.rgba, ...(parsed.mapped ? [parsed.mapped] : [])],
  };
};

const shadeOf = (part: string, style: CSSStyleDeclaration): Shade | null => {
  const em = leadingNumber(style.fontSize);
  const words = wordsOf(part);
  const lengths = words.filter((word) => LENGTH.test(word) || MATHS.test(word));
  const [x = 0, y = 0, blur = 0, spread = 0, ...rest] = lengths.map((word) =>
    sizeIn(word, em)
  );
  const paint = words.find((word) => !lengths.includes(word)) ?? "currentcolor";

  return lengths.length < 2 ||
    rest.length > 0 ||
    ![x, y, blur, spread].every(Number.isFinite)
    ? null
    : { ...paintOf(paint, style), blur, spread, x, y };
};

const isInset = (part: string): boolean =>
  wordsOf(part).some((word) => word.toLowerCase() === "inset");

const frameOf = (
  shadow: string,
  style: CSSStyleDeclaration
): readonly Shade[] | null => {
  const shades =
    shadow === "none"
      ? []
      : argsOfList(shadow)
          .filter((part) => !isInset(part))
          .map((part) => shadeOf(part, style));

  return shades.every((shade) => shade !== null) ? shades : null;
};

const rimsOf = (shadow: string, style: CSSStyleDeclaration): Rim[] =>
  argsOfList(shadow)
    .filter(isInset)
    .flatMap((part) => {
      const shade = shadeOf(part.replace(/\binset\b/iu, ""), style);
      const { alpha, blur, spread, tones, x, y } = shade ?? {
        ...NO_SHADE,
        alpha: 1,
        blur: Number.POSITIVE_INFINITY,
        tones: EXTREMES,
      };

      return tones.map((tone) => ({
        color: { ...tone, a: alpha },
        reach: Math.abs(spread) + blur + Math.max(Math.abs(x), Math.abs(y)),
      }));
    });

const keysIn = (animations: readonly Animation[]): Keys[][] =>
  animations.map(({ effect }) =>
    effect instanceof KeyframeEffect ? effect.getKeyframes() : []
  );

const animatesForever = (node: Element, names: RegExp): boolean =>
  keysIn(playingOn(node).filter(everlasting)).some((frames) =>
    frames.some((keys) => Object.keys(keys).some((name) => names.test(name)))
  );

const camel = (name: string): string =>
  hasPrefix(name, "--")
    ? name
    : name.replace(/-(?<letter>[a-z])/gu, (_, letter: string) =>
        letter.toUpperCase()
      );

const offsetsOf = (key: string): number[] =>
  key.split(",").map((part) => leadingNumber(part.trim()) / 100);

const rulesNamed = <K extends "keyframes" | "properties">(
  host: Element,
  kind: K,
  name: string
): FlatSheet[K][number][] =>
  sheetsFor(host)
    .flatMap(
      (sheet): readonly FlatSheet[K][number][] => flatSheet(sheet)?.[kind] ?? []
    )
    .filter((rule) => rule.name === name);

const framesNamed = (host: Element, name: string): Keys[] => {
  const rule = rulesNamed(host, "keyframes", name).at(-1);

  return [...(rule?.cssRules ?? [])]
    .flatMap((frame) =>
      frame instanceof CSSKeyframeRule
        ? offsetsOf(frame.keyText).map(
            (computedOffset): Record<string, unknown> => ({
              computedOffset,
              ...Object.fromEntries(
                [...frame.style].map((prop) => [
                  camel(prop),
                  frame.style.getPropertyValue(prop),
                ])
              ),
            })
          )
        : []
    )
    .toSorted((a, b) => Number(a.computedOffset) - Number(b.computedOffset));
};

const keysWritten = (host: Element, style: CSSStyleDeclaration): Keys[][] => {
  const counts = argsOfList(style.animationIterationCount);

  return argsOfList(style.animationName).flatMap((name, at) =>
    name !== "none" && counts[at % counts.length] === "infinite"
      ? [framesNamed(host, name)]
      : []
  );
};

const namesIn = (frames: readonly Keys[]): string[] =>
  frames.flatMap(Object.keys).filter((name) => !TIMING.has(name));

const fadesBy = (host: Element, prop: string): boolean => {
  const known = rulesNamed(host, "properties", prop);

  return (
    known.length === 0 || known.some(({ syntax }) => !UNFADING.has(syntax))
  );
};

const propsNamed = (host: Element, name: string): string[] =>
  rulesNamed(host, "keyframes", name).flatMap(({ cssRules }) =>
    [...cssRules].flatMap((frame) =>
      frame instanceof CSSKeyframeRule ? [...frame.style] : []
    )
  );

const isCustom = (prop: string): boolean => hasPrefix(prop, "--");

const wakes = (
  host: Element,
  style: CSSStyleDeclaration,
  motions: readonly (readonly Keys[])[],
  names: readonly string[]
): boolean => {
  if (motions.length === 0) {
    return false;
  }

  const moved = motions.map(namesIn);
  const written = argsOfList(style.animationName).map((name) =>
    propsNamed(host, name)
  );
  const custom = written.filter(
    (props) => props.length > 0 && props.every(isCustom)
  );

  return (
    moved.filter((props) => props.length === 0).length > custom.length ||
    moved.flat().some((name) => names.includes(name)) ||
    written
      .flat()
      .some(
        (prop) =>
          isCustom(prop) && (!names.includes("opacity") || fadesBy(host, prop))
      )
  );
};

const pulsesOf = (
  style: CSSStyleDeclaration,
  motions: readonly (readonly Keys[])[]
): Pulse[] =>
  motions.flatMap((keys): Pulse[] => {
    const shadows = keys.flatMap(({ boxShadow }) =>
      typeof boxShadow === "string" ? [boxShadow] : []
    );

    if (shadows.length === 0) {
      return [];
    }

    const whole = [0, 1].every((end) =>
      keys.some(
        ({ boxShadow, computedOffset }) =>
          computedOffset === end && typeof boxShadow === "string"
      )
    );

    return [
      {
        frames: [
          ...shadows.map((shadow) => frameOf(shadow, style)),
          ...(whole ? [] : [null]),
        ],
        rims: shadows.flatMap((shadow) => rimsOf(shadow, style)),
      },
    ];
  });

const pixels = (value: number): string =>
  `${Math.round(value * 1000) / 1000}px`;

const shadowOf = (casts: readonly Drop[]): string =>
  casts.length === 0
    ? "none"
    : casts
        .map(
          ({ blur, spread, x, y }) =>
            `rgb(0, 0, 0) ${[x, y, blur, spread].map(pixels).join(" ")}`
        )
        .join(", ");

const shadowsOf = (pulses: readonly Pulse[]): string[] => [
  ...new Set(
    pulses.flatMap(({ frames }) =>
      frames.map((frame) => (frame === null ? UNREAD : shadowOf(frame)))
    )
  ),
];

const between = (from: Drop, to: Drop, share: number): Drop => {
  const mix = (a: number, b: number): number => a + (b - a) * share;

  return {
    blur: mix(from.blur, to.blur),
    spread: mix(from.spread, to.spread),
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
  };
};

type Caps = (casts: readonly Drop[]) => readonly number[] | null;

const strengths = (
  layers: readonly (readonly [Shade, Shade])[],
  capsOf: Caps
): number[] => {
  const most = layers.map(() => 0);
  const steps = layers.every(([from, to]) => from === to) ? 0 : STEPS;
  let last: { alphas: number[]; caps: readonly number[] | null } | null = null;

  for (let step = 0; step <= steps; step += 1) {
    const share = steps === 0 ? 0 : step / steps;
    const now = {
      alphas: layers.map(
        ([from, to]) => from.alpha + (to.alpha - from.alpha) * share
      ),
      caps: capsOf(layers.map(([from, to]) => between(from, to, share))),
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

const tonesBetween = (from: Shade, to: Shade): readonly Rgba[] => {
  const shown = [from, to].filter(({ alpha }) => alpha > 0);
  const tones = shown.flatMap((shade) => shade.tones);
  const [first] = tones;

  return shown.every(({ legacy }) => legacy) ||
    (first !== undefined &&
      from.tones.length === to.tones.length &&
      from.tones.every((tone, at) => alike(tone, to.tones[at] ?? tone))) ||
    shown.length < 2
    ? tones
    : EXTREMES;
};

const peaksOf = (pulses: readonly Pulse[], capsOf: Caps): Rgba[][] | null => {
  const sheets: { peak: number; tones: Rgba[] }[] = [];

  for (const { frames } of pulses) {
    for (const [at, to] of indexed(frames)) {
      const from = frames[Math.max(0, at - 1)];

      if (to === null || from === null || from === undefined) {
        return null;
      }

      if (at === 0 && frames.length > 1) {
        continue;
      }

      const layers = times(
        Math.max(from.length, to.length),
        (layer) => [from[layer] ?? NO_SHADE, to[layer] ?? NO_SHADE] as const
      );

      for (const [layer, peak] of indexed(strengths(layers, capsOf))) {
        const sheet = sheets[layer] ?? { peak: 0, tones: [] };
        const [one = NO_SHADE, other = NO_SHADE] = layers[layer] ?? [];

        sheet.peak = Math.max(sheet.peak, peak);

        for (const tone of tonesBetween(one, other)) {
          if (!sheet.tones.some((known) => alike(known, tone))) {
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

export type { Drop, Keys, Pulse, Rim };
export {
  animatesForever,
  everlasting,
  frameOf,
  keysIn,
  keysWritten,
  peaksOf,
  pulsesOf,
  shadowsOf,
  wakes,
};
