import { clipsAll, isAriaHidden, styleOf } from "../core/dom";
import { attrOf, hasAttrOf, matchesOf } from "../core/el";
import { leadingNumber } from "../core/number";
import type {
  CardCopy,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "input-zoom-ios";

const PHONE_KEY = `${RULE_ID}:phone`;

const MIN_SIZE = 16;

const PHONE_WIDTH = 500;

const SNAPPED_SELECT_SIZES = new Set([11, 13]);

const TEXT_TYPES = new Set([
  "",
  "text",
  "search",
  "email",
  "tel",
  "url",
  "password",
  "number",
]);

const KNOWN_TYPES = new Set([
  ...TEXT_TYPES,
  "button",
  "checkbox",
  "color",
  "date",
  "datetime-local",
  "file",
  "hidden",
  "image",
  "month",
  "radio",
  "range",
  "reset",
  "submit",
  "time",
  "week",
]);

const typeOf = (el: Element): string => {
  const type = (attrOf(el, "type") ?? "").trim().toLowerCase();

  return KNOWN_TYPES.has(type) ? type : "";
};

const takesText = (el: Element): boolean => {
  const tag = el.localName;

  if (tag === "input") {
    return TEXT_TYPES.has(typeOf(el));
  }

  return tag === "textarea" || tag === "select";
};

const offPage = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();
  const view = el.ownerDocument.defaultView;

  return (
    rect.width <= 1 ||
    rect.height <= 1 ||
    rect.right + (view?.scrollX ?? 0) <= 0 ||
    rect.bottom + (view?.scrollY ?? 0) <= 0
  );
};

const snapped = (style: CSSStyleDeclaration, size: number): boolean => {
  const appearance =
    style.getPropertyValue("appearance") ||
    style.getPropertyValue("-webkit-appearance");

  return appearance !== "none" && SNAPPED_SELECT_SIZES.has(size);
};

const atPhoneWidth = (el: Element): boolean => {
  const view = el.ownerDocument.defaultView;

  return view !== null && view.innerWidth > 0 && view.innerWidth <= PHONE_WIDTH;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    !ctx.slice(PHONE_KEY, () => atPhoneWidth(el)) ||
    el.namespaceURI !== "http://www.w3.org/1999/xhtml" ||
    !takesText(el) ||
    matchesOf(el, ":disabled") ||
    (el.localName !== "select" && hasAttrOf(el, "readonly"))
  ) {
    return null;
  }

  const style = styleOf(el);
  const size = leadingNumber(style.fontSize);

  if (!(size > 0 && size < MIN_SIZE) || clipsAll(style)) {
    return null;
  }

  if (el.localName === "select" && snapped(style, size)) {
    return null;
  }

  if (isAriaHidden(el) || offPage(el)) {
    return null;
  }

  return {
    data: { size: Math.round(size * 100) / 100 },
    rule: RULE_ID,
    tier: "improve",
  };
};

const value = (issue: Issue): string => `${String(issue.data?.size)} px text`;

const fix = (): Fix => ({
  code: "font-size: 16px;",
  text: "set the field's text to at least 16 px so Safari keeps the page still on focus",
});

const headline = (issue: Issue): string =>
  `font ${String(issue.data?.size)} px, needs 16 px on iPhone`;

const card = (issue: Issue): CardCopy => ({
  line: "Enlarged so Safari skips the zoom",
  sheet: [
    {
      kind: "code",
      sign: "-",
      text: `font-size: ${String(issue.data?.size)}px;`,
    },
    { kind: "code", sign: "+", text: "font-size: 16px;" },
  ],
});

const inputZoomIos: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-touch",
    gate: { tags: ["input", "textarea", "select"] },
    help: "its text is under 16 px, so Safari zooms in when the field gets focus",
    id: RULE_ID,
    label: "input zoom on iPhone",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "field zooms the page on iPhone",
    wcag: "",
  },
  scope: "element",
  value,
};

export { inputZoomIos };
