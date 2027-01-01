import {
  conditionsHold,
  cssIndexOf,
  matchingIn,
  prepareCss,
  viewOf,
} from "../core/css-index";
import type { CssEntry } from "../core/css-index";
import { DOC } from "../core/doc";
import { hasOwnText, styleOf } from "../core/dom";
import { nodeAfter, parentOf } from "../core/el";
import { hasPrefix } from "../core/native";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "hover-shift";

const NAMED_WEIGHTS: ReadonlyMap<string, number> = new Map([
  ["bold", 700],
  ["normal", 400],
]);

const INLINE = new Set(["inline", "inline-block"]);

const SHIFTING_ALIGN = new Set(["center", "-webkit-center", "end", "right"]);

const SIZE_PROPS = [
  "flex-basis",
  "inline-size",
  "min-inline-size",
  "min-width",
  "width",
];

const WIDTH_STYLE = [
  "width",
  "minWidth",
  "inlineSize",
  "minInlineSize",
] as const;

const SPACING_PROPS = [
  "font-variation-settings",
  "letter-spacing",
  "word-spacing",
];

const AUTO = new Set(["", "auto", "initial", "unset", "0", "0px"]);

const MIN_SHIFT = 0.5;

const NO_LOOKUP = { hits: [], unsure: [] };

const TEXT_MAX = 200;

const canvas: { context: CanvasRenderingContext2D | null; tried: boolean } = {
  context: null,
  tried: false,
};

const weightOf = (value: string | undefined): number | null => {
  if (value === undefined) {
    return null;
  }

  const named = NAMED_WEIGHTS.get(value.trim().toLowerCase());

  if (named !== undefined) {
    return named;
  }

  const number = Number(value.trim());

  return Number.isFinite(number) && number >= 1 && number <= 1000
    ? number
    : null;
};

const keep = (entry: CssEntry): boolean =>
  entry.states.size === 1 &&
  entry.states.has("hover") &&
  entry.pseudo === "" &&
  entry.subject !== null &&
  weightOf(entry.props.get("font-weight")) !== null &&
  SPACING_PROPS.every((name) => !entry.props.has(name));

const keepSize = (entry: CssEntry): boolean =>
  entry.pseudo === "" &&
  SIZE_PROPS.some((name) => !AUTO.has(entry.props.get(name) ?? ""));

const contextOf = (doc: Document): CanvasRenderingContext2D | null => {
  if (!canvas.tried) {
    canvas.tried = true;

    try {
      canvas.context = DOC.createTag(doc, "canvas").getContext("2d");
    } catch {
      canvas.context = null;
    }
  }

  return canvas.context;
};

const MEASURED = new Map<string, boolean>();

const MEASURED_MAX = 4096;

const widthAt = (
  context: CanvasRenderingContext2D,
  font: string,
  text: string
): number => {
  context.font = font;

  return context.measureText(text).width;
};

const shifts = (
  el: Element,
  style: CSSStyleDeclaration,
  rest: number,
  hover: number,
  ctx: RuleContext
): boolean => {
  const context = contextOf(ctx.doc);
  const text = (el.textContent ?? "").trim().slice(0, TEXT_MAX);

  if (!context || text === "") {
    return false;
  }

  const face = `${style.fontSize} ${style.fontFamily}`;
  const italic = style.fontStyle;
  const font = (weight: number): string => `${italic} ${weight} ${face}`;
  const key = `${font(rest)}|${String(hover)}|${text}`;
  const known = MEASURED.get(key);

  if (known !== undefined) {
    return known;
  }

  const value =
    Math.abs(
      widthAt(context, font(hover), text) - widthAt(context, font(rest), text)
    ) >= MIN_SHIFT;

  if (MEASURED.size >= MEASURED_MAX) {
    MEASURED.clear();
  }

  MEASURED.set(key, value);

  return value;
};

const hasNeighbor = (el: Element): boolean => {
  for (let node = nodeAfter(el); node; node = nodeAfter(node)) {
    if (
      node.nodeType === Node.TEXT_NODE &&
      (node.textContent ?? "").trim() !== ""
    ) {
      return true;
    }

    if (node instanceof Element) {
      return hasPrefix(styleOf(node).display, "inline");
    }
  }

  const parent = parentOf(el);

  return (
    parent !== null && SHIFTING_ALIGN.has(getComputedStyle(parent).textAlign)
  );
};

const fixedWidth = (el: Element, ctx: RuleContext): boolean => {
  if (
    el instanceof HTMLElement &&
    WIDTH_STYLE.some((name) => !AUTO.has(el.style[name]))
  ) {
    return true;
  }

  const index = cssIndexOf(el, ctx);

  if (!index.complete) {
    return true;
  }

  const sized = matchingIn(el, viewOf(index, `${RULE_ID}:size`, keepSize));

  return sized.hits.length > 0 || sized.unsure.length > 0;
};

const keepPseudo = (entry: CssEntry): boolean =>
  entry.pseudo !== "" && entry.props.has("content");

const pseudoAuthored = (el: Element, ctx: RuleContext): boolean => {
  const index = cssIndexOf(el, ctx);

  if (!index.complete || el.localName === "q") {
    return true;
  }

  const view = viewOf(index, `${RULE_ID}:pseudo`, keepPseudo);

  if (view.size === 0) {
    return false;
  }

  const { hits, unsure } = matchingIn(el, view);

  return hits.length > 0 || unsure.length > 0;
};

const reserved = (el: Element, ctx: RuleContext): boolean =>
  pseudoAuthored(el, ctx) &&
  ["::before", "::after"].some((pseudo) => {
    const { content } = getComputedStyle(el, pseudo);

    return content !== "none" && content !== "normal";
  });

const hoverWeight = (
  hits: readonly CssEntry[],
  rest: number,
  ctx: RuleContext
): number | null => {
  for (const entry of hits) {
    const weight = weightOf(entry.props.get("font-weight"));

    if (weight !== null && weight !== rest && conditionsHold(entry, ctx)) {
      return weight;
    }
  }

  return null;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const style = styleOf(el);
  const { display } = style;

  if (!INLINE.has(display) || !hasOwnText(el)) {
    return null;
  }

  const view = viewOf(cssIndexOf(el, ctx), RULE_ID, keep);
  const { hits } = view.size === 0 ? NO_LOOKUP : matchingIn(el, view);

  if (hits.length === 0) {
    return null;
  }

  const rest = Number(style.fontWeight);
  const hover = hoverWeight(hits, rest, ctx);

  if (
    hover === null ||
    !Number.isFinite(rest) ||
    style.fontVariationSettings !== "normal" ||
    (display === "inline-block" && fixedWidth(el, ctx)) ||
    !hasNeighbor(el) ||
    reserved(el, ctx) ||
    !shifts(el, style, rest, hover, ctx)
  ) {
    return null;
  }

  return {
    data: { hover, rest },
    rule: RULE_ID,
    tier: "improve",
  };
};

const bolder = (issue: Issue): boolean =>
  Number(issue.data?.hover) > Number(issue.data?.rest);

const headline = (issue: Issue): string =>
  bolder(issue)
    ? "bold on hover shifts nearby text"
    : "lighter on hover shifts nearby text";

const value = (): string => "bold on hover";

const fix = (issue: Issue): Fix => ({
  code: `font-weight: ${String(issue.data?.rest ?? 400)};`,
  text: "keep the weight on hover and change the color or underline instead",
});

const card = (issue: Issue): CardCopy => ({
  line: "Kept the resting weight on hover",
  sheet: [
    code("-", `font-weight: ${String(issue.data?.hover)};`),
    code("+", `font-weight: ${String(issue.data?.rest ?? 400)};`),
    note("mark hover with an underline"),
  ],
});

const hoverShift: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-layout",
    help: "bold on hover makes the label wider and pushes its neighbors.",
    id: RULE_ID,
    label: "hover shift",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "hover shifts the text",
    wcag: "",
  },
  prepare: prepareCss,
  scope: "element",
  value,
};

export { hoverShift };
