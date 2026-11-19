import { describe, textOf } from "../core/dom";
import { componentChain } from "../core/source";
import type { Data, Issue, Level, Rule, Stats, Target, Tier } from "../types";
import { SCHEMA, VERSION } from "../version";
import { fixOf, headlineOf, wcagOf } from "./describe";

type IssueJson = {
  id: string;
  rule: string;
  tier: Tier;
  level: Level;
  wcag: string;
  headline: string;
  reason?: string;
  data: Data;
  selector: string;
  element: string;
  text: string;
  markup: string;
  component: string[];
  rect: { x: number; y: number; width: number; height: number };
  fix: { text: string; code?: string };
  frame?: string;
};

type Report = {
  schema: typeof SCHEMA;
  version: string;
  url: string;
  level: Target;
  viewport: { width: number; height: number };
  colorScheme: "light" | "dark";
  at: string;
  stats: Stats;
  unchecked: number;
  counts: { certain: number; review: number };
  issues: IssueJson[];
  landed?: string;
};

const MARKUP_MAX = 300;
const TEXT_MAX = 60;
const MODULUS = 2_147_483_647;
const FIRST_BASE = 31;
const SECOND_BASE = 131;
const PART = 6;
const BASE36 = 36;

const VALUE_ATTRIBUTES = new Set([
  "class",
  "dir",
  "for",
  "id",
  "lang",
  "name",
  "role",
  "scope",
  "tabindex",
  "type",
]);

const ATTRIBUTE_VALUE_MAX = 80;

const TOKEN_VALUE = /^[\w -]{0,24}$/u;

const TEXT_ARIA = new Set([
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
  "aria-braillelabel",
  "aria-keyshortcuts",
]);

const attributeOf = (name: string, value: string): string => {
  if (value === "") {
    return name === "alt" ? 'alt=""' : name;
  }

  if (VALUE_ATTRIBUTES.has(name)) {
    return `${name}="${value.slice(0, ATTRIBUTE_VALUE_MAX)}"`;
  }

  if (
    name.startsWith("aria-") &&
    !TEXT_ARIA.has(name) &&
    TOKEN_VALUE.test(value)
  ) {
    return `${name}="${value}"`;
  }

  return name === "alt" ? 'alt="…"' : name;
};

const STABLE_ID = /^[a-z][\w-]*$/iu;

const roll = (text: string, multiplier: number): string => {
  let value = 0;

  for (const char of text) {
    value = (value * multiplier + (char.codePointAt(0) ?? 0)) % MODULUS;
  }

  return value.toString(BASE36).padStart(PART, "0");
};

const hash = (text: string): string =>
  `${roll(text, FIRST_BASE)}${roll(text, SECOND_BASE)}`;

const anchorOf = (el: Element): string | null => {
  const testId = el instanceof HTMLElement ? el.dataset.testid : undefined;

  if (testId !== undefined && testId !== "") {
    return `[data-testid="${CSS.escape(testId)}"]`;
  }

  return STABLE_ID.test(el.id) &&
    document.querySelectorAll(`#${CSS.escape(el.id)}`).length === 1
    ? `#${CSS.escape(el.id)}`
    : null;
};

type Steps = Map<Element, string>;

const indexChildren = (parent: Element, steps: Steps): void => {
  const groups = new Map<string, Element[]>();

  for (const child of parent.children) {
    const same = groups.get(child.localName) ?? [];

    same.push(child);
    groups.set(child.localName, same);
  }

  for (const [tag, same] of groups) {
    for (const [index, child] of same.entries()) {
      steps.set(
        child,
        same.length === 1 ? tag : `${tag}:nth-of-type(${index + 1})`
      );
    }
  }
};

const stepOf = (el: Element, steps: Steps): string => {
  const parent = el.parentElement;

  if (!parent) {
    return el.localName;
  }

  if (!steps.has(el)) {
    indexChildren(parent, steps);
  }

  return steps.get(el) ?? el.localName;
};

const selectorOf = (el: Element, steps: Steps = new Map()): string => {
  const path: string[] = [];

  for (let node: Element | null = el; node; node = node.parentElement) {
    const anchor = anchorOf(node);

    if (anchor !== null) {
      path.unshift(anchor);

      return path.join(" > ");
    }

    path.unshift(stepOf(node, steps));

    if (node === document.documentElement) {
      break;
    }
  }

  return path.join(" > ");
};

const visibleTextOf = (el: Element): string =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
    ? ""
    : textOf(el, TEXT_MAX);

const markupOf = (el: Element): string => {
  if (el === document.documentElement) {
    return "<html>";
  }

  const attributes = [...el.attributes].map((attribute) =>
    attributeOf(attribute.name, attribute.value)
  );
  const open =
    attributes.length === 0
      ? `<${el.localName}>`
      : `<${el.localName} ${attributes.join(" ")}>`;
  const text = visibleTextOf(el);
  const html = text === "" ? open : `${open}${text}</${el.localName}>`;

  return html.length > MARKUP_MAX ? `${html.slice(0, MARKUP_MAX - 1)}…` : html;
};

const rectOf = (el: Element): IssueJson["rect"] => {
  const rect = el.getBoundingClientRect();

  return {
    height: Math.round(rect.height),
    width: Math.round(rect.width),
    x: Math.round(rect.left + scrollX),
    y: Math.round(rect.top + scrollY),
  };
};

const issueJson = (
  issue: Issue,
  rule: Rule,
  steps: Steps,
  chainOf: (el: Element) => string[]
): IssueJson => {
  const selector = selectorOf(issue.el, steps);
  const attribute = issue.data?.attribute;
  const fix = fixOf(issue, rule);
  const [wcag = "", level = rule.meta.level] = wcagOf(issue, rule).split(" ");

  return {
    component: chainOf(issue.el),
    data: issue.data ?? {},
    element: describe(issue.el),
    fix:
      fix.code === undefined
        ? { text: fix.text }
        : { code: fix.code, text: fix.text },
    headline: headlineOf(issue, rule),
    id: hash(`${issue.rule}|${attribute ?? ""}|${selector}`),
    level:
      level === "a" || level === "aa" || level === "aaa"
        ? level
        : rule.meta.level,
    markup: markupOf(issue.el),
    rect: rectOf(issue.el),
    rule: issue.rule,
    selector,
    text: issue.el === document.documentElement ? "" : visibleTextOf(issue.el),
    tier: issue.tier,
    wcag,
    ...(issue.reason === undefined ? {} : { reason: issue.reason }),
  };
};

const reportOf = (
  issues: readonly Issue[],
  ruleOf: (id: string) => Rule | undefined,
  context: {
    level: Target;
    stats: Stats;
    unchecked: number;
    chainOf?: (el: Element) => string[];
  }
): Report => {
  const chainOf = context.chainOf ?? componentChain;
  const steps: Steps = new Map();
  const list = issues.flatMap((issue) => {
    const rule = ruleOf(issue.rule);

    return rule && issue.el.isConnected
      ? [issueJson(issue, rule, steps, chainOf)]
      : [];
  });

  return {
    at: new Date().toISOString(),
    colorScheme: matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light",
    counts: {
      certain: list.filter((issue) => issue.tier === "certain").length,
      review: list.filter((issue) => issue.tier === "review").length,
    },
    issues: list,
    level: context.level,
    schema: SCHEMA,
    stats: context.stats,
    unchecked: context.unchecked,
    url: location.href,
    version: VERSION,
    viewport: { height: innerHeight, width: innerWidth },
  };
};

export type { IssueJson, Report };
export { hash, reportOf, selectorOf };
