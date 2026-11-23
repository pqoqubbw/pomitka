type Grouping = CSSRule & { cssRules: CSSRuleList };

type GroupStep = "enter" | "skip" | "stop";

type StyleVisitor = {
  style: (selector: string, style: CSSStyleDeclaration) => boolean;
  group?: (rule: Grouping) => GroupStep;
  unreadable?: () => boolean;
  other?: (rule: CSSRule) => boolean;
};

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

const isGrouping = (rule: CSSRule): rule is Grouping => "cssRules" in rule;

const hasStyle = (
  rule: CSSRule
): rule is CSSRule & { style: CSSStyleDeclaration } =>
  "style" in rule && rule.style instanceof CSSStyleDeclaration;

const walkStyleRules = (
  rules: CSSRuleList,
  visitor: StyleVisitor,
  parent: string | null = null
): boolean => {
  for (const rule of rules) {
    let goOn = true;

    if (rule instanceof CSSImportRule) {
      const inner = rule.styleSheet ? sheetRules(rule.styleSheet) : null;

      goOn =
        inner === null
          ? (visitor.unreadable?.() ?? true)
          : walkStyleRules(inner, visitor, parent);
    } else if (rule instanceof CSSStyleRule) {
      const selector = nestedSelector(rule.selectorText, parent);

      goOn =
        visitor.style(selector, rule.style) &&
        walkStyleRules(rule.cssRules, visitor, selector);
    } else if (isGrouping(rule)) {
      const step = visitor.group?.(rule) ?? "enter";

      goOn =
        step === "enter"
          ? walkStyleRules(rule.cssRules, visitor, parent)
          : step === "skip";
    } else if (parent !== null && hasStyle(rule)) {
      goOn = visitor.style(parent, rule.style);
    } else {
      goOn = visitor.other?.(rule) ?? true;
    }

    if (!goOn) {
      return false;
    }
  }

  return true;
};

export type { GroupStep, Grouping, StyleVisitor };
export { hasStyle, isGrouping, nestedSelector, sheetRules, walkStyleRules };
