import type { RuleContext } from "../types";
import { hasPrefix } from "./affix";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import { dropsOf, filterSpill } from "./fills";
import { HUMAN_TEXT, PSEUDOS, REDUCE_QUERY } from "./keywords";
import { shiftOf } from "./motion";
import type { Shift } from "./motion";
import { times } from "./native";
import { leadingNumber } from "./number";
import { everlasting } from "./pulse";
import { SVG_NS } from "./text";

type Size = { long: number; short: number };

type Stop = { at: number; easing: string; shift: Shift };

type Curve = readonly number[];

const MAX_SIDE = 16;

const MAX_SHARE = 0.2;

const MAX_LOOP_MS = 60_000;

const MAX_PARTS = 8;

const SAMPLES = 100;

const PATHS = ["transform", "translate"] as const;

const HARMLESS: ReadonlySet<string> = new Set([
  "composite",
  "computedOffset",
  "easing",
  "offset",
  "opacity",
  "rotate",
  "visibility",
]);

const TURN = /\brotate[Z]?\([^()]*\)/gu;

const SHRINK = /\bscale\((?:0?\.\d+|1|0)(?:, ?(?:0?\.\d+|1|0))?\)\s*$/u;

const placed = (el: HTMLElement, path: string): Shift | null =>
  shiftOf(
    path.replace(TURN, "").trim().replace(SHRINK, "").trim(),
    el,
    new DOMRect(0, 0, el.offsetWidth, el.offsetHeight)
  );

const stopsOf = (el: HTMLElement, effect: KeyframeEffect): Stop[] | null => {
  const frames = effect.getKeyframes();
  const names = PATHS.filter((name) => frames.some((frame) => name in frame));
  const [name] = names;

  if (
    name === undefined ||
    names.length > 1 ||
    hasPrefix(effect.getTiming().easing ?? "", "step") ||
    frames.some(
      (frame) =>
        hasPrefix(frame.easing, "step") ||
        Object.keys(frame).some((key) => key !== name && !HARMLESS.has(key))
    )
  ) {
    return null;
  }

  const stops: Stop[] = [];

  for (const frame of frames) {
    const value = frame[name];

    if (typeof value === "string") {
      const shift =
        value === "none"
          ? { x: 0, y: 0 }
          : placed(
              el,
              name === "transform"
                ? value
                : `translate(${value.split(" ").join(",")})`
            );

      if (shift === null) {
        return null;
      }

      stops.push({ at: frame.computedOffset, easing: frame.easing, shift });
    }
  }

  return stops[0]?.at === 0 && stops.at(-1)?.at === 1 ? stops : null;
};

const spreadOf = ({ boxShadow, filter }: CSSStyleDeclaration): number =>
  Math.max(
    filterSpill(filter).by,
    ...dropsOf(boxShadow).map(
      ({ blur, spread, x, y }) =>
        Math.max(Math.abs(x), Math.abs(y)) + blur / 2 + spread
    ),
    0
  );

const grown = (wide: number, tall: number, by: number): Size => ({
  long: Math.max(wide, tall) + 2 * by,
  short: Math.min(wide, tall) + 2 * by,
});

const pseudoSizes = (el: HTMLElement): (Size | null)[] =>
  PSEUDOS.flatMap((pseudo) => {
    const style = getComputedStyle(el, pseudo);

    if (style.content === "none" || style.content === "normal") {
      return [];
    }

    const wide = leadingNumber(style.width);
    const tall = leadingNumber(style.height);

    return [
      Number.isNaN(wide + tall) ? null : grown(wide, tall, spreadOf(style)),
    ];
  });

const inPlace = (part: Element): boolean =>
  part.namespaceURI === SVG_NS && tagOf(part) !== "svg"
    ? true
    : part.getAnimations().length === 0 &&
      getComputedStyle(part).position === "static";

const sizeOf = (el: HTMLElement): Size | null => {
  const parts = [...el.querySelectorAll("*")];
  const style = getComputedStyle(el);

  if (
    parts.length > MAX_PARTS ||
    (style.position !== "absolute" && style.position !== "fixed") ||
    style.backdropFilter !== "none" ||
    HUMAN_TEXT.test(el.textContent) ||
    !parts.every(inPlace)
  ) {
    return null;
  }

  const sizes = [
    grown(
      Math.max(el.offsetWidth, el.scrollWidth),
      Math.max(el.offsetHeight, el.scrollHeight),
      spreadOf(style)
    ),
    ...pseudoSizes(el),
  ];
  const known = sizes.filter((size) => size !== null);

  return known.length === sizes.length
    ? {
        long: Math.max(...known.map(({ long }) => long)),
        short: Math.max(...known.map(({ short }) => short)),
      }
    : null;
};

const curveOf = (easing: string): Curve => {
  const effect = new KeyframeEffect(null, null, {
    duration: SAMPLES,
    easing,
    fill: "both",
  });
  const probe = new Animation(effect, null);

  return times(SAMPLES + 1, (tick) => {
    probe.currentTime = tick;

    return effect.getComputedTiming().progress ?? 0;
  });
};

const along = (curve: Curve, share: number): number => {
  const at = Math.min(1, Math.max(0, share)) * SAMPLES;
  const from = curve[Math.floor(at)] ?? 0;
  const to = curve[Math.ceil(at)] ?? from;

  return from + (to - from) * (at % 1);
};

const NOWHERE: Stop = { at: 0, easing: "linear", shift: { x: 0, y: 0 } };

const spotAt = (
  stops: readonly Stop[],
  at: number,
  curves: (easing: string) => Curve
): Shift => {
  const next = Math.max(
    1,
    stops.findIndex((stop) => stop.at >= at)
  );
  const from = stops[next - 1] ?? NOWHERE;
  const to = stops[next] ?? from;
  const share = along(
    curves(from.easing),
    (at - from.at) / Math.max(to.at - from.at, 1 / SAMPLES ** 2)
  );

  return {
    x: from.shift.x + (to.shift.x - from.shift.x) * share,
    y: from.shift.y + (to.shift.y - from.shift.y) * share,
  };
};

const shareOf = (
  stops: readonly Stop[],
  pace: string,
  size: number
): number => {
  const known = new Map<string, Curve>();

  const curves = (easing: string): Curve => {
    const curve = known.get(easing) ?? curveOf(easing);

    known.set(easing, curve);

    return curve;
  };

  const spots = curves(pace).map((at) => spotAt(stops, at, curves));

  return (
    Math.max(
      ...spots.map(
        (spot) =>
          spots.filter(
            ({ x, y }) => Math.hypot(x - spot.x, y - spot.y) <= size / 2
          ).length
      )
    ) / spots.length
  );
};

const loops = (animation: Animation): boolean => {
  const { effect, playState, timeline } = animation;

  return (
    timeline === DOC.timeline(document) &&
    everlasting(animation) &&
    Number(effect?.getComputedTiming().duration) <= MAX_LOOP_MS &&
    (playState === "running" ||
      (playState === "paused" && !matchMedia(REDUCE_QUERY).matches))
  );
};

const moves = ({ effect }: Animation): boolean =>
  !(effect instanceof KeyframeEffect) ||
  effect
    .getKeyframes()
    .some((frame) => Object.keys(frame).some((key) => !HARMLESS.has(key)));

const drifts = (el: HTMLElement, animations: readonly Animation[]): boolean => {
  const moving = animations.filter(moves);
  const [only] = moving;

  if (
    moving.length !== 1 ||
    only === undefined ||
    !loops(only) ||
    !(only.effect instanceof KeyframeEffect) ||
    only.effect.pseudoElement !== null
  ) {
    return false;
  }

  const stops = stopsOf(el, only.effect);
  const size = stops === null ? null : sizeOf(el);

  return (
    stops !== null &&
    size !== null &&
    size.short <= MAX_SIDE &&
    shareOf(stops, only.effect.getTiming().easing ?? "linear", size.long) <=
      MAX_SHARE
  );
};

const flakesIn = (): ReadonlySet<Element> => {
  const animations = new Map<HTMLElement, Animation[]>();

  for (const animation of DOC.getAnimations(document)) {
    const { effect } = animation;

    if (
      effect instanceof KeyframeEffect &&
      effect.target instanceof HTMLElement
    ) {
      const list = animations.get(effect.target) ?? [];

      list.push(animation);
      animations.set(effect.target, list);
    }
  }

  return new Set(
    [...animations].flatMap(([el, list]) => (drifts(el, list) ? [el] : []))
  );
};

const passing = (el: Element, ctx: RuleContext): boolean =>
  ctx.pass("flakes", flakesIn).has(el);

export { passing };
