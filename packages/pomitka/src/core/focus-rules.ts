import { DOC } from "../core/doc";

type Reach = {
  nodes: ReadonlySet<Element>;
  properties: ReadonlySet<string>;
  pseudoProperties: ReadonlySet<string>;
};

type Walk = { reach: Reach; clean: boolean };

const FOCUS = /:focus/iu;
const FOCUS_PSEUDO = /:focus(?:-visible|-within)?(?![\w-])/giu;
const NEVER = ":not(*)";
const NEGATION = /:not\(/iu;
const PSEUDO_ELEMENT = /::?(?:before|after)\b/giu;
const OTHER_PSEUDO_ELEMENT =
  /::[\w-]+|:(?:first-line|first-letter|marker|selection|placeholder)\b/iu;

const sheetRules = (sheet: CSSStyleSheet): CSSRuleList | null => {
  try {
    return sheet.cssRules;
  } catch {
    return null;
  }
};

const nestedSelector = (selector: string, parent: string | null): string => {
  if (parent === null) {
    return selector;
  }

  return selector.includes("&")
    ? selector.replaceAll("&", `:is(${parent})`)
    : `:is(${parent}) ${selector}`;
};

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

const hasStyle = (
  rule: CSSRule
): rule is CSSRule & { style: CSSStyleDeclaration } =>
  "style" in rule && rule.style instanceof CSSStyleDeclaration;

const isGroup = (rule: CSSRule): rule is CSSGroupingRule =>
  rule instanceof CSSMediaRule ||
  rule instanceof CSSSupportsRule ||
  rule instanceof CSSLayerBlockRule ||
  rule instanceof CSSContainerRule;

const walkRules = (
  rules: CSSRuleList,
  parent: string | null,
  walk: Walk
): void => {
  for (const rule of rules) {
    if (!walk.clean) {
      return;
    }

    if (rule instanceof CSSImportRule) {
      const inner = rule.styleSheet ? sheetRules(rule.styleSheet) : null;

      if (inner === null) {
        walk.clean = false;

        return;
      }

      walkRules(inner, parent, walk);
    } else if (rule instanceof CSSStyleRule) {
      const selector = nestedSelector(rule.selectorText, parent);

      if (!ruleIsSafe(selector, [...rule.style], walk.reach)) {
        walk.clean = false;

        return;
      }

      walkRules(rule.cssRules, selector, walk);
    } else if (isGroup(rule)) {
      if (conditionHolds(rule)) {
        walkRules(rule.cssRules, parent, walk);
      }
    } else if (parent !== null && hasStyle(rule)) {
      if (!ruleIsSafe(parent, [...rule.style], walk.reach)) {
        walk.clean = false;

        return;
      }
    } else if (FOCUS.test(rule.cssText)) {
      walk.clean = false;

      return;
    }
  }
};

const focusRulesStayIn = (reach: Reach): boolean => {
  const walk: Walk = { clean: true, reach };
  const sheets = [
    ...DOC.styleSheets(document),
    ...DOC.adoptedStyleSheets(document),
  ];

  for (const sheet of sheets) {
    const rules = sheetRules(sheet);

    if (rules === null) {
      return false;
    }

    if (!sheet.disabled) {
      walkRules(rules, null, walk);
    }

    if (!walk.clean) {
      return false;
    }
  }

  return true;
};

export type { Reach };
export { focusRulesStayIn, nestedSelector };
