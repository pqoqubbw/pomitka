import { cssIndexOf, matchingIn, viewOf } from "../core/css-index";
import type { CssEntry } from "../core/css-index";
import { styleOf } from "../core/dom";
import { attrOf, parentOf } from "../core/el";
import { hasPrefix } from "../core/native";
import { code, note } from "../core/sheet";
import {
  listOf,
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

const VIEW = "transition-all";

const MOVING = "transition-all:moving";

const LIST_SPLIT = /,(?![^(]*\))/u;

const FALLBACK = "transition-property: all;";

const ALL = /(?:^|[\s,:])all(?:$|[\s,;])/u;

const DECLARATIONS = /;(?![^(]*\))/u;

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

const signatureOf = (el: Element): string => {
  const style = styleOf(el);
  const index = parseTransitions(style).findIndex(
    ({ property, ms }) => property === "all" && ms > 0
  );

  if (index === -1) {
    return "";
  }

  return [
    style.transitionDuration,
    style.transitionTimingFunction,
    style.transitionDelay,
  ]
    .map((text) => at(text, index))
    .join(" ");
};

const inlineOf = (el: Element): CSSStyleDeclaration | null => {
  const style: unknown = Reflect.get(el, "style");

  return style instanceof CSSStyleDeclaration ? style : null;
};

const declaresTransition = (style: CSSStyleDeclaration): boolean => {
  for (let index = 0; index < style.length; index += 1) {
    if (hasPrefix(style.item(index), "transition")) {
      return true;
    }
  }

  return false;
};

const allIn = (style: CSSStyleDeclaration): boolean =>
  listOf(style.getPropertyValue("transition-property")).includes("all");

const declaresAll = (entry: CssEntry): boolean =>
  entry.animates && entry.style !== null && allIn(entry.style);

const moves = (entry: CssEntry): boolean =>
  entry.animates && entry.style !== null && declaresTransition(entry.style);

const shown = (lines: readonly string[]): string =>
  lines.some((line) => ALL.test(line)) ? lines.join("\n") : FALLBACK;

const writtenIn = (text: string): string => {
  const lines: string[] = [];

  for (const part of text.split(DECLARATIONS)) {
    const colon = part.indexOf(":");
    const name = part.slice(0, Math.max(colon, 0)).trim().toLowerCase();

    if (hasPrefix(name, "transition")) {
      lines.push(`${name}: ${part.slice(colon + 1).trim()};`);
    }
  }

  return shown(lines);
};

const written = (style: CSSStyleDeclaration): string => {
  const whole = style.getPropertyValue("transition");

  if (whole !== "") {
    return shown([`transition: ${whole};`]);
  }

  const lines: string[] = [];

  for (let index = 0; index < style.length; index += 1) {
    const name = style.item(index);

    if (hasPrefix(name, "transition")) {
      lines.push(`${name}: ${style.getPropertyValue(name)};`);
    }
  }

  return shown(lines);
};

const authoredOf = (el: Element, ctx: RuleContext): string => {
  const inline = inlineOf(el);

  if (inline !== null && declaresTransition(inline)) {
    return allIn(inline) ? writtenIn(attrOf(el, "style") ?? "") : FALLBACK;
  }

  const index = cssIndexOf(el, ctx);

  if (!index.complete) {
    return FALLBACK;
  }

  const { hits, unsure } = matchingIn(el, viewOf(index, MOVING, moves));
  const styles = new Set(hits.map((entry) => entry.style));
  const [only] = styles;

  return unsure.length === 0 && styles.size === 1 && only && allIn(only)
    ? written(only)
    : FALLBACK;
};

const sameRule = (
  el: Element,
  parent: Element,
  ctx: RuleContext
): boolean | null => {
  const index = cssIndexOf(el, ctx);
  const view = viewOf(index, VIEW, declaresAll);
  const universal = matchingIn(el, view).hits.filter(
    (entry) => entry.key === "*"
  );
  const above = universal.length === 0 ? [] : matchingIn(parent, view).hits;

  if (
    universal.some((entry) =>
      above.some((other) => other.style === entry.style)
    )
  ) {
    return true;
  }

  return index.complete && view.size > 0 ? false : null;
};

const carried = (el: Element, parent: Element, ctx: RuleContext): boolean => {
  if (
    (ctx.audits && !ctx.audits(parent)) ||
    animatesAll(parseTransitions(styleOf(parent))) === 0 ||
    signatureOf(el) !== signatureOf(parent)
  ) {
    return false;
  }

  const inline = inlineOf(el);

  if (inline !== null && declaresTransition(inline)) {
    return false;
  }

  return sameRule(el, parent, ctx) ?? true;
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

  if (parent && carried(el, parent, ctx)) {
    return null;
  }

  return {
    data: { ms: Math.round(ms), value: authoredOf(el, ctx) },
    rule: RULE_ID,
    tier: "improve",
  };
};

const headline = (): string => "transition: all animates every property";

const value = (): string => "all properties";

const fix = (): Fix => ({
  text: "list only the properties this element changes on hover, focus or open",
});

const card = (issue: Issue): CardCopy => ({
  line: "Named only what should animate",
  sheet: [
    ...(typeof issue.data?.value === "string"
      ? issue.data.value.split("\n").map((line) => code("-", line))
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
    help: "it also animates size, spacing and color changes nobody meant to animate, like a window resize or a theme switch",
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
