import { styleOf } from "../core/dom";
import { parentOf } from "../core/el";
import {
  parseTransitions,
  transitionPropertyOf,
  transitionsOf,
} from "../core/transitions";
import type { Transition } from "../core/transitions";
import type {
  CardCopy,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "transition-all";

const PARENTS_KEY = `${RULE_ID}:parents`;

const LIST_SPLIT = /,(?![^(]*\))/u;

const NO_DELAY = "0s";

const animatesAll = (list: readonly Transition[]): number => {
  for (const { property, ms } of list) {
    if (property === "all" && ms > 0) {
      return ms;
    }
  }

  return 0;
};

const parentAnimatesAll = (parent: Element, ctx: RuleContext): boolean => {
  const memo = ctx.slice(PARENTS_KEY, () => new WeakMap<Element, boolean>());
  const known = memo.get(parent);

  if (known !== undefined) {
    return known;
  }

  const value = animatesAll(parseTransitions(getComputedStyle(parent))) > 0;

  memo.set(parent, value);

  return value;
};

const at = (text: string, index: number): string => {
  const list = text.split(LIST_SPLIT).map((part) => part.trim());

  return list[index % list.length] ?? "";
};

const declaredAll = (el: Element): string => {
  const style = styleOf(el);
  const index = style.transitionProperty
    .split(LIST_SPLIT)
    .findIndex(
      (property, place) =>
        property.trim() === "all" &&
        at(style.transitionDuration, place) !== NO_DELAY
    );
  const delay = at(style.transitionDelay, index);

  return [
    "all",
    at(style.transitionDuration, index),
    at(style.transitionTimingFunction, index),
    delay === NO_DELAY ? "" : delay,
  ]
    .filter((part) => part !== "")
    .join(" ");
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (!transitionPropertyOf(el, ctx).includes("all")) {
    return null;
  }

  const ms = animatesAll(transitionsOf(el, ctx));

  if (ms === 0) {
    return null;
  }

  const parent = parentOf(el);

  if (parent && parentAnimatesAll(parent, ctx)) {
    return null;
  }

  return {
    data: { ms: Math.round(ms), value: declaredAll(el) },
    rule: RULE_ID,
    tier: "improve",
  };
};

const headline = (): string => "transition: all animates every property";

const value = (): string => "all properties";

const fix = (): Fix => ({
  code: "transition: opacity 150ms, transform 150ms;",
  text: "name the properties that should animate instead of all",
});

const card = (issue: Issue): CardCopy => ({
  line: "Named only what should animate",
  sheet: [
    ...(typeof issue.data?.value === "string"
      ? [{ kind: "code", sign: "-", text: issue.data.value } as const]
      : []),
    { kind: "code", sign: "+", text: "opacity 150ms, transform 150ms" },
  ],
});

const transitionAll: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-motion",
    help: "it also animates size and color changes nobody meant to animate",
    id: RULE_ID,
    label: "transition all",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "transition animates every property",
    wcag: "",
  },
  scope: "element",
  value,
};

export { transitionAll };
