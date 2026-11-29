import type { RuleContext } from "../types";
import { styleOf } from "./dom";

type Transition = { property: string; ms: number };

type Motion = {
  el: Element | null;
  duration: string;
  animation: string;
  property: string | null;
  list: readonly Transition[] | null;
};

const SECONDS = /^(?<amount>[\d.]+(?:e-?\d+)?)(?<unit>m?s)$/u;

const NO_DURATION = "0s";

const NONE: readonly Transition[] = [];

const msOf = (text: string): number => {
  const groups = SECONDS.exec(text.trim())?.groups;

  if (!groups) {
    return 0;
  }

  const amount = Number(groups.amount);

  if (!Number.isFinite(amount)) {
    return 0;
  }

  return groups.unit === "ms" ? amount : amount * 1000;
};

const listOf = (text: string): string[] =>
  text.split(",").map((part) => part.trim());

const transitionAt = (list: readonly string[], index: number): string =>
  list.length === 0 ? "" : (list[index % list.length] ?? "");

const transitionList = (
  propertyText: string,
  durationText: string
): Transition[] => {
  const properties = listOf(propertyText.toLowerCase());
  const durations = listOf(durationText);

  return properties.map((property, index) => ({
    ms: msOf(transitionAt(durations, index)),
    property,
  }));
};

const parseTransitions = (style: CSSStyleDeclaration): Transition[] =>
  transitionList(style.transitionProperty, style.transitionDuration);

const motionOf = (el: Element, ctx: RuleContext): Motion => {
  const last = ctx.slice("transitions:last", (): Motion => ({
    animation: "",
    duration: "",
    el: null,
    list: null,
    property: null,
  }));

  if (last.el !== el) {
    const style = styleOf(el);

    last.el = el;
    last.duration = style.transitionDuration;
    last.animation = style.animationName;
    last.list = last.duration === NO_DURATION ? NONE : null;
    last.property = last.list === NONE ? "" : null;
  }

  return last;
};

const transitionDurationOf = (el: Element, ctx: RuleContext): string =>
  motionOf(el, ctx).duration;

const animationNameOf = (el: Element, ctx: RuleContext): string =>
  motionOf(el, ctx).animation;

const transitionPropertyOf = (el: Element, ctx: RuleContext): string => {
  const motion = motionOf(el, ctx);

  motion.property ??= styleOf(el).transitionProperty;

  return motion.property;
};

const transitionsOf = (
  el: Element,
  ctx: RuleContext
): readonly Transition[] => {
  const motion = motionOf(el, ctx);

  motion.list ??= transitionList(
    transitionPropertyOf(el, ctx),
    motion.duration
  );

  return motion.list;
};

export type { Transition };
export {
  animationNameOf,
  listOf,
  msOf,
  parseTransitions,
  transitionAt,
  transitionDurationOf,
  transitionPropertyOf,
  transitionsOf,
};
