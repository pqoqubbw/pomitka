import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
import { ownersById, rootOf, tokensOf, uniqueTarget } from "../core/ids";
import type { IdRoot } from "../core/ids";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-owns";

const CYCLE_LIMIT = 64;

const isShown = (el: Element): boolean =>
  isRendered(el) && !isAriaHidden(el) && !isInert(el);

const precedes = (other: Element, el: Element): boolean =>
  Math.floor(
    el.compareDocumentPosition(other) / Node.DOCUMENT_POSITION_PRECEDING
  ) %
    2 ===
  1;

const finding = (problem: string, id: string, reason?: string): Finding =>
  reason === undefined
    ? { data: { id, problem }, rule: RULE_ID, tier: "certain" }
    : { data: { id, problem }, reason, rule: RULE_ID, tier: "review" };

const ownsBack = (root: IdRoot, start: Element, el: Element): boolean => {
  const seen = new Set<Element>();
  const queue = [start];

  while (queue.length > 0 && seen.size < CYCLE_LIMIT) {
    const next = queue.shift();

    if (next !== undefined && !seen.has(next)) {
      seen.add(next);

      for (const id of tokensOf(next, "aria-owns")) {
        const owned = uniqueTarget(root, id);

        if (owned === el) {
          return true;
        }

        if (owned !== null) {
          queue.push(owned);
        }
      }
    }
  }

  return false;
};

const duplicate = (root: IdRoot, el: Element, id: string): Finding | null => {
  const others = (ownersById(root).get(id) ?? []).filter(
    (other) => other !== el
  );

  if (others.length === 0) {
    return null;
  }

  const shown = others.filter(isShown);

  if (shown.length === 0) {
    return finding(
      "hidden-owner",
      id,
      "another owner of this id is hidden now, but it may be shown later"
    );
  }

  return shown.some((other) => precedes(other, el))
    ? finding("duplicate", id)
    : null;
};

const findingsFor = (root: IdRoot, el: Element, id: string): Finding[] => {
  const target = uniqueTarget(root, id);

  if (target === null) {
    return [];
  }

  if (target === el) {
    return [finding("self", id, "an element can't own itself")];
  }

  if (target.contains(el)) {
    return [
      finding("ancestor", id, "browsers ignore or break a loop like this"),
    ];
  }

  const out: Finding[] = [];
  const dup = duplicate(root, el, id);

  if (dup) {
    out.push(dup);
  }

  if (ownsBack(root, target, el)) {
    out.push(finding("cycle", id, "browsers ignore or break a loop like this"));
  }

  return out;
};

const check = (el: Element): Finding | null => {
  const root = rootOf(el);

  if (root === null || !isShown(el)) {
    return null;
  }

  const out = tokensOf(el, "aria-owns").flatMap((id) =>
    findingsFor(root, el, id)
  );

  return out.find((item) => item.tier === "certain") ?? out[0] ?? null;
};

const HEADLINES: Record<string, string> = {
  ancestor: "aria-owns points at its own ancestor",
  cycle: "aria-owns forms a loop",
  duplicate: "another element already owns this id",
  "hidden-owner": "a hidden element also owns this id",
  self: "aria-owns points at itself",
};

const headline = (issue: Issue): string =>
  HEADLINES[String(issue.data?.problem)] ?? "aria-owns is broken";

const VALUES: Record<string, string> = {
  ancestor: "owns ancestor",
  cycle: "owns ancestor",
  self: "owns itself",
};

const value = (issue: Issue): string =>
  VALUES[String(issue.data?.problem)] ?? "two owners";

const fix = (issue: Issue): Fix => ({
  text:
    issue.data?.problem === "duplicate" ||
    issue.data?.problem === "hidden-owner"
      ? `list #${issue.data?.id} in one aria-owns only, or render one owner at a time`
      : `remove #${issue.data?.id} from aria-owns, or move the element in the dom instead`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["owned", `#${issue.data?.id}`],
    ["owner", describe(issue.el)],
  ],
});

const DUPLICATE_CARD: readonly [string, string] = [
  "An earlier element owns it first",
  "or render one owner at a time",
];

const CARDS: Record<string, readonly [string, string]> = {
  ancestor: ["It already sits inside that one", "check the accessibility tree"],
  cycle: ["The owned one owns it right back", "check the accessibility tree"],
  duplicate: DUPLICATE_CARD,
  "hidden-owner": [
    "The other owner is hidden now",
    "fine if both never show at once",
  ],
  self: ["Name another element's id here", "check which id was meant"],
};

const card = (issue: Issue): CardCopy => {
  const [line, note] = CARDS[String(issue.data?.problem)] ?? DUPLICATE_CARD;

  return {
    line,
    sheet: [
      { kind: "code", sign: "", text: `aria-owns="${issue.data?.id}"` },
      { kind: "note", text: note },
    ],
  };
};

const ariaOwns: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Owner?",
    family: "aria",
    gate: { attrs: ["aria-owns"] },
    help: "an element can have only one owner, so the same id must not appear in two aria-owns lists.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria",
    level: "a",
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "element has more than one owner",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaOwns };
