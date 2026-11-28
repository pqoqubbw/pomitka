import { componentChain } from "../core/source";
import type { Instance } from "../instance";
import type { Issue, Rule } from "../types";
import { isFine, shownOf } from "./answered";
import { TIER_RANK } from "./category";
import { isPage } from "./dom";
import { GROUPS, groupIdOf } from "./groups";
import type { GroupId } from "./groups";
import { TIERS } from "./tiers";
import type { TierId } from "./tiers";

type RuleRow = {
  readonly key: string;
  readonly rule: string;
  readonly meta: Rule | undefined;
  readonly group: GroupId;
  readonly tier: TierId;
  readonly ignored: boolean;
  readonly issues: readonly Issue[];
  readonly els: readonly Element[];
};

type TierRows = {
  readonly tier: TierId;
  readonly open: readonly RuleRow[];
  readonly ignored: readonly RuleRow[];
  readonly count: number;
};

type Findings = {
  readonly version: number;
  readonly row: (key: string) => RuleRow | undefined;
  readonly twin: (key: string) => RuleRow | undefined;
  readonly byElement: (el: Element) => readonly Issue[];
  readonly tiers: Readonly<Record<TierId, TierRows>>;
  readonly shown: readonly TierId[];
  readonly worst: TierId | null;
  readonly allOff: boolean;
  readonly groupOf: (rule: string) => GroupId;
  readonly componentOf: (el: Element) => string | null;
  readonly elementId: (el: Element) => number;
};

type FindingsSource = {
  readonly build: (off: ReadonlySet<GroupId>) => Findings;
};

type Draft = {
  key: string;
  rule: string;
  tier: TierId;
  ignored: boolean;
  issues: Issue[];
  els: Element[];
  seen: Set<Element>;
};

const NONE: readonly Issue[] = [];
const IGNORED_SUFFIX = ":ignored";

const rowKey = (tier: TierId, rule: string, ignored: boolean): string =>
  `${tier}:${rule}${ignored ? IGNORED_SUFFIX : ""}`;

const twinKey = (key: string): string =>
  key.endsWith(IGNORED_SUFFIX)
    ? key.slice(0, -IGNORED_SUFFIX.length)
    : `${key}${IGNORED_SUFFIX}`;

const byOpenRank = (a: Issue, b: Issue): number =>
  Number(isFine(a)) - Number(isFine(b)) ||
  TIER_RANK[a.tier] - TIER_RANK[b.tier];

const rowOrder = (rows: readonly RuleRow[]): RuleRow[] =>
  rows.toSorted((a, b) => b.els.length - a.els.length);

const keepOrder = (
  previous: readonly string[],
  rows: readonly RuleRow[]
): RuleRow[] => {
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const kept = previous.flatMap((key) => {
    const row = byKey.get(key);

    return row === undefined ? [] : [row];
  });
  const known = new Set(previous);

  return [...kept, ...rowOrder(rows.filter((row) => !known.has(row.key)))];
};

const createFindings = (instance: Instance): FindingsSource => {
  const groups = new Map<string, GroupId>();
  const chains = new WeakMap<Element, string | null>();
  const ids = new WeakMap<Element, number>();
  let nextId = 0;
  let version = 0;

  const groupOf = (rule: string): GroupId => {
    let known = groups.get(rule);

    if (known === undefined) {
      known = groupIdOf(instance.ruleOf(rule));
      groups.set(rule, known);
    }

    return known;
  };

  const componentOf = (el: Element): string | null => {
    let known = chains.get(el);

    if (known === undefined) {
      known = isPage(el) ? null : (componentChain(el)[0] ?? null);
      chains.set(el, known);
    }

    return known;
  };

  const elementId = (el: Element): number => {
    let id = ids.get(el);

    if (id === undefined) {
      nextId += 1;
      id = nextId;
      ids.set(el, id);
    }

    return id;
  };

  const build = (off: ReadonlySet<GroupId>): Findings => {
    const drafts = new Map<string, Draft>();
    const own = new Map<Element, Issue[]>();

    for (const raw of instance.issues()) {
      if (off.has(groupOf(raw.rule))) {
        continue;
      }

      const issue = shownOf(raw);
      const ignored = isFine(issue);
      const key = rowKey(issue.tier, issue.rule, ignored);
      let draft = drafts.get(key);

      if (draft === undefined) {
        draft = {
          els: [],
          ignored,
          issues: [],
          key,
          rule: issue.rule,
          seen: new Set(),
          tier: issue.tier,
        };

        drafts.set(key, draft);
      }

      draft.issues.push(issue);

      if (!draft.seen.has(issue.el)) {
        draft.seen.add(issue.el);
        draft.els.push(issue.el);
      }

      const list = own.get(issue.el);

      if (list) {
        list.push(issue);
      } else {
        own.set(issue.el, [issue]);
      }
    }

    const rows = new Map<string, RuleRow>();

    for (const draft of drafts.values()) {
      rows.set(draft.key, {
        els: draft.els,
        group: groupOf(draft.rule),
        ignored: draft.ignored,
        issues: draft.issues,
        key: draft.key,
        meta: instance.ruleOf(draft.rule),
        rule: draft.rule,
        tier: draft.tier,
      });
    }

    const tierOf = (tier: TierId): TierRows => {
      const open: RuleRow[] = [];
      const ignored: RuleRow[] = [];

      for (const row of rows.values()) {
        if (row.tier === tier) {
          (row.ignored ? ignored : open).push(row);
        }
      }

      return {
        count: open.reduce((sum, row) => sum + row.els.length, 0),
        ignored,
        open,
        tier,
      };
    };

    const tiers: Record<TierId, TierRows> = {
      certain: tierOf("certain"),
      improve: tierOf("improve"),
      review: tierOf("review"),
    };

    for (const list of own.values()) {
      list.sort(byOpenRank);
    }

    version += 1;

    return {
      allOff: off.size >= GROUPS.length,
      byElement: (el) => own.get(el) ?? NONE,
      componentOf,
      elementId,
      groupOf,
      row: (key) => rows.get(key),
      shown: TIERS.filter(
        (tier) => tiers[tier].open.length + tiers[tier].ignored.length > 0
      ),
      tiers,
      twin: (key) => rows.get(twinKey(key)),
      version,
      worst: TIERS.find((tier) => tiers[tier].count > 0) ?? null,
    };
  };

  return { build };
};

export type { Findings, RuleRow };
export { createFindings, keepOrder, rowOrder };
