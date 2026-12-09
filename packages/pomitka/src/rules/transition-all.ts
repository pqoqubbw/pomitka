import { cssIndexOf, matchingIn, viewOf } from "../core/css-index";
import type { CssEntry } from "../core/css-index";
import { styleOf } from "../core/dom";
import { attrOf, parentOf } from "../core/el";
import { code, note } from "../core/sheet";
import {
  listOf,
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

const VIEW = "transition-all";

const INLINE = /transition/iu;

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

const declaresAll = (entry: CssEntry): boolean =>
  entry.animates &&
  entry.style !== null &&
  listOf(entry.style.getPropertyValue("transition-property")).includes("all");

const sharedRule = (
  el: Element,
  parent: Element,
  ctx: RuleContext
): boolean => {
  if (
    INLINE.test(attrOf(el, "style") ?? "") ||
    declaredAll(el) !== declaredAll(parent)
  ) {
    return false;
  }

  const view = viewOf(cssIndexOf(el, ctx), VIEW, declaresAll);

  if (view.size === 0) {
    return false;
  }

  const universal = matchingIn(el, view).hits.filter(
    (entry) => entry.key === "*"
  );

  if (universal.length === 0) {
    return false;
  }

  const above = matchingIn(parent, view).hits;

  return universal.some((entry) =>
    above.some((other) => other.style === entry.style)
  );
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

  if (parent && sharedRule(el, parent, ctx)) {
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
  text: "transition: all also animates changes nobody meant to animate, like size and spacing when the window resizes or colors when the theme changes, and the browser has to watch every property for changes. List only the properties this element changes on hover, focus or open",
});

const card = (issue: Issue): CardCopy => ({
  line: "Named only what should animate",
  sheet: [
    ...(typeof issue.data?.value === "string"
      ? [code("-", `transition: ${issue.data.value};`)]
      : []),
    note("list only the properties that change"),
  ],
});

const transitionAll: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-motion",
    help: "it also animates size, spacing and color changes nobody meant to animate, and makes the browser watch every property",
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
