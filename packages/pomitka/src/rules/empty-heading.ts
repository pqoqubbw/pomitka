import { accessibleName, unsureName } from "../core/accname";
import { roleOf } from "../core/aria";
import { describe, hidesWords, isUnexposed, tagOf } from "../core/dom";
import { attrOf, closestOf } from "../core/el";
import { namedByGlyph } from "../core/icon-font";
import { recheckIn } from "../core/later";
import {
  GLYPH_LINE,
  GLYPH_REASON,
  GLYPHS,
  HIDDEN_WORDS_LINE,
  HIDDEN_WORDS_REASON,
  UNLOADED_LINE,
  UNLOADED_REASON,
} from "../core/reasons";
import { code, note } from "../core/sheet";
import { unloadedIn } from "../core/unloaded";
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

const RETYPE_MS = 3000;

const TIMER_SLACK_MS = 16;

type Blank = { since: number; stop: () => void };

const NAMED = new WeakMap<RuleContext, WeakMap<Element, Blank | null>>();

const namedIn = (ctx: RuleContext): WeakMap<Element, Blank | null> => {
  const named = NAMED.get(ctx) ?? new WeakMap<Element, Blank | null>();

  NAMED.set(ctx, named);

  return named;
};

const heard = (el: Element, ctx: RuleContext): void => {
  const named = namedIn(ctx);

  named.get(el)?.stop();
  named.set(el, null);
};

const blankFrom = (el: Element, ctx: RuleContext): Blank => {
  let cancel = recheckIn(ctx, RETYPE_MS, el, true);

  const blank: Blank = {
    since: performance.now(),
    stop: () => {
      cancel();
      typing.disconnect();
    },
  };
  const typing = new MutationObserver(() => {
    if (accessibleName(el).name !== "") {
      cancel();
      cancel = recheckIn(ctx, RETYPE_MS, el, false);
      blank.since = performance.now();
    }
  });

  typing.observe(el, { characterData: true, childList: true, subtree: true });

  return blank;
};

const retypes = (el: Element, ctx: RuleContext): boolean => {
  const named = namedIn(ctx);
  const known = named.get(el);

  if (known === undefined) {
    return false;
  }

  const blank = known ?? blankFrom(el, ctx);

  named.set(el, blank);

  if (performance.now() - blank.since < RETYPE_MS - TIMER_SLACK_MS) {
    return true;
  }

  blank.stop();

  return false;
};

const hasCustomElement = (el: Element): boolean =>
  [...el.querySelectorAll("*")].some((node) => node.localName.includes("-"));

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    roleOf(el) !== "heading" ||
    isUnexposed(el) ||
    closestOf(el, '[aria-busy="true" i]') !== null
  ) {
    return null;
  }

  const named = accessibleName(el);
  const { name, parked } = named;

  if (name !== "") {
    heard(el, ctx);

    return GLYPHS.test(name) || namedByGlyph(el, name, ctx)
      ? { reason: GLYPH_REASON, rule: RULE_ID, tier: "review" }
      : null;
  }

  const unloaded = unloadedIn(el);

  if (unloaded !== null) {
    return unloaded === "loading"
      ? null
      : { reason: UNLOADED_REASON, rule: RULE_ID, tier: "review" };
  }

  if (hidesWords(el)) {
    return { reason: HIDDEN_WORDS_REASON, rule: RULE_ID, tier: "review" };
  }

  const unsure = unsureName(el, named, ctx);

  if (unsure === null || retypes(el, ctx)) {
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

  if (issue.reason === UNLOADED_REASON) {
    return {
      line: UNLOADED_LINE,
      sheet: [note("check that the image loads")],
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
