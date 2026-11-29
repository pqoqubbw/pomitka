import { DOC } from "../core/doc";
import { isRendered } from "../core/dom";
import { lazy } from "../core/lazy";
import { leadingNumber } from "../core/number";
import { replaced } from "../core/sheet";
import type {
  CardCopy,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
} from "../types";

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

const INHERITING = new Set(["inherit", "unset", "revert", "revert-layer"]);

const NORMAL_LINE = new Set(["normal", "initial"]);

const EPSILON = 0.005;
const PRECISION = 100;

const NO_LETTER_SPACING = lazy(
  () =>
    /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Mongolian}\p{Script=Nko}]/u
);

const NO_WORD_SPACING = lazy(
  () =>
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u
);

const ownText = (el: Element): string =>
  [...el.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? "")
    .join("")
    .trim();

const lineTops = (el: Element): number[] => {
  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(el);

  const tops = new Map<number, number>();

  for (const rect of range.getClientRects()) {
    if (rect.width > 0 && rect.height > 0) {
      const key = Math.round(rect.top);

      tops.set(key, Math.min(tops.get(key) ?? rect.top, rect.top));
    }
  }

  return [...tops.values()].toSorted((first, second) => first - second);
};

const offscreen = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();
  const view = el.ownerDocument.defaultView;

  return (
    rect.bottom + (view?.scrollY ?? 0) <= 0 ||
    rect.right + (view?.scrollX ?? 0) <= 0
  );
};

const normalLineRatio = (
  el: Element,
  style: CSSStyleDeclaration,
  tops: readonly number[]
): number | null => {
  const size = leadingNumber(style.fontSize);
  const [first] = tops;
  const last = tops.at(-1);

  if (
    el.firstElementChild !== null ||
    !(size > 0) ||
    first === undefined ||
    last === undefined ||
    tops.length < 2
  ) {
    return null;
  }

  return (last - first) / (tops.length - 1) / size;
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
  (property === "letter-spacing" && NO_LETTER_SPACING().test(text)) ||
  (property === "word-spacing" && NO_WORD_SPACING().test(text));

const check = (el: Element): Finding[] => {
  if (!(el instanceof HTMLElement || el instanceof SVGElement)) {
    return [];
  }

  const inline = el.style;
  const text = ownText(el);

  if (text === "" || !isRendered(el) || offscreen(el)) {
    return [];
  }

  const computed = getComputedStyle(el);
  const findings: Finding[] = [];

  for (const property of PROPERTIES) {
    const declared = inline.getPropertyValue(property).trim().toLowerCase();
    const locked =
      inline.getPropertyPriority(property) === "important" &&
      !INHERITING.has(declared) &&
      !exempt(property, text);
    const tops = locked && property === "line-height" ? lineTops(el) : [];

    if (locked && (property !== "line-height" || tops.length > 1)) {
      const ratio =
        property === "line-height" && NORMAL_LINE.has(declared)
          ? normalLineRatio(el, computed, tops)
          : ratioOf(property, computed);

      if (ratio !== null && ratio < MINIMUM[property] - EPSILON) {
        findings.push({
          data: {
            declared,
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

const amount = (property: string, ratio: Data[string] | undefined): string =>
  `${String(ratio ?? "")}${property === "line-height" ? "" : "em"}`;

const headline = (issue: Issue): string => {
  const property = propertyOf(issue.data);

  return `!important blocks user ${property}`;
};

const value = (): string => "locked spacing";

const fix = (issue: Issue): Fix => {
  const property = propertyOf(issue.data);

  return {
    text: `remove !important from ${property} in the style attribute, so readers can raise it to ${amount(property, issue.data?.minimum)}`,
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

const card = (issue: Issue): CardCopy => {
  const property = propertyOf(issue.data);
  const declared = String(issue.data?.declared ?? "");

  return {
    line: `Unlocked so readers can set ${amount(property, issue.data?.minimum)}`,
    sheet: replaced(
      `${property}: ${declared} !important;`,
      `${property}: ${declared};`
    ),
  };
};

const textSpacing: Rule = {
  card,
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
    source: "WCAG 2.2",
    tier: "certain",
    title: "text spacing is locked",
    wcag: "1.4.12",
  },
  scope: "element",
  value,
};

export { textSpacing };
