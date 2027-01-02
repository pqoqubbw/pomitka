import {
  contrastRatio,
  luminance,
  parseColor,
  ratioText,
  toCss,
  hexOf,
} from "../core/color";
import type { ParsedColor } from "../core/color";
import { besideVeils, veiled } from "../core/cover";
import {
  isDisabled,
  isInvisible,
  isRendered,
  isUnexposed,
  probeControl,
  tagOf,
} from "../core/dom";
import { attrOf, matchesOf } from "../core/el";
import { visibleShadow } from "../core/fills";
import { HUMAN_TEXT, WIDE_COLOR } from "../core/keywords";
import { leadingNumber } from "../core/number";
import { placeholderOf } from "../core/placeholder";
import { SCHEME_REASON } from "../core/reasons";
import { typedSpan } from "../core/typed";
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
  MATCHED_REASON,
  blendsIn,
  FAINT_REASON,
  THRESHOLDS,
  aloneLine,
  asReveal,
  axisOf,
  backgroundNote,
  barelyThere,
  canvasColor,
  chainOf,
  compose,
  evidence as contrastEvidence,
  fixOf,
  headlineOf,
  isLarge,
  reviewLine,
  suggestionOf,
  throughFaint,
  underOwnFloor,
  unknownCard as contrastUnknownCard,
  value,
  PSEUDO_REASON,
  variantsOf,
  verdict,
  walkText,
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

const BROWSER_REASON = "the placeholder keeps the browser's default color";

const DECLARATION = /^color:\s*(?<value>.+?);?$/u;

const BYTE = 255;

const NORMAL_WEIGHT = 400;
const MIN_SIDE = 1;
const CENTS = 100;

const UA_PLACEHOLDERS = new WeakMap<Document, Map<string, Look>>();

type Look = { color: string; background: string };

const placeholderLook = (
  style: CSSStyleDeclaration,
  field: CSSStyleDeclaration
): Look => ({
  background: `${field.backgroundColor}|${field.backgroundImage}`,
  color: `${style.color}|${style.opacity}`,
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

  const look = probeControl(
    doc,
    el.localName,
    (control) => {
      control.setAttribute("placeholder", "x");

      control.setAttribute(
        "style",
        `color:${field.color};color-scheme:${field.colorScheme}`
      );
    },
    (control) =>
      placeholderLook(
        getComputedStyle(control, "::placeholder"),
        getComputedStyle(control)
      )
  );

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

  if (look.color !== fallback.color) {
    return "none";
  }

  return look.background === fallback.background ? "all" : "color";
};

const isField = (el: Element): boolean => {
  if (el instanceof HTMLTextAreaElement) {
    return HUMAN_TEXT.test(placeholderOf(el));
  }

  return (
    el instanceof HTMLInputElement &&
    TEXT_TYPES.has(el.type) &&
    HUMAN_TEXT.test(placeholderOf(el))
  );
};

const REASONS = {
  shadow: "the placeholder has a shadow",
  stroke: "the placeholder has a stroke",
};

const LINES: Record<string, string> = {
  [REASONS.shadow]: "The placeholder has a shadow",
  [REASONS.stroke]: "The placeholder has a stroke",
};

const reasonsOf = (style: CSSStyleDeclaration): string[] => {
  const reasons: string[] = [];

  if (visibleShadow(style.textShadow)) {
    reasons.push(REASONS.shadow);
  }

  if (
    style.webkitTextStrokeWidth &&
    leadingNumber(style.webkitTextStrokeWidth) > 0
  ) {
    reasons.push(REASONS.stroke);
  }

  return reasons;
};

const applies = (el: Element): boolean =>
  isField(el) &&
  matchesOf(el, ":placeholder-shown") &&
  !isDisabled(el) &&
  !isUnexposed(el) &&
  isRendered(el) &&
  !isInvisible(el);

const SCALE_SLACK = 0.5;

const RIGHT_TO_LEFT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;

const px = (length: string): number => leadingNumber(length) || 0;

const LINE_ROOM = 1.5;

const lineOf = (
  el: Element,
  shown: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): number | null =>
  tagOf(el) === "input"
    ? Math.max(
        px(shown.lineHeight),
        px(style.lineHeight),
        px(shown.fontSize) * LINE_ROOM
      )
    : null;

const textBoxOf = (
  el: Element,
  shown: CSSStyleDeclaration,
  rect: DOMRect
): DOMRect => {
  const style = getComputedStyle(el);

  if (
    px(shown.textIndent) < 0 ||
    !(el instanceof HTMLElement) ||
    Math.abs(el.offsetWidth - rect.width) > SCALE_SLACK ||
    Math.abs(el.offsetHeight - rect.height) > SCALE_SLACK ||
    style.direction !== "ltr" ||
    (attrOf(el, "dir") ?? "").toLowerCase() === "auto" ||
    RIGHT_TO_LEFT.test(attrOf(el, "placeholder") ?? "") ||
    px(style.textIndent) < 0
  ) {
    return rect;
  }

  const line = lineOf(el, shown, style);
  const left = px(style.borderLeftWidth) + px(style.paddingLeft);
  const right =
    px(style.borderRightWidth) + (line === null ? 0 : px(style.paddingRight));
  const top = px(style.borderTopWidth);
  const bottom = px(style.borderBottomWidth);
  const width = rect.width - left - right;
  const height = rect.height - top - bottom;

  if (width <= 0 || height <= 0) {
    return rect;
  }

  const room = height - px(style.paddingTop) - px(style.paddingBottom);

  const box =
    line === null || room <= line
      ? new DOMRect(rect.left + left, rect.top + top, width, height)
      : new DOMRect(
          rect.left + left,
          rect.top + top + px(style.paddingTop) + (room - line) / 2,
          width,
          line
        );

  return el instanceof HTMLInputElement
    ? typedSpan(el, el.placeholder, shown, box)
    : box;
};

type Side = {
  colors: ReturnType<typeof compose>;
  ratio: number;
  walked: ReturnType<typeof walkText>;
};

const sidesOf = (
  chain: Element[],
  fg: ParsedColor["rgba"],
  walked: ReturnType<typeof walkText>,
  { canvas, ctx }: { canvas: ReturnType<typeof canvasColor>; ctx: RuleContext }
): Side[] =>
  variantsOf(walked)
    .map((variant) => {
      const colors = compose(chain, fg, canvas, ctx, variant);

      return {
        colors,
        ratio: contrastRatio(colors.fg, colors.bg),
        walked: variant,
      };
    })
    .toSorted((a, b) => b.ratio - a.ratio);

const bestOf = (
  sides: readonly Side[],
  need: number
): Side | "mixed" | null => {
  const [best] = sides;

  if (
    best === undefined ||
    sides.some((side) => Number.isNaN(side.ratio)) ||
    sides.every((side) => side.ratio >= need)
  ) {
    return null;
  }

  return best.ratio >= need ? "mixed" : best;
};

const inkOpacity = (style: CSSStyleDeclaration): number => {
  const opacity = Number(style.opacity);

  return Number.isNaN(opacity) ? 1 : opacity;
};

const marked = (
  el: Element,
  finding: Finding,
  look: { style: CSSStyleDeclaration; words: DOMRect },
  ctx: RuleContext
): Finding => ({
  ...finding,
  ...(blendsIn(el, finding, look, ctx) ? { confirm: true } : {}),
  rule: RULE_ID,
});

const findingFor = (el: Element, ctx: RuleContext): Finding | null => {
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

  const alpha = parsed.rgba.a * inkOpacity(style);
  const drawn = reasonsOf(style);

  if (alpha === 0 && drawn.length === 0) {
    return null;
  }

  const fg: ParsedColor = {
    ...parsed,
    rgba: { ...parsed.rgba, a: alpha },
  };
  const chain = chainOf(el, ctx);
  const textRect = textBoxOf(el, style, rect);
  const walked = walkText(chain, textRect, ctx);

  if (walked.hidden) {
    return null;
  }

  const weight = Math.trunc(Number(style.fontWeight)) || NORMAL_WEIGHT;
  const need = isLarge(size, weight)
    ? THRESHOLDS[ctx.target].large
    : THRESHOLDS[ctx.target].normal;
  const shape = { need, size: Math.round(size), weight };
  const canvas = canvasColor(ctx);
  const reasons = [...drawn, ...walked.reasons];

  if (!walked.opaque && canvas.unknown) {
    reasons.push(SCHEME_REASON);
  }

  const [reason] = reasons;
  const unknown = (why: string): Finding => ({
    data: { ...shape, color: toCss(fg.rgba), ratio: "?" },
    reason: why,
    rule: RULE_ID,
    tier: "review",
  });

  if (reason !== undefined) {
    return unknown(reason);
  }

  const best = bestOf(sidesOf(chain, fg.rgba, walked, { canvas, ctx }), need);

  if (best === null) {
    return null;
  }

  if (best === "mixed") {
    return unknown(PSEUDO_REASON);
  }

  const { colors, ratio } = best;

  const data: Data = {
    ...shape,
    bg: toCss(colors.bg),
    fg: toCss(colors.fg),
    ratio: Math.floor(ratio * CENTS) / CENTS,
  };

  if (browser === "color") {
    const aa = isLarge(size, weight)
      ? THRESHOLDS.aa.large
      : THRESHOLDS.aa.normal;

    return {
      data,
      reason: BROWSER_REASON,
      rule: RULE_ID,
      tier: "review",
      ...(ratio < aa ? {} : { level: "aaa" as const, wcag: "1.4.6" }),
    };
  }

  const finding = verdict(
    { axis: axisOf(style), el, fg, size, textRect, weight },
    ratio,
    data,
    best.walked,
    ctx,
    underOwnFloor(el, textRect, chain, ctx)
  );

  return finding && marked(el, finding, { style, words: textRect }, ctx);
};

const checkBare = (el: Element, ctx: RuleContext): Finding | null =>
  !applies(el) || barelyThere(el) || veiled(el, ctx)
    ? null
    : throughFaint(
        el,
        findingFor(el, ctx),
        {
          again: () => findingFor(el, ctx),
          ask: (found) => asReveal(found, FAINT_REASON),
        },
        ctx
      );

const check = (el: Element, ctx: RuleContext): Finding | null =>
  besideVeils(el, ctx, () => checkBare(el, ctx));

const confirm = (): string => MATCHED_REASON;

const placeholderFix = fixOf("placeholder");

const measuredHeadline = headlineOf("placeholder contrast");

const headline = (issue: Issue): string =>
  issue.data?.ratio === "?"
    ? "placeholder contrast unknown"
    : measuredHeadline(issue);

const valueOf = (code: string): string => {
  const declared = DECLARATION.exec(code)?.groups?.value ?? code;
  const wide = WIDE_COLOR.exec(declared)?.groups;

  return wide === undefined
    ? declared
    : `${wide.space} ${(wide.channels ?? "").replace(/\b0(?=\.)/gu, "")}`;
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
  const base = contrastUnknownCard(issue);
  const line = LINES[issue.reason ?? ""];

  return line === undefined ? base : { ...base, line };
};

const reasonLine = (issue: Issue): string | null =>
  issue.reason === BROWSER_REASON
    ? "Uses the browser's default color"
    : reviewLine(issue);

const card = (issue: Issue): CardCopy => {
  if (issue.data?.ratio === "?") {
    return unknownCard(issue);
  }

  const fg = String(issue.data?.fg);
  const was = {
    kind: "code",
    ratio: ratioText(Number(issue.data?.ratio)),
    sign: "-",
    swatch: fg,
    text: hexOf(fg),
  } as const;
  const suggestion = suggestionOf(issue);

  if (suggestion === null) {
    return {
      line: reasonLine(issue) ?? aloneLine("placeholder"),
      sheet: [was, backgroundNote(fg, String(issue.data?.bg))],
    };
  }

  return {
    line:
      reasonLine(issue) ??
      `${darker(fg, suggestion.hex) ? "Darkened" : "Lightened"} just enough, on ::placeholder`,
    sheet: [
      was,
      {
        kind: "code",
        ratio: ratioText(suggestion.ratio),
        sign: "+",
        swatch: suggestion.hex,
        text: valueOf(suggestion.css),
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
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "placeholder contrast is too low",
    wcag: "1.4.3",
  },
  scope: "element",
  value,
};

export { placeholderContrast };
