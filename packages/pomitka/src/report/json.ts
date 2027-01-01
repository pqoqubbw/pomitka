import { DOC } from "../core/doc";
import { describe } from "../core/dom";
import { attrOf, parentOf, domIdOf } from "../core/el";
import { indexed } from "../core/native";
import { PIERCE } from "../core/selector";
import { pageShut } from "../core/shut";
import { truncate } from "../core/text";
import { criterionOf } from "../core/wcag";
import type { Criterion, WcagVersion } from "../core/wcag";
import { WIN } from "../core/win";
import type {
  Answer,
  Counts,
  Data,
  Issue,
  Level,
  Rule,
  Source,
  Stats,
  Target,
  Tier,
} from "../types";
import { SCHEMA, VERSION } from "../version";
import { fixOf, headlineOf } from "./describe";
import { markupOf, visibleTextOf } from "./markup";

type IssueJson = {
  id: string;
  rule: string;
  tier: Tier;
  level: Level;
  wcag: string;
  since?: Criterion["since"];
  spec?: Source;
  answered?: Answer;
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
  wcag?: WcagVersion;
  viewport: { width: number; height: number };
  colorScheme: "light" | "dark";
  at: string;
  stats: Stats;
  unchecked: number;
  counts: Counts;
  issues: IssueJson[];
  landed?: string;
  signIn?: "possible" | "present";
  dimmed?: true;
  server?: { warning: "next_elsewhere"; lock: string };
  named?: true;
};

const MODULUS = 2_147_483_647;
const FIRST_BASE = 31;
const SECOND_BASE = 131;
const PART = 6;
const BASE36 = 36;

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

type Steps = {
  at: Map<Element, string>;
  ids: Map<Node, Map<string, number>>;
};

const newSteps = (): Steps => ({ at: new Map(), ids: new Map() });

const allIn = (root: Node, selector: string): NodeListOf<Element> =>
  root instanceof ShadowRoot
    ? root.querySelectorAll(selector)
    : DOC.querySelectorAll(document, selector);

const testIdsIn = (root: Node, { ids }: Steps): Map<string, number> => {
  const known = ids.get(root);

  if (known !== undefined) {
    return known;
  }

  const counts = new Map<string, number>();

  for (const el of allIn(root, "[data-testid]")) {
    const testId = attrOf(el, "data-testid") ?? "";

    counts.set(testId, (counts.get(testId) ?? 0) + 1);
  }

  ids.set(root, counts);

  return counts;
};

const anchorOf = (el: Element, steps: Steps): string | null => {
  const testId = el instanceof HTMLElement ? el.dataset.testid : undefined;

  if (testId !== undefined && testId !== "") {
    const count = testIdsIn(el.getRootNode(), steps).get(testId);

    if (count === 1) {
      return `[data-testid="${CSS.escape(testId)}"]`;
    }
  }

  return STABLE_ID.test(domIdOf(el)) &&
    allIn(el.getRootNode(), `#${CSS.escape(domIdOf(el))}`).length === 1
    ? `#${CSS.escape(domIdOf(el))}`
    : null;
};

const indexChildren = (parent: Element | ShadowRoot, { at }: Steps): void => {
  const groups = new Map<string, Element[]>();

  for (const child of parent.children) {
    const same = groups.get(child.localName) ?? [];

    same.push(child);
    groups.set(child.localName, same);
  }

  for (const [localName, same] of groups) {
    const tag = CSS.escape(localName);

    for (const [index, child] of indexed(same)) {
      at.set(
        child,
        same.length === 1 ? tag : `${tag}:nth-of-type(${index + 1})`
      );
    }
  }
};

const stepOf = (el: Element, steps: Steps): string => {
  const parent = parentOf(el) ?? el.getRootNode();

  if (!(parent instanceof Element || parent instanceof ShadowRoot)) {
    return CSS.escape(el.localName);
  }

  if (!steps.at.has(el)) {
    indexChildren(parent, steps);
  }

  return steps.at.get(el) ?? CSS.escape(el.localName);
};

const localSelectorOf = (el: Element, steps: Steps): string => {
  const path: string[] = [];

  for (let node: Element | null = el; node; node = parentOf(node)) {
    const anchor = anchorOf(node, steps);

    if (anchor !== null) {
      path.unshift(anchor);

      return path.join(" > ");
    }

    path.unshift(stepOf(node, steps));

    if (node === DOC.documentElement(document)) {
      break;
    }
  }

  return path.join(" > ");
};

const selectorOf = (el: Element, steps: Steps = newSteps()): string => {
  const root = el.getRootNode();
  const selector = localSelectorOf(el, steps);

  if (!(root instanceof ShadowRoot)) {
    return selector;
  }

  const inner =
    root.querySelector(selector) === el ? selector : `:host > ${selector}`;

  return `${selectorOf(root.host, steps)}${PIERCE}${inner}`;
};

const idFrom = (
  rule: string,
  attribute: string | number | undefined,
  selector: string
): string => hash(`${rule}|${attribute ?? ""}|${selector}`);

const idOf = (issue: Issue, steps: Steps = newSteps()): string =>
  idFrom(issue.rule, issue.data?.attribute, selectorOf(issue.el, steps));

const rectOf = (el: Element): IssueJson["rect"] => {
  const rect = el.getBoundingClientRect();

  return {
    height: Math.round(rect.height),
    width: Math.round(rect.width),
    x: Math.round(rect.left + WIN.scrollX),
    y: Math.round(rect.top + WIN.scrollY),
  };
};

const FIELD_MAX = 500;
const DATA_MAX = 200;

const capped = (text: string, max: number = FIELD_MAX): string =>
  truncate(text, max);

const cappedData = (data: Data): Data =>
  Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      typeof value === "string" ? capped(value, DATA_MAX) : value,
    ])
  );

const issueJson = (
  issue: Issue,
  rule: Rule,
  steps: Steps,
  chainOf: (el: Element) => string[]
): IssueJson => {
  const selector = selectorOf(issue.el, steps);
  const attribute = issue.data?.attribute;
  const fix = fixOf(issue, rule);
  const wcag = issue.wcag ?? rule.meta.wcag;
  const since = criterionOf(wcag)?.since;

  return {
    component: chainOf(issue.el),
    data: cappedData(issue.data ?? {}),
    element: describe(issue.el),
    fix:
      fix.code === undefined
        ? { text: capped(fix.text) }
        : { code: capped(fix.code), text: capped(fix.text) },
    headline: capped(headlineOf(issue, rule)),
    id: idFrom(issue.rule, attribute, selector),
    level: issue.level ?? rule.meta.level,
    markup: markupOf(issue.el),
    rect: rectOf(issue.el),
    rule: issue.rule,
    selector,
    spec: issue.source ?? rule.meta.source ?? "WCAG 2.2",
    text:
      issue.el === DOC.documentElement(document) ? "" : visibleTextOf(issue.el),
    tier: issue.tier,
    wcag,
    ...(since === undefined ? {} : { since }),
    ...(issue.answered === undefined ? {} : { answered: issue.answered }),
    ...(issue.reason === undefined ? {} : { reason: capped(issue.reason) }),
  };
};

const issuesJson = (
  issues: readonly Issue[],
  ruleOf: (id: string) => Rule | undefined,
  chainOf: (el: Element) => string[]
): IssueJson[] => {
  const steps = newSteps();

  return issues.flatMap((issue) => {
    const rule = ruleOf(issue.rule);

    return rule && issue.el.isConnected
      ? [issueJson(issue, rule, steps, chainOf)]
      : [];
  });
};

const countsOf = (
  issues: readonly { tier: string; answered?: unknown }[]
): Counts => {
  const counts: Counts = { certain: 0, improve: 0, review: 0 };

  for (const { answered, tier } of issues) {
    if (
      answered !== "fine" &&
      (tier === "certain" || tier === "improve" || tier === "review")
    ) {
      counts[tier] += 1;
    }
  }

  return counts;
};

const reportOf = (
  issues: readonly Issue[],
  ruleOf: (id: string) => Rule | undefined,
  context: {
    level: Target;
    wcag?: WcagVersion;
    stats: Stats;
    unchecked: number;
    chainOf: (el: Element) => string[];
  }
): Report => {
  const list = issuesJson(issues, ruleOf, context.chainOf);

  return {
    at: new Date().toISOString(),
    colorScheme: matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light",
    counts: countsOf(list),
    ...(pageShut() ? { dimmed: true as const } : {}),
    issues: list,
    level: context.level,
    schema: SCHEMA,
    stats: context.stats,
    unchecked: context.unchecked,
    url: location.href,
    version: VERSION,
    viewport: { height: WIN.innerHeight, width: WIN.innerWidth },
    wcag: context.wcag ?? "2.2",
  };
};

export type { IssueJson, Report };
export { countsOf, hash, idOf, issuesJson, newSteps, reportOf };
