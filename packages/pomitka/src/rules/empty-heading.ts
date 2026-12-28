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
import {
  GLYPH_LINE,
  GLYPH_REASON,
  GLYPHS,
  HIDDEN_WORDS_LINE,
  HIDDEN_WORDS_REASON,
} from "../core/reasons";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "empty-heading";

const VISIBLE_TEXT = /\S/u;

const SPOKE = new WeakSet<Element>();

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

const check = (el: Element): Finding | null => {
  if (
    roleOf(el) !== "heading" ||
    isAriaHidden(el) ||
    isInert(el) ||
    closestOf(el, '[aria-busy="true" i]') !== null
  ) {
    return null;
  }

  if (ownText(el)) {
    SPOKE.add(el);

    return null;
  }

  const { name, parked, unsure } = accessibleName(el);

  if (name !== "") {
    SPOKE.add(el);

    return GLYPHS.test(name) || namedByGlyph(el, name)
      ? { reason: GLYPH_REASON, rule: RULE_ID, tier: "review" }
      : null;
  }

  if (hidesWords(el)) {
    return { reason: HIDDEN_WORDS_REASON, rule: RULE_ID, tier: "review" };
  }

  if (SPOKE.has(el) && !VISIBLE_TEXT.test(el.textContent ?? "")) {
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

export { emptyHeading };
