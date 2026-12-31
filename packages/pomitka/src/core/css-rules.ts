import { DOC } from "./doc";
import { lazy } from "./lazy";
import { microtask } from "./native";

type Grouping = CSSRule & { cssRules: CSSRuleList };

type GroupStep = "enter" | "skip" | "stop";

type SheetMemo<T> = WeakMap<CSSStyleSheet, { rules: CSSRule[]; value: T }>;

type Scope = { rule: CSSRule; outer: Scope | null };

type FlatItem = {
  selector: string;
  style: CSSStyleDeclaration;
  names: readonly string[];
  scope: Scope | null;
  nested: boolean;
  top: number;
  imported: boolean;
};

type FlatSheet = {
  items: readonly FlatItem[];
  keyframes: readonly CSSKeyframesRule[];
  properties: readonly CSSPropertyRule[];
  unreadable: boolean;
};

type Frame = {
  list: CSSRuleList | readonly CSSRule[];
  count: number;
  index: number;
  parent: string | null;
  scope: Scope | null;
  imported: boolean;
};

type StyleVisitor = {
  style: (selector: string, style: CSSStyleDeclaration) => boolean;
  group?: (rule: Grouping) => GroupStep;
  unreadable?: () => boolean;
  other?: (rule: CSSRule) => boolean;
};

const LOCKED = new WeakSet<CSSStyleSheet>();

const FLATS: SheetMemo<FlatSheet> = new WeakMap();

const FLAT_STEP = 8;

const FONT_HOSTS =
  /^https:\/\/(?:api\.fontshare\.com|fonts\.bunny\.net|fonts\.googleapis\.com|use\.typekit\.net)\//u;

const noRules = lazy(() => new CSSStyleSheet().cssRules);

const lockedRules = (sheet: CSSStyleSheet): CSSRuleList | null =>
  FONT_HOSTS.test(sheet.href ?? "") ? noRules() : null;

const sheetRules = (sheet: CSSStyleSheet): CSSRuleList | null => {
  if (LOCKED.has(sheet)) {
    return lockedRules(sheet);
  }

  try {
    return sheet.cssRules;
  } catch (error) {
    if (error instanceof DOMException && error.name === "SecurityError") {
      LOCKED.add(sheet);
    }

    return lockedRules(sheet);
  }
};

const sheetsFor = (el: Element): CSSStyleSheet[] => {
  const root = el.getRootNode();

  return [
    ...DOC.styleSheets(document),
    ...DOC.adoptedStyleSheets(document),
    ...(root instanceof ShadowRoot
      ? [...root.styleSheets, ...root.adoptedStyleSheets]
      : []),
  ];
};

const nestedSelector = (selector: string, parent: string | null): string => {
  if (parent === null) {
    return selector;
  }

  return selector.includes("&")
    ? selector.replace(/&/gu, `:is(${parent})`)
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
  known.every((rule, index) => list[index] === rule);

const CURRENT: { sheets: WeakSet<CSSStyleSheet> | null } = { sheets: null };

const currentSheets = (): WeakSet<CSSStyleSheet> => {
  if (CURRENT.sheets === null) {
    CURRENT.sheets = new WeakSet();

    microtask(() => {
      CURRENT.sheets = null;
    });
  }

  return CURRENT.sheets;
};

const namesOf = (
  style: CSSStyleDeclaration,
  shared: Map<string, readonly string[]>
): readonly string[] => {
  const count = style.length;
  const names: string[] = [];

  for (let index = 0; index < count; index += 1) {
    names.push(style.item(index));
  }

  const key = names.join(" ");
  const known = shared.get(key);

  if (known !== undefined) {
    return known;
  }

  shared.set(key, names);

  return names;
};

const frameOf = (
  list: CSSRuleList | readonly CSSRule[],
  parent: string | null,
  scope: Scope | null,
  imported: boolean
): Frame => ({ count: list.length, imported, index: 0, list, parent, scope });

const registers = (rule: CSSRule): rule is CSSPropertyRule =>
  "syntax" in rule && "initialValue" in rule;

const flatSteps = function* flatSteps(
  rules: readonly CSSRule[]
): Generator<undefined, FlatSheet, undefined> {
  const items: FlatItem[] = [];
  const keyframes: CSSKeyframesRule[] = [];
  const properties: CSSPropertyRule[] = [];
  const shared = new Map<string, readonly string[]>();
  const root = frameOf(rules, null, null, false);
  const stack: Frame[] = [root];
  let unreadable = false;
  let seen = 0;

  for (let frame = stack.at(-1); frame; frame = stack.at(-1)) {
    if (frame.index >= frame.count) {
      stack.pop();
      continue;
    }

    const { imported, parent, scope } = frame;
    const rule = frame.list[frame.index];

    frame.index += 1;
    seen += 1;

    const top = root.index - 1;

    if (seen % FLAT_STEP === 0) {
      yield;
    }

    if (!rule) {
      continue;
    }

    if (rule instanceof CSSImportRule) {
      const inner = rule.styleSheet ? sheetRules(rule.styleSheet) : null;

      if (inner === null) {
        unreadable = true;
      } else {
        stack.push(frameOf(inner, parent, { outer: scope, rule }, true));
      }
    } else if (rule instanceof CSSStyleRule) {
      const selector = nestedSelector(rule.selectorText, parent);
      const { style } = rule;

      items.push({
        imported,
        names: namesOf(style, shared),
        nested: false,
        scope,
        selector,
        style,
        top,
      });

      stack.push(frameOf(rule.cssRules, selector, scope, imported));
    } else if (rule instanceof CSSKeyframesRule) {
      keyframes.push(rule);
    } else if (registers(rule)) {
      properties.push(rule);
    } else if (isGrouping(rule)) {
      stack.push(
        frameOf(rule.cssRules, parent, { outer: scope, rule }, imported)
      );
    } else if (parent !== null && hasStyle(rule)) {
      const { style } = rule;

      items.push({
        imported,
        names: namesOf(style, shared),
        nested: true,
        scope,
        selector: parent,
        style,
        top,
      });
    }
  }

  return { items, keyframes, properties, unreadable };
};

const drain = <T>(steps: Generator<undefined, T, undefined>): T => {
  for (;;) {
    const step = steps.next();

    if (step.done === true) {
      return step.value;
    }
  }
};

const flatSheetSteps = function* flatSheetSteps(
  sheet: CSSStyleSheet
): Generator<undefined, FlatSheet | null, undefined> {
  const rules = sheetRules(sheet);

  if (rules === null) {
    return null;
  }

  const known = FLATS.get(sheet);
  const seen = currentSheets();

  if (
    known !== undefined &&
    rules.length === known.rules.length &&
    (seen.has(sheet) || sameRules(rules, known.rules))
  ) {
    seen.add(sheet);

    return known.value;
  }

  const snapshot = [...rules];
  const value = yield* flatSteps(snapshot);

  FLATS.set(sheet, { rules: snapshot, value });

  return value;
};

const flatSheet = (sheet: CSSStyleSheet): FlatSheet | null =>
  drain(flatSheetSteps(sheet));

const derived = <T>(
  memo: WeakMap<FlatSheet, T>,
  flat: FlatSheet,
  build: () => T
): T => {
  const known = memo.get(flat);

  if (known !== undefined) {
    return known;
  }

  const value = build();

  memo.set(flat, value);

  return value;
};

export type { FlatItem, FlatSheet, Scope, StyleVisitor };
export {
  derived,
  drain,
  flatSheet,
  flatSheetSteps,
  FLAT_STEP,
  selectorsMention,
  sheetRules,
  sheetsFor,
  walkStyleRules,
};
