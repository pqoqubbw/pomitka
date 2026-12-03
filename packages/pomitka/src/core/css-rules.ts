type Grouping = CSSRule & { cssRules: CSSRuleList };

type GroupStep = "enter" | "skip" | "stop";

type SheetMemo<T> = WeakMap<CSSStyleSheet, { rules: CSSRule[]; value: T }>;

type StyleVisitor = {
  style: (selector: string, style: CSSStyleDeclaration) => boolean;
  group?: (rule: Grouping) => GroupStep;
  unreadable?: () => boolean;
  other?: (rule: CSSRule) => boolean;
};

const LOCKED = new WeakSet<CSSStyleSheet>();

const sheetRules = (sheet: CSSStyleSheet): CSSRuleList | null => {
  if (LOCKED.has(sheet)) {
    return null;
  }

  try {
    return sheet.cssRules;
  } catch (error) {
    if (error instanceof DOMException && error.name === "SecurityError") {
      LOCKED.add(sheet);
    }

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
  const count = rules.length;

  for (let index = 0; index < count; index += 1) {
    const rule = rules.item(index);
    let goOn = true;

    if (!rule) {
      continue;
    }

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

const selectorsMention = (rule: CSSRule, pattern: RegExp): boolean => {
  if (rule instanceof CSSStyleRule && pattern.test(rule.selectorText)) {
    return true;
  }

  if (!isGrouping(rule) || rule instanceof CSSKeyframesRule) {
    return false;
  }

  const { cssRules } = rule;
  const count = cssRules.length;

  for (let index = 0; index < count; index += 1) {
    const inner = cssRules.item(index);

    if (inner && selectorsMention(inner, pattern)) {
      return true;
    }
  }

  return false;
};

const sameRules = (list: CSSRuleList, known: readonly CSSRule[]): boolean =>
  list.length === known.length &&
  known.every((rule, index) => list[index] === rule);

const memoSheet = <T>(
  memo: SheetMemo<T>,
  sheet: CSSStyleSheet,
  rules: CSSRuleList,
  build: () => T
): T => {
  const known = memo.get(sheet);

  if (known !== undefined && sameRules(rules, known.rules)) {
    return known.value;
  }

  const value = build();

  memo.set(sheet, { rules: [...rules], value });

  return value;
};

export type { SheetMemo, StyleVisitor };
export {
  hasStyle,
  isGrouping,
  memoSheet,
  nestedSelector,
  selectorsMention,
  sheetRules,
  walkStyleRules,
};
