import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import {
  describe,
  hidesWords,
  isAriaHidden,
  isInert,
  tagOf,
} from "../core/dom";
import { attrOf, closestOf } from "../core/el";
import { namedByGlyph } from "../core/icon-font";
import { HUMAN_TEXT } from "../core/keywords";
import { recheckQuietly } from "../core/later";
import {
  GLYPH_LINE,
  GLYPH_REASON,
  GLYPHS,
  HIDDEN_WORDS_LINE,
  HIDDEN_WORDS_REASON,
} from "../core/reasons";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "empty-heading";

const VISIBLE_TEXT = /\S/u;

const PICTURES = "canvas, img, input, object, svg, video";

const RETYPE_MS = 3000;

type Spoken = WeakMap<Element, number | null>;

const SPOKEN = new WeakMap<RuleContext, Spoken>();

const spokenOf = (ctx: RuleContext): Spoken => {
  const spoken: Spoken = SPOKEN.get(ctx) ?? new WeakMap();

  SPOKEN.set(ctx, spoken);

  return spoken;
};

const hasWords = (el: Element): boolean =>
  HUMAN_TEXT.test(el.textContent ?? "");

const showsPicture = (el: Element): boolean =>
  [...el.querySelectorAll(PICTURES)].some(
    (picture) => closestOf(picture, '[aria-hidden="true" i]') === null
  );

const heard = (el: Element, ctx: RuleContext): void => {
  if (hasWords(el)) {
    spokenOf(ctx).set(el, null);
  }
};

const retypes = (el: Element, ctx: RuleContext): boolean => {
  const spoken = spokenOf(ctx);
  const since = spoken.get(el);

  if (since === undefined || hasWords(el) || showsPicture(el)) {
    return false;
  }

  const now = performance.now();
  const left = (since ?? now) + RETYPE_MS - now;

  if (left <= 0) {
    return false;
  }

  spoken.set(el, since ?? now);
  recheckQuietly(ctx, left, el);

  return true;
};

const ownText = (el: Element): boolean =>
  !el.hasAttribute("aria-label") &&
  !el.hasAttribute("aria-labelledby") &&
  [...el.childNodes].some((node) => {
    const text =
      node.nodeType === Node.TEXT_NODE ? (node.textContent ?? "").trim() : "";

    return VISIBLE_TEXT.test(text) && !GLYPHS.test(text);
  });

const hasCustomElement = (el: Element): boolean =>
  [...el.querySelectorAll("*")].some((node) => node.localName.includes("-"));

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    roleOf(el) !== "heading" ||
    isAriaHidden(el) ||
    isInert(el) ||
    closestOf(el, '[aria-busy="true" i]') !== null
  ) {
    return null;
  }

  heard(el, ctx);

  if (ownText(el)) {
    return null;
  }

  const { name, parked, unsure } = accessibleName(el);

  if (name !== "") {
    return GLYPHS.test(name) || namedByGlyph(el, name)
      ? { reason: GLYPH_REASON, rule: RULE_ID, tier: "review" }
      : null;
  }

  if (hidesWords(el)) {
    return { reason: HIDDEN_WORDS_REASON, rule: RULE_ID, tier: "review" };
  }

  if (retypes(el, ctx)) {
    return null;
  }

  return unsure || parked || hasCustomElement(el)
    ? {
        reason: "the text may come from shadow dom or generated content",
        rule: RULE_ID,
        tier: "review",
      }
    : { rule: RULE_ID, tier: "certain" };
};

const headline = (issue: Issue): string =>
  issue.reason === GLYPH_REASON
    ? "heading with only an icon font character"
    : "empty heading";

const card = (issue: Issue): CardCopy => {
  const tag = tagOf(issue.el);
  const remove = /^h[1-6]$/u.test(tag) ? tag : "it";
  const labelledby = attrOf(issue.el, "aria-labelledby");
  const label = attrOf(issue.el, "aria-label");

  if (issue.reason === HIDDEN_WORDS_REASON) {
    return {
      line: HIDDEN_WORDS_LINE,
      sheet: [note("check that the text shows up")],
    };
  }

  if (issue.reason === GLYPH_REASON) {
    return {
      line: GLYPH_LINE,
      sheet: [note(`add text or remove ${remove}`)],
    };
  }

  if (issue.tier === "review") {
    return {
      line: "Its text may come from shadow DOM",
      sheet: [note("check what a screen reader says")],
    };
  }

  if (labelledby !== null) {
    return {
      line: "Its label points at empty text",
      sheet: [
        code("", `aria-labelledby="${labelledby}"`),
        note(`point it at text or remove ${remove}`),
      ],
    };
  }

  return {
    line:
      label === null ? "It has no text to announce" : "Its aria-label is empty",
    sheet: [
      code("", label === null ? `<${tag}></${tag}>` : `aria-label="${label}"`),
      note(`add text or remove ${remove}`),
    ],
  };
};

const value = (): string => "empty heading";

const fix = (): Fix => ({
  text: "give the heading text, or remove it if it only adds space",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [["where", describe(issue.el)]],
});

const emptyHeading: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Heading?",
    family: "structure",
    help: "screen reader users jump between headings, and an empty one announces nothing.",
    id: RULE_ID,
    label: "heading",
    level: "a",
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "heading has no text",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { emptyHeading, RETYPE_MS };
