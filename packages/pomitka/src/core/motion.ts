import type { RuleContext } from "../types";
import { cssIndexOf, keyframesIn } from "./css-index";
import type { Keyframes } from "./css-index";
import { DOC } from "./doc";
import { argsOfList, cycled } from "./layers";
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

type Motions = {
  found: Map<Element, Seen[]>;
  live: Map<Element, Set<string>>;
  loops: Map<Element, string[]>;
};

type Shift = { x: number; y: number };

const SLIDES: ReadonlySet<string> = new Set(["transform", "translate"]);

const TERM = /(?<sign>[+-]?)\s*(?<amount>\d*\.?\d+)(?<unit>px|%)?/gu;

const CALC = /^calc\((?<sum>.*)\)$/u;

const SHIFT = /^translate(?<axis>X|Y|3d)?\((?<args>.*)\)$/u;

const SHIFTS = /translate|matrix/u;

const loopOf = ({ effect, playState, timeline }: Animation): string[] => {
  if (
    !(effect instanceof KeyframeEffect) ||
    effect.pseudoElement !== null ||
    playState !== "running" ||
    timeline !== DOC.timeline(document) ||
    effect.getComputedTiming().iterations !== Number.POSITIVE_INFINITY
  ) {
    return [];
  }

  return effect.getKeyframes().flatMap((frame) =>
    Object.entries(frame).flatMap(([key, value]) => {
      if (!SLIDES.has(key) || typeof value !== "string") {
        return [];
      }

      return [key === "translate" ? `translate(${value})` : value];
    })
  );
};

const lengthOf = (text: string, size: number): number | null => {
  const sum = CALC.exec(text.trim())?.groups?.sum ?? text.trim();
  let total = 0;
  let rest = sum;

  for (const term of sum.matchAll(TERM)) {
    const { amount, sign, unit } = term.groups ?? {};
    const scale = unit === "%" ? size / 100 : 1;

    total += (sign === "-" ? -1 : 1) * Number(amount) * scale;
    rest = rest.replace(term[0], "");
  }

  return rest.trim() === "" ? total : null;
};

const shiftOf = (value: string, box: DOMRect): Shift | null => {
  const text = value.trim();
  const found = SHIFT.exec(text)?.groups;

  if (found === undefined) {
    return SHIFTS.test(text) ? null : { x: 0, y: 0 };
  }

  const args = (found.args ?? "").split(
    found.axis === "3d" ? "," : /[\s,]+(?![^(]*\))/u
  );
  const first =
    text === "translate(none)"
      ? 0
      : lengthOf(args[0] ?? "0", found.axis === "Y" ? box.height : box.width);
  const second =
    found.axis === undefined || found.axis === "3d"
      ? lengthOf(args[1] ?? "0", box.height)
      : 0;

  if (first === null || second === null) {
    return null;
  }

  return found.axis === "Y" ? { x: 0, y: first } : { x: first, y: second };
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
  const loops = new Map<Element, string[]>();

  for (const animation of DOC.getAnimations(document)) {
    const { effect } = animation;
    const target = effect instanceof KeyframeEffect ? effect.target : null;
    const name = nameOf(animation);
    const seen = seenOf(animation);

    const loop = loopOf(animation);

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

const spanOf = (values: readonly number[]): number =>
  Math.max(0, ...values) - Math.min(0, ...values);

const loopCarries = (el: Element, port: DOMRect, ctx: RuleContext): boolean => {
  const values = ctx.pass("motion:chain", motionsOf).loops.get(el);
  const box = el.getBoundingClientRect();

  if (
    values === undefined ||
    (box.width <= port.width + 1 && box.height <= port.height + 1)
  ) {
    return false;
  }

  const shifts = values.map((value) => shiftOf(value, box));
  const known = shifts.filter((shift) => shift !== null);

  return (
    known.length < shifts.length ||
    spanOf(known.map((shift) => shift.x)) >= port.width / 2 ||
    spanOf(known.map((shift) => shift.y)) >= port.height / 2
  );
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

export type { Swing };
export { ENDING_MS, leftOf, loopCarries, motionIn, tints };
