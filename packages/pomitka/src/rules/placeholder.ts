import { contrastRatio, parseColor, toCss } from "../core/color";
import type { ParsedColor } from "../core/color";
import { isAriaHidden, isDisabled, isInvisible, isRendered } from "../core/dom";
import { matchesOf } from "../core/el";
import { leadingNumber } from "../core/number";
import type {
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";
import {
  THRESHOLDS,
  canvasColor,
  chainOf,
  compose,
  evidence as contrastEvidence,
  fix as contrastFix,
  headline,
  inViewport,
  intersects,
  isLarge,
  overlapFree,
  value,
  verdict,
  walkChain,
} from "./contrast";

const RULE_ID = "placeholder-contrast";

const TEXT_TYPES = new Set([
  "",
  "text",
  "search",
  "email",
  "url",
  "tel",
  "password",
  "number",
]);

const NORMAL_WEIGHT = 400;
const MIN_SIDE = 1;
const CENTS = 100;

const isField = (el: Element): boolean => {
  if (el instanceof HTMLTextAreaElement) {
    return el.placeholder.trim() !== "";
  }

  return (
    el instanceof HTMLInputElement &&
    TEXT_TYPES.has(el.type) &&
    el.placeholder.trim() !== ""
  );
};

const reasonsOf = (
  el: Element,
  style: CSSStyleDeclaration,
  alpha: number
): string[] => {
  const reasons: string[] = [];

  if (alpha === 0) {
    reasons.push("the placeholder is transparent");
  }

  if (style.textShadow !== "none") {
    reasons.push("the placeholder has a shadow");
  }

  if (
    style.webkitTextStrokeWidth &&
    leadingNumber(style.webkitTextStrokeWidth) > 0
  ) {
    reasons.push("the placeholder has a stroke");
  }

  if (isAriaHidden(el)) {
    reasons.push("the field is hidden from assistive tech");
  }

  return reasons;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    !isField(el) ||
    !matchesOf(el, ":placeholder-shown") ||
    isDisabled(el) ||
    !isRendered(el) ||
    isInvisible(el)
  ) {
    return null;
  }

  const style = getComputedStyle(el, "::placeholder");
  const size = leadingNumber(style.fontSize);
  const parsed = parseColor(style.color);
  const rect = el.getBoundingClientRect();

  if (
    !parsed ||
    !(size > 0) ||
    rect.width <= MIN_SIDE ||
    rect.height <= MIN_SIDE
  ) {
    return null;
  }

  const opacity = Number(style.opacity);
  const alpha = parsed.rgba.a * (Number.isNaN(opacity) ? 1 : opacity);
  const fg: ParsedColor = {
    ...parsed,
    rgba: { ...parsed.rgba, a: alpha },
  };
  const chain = chainOf(el, ctx);
  const walked = walkChain(chain, rect, ctx);

  if (walked.hidden) {
    return null;
  }

  const weight = Math.trunc(Number(style.fontWeight)) || NORMAL_WEIGHT;
  const need = isLarge(size, weight)
    ? THRESHOLDS[ctx.target].large
    : THRESHOLDS[ctx.target].normal;
  const shape = { need, size: Math.round(size), weight };
  const canvas = canvasColor(ctx);
  const reasons = [...reasonsOf(el, style, alpha), ...walked.reasons];

  if (!walked.opaque && canvas.unknown) {
    reasons.push("the page background depends on the colour scheme");
  }

  const [reason] = reasons;

  if (reason !== undefined) {
    return {
      data: { ...shape, ratio: "?" },
      reason,
      rule: RULE_ID,
      tier: "review",
    };
  }

  const colors = compose(chain, fg.rgba, canvas, ctx);
  const ratio = contrastRatio(colors.fg, colors.bg);

  if (Number.isNaN(ratio) || ratio >= need) {
    return null;
  }

  const data: Data = {
    ...shape,
    bg: toCss(colors.bg),
    fg: toCss(colors.fg),
    ratio: Math.floor(ratio * CENTS) / CENTS,
  };

  const finding = verdict(
    { fg, size, textRect: rect, weight },
    ratio,
    data,
    walked,
    ctx
  );

  return { ...finding, rule: RULE_ID };
};

const confirm = (el: Element, ctx: RuleContext): boolean | null => {
  const rect = el.getBoundingClientRect();

  if (!inViewport(rect)) {
    return null;
  }

  for (const other of ctx.passthrough) {
    if (
      other.isConnected &&
      !other.contains(el) &&
      !el.contains(other) &&
      intersects(other.getBoundingClientRect(), rect)
    ) {
      return false;
    }
  }

  return overlapFree(el, chainOf(el, ctx), rect, ctx);
};

const fix = (issue: Issue): Fix => {
  const base = contrastFix(issue);

  return base.code === undefined
    ? base
    : { ...base, code: `::placeholder { ${base.code} }` };
};

const evidence = (issue: Issue): Evidence => contrastEvidence(issue);

const placeholderContrast: Rule = {
  check,
  confirm,
  evidence,
  fix,
  headline,
  meta: {
    family: "contrast",
    gate: { tags: ["input", "textarea"] },
    help: "darken the placeholder or lighten the field background until the ratio reaches the threshold.",
    id: RULE_ID,
    label: "placeholder",
    level: "aa",
    local: true,
    title: "placeholder contrast is too low",
    wcag: "1.4.3",
  },
  scope: "element",
  value,
};

export { placeholderContrast };
