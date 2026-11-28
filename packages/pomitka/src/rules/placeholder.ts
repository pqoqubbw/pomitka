import {
  contrastRatio,
  luminance,
  parseColor,
  toCss,
  toHex,
} from "../core/color";
import type { ParsedColor } from "../core/color";
import { DOC } from "../core/doc";
import { isAriaHidden, isDisabled, isInvisible, isRendered } from "../core/dom";
import { matchesOf } from "../core/el";
import { leadingNumber } from "../core/number";
import type {
  CardCopy,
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
  fixOf,
  headlineOf,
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

const SCHEME_REASON = "the page background depends on the color scheme";

const BROWSER_REASON = "the placeholder keeps the browser's default color";

const TO_RATIO = /(?<ratio>\d+(?:\.\d+)?:1)\s*$/u;

const DECLARATION = /^color:\s*(?<value>.+?);?$/u;

const WIDE = /^color\((?<space>[\w-]+) (?<channels>[^)]+)\)$/u;

const BYTE = 255;

const NORMAL_WEIGHT = 400;
const MIN_SIDE = 1;
const CENTS = 100;

const UA_PLACEHOLDERS = new WeakMap<Document, Map<string, Look>>();

type Look = { colour: string; background: string };

const placeholderLook = (
  style: CSSStyleDeclaration,
  field: CSSStyleDeclaration
): Look => ({
  background: `${field.backgroundColor}|${field.backgroundImage}`,
  colour: `${style.color}|${style.opacity}`,
});

const defaultPlaceholder = (el: Element, field: CSSStyleDeclaration): Look => {
  const doc = el.ownerDocument;
  const looks = UA_PLACEHOLDERS.get(doc) ?? new Map<string, Look>();
  const key = `${el.localName}|${field.color}|${field.colorScheme}`;
  const known = looks.get(key);

  UA_PLACEHOLDERS.set(doc, looks);

  if (known !== undefined) {
    return known;
  }

  const holder = DOC.createElement(doc, "pomitka-probe");
  const control = DOC.createElement(doc, el.localName);

  control.setAttribute("placeholder", "x");

  control.setAttribute(
    "style",
    `color:${field.color};color-scheme:${field.colorScheme}`
  );

  holder.attachShadow({ mode: "open" }).append(control);
  DOC.documentElement(doc).append(holder);

  const look = placeholderLook(
    getComputedStyle(control, "::placeholder"),
    getComputedStyle(control)
  );

  holder.remove();
  looks.set(key, look);

  return look;
};

const browserLook = (
  el: Element,
  style: CSSStyleDeclaration
): "all" | "color" | "none" => {
  const field = getComputedStyle(el);
  const look = placeholderLook(style, field);
  const fallback = defaultPlaceholder(el, field);

  if (look.colour !== fallback.colour) {
    return "none";
  }

  return look.background === fallback.background ? "all" : "color";
};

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

const applies = (el: Element): boolean =>
  isField(el) &&
  matchesOf(el, ":placeholder-shown") &&
  !isDisabled(el) &&
  isRendered(el) &&
  !isInvisible(el);

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (!applies(el)) {
    return null;
  }

  const style = getComputedStyle(el, "::placeholder");
  const browser = browserLook(el, style);

  if (browser === "all") {
    return null;
  }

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
    reasons.push(SCHEME_REASON);
  }

  const [reason] = reasons;

  if (reason !== undefined) {
    return {
      data: { ...shape, color: toCss(fg.rgba), ratio: "?" },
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

  if (browser === "color") {
    return {
      data,
      reason: BROWSER_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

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

const placeholderFix = fixOf("placeholder");

const measuredHeadline = headlineOf("placeholder contrast");

const headline = (issue: Issue): string =>
  issue.data?.ratio === "?"
    ? "placeholder contrast unknown"
    : measuredHeadline(issue);

const hexOf = (css: string): string => {
  const parsed = parseColor(css);

  return parsed ? toHex(parsed.rgba) : css;
};

const valueOf = (code: string): string => {
  const declared = DECLARATION.exec(code)?.groups?.value ?? code;
  const wide = WIDE.exec(declared)?.groups;

  return wide === undefined
    ? declared
    : `${wide.space} ${(wide.channels ?? "").replaceAll(/\b0(?=\.)/gu, "")}`;
};

const hexLuminance = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(
    (at) => Number.parseInt(hex.slice(at, at + 2), 16) / BYTE
  );

  return luminance({ a: 1, b, g, r });
};

const darker = (from: string, to: string): boolean => {
  const parsed = parseColor(from);

  return parsed !== null && hexLuminance(to) < luminance(parsed.rgba);
};

const unknownCard = (issue: Issue): CardCopy => {
  const color = String(issue.data?.color ?? "");
  const reason = issue.reason ?? "";
  const scheme = reason === SCHEME_REASON;

  return {
    line: scheme
      ? "The background follows the color scheme"
      : `${reason.charAt(0).toUpperCase()}${reason.slice(1)}`,
    sheet: [
      ...(color === ""
        ? []
        : [
            {
              kind: "code",
              sign: "-",
              swatch: color,
              text: hexOf(color),
            } as const,
          ]),
      {
        kind: "note",
        text: scheme ? "check it in light and dark mode" : "check it by eye",
      },
    ],
  };
};

const card = (issue: Issue): CardCopy => {
  if (issue.data?.ratio === "?") {
    return unknownCard(issue);
  }

  const fg = String(issue.data?.fg);
  const was = {
    kind: "code",
    ratio: `${String(issue.data?.ratio)}:1`,
    sign: "-",
    swatch: fg,
    text: hexOf(fg),
  } as const;
  const suggestion = placeholderFix(issue);

  if (suggestion.code === undefined || suggestion.swatch === undefined) {
    return {
      line: "No color passes on this background",
      sheet: [was, { kind: "note", text: "change the field background" }],
    };
  }

  const verb = darker(fg, suggestion.swatch) ? "Darkened" : "Lightened";

  return {
    line:
      issue.reason === BROWSER_REASON
        ? "Keeps the browser's default color"
        : `${verb} just enough, on ::placeholder`,
    sheet: [
      was,
      {
        kind: "code",
        ratio: TO_RATIO.exec(suggestion.text)?.groups?.ratio,
        sign: "+",
        swatch: suggestion.swatch,
        text: valueOf(suggestion.code),
      },
    ],
  };
};

const fix = (issue: Issue): Fix => {
  const base = placeholderFix(issue);

  return base.code === undefined
    ? base
    : { ...base, code: `::placeholder { ${base.code} }` };
};

const evidence = (issue: Issue): Evidence => contrastEvidence(issue);

const placeholderContrast: Rule = {
  card,
  check,
  confirm,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Contrast?",
    family: "contrast",
    gate: { tags: ["input", "textarea"] },
    help: "darken the placeholder or lighten the field background until the ratio reaches the threshold.",
    id: RULE_ID,
    label: "placeholder",
    level: "aa",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "placeholder contrast is too low",
    wcag: "1.4.3",
  },
  scope: "element",
  value,
};

export { placeholderContrast };
