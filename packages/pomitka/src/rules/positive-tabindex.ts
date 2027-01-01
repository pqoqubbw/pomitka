import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  describe,
  isInert,
  isRendered,
  isFocusable,
  takesFocus,
} from "../core/dom";
import {
  attrOf,
  closestOf,
  flatParentOf,
  parentOf,
  rootNodeOf,
  slotOf,
} from "../core/el";
import { hasSuffix } from "../core/native";
import { precedes } from "../core/order";
import { foundAcross, selectIn } from "../core/roots";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "positive-tabindex";

type Scope = Map<Element, number>;

const indexOf = (el: Element): number =>
  "tabIndex" in el ? Number(el.tabIndex) : Number.NaN;

const turnOf = (el: Element): number => {
  const index = indexOf(el);

  return index > 0 ? index : Number.POSITIVE_INFINITY;
};

const isPicked = (area: Element): boolean => {
  const map = closestOf(area, "map");
  const name = map === null ? null : attrOf(map, "name");
  const root = rootNodeOf(area);

  return (
    name !== null &&
    (root instanceof Document || root instanceof ShadowRoot) &&
    selectIn(root, "img[usemap]").some(
      (img) =>
        hasSuffix(attrOf(img, "usemap") ?? "", `#${name}`) && isRendered(img)
    )
  );
};

const isWithin = (el: Element, outer: Element): boolean => {
  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (at === outer) {
      return true;
    }
  }

  return false;
};

const isStop = (el: Element, modal: Element | null): boolean =>
  (el.localName === "area"
    ? isFocusable(el) && isPicked(el)
    : takesFocus(el) && isRendered(el)) &&
  !isInert(el) &&
  (modal === null || isWithin(el, modal));

const scopeOwner = (el: Element): Node => {
  for (let at: Element | null = el; at !== null; at = parentOf(at)) {
    const slot = slotOf(at);

    if (slot !== null) {
      return slot;
    }
  }

  return rootNodeOf(el);
};

const hostOf = (scope: Node): Element | null => {
  if (scope instanceof Element) {
    return scope;
  }

  return scope instanceof ShadowRoot ? scope.host : null;
};

const scopesOf = (stops: readonly Element[]): Map<Node, Scope> => {
  const scopes = new Map<Node, Scope>();

  for (const stop of stops) {
    for (let at: Element | null = stop; at !== null;) {
      const owner = scopeOwner(at);
      const scope = scopes.get(owner) ?? new Map<Element, number>();

      if (scope.has(at)) {
        break;
      }

      scopes.set(owner, scope.set(at, turnOf(at)));
      at = hostOf(owner);
    }
  }

  return scopes;
};

const jumpsIn = (scope: Scope): Element[] => {
  const stops = [...scope]
    .toSorted(([a], [b]) => (precedes(a, b) ? -1 : 1))
    .map(([el, turn], place) => ({ el, place, turn }));
  const jumps: Element[] = [];
  let reached = 0;

  for (const { el, place, turn } of stops
    .filter((stop) => Number.isFinite(stop.turn))
    .toSorted((a, b) => a.turn - b.turn)) {
    if (stops.slice(reached, place).some((stop) => stop.turn > turn)) {
      jumps.push(el);
    }

    reached = Math.max(reached, place + 1);
  }

  return jumps;
};

const allOf = (what: string, root: Element, ctx: RuleContext): Element[] =>
  foundAcross(`positive-tabindex:${what}`, root, ctx, (at) =>
    selectIn(at, what)
  ).filter((el) => !ctx.isOwn(el));

const steps = function* steps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  const modal = DOC.querySelector(ctx.doc, "dialog:modal");
  const stops: Element[] = [];

  if (!allOf("[tabindex]", root, ctx).some((el) => indexOf(el) > 0)) {
    return [];
  }

  for (const el of allOf(FOCUSABLE, root, ctx)) {
    yield 1;

    if (isStop(el, modal)) {
      stops.push(el);
    }
  }

  const real = new Set(stops);

  return [...scopesOf(stops).values()]
    .flatMap(jumpsIn)
    .filter((el) => real.has(el))
    .map((el) => ({
      data: { index: indexOf(el), where: describe(el) },
      node: el,
      reason: "a positive tabindex moves the element ahead of the page order",
      rule: RULE_ID,
      tier: "review",
    }));
};

const headline = (issue: Issue): string =>
  `tabindex="${issue.data?.index}" reorders tabbing`;

const card = (issue: Issue): CardCopy => ({
  line: "Tab jumps ahead to it",
  sheet: [
    code("-", `tabIndex={${issue.data?.index}}`),
    code("+", "tabIndex={0}"),
    note("same for every other value above 0"),
  ],
});

const value = (issue: Issue): string => `tabindex ${issue.data?.index}`;

const fix = (): Fix => ({
  code: 'tabindex="0"',
  text: 'use tabindex="0" or none here and on every other element with a positive value, and put them in the right order in the source',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["tabindex", String(issue.data?.index)],
    ["where", String(issue.data?.where)],
    ["check", "tab through the page and confirm the order still makes sense"],
  ],
});

const positiveTabindex: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Tab order?",
    family: "focus",
    help: "elements with a positive tabindex are reached before everything else, so keyboard users often jump around the page.",
    id: RULE_ID,
    label: "tab order",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "tab order is set by a positive tabindex",
    wcag: "2.4.3",
  },
  scope: "page",
  steps,
  value,
};

export { positiveTabindex };
