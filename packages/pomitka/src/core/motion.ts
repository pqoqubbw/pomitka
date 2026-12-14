import type { RuleContext } from "../types";
import { cssIndexOf, keyframesIn } from "./css-index";
import type { Keyframes } from "./css-index";
import { DOC } from "./doc";
import { argsOfList, cycled } from "./layers";
import { leadingNumber } from "./number";
import { mayHavePseudos } from "./pseudo";

type Swing = { el: Element; values: readonly number[] };

type Motion = Swing | "moving" | "settling" | null;

type Seen = { kind: "moving" | "settling" } | { kind: "range"; range: Swing };

const TINT =
  /^(?:color|background|filter|backdropFilter|textShadow|webkitTextFillColor|webkitTextStroke|mixBlendMode|textDecorationColor|mask|webkitMask|clipPath|visibility)/u;

const MOVES: ReadonlySet<string> = new Set([
  "rotate",
  "scale",
  "transform",
  "translate",
]);

const camelOf = (prop: string): string =>
  prop
    .replace(/^-/u, "")
    .replaceAll(/-(?<letter>[a-z])/gu, (_, letter: string) =>
      letter.toUpperCase()
    );

const tints = (key: string): boolean => TINT.test(camelOf(key));

const cuts = (key: string): boolean => camelOf(key) === "clipPath";

const fadesOnly = (keys: Iterable<string>): boolean =>
  [...keys].every((key) => {
    const name = camelOf(key);

    return META.has(name) || name === "opacity" || MOVES.has(name);
  });

const PSEUDO_SIDES = ["::before", "::after"] as const;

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

const STEPS = 2;

const ENDING_MS = 5000;

const leftOf = (animation: Animation): number => {
  const timing = animation.effect?.getComputedTiming();
  const rate = Math.abs(animation.playbackRate);

  if (!timing || rate === 0) {
    return Number.POSITIVE_INFINITY;
  }

  return (Number(timing.endTime) - Number(timing.localTime ?? 0)) / rate;
};

const tracked = (el: Element): boolean =>
  el.getClientRects().length > 0 || getComputedStyle(el).display === "contents";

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

  const frames = effect.getKeyframes();

  if (
    !frames.some((frame) => frame.computedOffset === 0) ||
    !frames.some((frame) => frame.computedOffset === 1)
  ) {
    return null;
  }

  for (const frame of frames) {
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

  return [...new Set([...values, ...steps])]
    .filter((value) => value > 0)
    .toSorted((a, b) => a - b);
};

const seenOf = (animation: Animation): Seen | null => {
  const { effect, playState, timeline } = animation;
  const scrolled = timeline !== null && timeline !== DOC.timeline(document);

  if (
    !(effect instanceof KeyframeEffect) ||
    effect.target === null ||
    (playState !== "running" && !(scrolled && playState === "finished"))
  ) {
    return null;
  }

  const clock = timeline === DOC.timeline(document);
  const framed = !clock && effect.pseudoElement === null;
  const keys = new Set(
    effect
      .getKeyframes()
      .flatMap((frame) => Object.keys(frame))
      .filter((key) => !(framed && cuts(key)))
  );
  const once =
    clock && effect.getComputedTiming().iterations !== Number.POSITIVE_INFINITY;

  if (
    ![...keys].some(
      (key) => tints(key) || key === "opacity" || (once && MOVES.has(key))
    )
  ) {
    return null;
  }

  if (once) {
    return {
      kind:
        leftOf(animation) <= ENDING_MS && tracked(effect.target)
          ? "settling"
          : "moving",
    };
  }

  const values = fadesOnly(keys) ? valuesOf(effect) : null;

  return values === null
    ? { kind: "moving" }
    : { kind: "range", range: { el: effect.target, values } };
};

type Loop = { from: string; to: string };

type Motions = {
  found: Map<Element, Seen[]>;
  live: Map<Element, Set<string>>;
  loops: Map<Element, Loop[]>;
};

type Shift = { x: number; y: number };

type Drift = Shift | "lost" | null;

const SLIDES = ["transform", "translate"] as const;

const LOOPING: ReadonlySet<string> = new Set(["paused", "running"]);

const ONE_WAY: ReadonlySet<string> = new Set(["normal", "reverse"]);

const TERM =
  /(?<op>[+-]?)\s*(?<sign>[+-]?)(?<amount>\d*\.?\d+)(?<unit>px|%|rem|em|vw|vh)?/gu;

const CALC = /^calc\((?<sum>.*)\)$/u;

const CALL = /(?<name>[a-zA-Z0-9]+)\((?<args>(?:[^()]|\([^()]*\))*)\)/gu;

const VAR = /var\(\s*(?<name>--[\w-]+)\s*(?:,(?<fallback>[^()]*))?\)/gu;

const SHIFTS = /translate|matrix/u;

const SPLIT = /[\s,]+(?![^(]*\))/u;

const UNIT_MATRIX = ["1", "0", "0", "1"];

const endOf = (
  frames: readonly ComputedKeyframe[],
  key: string,
  offset: number
): string => {
  const value = frames.find((frame) => frame.computedOffset === offset)?.[key];

  if (typeof value !== "string" || value === "none") {
    return "none";
  }

  return key === "translate" ? `translate(${value})` : value;
};

const loopsOf = ({ effect, playState, timeline }: Animation): Loop[] => {
  if (
    !(effect instanceof KeyframeEffect) ||
    effect.pseudoElement !== null ||
    !LOOPING.has(playState) ||
    timeline !== DOC.timeline(document)
  ) {
    return [];
  }

  const { direction, iterations } = effect.getComputedTiming();

  if (
    iterations !== Number.POSITIVE_INFINITY ||
    !ONE_WAY.has(direction ?? "normal")
  ) {
    return [];
  }

  const frames = effect.getKeyframes();

  return SLIDES.flatMap((key) =>
    frames.some((frame) => key in frame)
      ? [{ from: endOf(frames, key, 0), to: endOf(frames, key, 1) }]
      : []
  );
};

const unitOf = (
  unit: string | undefined,
  size: number,
  el: Element
): number => {
  if (unit === "%") {
    return size / 100;
  }

  if (unit === "rem" || unit === "em") {
    const owner = unit === "rem" ? DOC.documentElement(document) : el;

    return leadingNumber(getComputedStyle(owner).fontSize);
  }

  if (unit === "vw" || unit === "vh") {
    return (unit === "vw" ? innerWidth : innerHeight) / 100;
  }

  return 1;
};

const lengthOf = (text: string, size: number, el: Element): number | null => {
  const sum = CALC.exec(text.trim())?.groups?.sum ?? text.trim();
  let total = 0;
  let rest = sum;

  for (const term of sum.matchAll(TERM)) {
    const { amount, op, sign, unit } = term.groups ?? {};
    const turn = (op === "-" ? -1 : 1) * (sign === "-" ? -1 : 1);

    total += turn * Number(amount) * unitOf(unit, size, el);
    rest = rest.replace(term[0], "");
  }

  return rest.trim() === "" ? total : null;
};

const still = (name: string, args: readonly string[]): boolean =>
  name === "translateZ" ||
  (name.startsWith("scale") && args.every((arg) => Number(arg) === 1)) ||
  (name.startsWith("rotate") && leadingNumber(args.at(-1) ?? "") === 0);

const callShift = (
  name: string,
  args: readonly string[],
  el: Element,
  box: DOMRect
): Shift | null => {
  if (name === "matrix") {
    return UNIT_MATRIX.every((part, at) => Number(args[at]) === Number(part))
      ? { x: Number(args[4]), y: Number(args[5]) }
      : null;
  }

  if (!name.startsWith("translate")) {
    return still(name, args) ? { x: 0, y: 0 } : null;
  }

  const upright = name === "translateY";
  const first = lengthOf(args[0] ?? "0", upright ? box.height : box.width, el);
  const second =
    name === "translate" || name === "translate3d"
      ? lengthOf(args[1] ?? "0", box.height, el)
      : 0;

  if (first === null || second === null || name === "translateZ") {
    return name === "translateZ" ? { x: 0, y: 0 } : null;
  }

  return upright ? { x: 0, y: first } : { x: first, y: second };
};

const shiftOf = (value: string, el: Element, box: DOMRect): Shift | null => {
  if (!SHIFTS.test(value)) {
    return { x: 0, y: 0 };
  }

  const style = getComputedStyle(el);
  const text = value.replaceAll(
    VAR,
    (...found) =>
      style.getPropertyValue(String(found[1])).trim() || String(found[2] ?? "")
  );
  const total = { x: 0, y: 0 };
  let rest = text;

  for (const call of text.matchAll(CALL)) {
    const { args, name } = call.groups ?? {};
    const shift = callShift(
      name ?? "",
      (args ?? "").trim().split(SPLIT),
      el,
      box
    );

    if (shift === null) {
      return null;
    }

    total.x += shift.x;
    total.y += shift.y;
    rest = rest.replace(call[0], "");
  }

  return rest.trim() === "" ? total : null;
};

const nameOf = (animation: Animation): string | null =>
  "animationName" in animation && typeof animation.animationName === "string"
    ? animation.animationName
    : null;

const keyOf = (pseudo: string | null, name: string): string =>
  `${pseudo ?? ""} ${name}`;

const motionsOf = (): Motions => {
  const found = new Map<Element, Seen[]>();
  const live = new Map<Element, Set<string>>();
  const loops = new Map<Element, Loop[]>();

  for (const animation of DOC.getAnimations(document)) {
    const { effect } = animation;
    const target = effect instanceof KeyframeEffect ? effect.target : null;
    const name = nameOf(animation);
    const seen = seenOf(animation);

    const loop = loopsOf(animation);

    if (target !== null && loop.length > 0) {
      loops.set(target, [...(loops.get(target) ?? []), ...loop]);
    }

    if (target !== null && name !== null && effect instanceof KeyframeEffect) {
      const names = live.get(target) ?? new Set<string>();

      names.add(keyOf(effect.pseudoElement, name));
      live.set(target, names);
    }

    if (seen !== null && target !== null) {
      const list = found.get(target);

      if (list === undefined) {
        found.set(target, [seen]);
      } else {
        list.push(seen);
      }
    }
  }

  return { found, live, loops };
};

const driftOf = (el: Element, ctx: RuleContext): Drift => {
  const loops = ctx.pass("motion:chain", motionsOf).loops.get(el);

  if (loops === undefined) {
    return null;
  }

  const box = el.getBoundingClientRect();
  let best: Shift = { x: 0, y: 0 };

  for (const { from, to } of loops) {
    const start = shiftOf(from, el, box);
    const end = shiftOf(to, el, box);

    if (start === null || end === null) {
      return "lost";
    }

    const net = { x: end.x - start.x, y: end.y - start.y };

    if (Math.hypot(net.x, net.y) > Math.hypot(best.x, best.y)) {
      best = net;
    }
  }

  return best;
};

const restingOf = (
  frames: Keyframes | undefined,
  { el, easing, pseudo }: { el: Element; easing: string; pseudo: boolean },
  style: CSSStyleDeclaration
): Seen | null => {
  if (
    frames === undefined ||
    [...frames.props].some((prop) => tints(prop) && !(cuts(prop) && !pseudo))
  ) {
    return { kind: "moving" };
  }

  if (!frames.props.has("opacity")) {
    return null;
  }

  if (!fadesOnly(frames.props)) {
    return { kind: "moving" };
  }

  const values =
    frames.fades === null || frames.ends
      ? frames.fades
      : [...frames.fades, Number(style.opacity)];

  return pseudo || values === null || !calm(easing) || !values.every(inUnit)
    ? { kind: "moving" }
    : { kind: "range", range: { el, values } };
};

const SCROLLED = /^(?:scroll|view)\(|^--/u;

const resting = (
  el: Element,
  pseudo: string | null,
  live: ReadonlySet<string> | undefined,
  ctx: RuleContext
): Seen[] => {
  const index = cssIndexOf(el, ctx);

  if (index.complete && index.keyframes.size === 0) {
    return [];
  }

  const style = getComputedStyle(el, pseudo);
  const timelines = argsOfList(style.animationTimeline || "auto");

  if (!timelines.some((timeline) => SCROLLED.test(timeline.trim()))) {
    return [];
  }

  const easings = argsOfList(style.animationTimingFunction);

  return argsOfList(style.animationName).flatMap((name, at) => {
    const timeline = cycled(timelines, at, "auto").trim();

    if (
      name === "none" ||
      !SCROLLED.test(timeline) ||
      live?.has(keyOf(pseudo, name)) === true
    ) {
      return [];
    }

    const seen = restingOf(
      keyframesIn(index, name, ctx),
      { easing: cycled(easings, at, "ease"), el, pseudo: pseudo !== null },
      style
    );

    return seen === null ? [] : [seen];
  });
};

const restingIn = (
  node: Element,
  live: ReadonlySet<string> | undefined,
  ctx: RuleContext
): Seen[] => {
  const memo = ctx.pass("motion:resting", () => new WeakMap<Element, Seen[]>());
  const known = memo.get(node);

  if (known !== undefined) {
    return known;
  }

  const seen = [
    ...resting(node, null, live, ctx),
    ...(mayHavePseudos(node, ctx)
      ? PSEUDO_SIDES.flatMap((side) => resting(node, side, live, ctx))
      : []),
  ];

  memo.set(node, seen);

  return seen;
};

const motionIn = (chain: readonly Element[], ctx: RuleContext): Motion => {
  const { found, live } = ctx.pass("motion:chain", motionsOf);
  const seen = chain.flatMap((node) => [
    ...(found.get(node) ?? []),
    ...restingIn(node, live.get(node), ctx),
  ]);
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

export type { Drift, Shift, Swing };
export { ENDING_MS, driftOf, leftOf, motionIn, tints };
