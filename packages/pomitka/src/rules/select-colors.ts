import {
  conditionsHold,
  cssIndexOf,
  matchingIn,
  prepareCss,
  viewOf,
} from "../core/css-index";
import type { CssEntry } from "../core/css-index";
import { isAriaHidden, styleOf } from "../core/dom";
import { hasAttrOf } from "../core/el";
import { code } from "../core/sheet";
import type { CardCopy, Finding, Fix, Rule, RuleContext } from "../types";

const RULE_ID = "select-colors";

const ADAPTIVE =
  /^(?:inherit|initial|unset|revert|revert-layer|currentcolor|transparent|accentcolortext|buttontext|canvastext|fieldtext|graytext|highlighttext|linktext|marktext|selecteditemtext|visitedtext)$/iu;

const DYNAMIC = /var\(|light-dark\(|env\(|attr\(/iu;

const THEMED = /dark|light|theme|scheme|mode/iu;

const hasBackground = (entry: CssEntry): boolean => entry.background;

const keep = (entry: CssEntry): boolean =>
  entry.props.has("color") || hasBackground(entry);

const fixedColor = (value: string): boolean =>
  value !== "" && !ADAPTIVE.test(value) && !DYNAMIC.test(value);

const outsideScope = (el: Element, ctx: RuleContext): boolean =>
  ctx.shadowRootOf(el) !== null ||
  hasAttrOf(el, "part") ||
  (el instanceof HTMLElement && el.assignedSlot !== null);

const flips = (scheme: string): boolean => {
  const words = new Set(scheme.toLowerCase().split(/\s+/u));

  return words.has("light") && words.has("dark") && !words.has("only");
};

const inlineColor = (el: HTMLElement): string | null => {
  const color = el.style.getPropertyValue("color").trim();

  return color === "" ? null : color;
};

const inlineBackground = (el: HTMLElement): boolean =>
  el.style.getPropertyValue("background-color") !== "" ||
  el.style.getPropertyValue("background-image") !== "";

const scan = (el: Element, ctx: RuleContext): Finding | null => {
  if (!(el instanceof HTMLSelectElement)) {
    return null;
  }

  const style = styleOf(el);

  if (
    !flips(style.colorScheme) ||
    style.appearance.includes("base") ||
    outsideScope(el, ctx) ||
    inlineBackground(el)
  ) {
    return null;
  }

  const index = cssIndexOf(el, ctx);

  if (!index.complete) {
    return null;
  }

  const { hits, unsure } = matchingIn(el, viewOf(index, RULE_ID, keep));

  if (unsure.some(hasBackground) || hits.some(hasBackground)) {
    return null;
  }

  const colors = hits.filter(
    (entry) => entry.props.has("color") && entry.states.size === 0
  );

  if (
    colors.some(
      (entry) =>
        entry.mentions.scheme ||
        THEMED.test(entry.selector) ||
        !fixedColor(entry.props.get("color") ?? "")
    )
  ) {
    return null;
  }

  const inline = inlineColor(el);
  const authored =
    inline === null
      ? colors.some((entry) => conditionsHold(entry, ctx))
      : fixedColor(inline);

  return authored
    ? { data: { color: style.color }, rule: RULE_ID, tier: "improve" }
    : null;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const found = scan(el, ctx);

  return found === null || isAriaHidden(el) ? null : found;
};

const value = (): string => "no background";

const fix = (): Fix => ({
  code: "background-color: …;",
  text: "set a background color next to the text color, or use colors that follow color-scheme",
});

const headline = (): string => "options can turn light on light";

const card = (): CardCopy => ({
  line: "Text color is set, background isn't",
  sheet: [code("+", "background-color: …;")],
});

const selectColors: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-modes",
    gate: { tags: ["select"] },
    help: "only its text color is set, so on Windows and in dark mode the list can turn light on light",
    id: RULE_ID,
    label: "select colors",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "select can turn unreadable",
    wcag: "",
  },
  prepare: prepareCss,
  scope: "element",
  value,
};

export { selectColors };
