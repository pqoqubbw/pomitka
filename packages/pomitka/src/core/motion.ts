import type { RuleContext } from "../types";
import { hasPrefix, hasSuffix } from "./affix";
import { playingOn } from "./animated";
import { cssIndexOf, keyframesIn } from "./css-index";
import type { Keyframes } from "./css-index";
import { DOC } from "./doc";
import { parentOf } from "./el";
import { styleAt } from "./held-page";
import { PSEUDOS, REDUCE_QUERY } from "./keywords";
import { argsOfList, cycled } from "./layers";
import { indexed, times } from "./native";
import { leadingNumber } from "./number";
import { pinsAt } from "./pinned";
import { mayHavePseudos } from "./pseudo";
import { scopeOf } from "./scope";
import { animationsIn, livingRoot } from "./shadow";
import { WIN } from "./win";

type Leave = { at: number; source: HTMLElement };

type Swing = {
  el: Element;
  leave: Leave | null;
  scrolled: boolean;
  values: readonly number[];
};

type State = ReadonlyMap<Element, number>;

type Side = { el: Element; pseudo: string };

type Motion = {
  fores: readonly Side[];
  grounds: readonly Element[];
  kind: "early" | "moving" | "settling" | "still";
  scrolled: boolean;
  slides: readonly Element[];
  states: readonly State[];
};

type Seen =
  | { kind: "early" | "moving" | "settling" }
  | { kind: "range"; range: Swing }
  | { el: Element; kind: "rest"; value: number }
  | { el: Element; kind: "fore"; pseudo: string }
  | { el: Element; kind: "ground" | "slide" };

const TINT =
  /^(?:color|background|filter|backdropFilter|textShadow|webkitTextFillColor|webkitTextStroke|mixBlendMode|textDecorationColor|mask|webkitMask|clipPath|visibility)/u;

const MOVES: ReadonlySet<string> = new Set([
  "rotate",
  "scale",
  "transform",
  "translate",
]);

const PLACES: ReadonlySet<string> = new Set([
  ...MOVES,
  "bottom",
  "left",
  "right",
  "top",
]);

const camelOf = (prop: string): string =>
  prop
    .replace(/^-/u, "")
    .replace(/-(?<letter>[a-z])/gu, (_, letter: string) =>
      letter.toUpperCase()
    );

const tints = (key: string): boolean => TINT.test(camelOf(key));

const cuts = (key: string): boolean => camelOf(key) === "clipPath";

const fadesOnly = (keys: Iterable<string>): boolean =>
  [...keys].every((key) => {
    const name = camelOf(key);

    return META.has(name) || name === "opacity" || MOVES.has(name);
  });

const META: ReadonlySet<string> = new Set([
  "composite",
  "computedOffset",
  "easing",
  "offset",
]);

const POSITIONS: ReadonlySet<string> = new Set([
  "backgroundPosition",
  "backgroundPositionX",
  "backgroundPositionY",
]);

const ownKeys = (keys: Iterable<string>): string[] =>
  [...keys].filter((key) => !META.has(key));

const GRADIENT = /^(?:repeating-)?(?:linear|radial|conic)-gradient\(/u;

const NAMED_EASING =
  /^(?:linear|ease(?:-in|-out|-in-out)?|step-start|step-end|steps\([^)]*\))$/u;

const BEZIER =
  /^cubic-bezier\(\s*[\d.]+\s*,\s*(?<y1>-?[\d.]+)\s*,\s*[\d.]+\s*,\s*(?<y2>-?[\d.]+)\s*\)$/u;

const LINEAR = /^linear\((?<stops>[^()]*)\)$/u;

const REPLACES: ReadonlySet<unknown> = new Set([undefined, "auto", "replace"]);

const STEPS = 2;

const ENDING_MS = 5000;

const LONG_RUN_MS = 60_000;

const longRun = ({
  activeDuration,
  iterations,
}: ComputedEffectTiming): boolean =>
  iterations === Number.POSITIVE_INFINITY ||
  Number(activeDuration) >= LONG_RUN_MS;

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

const inFull = (value: number): boolean => value === 0 || value === 1;

const calm = (easing: string | undefined): boolean => {
  if (easing === undefined || NAMED_EASING.test(easing)) {
    return true;
  }

  const stops = LINEAR.exec(easing)?.groups?.stops;

  if (stops !== undefined) {
    const values = stops
      .split(/[\s,]+/u)
      .filter((part) => part !== "" && !hasSuffix(part, "%"))
      .map(Number);

    return values[0] === 0 && values.at(-1) === 1 && values.every(inUnit);
  }

  const bezier = BEZIER.exec(easing)?.groups;

  return (
    bezier !== undefined &&
    inUnit(Number(bezier.y1)) &&
    inUnit(Number(bezier.y2))
  );
};

const clamps = (from: number, to: number): boolean =>
  from === to || (inFull(from) && inFull(to));

const inlineOpacity = (el: Element | null): number | null => {
  const written = el instanceof HTMLElement ? el.style.opacity : "";
  const value = Number(written);

  return written !== "" && inUnit(value) ? value : null;
};

const endValue = (
  effect: KeyframeEffect,
  offset: number,
  scrolled: boolean
): number[] | null => {
  if (effect.getKeyframes().some((frame) => frame.computedOffset === offset)) {
    return [];
  }

  const under = scrolled ? inlineOpacity(effect.target) : null;

  return under === null ? null : [under];
};

const valuesOf = (
  effect: KeyframeEffect,
  scrolled = false
): number[] | null => {
  const values: number[] = [];

  if (effect.composite !== "replace" || !calm(effect.getTiming().easing)) {
    return null;
  }

  const frames = effect.getKeyframes();
  const from = endValue(effect, 0, scrolled);
  const to = endValue(effect, 1, scrolled);

  if (from === null || to === null) {
    return null;
  }

  values.push(...from);

  for (const [at, frame] of indexed(frames)) {
    const value = Number(frame.opacity);
    const next = Number(frames[at + 1]?.opacity ?? value);

    if (
      typeof frame.opacity !== "string" ||
      !Number.isFinite(value) ||
      !inUnit(value) ||
      !(calm(frame.easing) || clamps(value, next)) ||
      !REPLACES.has(frame.composite)
    ) {
      return null;
    }

    values.push(value);
  }

  values.push(...to);

  return values.length > 0 ? values : null;
};

const spread = (values: readonly number[]): number[] => {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const steps = times(STEPS + 1, (step) => low + ((high - low) * step) / STEPS);

  return [...new Set([...values, ...steps])]
    .filter((value) => value > 0)
    .toSorted((a, b) => a - b);
};

const TOP_ROOM = 2 / 3;

const ALONG_Y: ReadonlySet<unknown> = new Set(["block", "y"]);

const FILLS_ON: ReadonlySet<unknown> = new Set(["both", "forwards"]);

const NUMBER_PER_PERCENT = 1000;

const readOf = (from: object, key: string): unknown => {
  try {
    return Reflect.get(from, key);
  } catch {
    return null;
  }
};

const amountIn = (value: unknown, unit: string): number =>
  typeof value === "object" &&
  value !== null &&
  "unit" in value &&
  "value" in value &&
  value.unit === unit
    ? Number(value.value)
    : Number.NaN;

const percentIn = (value: unknown): number =>
  typeof value === "number"
    ? value / NUMBER_PER_PERCENT
    : amountIn(value, "percent");

type Reach = { cover: number; from: number };

const INSET = /\d/u;

const insetFree = (target: Element, subject: Element): boolean =>
  !INSET.test(getComputedStyle(target).animationTimeline ?? "") &&
  !INSET.test(
    getComputedStyle(subject).getPropertyValue("view-timeline-inset")
  );

const topOf = (el: HTMLElement): number => {
  let node: Element | null = el;
  let top = 0;

  while (node instanceof HTMLElement) {
    top += node.offsetTop + (node === el ? 0 : node.clientTop);
    node = node.offsetParent;
  }

  return top;
};

const topIn = (el: HTMLElement, source: HTMLElement): number =>
  source === DOC.documentElement(document)
    ? topOf(el)
    : topOf(el) - topOf(source) - source.clientTop;

const reachOf = (
  timeline: object,
  {
    source,
    subject,
    target,
  }: Record<"source" | "subject", HTMLElement> & {
    target: Element;
  }
): Reach => {
  const from = amountIn(readOf(timeline, "startOffset"), "px");
  const to = amountIn(readOf(timeline, "endOffset"), "px");

  if (Number.isFinite(to - from) || !insetFree(target, subject)) {
    return { cover: to - from, from };
  }

  const now = readOf(timeline, "currentTime");
  const cover = source.clientHeight + subject.offsetHeight;

  return {
    cover,
    from:
      typeof now === "number"
        ? topIn(subject, source) - source.clientHeight
        : Number.NaN,
  };
};

const elementIn = (value: object, key: string): HTMLElement | null => {
  const found = readOf(value, key);

  return found instanceof HTMLElement ? found : null;
};

const EARLY_MS = 500;

const EARLY = new WeakMap<Animation, number>();

const isEarly = (animation: Animation): boolean => {
  const now = performance.now();
  const since = EARLY.get(animation) ?? now;

  EARLY.set(animation, since);

  return now - since < EARLY_MS;
};

const settlesInView = (
  { playbackRate, startTime, timeline }: Animation,
  effect: KeyframeEffect,
  values: readonly number[]
): boolean | null => {
  const subject = timeline === null ? null : elementIn(timeline, "subject");
  const source = timeline === null ? null : elementIn(timeline, "source");
  const { direction, endTime, fill, iterations } = effect.getComputedTiming();

  if (
    timeline === null ||
    subject === null ||
    source === null ||
    effect.target === null ||
    !subject.contains(effect.target) ||
    playbackRate !== 1 ||
    iterations !== 1 ||
    direction !== "normal" ||
    !FILLS_ON.has(fill) ||
    values.some((value, at) => value < (values[at - 1] ?? 0)) ||
    !ALONG_Y.has(readOf(timeline, "axis")) ||
    !hasPrefix(getComputedStyle(source).writingMode, "horizontal")
  ) {
    return false;
  }

  const { cover, from } = reachOf(timeline, {
    source,
    subject,
    target: effect.target,
  });
  const share = percentIn(startTime) + percentIn(endTime);
  const end = (cover * share) / 100;
  const room = cover - subject.offsetHeight;
  const reach = source.scrollHeight - source.clientHeight;

  if (Number.isNaN(from + end)) {
    return null;
  }

  return from + end <= 1 || (end <= room * TOP_ROOM && from + end <= reach + 1);
};

const LEAVES_ON: ReadonlySet<unknown> = new Set(["both", "backwards"]);

const leaveOf = (
  { playbackRate, startTime, timeline }: Animation,
  effect: KeyframeEffect,
  values: readonly number[]
): Leave | null => {
  const source = timeline === null ? null : elementIn(timeline, "source");
  const { direction, fill, iterations } = effect.getComputedTiming();
  const [first = 0] = values;

  if (
    timeline === null ||
    source === null ||
    effect.target === null ||
    playbackRate !== 1 ||
    iterations !== 1 ||
    direction !== "normal" ||
    !LEAVES_ON.has(fill) ||
    values.some((value) => value > first) ||
    !ALONG_Y.has(readOf(timeline, "axis")) ||
    !hasPrefix(getComputedStyle(source).writingMode, "horizontal")
  ) {
    return null;
  }

  const subject = elementIn(timeline, "subject");
  const { cover, from } =
    subject === null
      ? { cover: source.scrollHeight - source.clientHeight, from: 0 }
      : reachOf(timeline, { source, subject, target: effect.target });

  return { at: from + (cover * percentIn(startTime)) / 100, source };
};

const flowsIn = (el: Element, source: Element): boolean => {
  let node: Element | null = el;

  while (node !== null && node !== source) {
    if (pinsAt(styleAt(node))) {
      return false;
    }

    node = parentOf(node);
  }

  return node === source;
};

const restsAtTop = (
  timeline: AnimationTimeline | null,
  target: Element,
  keys: Iterable<string>
): boolean => {
  const root = DOC.documentElement(document);

  return (
    timeline !== null &&
    readOf(timeline, "source") === root &&
    elementIn(timeline, "subject") === null &&
    root.scrollTop === 0 &&
    ![...keys].includes("opacity") &&
    !flowsIn(target, root)
  );
};

const readBefore = (el: Element, { at, source }: Leave): boolean => {
  if (at < -1 || !(el instanceof HTMLElement)) {
    return false;
  }

  if (!flowsIn(el, source)) {
    return (
      source === DOC.documentElement(document) &&
      source.scrollTop === 0 &&
      el.getBoundingClientRect().bottom <= source.clientHeight
    );
  }

  const bottom = topIn(el, source) + el.offsetHeight;
  const height = source.clientHeight;

  return bottom <= height || bottom - at <= height * TOP_ROOM;
};

const slidesUnder = (
  target: Element,
  pseudo: string | null,
  keys: readonly string[]
): Seen | null => {
  const style = getComputedStyle(target, pseudo);
  const unseen =
    pseudo !== null &&
    (Number(style.opacity) === 0 || style.visibility !== "visible");

  const shifts = keys.every((key) => POSITIONS.has(key));

  if (unseen || (shifts && style.backgroundImage === "none")) {
    return null;
  }

  if (
    shifts &&
    argsOfList(style.backgroundImage).every((layer) => GRADIENT.test(layer)) &&
    argsOfList(style.backgroundRepeat).every((repeat) => repeat === "repeat")
  ) {
    return { el: target, kind: "slide" };
  }

  return pseudo === null ? { el: target, kind: "ground" } : { kind: "moving" };
};

const NEAR = 0.02;

const holdsNow = (
  target: Element,
  effect: KeyframeEffect,
  values: readonly number[]
): boolean => {
  const { easing, progress } = effect.getComputedTiming();
  const [first = 1] = values;
  const last = values.at(-1) ?? 1;
  const now = Number(getComputedStyle(target).opacity);

  if (typeof progress !== "number") {
    return true;
  }

  const frames = effect.getKeyframes();
  const even =
    values.length === 2 &&
    easing === "linear" &&
    frames[0]?.easing === "linear";
  const want = even ? first + (last - first) * progress : now;

  return (
    now >= Math.min(...values) - NEAR &&
    now <= Math.max(...values) + NEAR &&
    Math.abs(now - want) <= NEAR &&
    (progress < 1 || Math.abs(last - now) <= NEAR) &&
    (progress > 0 || Math.abs(now - first) <= NEAR)
  );
};

const fadesAlone = (animation: Animation, target: Element): boolean =>
  playingOn(target).every(
    (other) =>
      other === animation ||
      (other.effect instanceof KeyframeEffect &&
        other.effect.getKeyframes().every((frame) => !("opacity" in frame)))
  );

type Fade = {
  effect: KeyframeEffect;
  target: Element;
  values: readonly number[];
};

const revealOf = (
  animation: Animation,
  { effect, target, values }: Fade
): Seen => {
  const scrolled = animation.timeline !== DOC.timeline(document);

  if (scrolled && effect.pseudoElement !== null) {
    return { kind: "moving" };
  }

  const settles = settlesInView(animation, effect, values);

  if (settles === null && isEarly(animation)) {
    return { kind: "early" };
  }

  const proven =
    scrolled &&
    fadesAlone(animation, target) &&
    holdsNow(target, effect, values);

  if (settles === true && proven) {
    return { el: target, kind: "rest", value: values.at(-1) ?? 1 };
  }

  const leave = proven ? leaveOf(animation, effect, values) : null;

  if (Number.isNaN(leave?.at) && isEarly(animation)) {
    return { kind: "early" };
  }

  return { kind: "range", range: { el: target, leave, scrolled, values } };
};

const scrubbed = ({ timeline }: Animation): boolean =>
  timeline !== null && timeline !== DOC.timeline(document);

const stirring = (animation: Animation): boolean => {
  const { effect, playState } = animation;

  if (playState !== "finished") {
    return playState !== "idle";
  }

  return (
    scrubbed(animation) &&
    !(
      effect instanceof KeyframeEffect &&
      settlesInView(animation, effect, []) === true
    )
  );
};

const begun = ({ currentTime, effect }: Animation): boolean =>
  typeof currentTime === "number" &&
  currentTime > Math.max(0, effect?.getTiming().delay ?? 0) &&
  !matchMedia(REDUCE_QUERY).matches;

const haltedOf = (target: Element, effect: KeyframeEffect): Seen | null => {
  const { direction, progress } = effect.getComputedTiming();
  const values = valuesOf(effect);
  const now = Number(getComputedStyle(target).opacity);
  const end = values?.at(-1);

  if (typeof progress !== "number" || progress >= 1) {
    return null;
  }

  if (end === undefined || direction !== "normal") {
    return { kind: "moving" };
  }

  return now === end
    ? null
    : {
        kind: "range",
        range: { el: target, leave: null, scrolled: true, values: [now, end] },
      };
};

const pausedOn = (animation: Animation): Seen | null => {
  const { effect } = animation;

  if (
    !(effect instanceof KeyframeEffect) ||
    effect.target === null ||
    effect.pseudoElement !== null ||
    effect.getTiming().iterations === Number.POSITIVE_INFINITY ||
    !begun(animation)
  ) {
    return null;
  }

  const keys = ownKeys(
    new Set(effect.getKeyframes().flatMap((frame) => Object.keys(frame)))
  );

  if (!keys.includes("opacity")) {
    return null;
  }

  return fadesOnly(keys) ? haltedOf(effect.target, effect) : { kind: "moving" };
};

const steady = (effect: KeyframeEffect, key: string): boolean => {
  const { pseudoElement, target } = effect;
  const values = new Set(
    effect.getKeyframes().map((frame) => readOf(frame, key))
  );

  return (
    values.size === 1 &&
    !values.has(undefined) &&
    !values.has(null) &&
    (effect.getComputedTiming().progress !== null ||
      (target !== null &&
        values.has(
          readOf(getComputedStyle(target, pseudoElement), camelOf(key))
        )))
  );
};

const seenPlaying = (animation: Animation): Seen | null => {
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
      .filter(
        (key) => !(framed && cuts(key)) && !(tints(key) && steady(effect, key))
      )
  );
  const timing = effect.getComputedTiming();
  const once = clock && timing.iterations !== Number.POSITIVE_INFINITY;
  const passing = once && !longRun(timing);

  if (
    ![...keys].some(
      (key) => tints(key) || key === "opacity" || (passing && MOVES.has(key))
    )
  ) {
    return null;
  }

  if (restsAtTop(timeline, effect.target, keys)) {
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

  const own = ownKeys(keys);

  if (own.every((key) => hasPrefix(key, "background"))) {
    return slidesUnder(effect.target, effect.pseudoElement, own);
  }

  if (
    effect.pseudoElement !== null &&
    own.every((key) => key === "opacity" || tints(key) || PLACES.has(key))
  ) {
    return {
      el: effect.target,
      kind: "fore",
      pseudo: effect.pseudoElement,
    };
  }

  const values = fadesOnly(keys) ? valuesOf(effect, scrolled) : null;

  if (values === null) {
    return { kind: "moving" };
  }

  return revealOf(animation, { effect, target: effect.target, values });
};

const seenOf = (animation: Animation): Seen | null =>
  animation.playState === "paused" && !scrubbed(animation)
    ? pausedOn(animation)
    : seenPlaying(animation);

type Loop = { from: string; jumps: boolean; to: string };

type Motions = {
  found: Map<Element, Seen[]>;
  live: Map<Element, Set<string>>;
  loops: Map<Element, Map<string, Loop | null>>;
};

type Shift = { x: number; y: number };

type Drift = { ahead: Shift; behind: Shift } | "lost" | null;

const SLIDES = ["transform", "translate"] as const;

const ONE_WAY: ReadonlySet<string> = new Set(["normal", "reverse"]);

const TERM =
  /(?<op>[+-]?)\s*(?<sign>[+-]?)(?<amount>\d*\.?\d+)(?<unit>px|%|rem|em|[dsl]?v[wh]|vmin|vmax)?/gu;

const CALC = /^calc\((?<sum>.*)\)$/u;

const CALL = /(?<name>[a-zA-Z0-9]+)\((?<args>(?:[^()]|\([^()]*\))*)\)/gu;

const VAR = /var\(\s*(?<name>--[\w-]+)\s*(?:,(?<fallback>[^()]*))?\)/gu;

const SHIFTS = /translate|matrix/u;

const SPLIT = /[\s,]+(?![^(]*\))/u;

const UNIT_MATRIX: ReadonlyMap<string, readonly number[]> = new Map([
  ["matrix", [1, 0, 0, 1]],
  ["matrix3d", [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]],
]);

const callOf = (key: string, value: unknown): string => {
  if (typeof value !== "string" || value === "none") {
    return "none";
  }

  return key === "translate" ? `translate(${value})` : value;
};

const endOf = (
  frames: readonly ComputedKeyframe[],
  key: string,
  offset: number
): string =>
  callOf(key, frames.find((frame) => frame.computedOffset === offset)?.[key]);

const loops = (
  { playState, timeline }: Animation,
  effect: KeyframeEffect
): boolean => {
  const timing = effect.getComputedTiming();

  return (
    timeline === DOC.timeline(document) &&
    (playState === "running" ||
      (playState === "paused" && !matchMedia(REDUCE_QUERY).matches)) &&
    longRun(timing) &&
    ONE_WAY.has(timing.direction ?? "normal")
  );
};

const slidesOf = (
  animation: Animation,
  effect: KeyframeEffect
): [string, Loop | null][] => {
  const frames = effect.getKeyframes();
  const keys = SLIDES.filter((key) => frames.some((frame) => key in frame));

  if (keys.length === 0 || effect.pseudoElement !== null) {
    return [];
  }

  const looping = loops(animation, effect);
  const jumps =
    hasPrefix(effect.getTiming().easing ?? "", "step") ||
    frames.some((frame) => hasPrefix(frame.easing, "step"));

  return keys.map((key) => [
    key,
    looping
      ? { from: endOf(frames, key, 0), jumps, to: endOf(frames, key, 1) }
      : null,
  ]);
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

  if (unit === "vmin" || unit === "vmax") {
    const pick = unit === "vmin" ? Math.min : Math.max;

    return pick(WIN.innerWidth, WIN.innerHeight) / 100;
  }

  if (unit !== undefined && unit !== "px") {
    return (hasSuffix(unit, "w") ? WIN.innerWidth : WIN.innerHeight) / 100;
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
  (hasPrefix(name, "scale") && args.every((arg) => Number(arg) === 1)) ||
  (hasPrefix(name, "rotate") && leadingNumber(args.at(-1) ?? "") === 0);

const callShift = (
  name: string,
  args: readonly string[],
  el: Element,
  box: DOMRect
): Shift | null => {
  const unit = UNIT_MATRIX.get(name);

  if (unit !== undefined) {
    return unit.every((part, at) => Number(args[at]) === part)
      ? { x: Number(args[unit.length]), y: Number(args[unit.length + 1]) }
      : null;
  }

  if (!hasPrefix(name, "translate")) {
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
  const text = value.replace(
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
  const held = new Map<Element, Map<string, Loop | null>>();

  for (const animation of DOC.getAnimations(document)) {
    const { effect } = animation;
    const target = effect instanceof KeyframeEffect ? effect.target : null;
    const name = nameOf(animation);
    const seen = seenOf(animation);

    if (target !== null && effect instanceof KeyframeEffect) {
      const slid = held.get(target) ?? new Map<string, Loop | null>();

      for (const [key, loop] of slidesOf(animation, effect)) {
        slid.set(key, loop);
      }

      if (slid.size > 0) {
        held.set(target, slid);
      }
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

  return { found, live, loops: held };
};

const newDrifts = (): Map<Element, Drift> => new Map();

const pathOf = (el: Element, held: ReadonlyMap<string, Loop | null>): Drift => {
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const ahead = { x: 0, y: 0 };
  const behind = { x: 0, y: 0 };

  for (const [key, loop] of held) {
    const start = loop === null ? null : shiftOf(loop.from, el, box);
    const end = loop === null ? null : shiftOf(loop.to, el, box);
    const idle =
      loop === null ||
      (start !== null &&
        end !== null &&
        start.x === end.x &&
        start.y === end.y);
    const now = idle
      ? null
      : shiftOf(callOf(key, style.getPropertyValue(key)), el, box);

    if (!idle && (loop.jumps || !(now && start && end))) {
      return "lost";
    }

    if (now && start && end) {
      behind.x += start.x - now.x;
      behind.y += start.y - now.y;
      ahead.x += end.x - now.x;
      ahead.y += end.y - now.y;
    }
  }

  return { ahead, behind };
};

const driftOf = (el: Element, ctx: RuleContext): Drift => {
  const held = ctx.pass("motion:chain", motionsOf).loops.get(el);

  if (held === undefined || [...held.values()].every((loop) => loop === null)) {
    return null;
  }

  const known = ctx.slice("motion:drift", newDrifts);
  let drift = known.get(el);

  if (drift === undefined) {
    drift = pathOf(el, held);
    known.set(el, drift);
  }

  return drift;
};

const roams = (drift: Drift): drift is { ahead: Shift; behind: Shift } =>
  drift !== null &&
  drift !== "lost" &&
  (drift.ahead.x !== drift.behind.x || drift.ahead.y !== drift.behind.y);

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
    : { kind: "range", range: { el, leave: null, scrolled: true, values } };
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
      ? PSEUDOS.flatMap((side) => resting(node, side, live, ctx))
      : []),
  ];

  memo.set(node, seen);

  return seen;
};

type Tally = {
  early: boolean;
  fores: Side[];
  grounds: Element[];
  moving: boolean;
  ranges: Swing[];
  rests: Map<Element, number>;
  settling: boolean;
  slides: Element[];
};

const restedOn = (
  { el, leave, values }: Swing,
  text: Element | undefined
): Seen | null =>
  leave !== null && text !== undefined && readBefore(text, leave)
    ? { el, kind: "rest", value: values[0] ?? 1 }
    : null;

const tallied = (
  tally: Tally,
  items: readonly Seen[],
  text: Element | undefined
): void => {
  for (const seen of items) {
    const item =
      (seen.kind === "range" ? restedOn(seen.range, text) : null) ?? seen;

    if (item.kind === "range") {
      tally.ranges.push(item.range);
    } else if (item.kind === "rest") {
      tally.moving ||= tally.rests.has(item.el);
      tally.rests.set(item.el, item.value);
    } else if (item.kind === "ground") {
      tally.grounds.push(item.el);
    } else if (item.kind === "fore") {
      tally.fores.push(item);
    } else if (item.kind === "slide") {
      tally.slides.push(item.el);
    } else if (item.kind === "early") {
      tally.early = true;
    } else if (item.kind === "moving") {
      tally.moving = true;
    } else {
      tally.settling = true;
    }
  }
};

const statesOf = ({ ranges, rests }: Tally): State[] => {
  const [range] = ranges;

  if (range !== undefined) {
    return spread(range.values).map(
      (value) => new Map([...rests, [range.el, value]])
    );
  }

  return rests.size > 0 ? [rests] : [];
};

const kindOf = ({
  early,
  moving,
  ranges,
  rests,
  settling,
}: Tally): Motion["kind"] => {
  if (moving || ranges.length > 1 || ranges.some(({ el }) => rests.has(el))) {
    return "moving";
  }

  if (early) {
    return "early";
  }

  return settling ? "settling" : "still";
};

const freshMap = (): Map<Element, readonly Seen[]> => new Map();

const startedOn = (node: Element, ctx: RuleContext): readonly Seen[] => {
  const known = ctx.slice("motion:started", freshMap);
  let seen = known.get(node);

  if (seen === undefined) {
    seen = playingOn(node).flatMap((animation) => seenOf(animation) ?? []);

    known.set(node, seen);
  }

  return seen;
};

const motionIn = (chain: readonly Element[], ctx: RuleContext): Motion => {
  const { found, live } = ctx.pass("motion:chain", motionsOf);
  const tally: Tally = {
    early: false,
    fores: [],
    grounds: [],
    moving: false,
    ranges: [],
    rests: new Map(),
    settling: false,
    slides: [],
  };

  for (const node of chain) {
    tallied(tally, found.get(node) ?? startedOn(node, ctx), chain[0]);
    tallied(tally, restingIn(node, live.get(node), ctx), chain[0]);
  }

  return {
    fores: tally.fores,
    grounds: tally.grounds,
    kind: kindOf(tally),
    scrolled:
      tally.rests.size > 0 || tally.ranges.some((range) => range.scrolled),
    slides: tally.slides,
    states: statesOf(tally),
  };
};

const slidIn = (el: Element, ctx: RuleContext): boolean =>
  ctx
    .pass("motion:chain", motionsOf)
    .found.get(el)
    ?.some((item) => item.kind === "slide") === true;

type Passage = {
  box: DOMRect;
  drawing: boolean;
  last: Animation;
  left: number;
  lives: boolean;
  runs: boolean;
};

const stageOf = (el: Element): Element => {
  let stage = el;

  for (
    let at: Element | null = el;
    at instanceof SVGElement;
    at = at.ownerSVGElement
  ) {
    stage = at;
  }

  return stage;
};

const passagesOf = (root: Document | ShadowRoot): Passage[] => {
  const stages = new Map<Element, Omit<Passage, "box" | "drawing">>();
  const clock = DOC.timeline(document);

  for (const animation of animationsIn(root)) {
    const { effect, playState, timeline } = animation;
    const left = leftOf(animation);

    if (
      playState !== "idle" &&
      timeline === clock &&
      Number.isFinite(left) &&
      effect instanceof KeyframeEffect &&
      effect.target !== null
    ) {
      const stage = stageOf(effect.target);

      const known = stages.get(stage);
      const lives = playState !== "finished" || known?.lives === true;
      const runs = playState === "running" || known?.runs === true;

      stages.set(
        stage,
        known === undefined || left > known.left
          ? { last: animation, left, lives, runs }
          : { ...known, lives, runs }
      );
    }
  }

  return [...stages].map(([stage, passage]) => ({
    ...passage,
    box: stage.getBoundingClientRect(),
    drawing: stage instanceof SVGElement,
  }));
};

const touches = (box: DOMRect, own: DOMRect): boolean =>
  box.width + box.height > 0 &&
  box.left <= own.right &&
  box.right >= own.left &&
  box.top <= own.bottom &&
  box.bottom >= own.top;

const passagesOver = (el: Element, ctx: RuleContext): Passage[] => {
  const known = ctx.pass("motion:passages", () => new Map<Node, Passage[]>());
  const passages: Passage[] = [];

  for (let at: Element | null = el; at !== null;) {
    const root = livingRoot(scopeOf(at));
    const found = known.get(root) ?? passagesOf(root);

    known.set(root, found);
    passages.push(...found);
    at = root instanceof ShadowRoot ? root.host : null;
  }

  if (passages.length === 0) {
    return passages;
  }

  const own = el.getBoundingClientRect();

  return passages.filter(({ box }) => touches(box, own));
};

const drawingsOf = (): DOMRect[] =>
  [...DOC.querySelectorAll(document, "svg")]
    .filter((el) => !(el instanceof SVGElement) || el.ownerSVGElement === null)
    .map((el) => el.getBoundingClientRect());

const drawnOver = (el: Element, ctx: RuleContext): boolean => {
  const own = el.getBoundingClientRect();

  return ctx
    .pass("motion:drawings", drawingsOf)
    .some((box) => touches(box, own));
};

export type { Drift, Passage, Shift, Side, State };
export {
  callOf,
  calm,
  ENDING_MS,
  drawnOver,
  driftOf,
  leftOf,
  longRun,
  motionIn,
  passagesOver,
  roams,
  scrubbed,
  shiftOf,
  slidIn,
  stirring,
  tints,
  valuesOf,
};
