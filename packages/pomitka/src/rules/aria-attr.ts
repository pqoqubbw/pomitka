import { accessibleName } from "../core/accname";
import { ATTRS } from "../core/aria";
import { closest } from "../core/closest";
import { describe, isUnexposed } from "../core/dom";
import { attrOf } from "../core/el";
import { hasPrefix } from "../core/native";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-attr";

const DRAFT_ATTRS = new Set(["aria-actions"]);

const NAMING = new Set(["aria-label", "aria-labelledby"]);

const UNLISTED_REASON = "it isn't in WAI-ARIA 1.2 yet, only in newer drafts";

const scan = (el: Element): Finding[] | null => {
  let out: Finding[] | null = null;

  for (const attribute of el.getAttributeNames()) {
    if (hasPrefix(attribute, "aria-") && !ATTRS[attribute]) {
      out ??= [];

      out.push(
        DRAFT_ATTRS.has(attribute)
          ? {
              data: { attribute },
              reason: UNLISTED_REASON,
              rule: RULE_ID,
              source: "ARIA 1.3 ED",
              tier: "review",
            }
          : { data: { attribute }, rule: RULE_ID, tier: "certain" }
      );
    }
  }

  return out;
};

const check = (el: Element): Finding[] | null => {
  const found = scan(el);

  return found === null || isUnexposed(el) ? null : found;
};

const headline = (issue: Issue): string =>
  issue.tier === "review"
    ? `draft attribute ${issue.data?.attribute}`
    : `unknown attribute ${issue.data?.attribute}`;

const value = (issue: Issue): string => String(issue.data?.attribute);

const fix = (issue: Issue): Fix => {
  const guess = closest(String(issue.data?.attribute), Object.keys(ATTRS));

  return guess === null
    ? { text: "the browser ignores unknown attributes, check the spelling" }
    : { code: guess, text: `rename it to ${guess}` };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.attribute)],
    ["where", describe(issue.el)],
  ],
});

const card = (issue: Issue): CardCopy => {
  const attribute = String(issue.data?.attribute);
  const written = `="${attrOf(issue.el, attribute) ?? ""}"`;

  if (issue.tier === "review") {
    return {
      line: "Only ARIA drafts define it so far",
      sheet: [
        code("", `${attribute}${written}`),
        note("fine once browsers support it"),
      ],
    };
  }

  const guess = closest(attribute, Object.keys(ATTRS));

  return {
    line:
      guess !== null &&
      NAMING.has(guess) &&
      accessibleName(issue.el).name === ""
        ? "Browsers skip it, so no name"
        : "Browsers skip it",
    sheet: [
      code("-", `${attribute}${written}`),
      guess === null
        ? note("check the spelling")
        : code("+", `${guess}${written}`),
    ],
  };
};

const ariaAttr: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "ARIA attribute?",
    family: "aria",
    gate: { attributes: true },
    help: "check the spelling. unknown aria-* attributes are ignored by assistive tech.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "aria attribute does not exist",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaAttr };
