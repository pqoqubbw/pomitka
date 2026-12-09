import type { RuleContext } from "../types";
import { DOC } from "./doc";

type Swing = { el: Element; values: readonly number[] };

type Motion = Swing | "moving" | "settling" | null;

type Seen = { kind: "moving" | "settling" } | { kind: "range"; range: Swing };

const REPAINTS: ReadonlySet<string> = new Set([
  "backgroundColor",
  "backgroundImage",
  "color",
  "filter",
  "opacity",
]);

const MOVES: ReadonlySet<string> = new Set([
  "rotate",
  "scale",
  "transform",
  "translate",
]);

const META: ReadonlySet<string> = new Set([
  "composite",
  "computedOffset",
  "easing",
  "offset",
]);

const NAMED_EASING =
  /^(?:linear|ease(?:-in|-out|-in-out)?|step-start|step-end|steps\([^)]*\))$/u;

const BEZIER =
  /^cubic-bezier\(\s*[\d.]+\s*,\s*(?<y1>-?[\d.]+)\s*,\s*[\d.]+\s*,\s*(?<y2>-?[\d.]+)\s*\)$/u;

const STEPS = 4;

const SOON_MS = 5000;

const endsSoon = (animation: Animation): boolean => {
  const timing = animation.effect?.getComputedTiming();
  const rate = Math.abs(animation.playbackRate);

  return (
    timing !== undefined &&
    rate > 0 &&
    (Number(timing.endTime) - Number(timing.localTime ?? 0)) / rate <= SOON_MS
  );
};

const inUnit = (value: number): boolean => value >= 0 && value <= 1;

const calm = (easing: string | undefined): boolean => {
  if (easing === undefined || NAMED_EASING.test(easing)) {
    return true;
  }

  const bezier = BEZIER.exec(easing)?.groups;

  return (
    bezier !== undefined &&
    inUnit(Number(bezier.y1)) &&
    inUnit(Number(bezier.y2))
  );
};

const valuesOf = (effect: KeyframeEffect): number[] | null => {
  const values: number[] = [];

  if (effect.composite !== "replace" || !calm(effect.getTiming().easing)) {
    return null;
  }

  for (const frame of effect.getKeyframes()) {
    const value = Number(frame.opacity);

    if (
      typeof frame.opacity !== "string" ||
      !Number.isFinite(value) ||
      !inUnit(value) ||
      !calm(frame.easing) ||
      (frame.composite !== undefined && frame.composite !== "auto")
    ) {
      return null;
    }

    values.push(value);
  }

  return values.length > 0 ? values : null;
};

const spread = (values: readonly number[]): number[] => {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const steps = Array.from(
    { length: STEPS + 1 },
    (_, step) => low + ((high - low) * step) / STEPS
  );

  return [...new Set([...values, ...steps])].toSorted((a, b) => a - b);
};

const seenOf = (animation: Animation): Seen | null => {
  const { effect, playState, timeline } = animation;

  if (
    !(effect instanceof KeyframeEffect) ||
    effect.target === null ||
    playState !== "running"
  ) {
    return null;
  }

  const keys = new Set(
    effect.getKeyframes().flatMap((frame) => Object.keys(frame))
  );
  const clock = timeline === DOC.timeline(document);
  const once =
    clock && effect.getComputedTiming().iterations !== Number.POSITIVE_INFINITY;

  if (![...keys].some((key) => REPAINTS.has(key) || (once && MOVES.has(key)))) {
    return null;
  }

  if (once) {
    return { kind: endsSoon(animation) ? "settling" : "moving" };
  }

  const values = [...keys].every(
    (key) => META.has(key) || key === "opacity" || MOVES.has(key)
  )
    ? valuesOf(effect)
    : null;

  return values === null
    ? { kind: "moving" }
    : { kind: "range", range: { el: effect.target, values } };
};

const motionsOf = (): Map<Element, Seen[]> => {
  const found = new Map<Element, Seen[]>();

  for (const animation of DOC.getAnimations(document)) {
    const seen = seenOf(animation);
    const target =
      animation.effect instanceof KeyframeEffect
        ? animation.effect.target
        : null;

    if (seen !== null && target !== null) {
      found.set(target, [...(found.get(target) ?? []), seen]);
    }
  }

  return found;
};

const motionIn = (chain: readonly Element[], ctx: RuleContext): Motion => {
  const motions = ctx.pass("motion:chain", motionsOf);

  if (motions.size === 0) {
    return null;
  }

  const seen = chain.flatMap((node) => motions.get(node) ?? []);
  const ranges = seen.flatMap((item) =>
    item.kind === "range" ? [item.range] : []
  );
  const [range] = ranges;

  if (seen.some((item) => item.kind === "moving") || ranges.length > 1) {
    return "moving";
  }

  if (seen.some((item) => item.kind === "settling")) {
    return "settling";
  }

  return range === undefined
    ? null
    : { el: range.el, values: spread(range.values) };
};

export type { Swing };
export { motionIn };
