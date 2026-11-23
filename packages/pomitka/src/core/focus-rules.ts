import { sheetRules, walkStyleRules } from "./css-rules";
import type { StyleVisitor } from "./css-rules";
import { DOC } from "./doc";

type Reach = {
  nodes: ReadonlySet<Element>;
  properties: ReadonlySet<string>;
  pseudoProperties: ReadonlySet<string>;
};

const FOCUS = /:focus/iu;
const FOCUS_PSEUDO = /:focus(?:-visible|-within)?(?![\w-])/giu;
const NEVER = ":not(*)";
const NEGATION = /:not\(/iu;
const PSEUDO_ELEMENT = /::?(?:before|after)\b/giu;
const OTHER_PSEUDO_ELEMENT =
  /::[\w-]+|:(?:first-line|first-letter|marker|selection|placeholder)\b/iu;

const matchedBy = (selector: string): Element[] | null => {
  try {
    return [
      ...DOC.querySelectorAll(
        document,
        selector.replaceAll(PSEUDO_ELEMENT, "")
      ),
    ];
  } catch {
    return null;
  }
};

const ruleIsSafe = (
  selector: string,
  declared: readonly string[],
  reach: Reach
): boolean => {
  if (!FOCUS.test(selector)) {
    return true;
  }

  const pseudo = selector.replaceAll(PSEUDO_ELEMENT, "") !== selector;

  if (OTHER_PSEUDO_ELEMENT.test(selector.replaceAll(PSEUDO_ELEMENT, ""))) {
    return false;
  }

  const now = matchedBy(selector);

  if (now === null) {
    return false;
  }

  if (now.length === 0 && !NEGATION.test(selector)) {
    return true;
  }

  const unfocused = matchedBy(selector.replaceAll(FOCUS_PSEUDO, NEVER));

  if (unfocused === null) {
    return false;
  }

  const before = new Set(unfocused);
  const after = new Set(now);
  const changed = [
    ...now.filter((el) => !before.has(el)),
    ...unfocused.filter((el) => !after.has(el)),
  ];

  if (changed.length === 0) {
    return true;
  }

  const allowed = pseudo ? reach.pseudoProperties : reach.properties;

  return (
    changed.every((el) => reach.nodes.has(el)) &&
    declared.every((name) => allowed.has(name))
  );
};

const conditionHolds = (rule: CSSRule): boolean => {
  if (rule instanceof CSSMediaRule) {
    return matchMedia(rule.media.mediaText).matches;
  }

  if (rule instanceof CSSSupportsRule) {
    return CSS.supports(rule.conditionText);
  }

  return true;
};

const isGroup = (rule: CSSRule): rule is CSSGroupingRule =>
  rule instanceof CSSMediaRule ||
  rule instanceof CSSSupportsRule ||
  rule instanceof CSSLayerBlockRule ||
  rule instanceof CSSContainerRule;

const visitorOf = (reach: Reach): StyleVisitor => ({
  group: (rule) => {
    if (isGroup(rule)) {
      return conditionHolds(rule) ? "enter" : "skip";
    }

    return FOCUS.test(rule.cssText) ? "stop" : "skip";
  },
  other: (rule) => !FOCUS.test(rule.cssText),
  style: (selector, style) => ruleIsSafe(selector, [...style], reach),
  unreadable: () => false,
});

const focusRulesStayIn = (reach: Reach): boolean => {
  const visitor = visitorOf(reach);
  const sheets = [
    ...DOC.styleSheets(document),
    ...DOC.adoptedStyleSheets(document),
  ];

  for (const sheet of sheets) {
    const rules = sheetRules(sheet);

    if (rules === null) {
      return false;
    }

    if (!sheet.disabled && !walkStyleRules(rules, visitor)) {
      return false;
    }
  }

  return true;
};

export type { Reach };
export { focusRulesStayIn };
