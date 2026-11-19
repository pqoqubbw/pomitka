import { DOC } from "../core/doc";
import { isRendered } from "../core/dom";
import { leadingNumber } from "../core/number";
import type { Data, Evidence, Finding, Fix, Issue, Rule } from "../types";

type Property = "letter-spacing" | "word-spacing" | "line-height";

const RULE_ID = "spacing";

const MINIMUM: Record<Property, number> = {
  "letter-spacing": 0.12,
  "line-height": 1.5,
  "word-spacing": 0.16,
};

const PROPERTIES: readonly Property[] = [
  "letter-spacing",
  "word-spacing",
  "line-height",
];

const EPSILON = 0.005;
const PRECISION = 100;

const NO_LETTER_SPACING =
  /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Mongolian}\p{Script=Nko}]/u;

const NO_WORD_SPACING =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

const ownText = (el: Element): string =>
  [...el.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? "")
    .join("")
    .trim();

const wraps = (el: Element): boolean => {
  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(el);

  const tops = new Set<number>();

  for (const rect of range.getClientRects()) {
    if (rect.width > 0 && rect.height > 0) {
      tops.add(Math.round(rect.top));
    }
  }

  return tops.size > 1;
};

const ratioOf = (
  property: Property,
  style: CSSStyleDeclaration
): number | null => {
  const size = leadingNumber(style.fontSize);
  const raw = style.getPropertyValue(property);

  if (!(size > 0)) {
    return null;
  }

  if (raw === "normal") {
    return property === "line-height" ? null : 0;
  }

  const value = leadingNumber(raw);

  return Number.isFinite(value) ? value / size : null;
};

const exempt = (property: Property, text: string): boolean =>
  (property === "letter-spacing" && NO_LETTER_SPACING.test(text)) ||
  (property === "word-spacing" && NO_WORD_SPACING.test(text));

const check = (el: Element): Finding[] => {
  if (!(el instanceof HTMLElement || el instanceof SVGElement)) {
    return [];
  }

  const inline = el.style;
  const text = ownText(el);

  if (text === "" || !isRendered(el)) {
    return [];
  }

  const computed = getComputedStyle(el);
  const findings: Finding[] = [];

  for (const property of PROPERTIES) {
    if (
      inline.getPropertyPriority(property) === "important" &&
      !exempt(property, text) &&
      (property !== "line-height" || wraps(el))
    ) {
      const ratio = ratioOf(property, computed);

      if (ratio !== null && ratio < MINIMUM[property] - EPSILON) {
        findings.push({
          data: {
            minimum: MINIMUM[property],
            property,
            ratio: Math.round(ratio * PRECISION) / PRECISION,
          },
          rule: RULE_ID,
          tier: "certain",
        });
      }
    }
  }

  return findings;
};

const propertyOf = (data: Data | undefined): string =>
  String(data?.property ?? "spacing");

const headline = (issue: Issue): string =>
  `${propertyOf(issue.data)} is locked below what readers may need`;

const value = (issue: Issue): string =>
  `${propertyOf(issue.data).replace("-spacing", "")} ${String(issue.data?.ratio ?? "")}`;

const fix = (issue: Issue): Fix => {
  const property = propertyOf(issue.data);

  return {
    text: `remove !important from ${property} in the style attribute, so readers can raise it to ${String(issue.data?.minimum ?? "")} times the font size`,
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["property", propertyOf(issue.data)],
    ["now", `${String(issue.data?.ratio ?? "")} × font size, !important`],
    ["readers may need", `${String(issue.data?.minimum ?? "")} × font size`],
  ],
});

const textSpacing: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "text",
    gate: { attrs: ["style"] },
    help: "an !important letter, word or line spacing in a style attribute stops readers from overriding it with their own styles.",
    id: RULE_ID,
    label: "text spacing",
    level: "aa",
    local: true,
    title: "text spacing can't be adjusted",
    wcag: "1.4.12",
  },
  scope: "element",
  value,
};

export { textSpacing };
