import { DOC } from "../core/doc";
import type { Counts, Issue, Tier } from "../types";

type Cell = { issue: Issue | null; rank: number };

type Placement = "insert" | "append" | "rank";

type Applied = { added: Issue[]; changed: Issue[]; resolved: Issue[] };

type Store = {
  view: ReadonlyMap<string, Issue>;
  get: (key: string) => Issue | undefined;
  keysOf: (el: Element) => Iterable<string> | undefined;
  holds: (el: Element) => boolean;
  apply: (
    changes: Map<string, Issue | null>,
    placement: Placement,
    rankOf: (issue: Issue) => number,
    groupOf: (issue: Issue) => number
  ) => Applied;
  counts: () => Counts;
  sorted: () => boolean;
  unsort: () => void;
  all: () => IterableIterator<Issue>;
};

const COMPACT_SHARE = 4;
const INSERT_LIMIT = 64;

const signature = (issue: Issue): string => {
  let sig = `${issue.tier}|${issue.reason ?? ""}|${issue.pending === true ? 1 : 0}|${issue.answered ?? ""}`;
  const { data } = issue;

  if (data) {
    for (const key in data) {
      if (Object.hasOwn(data, key)) {
        sig += `|${key}=${data[key]}`;
      }
    }
  }

  return sig;
};

const following = (a: Element, b: Element): boolean =>
  Math.floor(a.compareDocumentPosition(b) / Node.DOCUMENT_POSITION_FOLLOWING) %
    2 ===
  1;

const precedes = (a: Issue, b: Issue): boolean => {
  if (a.el === b.el) {
    return a.key < b.key;
  }

  const html = DOC.documentElement(a.el.ownerDocument);

  if (a.el === html) {
    return true;
  }

  if (b.el === html) {
    return false;
  }

  return following(a.el, b.el);
};

const createStore = (): Store => {
  let cells: Cell[] = [];
  let tombs = 0;
  let ordered = true;
  const cellOf = new Map<string, Cell>();
  const byEl = new Map<Element, string | Set<string>>();
  const tally: Record<Tier, number> = { certain: 0, improve: 0, review: 0 };

  const all = function* all(): IterableIterator<Issue> {
    for (const cell of cells) {
      if (cell.issue) {
        yield cell.issue;
      }
    }
  };

  const link = (issue: Issue): void => {
    const keys = byEl.get(issue.el);

    if (keys === undefined) {
      byEl.set(issue.el, issue.key);
    } else if (typeof keys === "string") {
      byEl.set(issue.el, new Set([keys, issue.key]));
    } else {
      keys.add(issue.key);
    }

    if (issue.answered !== "fine") {
      tally[issue.tier] += 1;
    }
  };

  const unlink = (issue: Issue): void => {
    const keys = byEl.get(issue.el);

    if (keys === issue.key) {
      byEl.delete(issue.el);
    } else if (typeof keys === "object") {
      keys.delete(issue.key);

      if (keys.size === 0) {
        byEl.delete(issue.el);
      }
    }

    if (issue.answered !== "fine") {
      tally[issue.tier] -= 1;
    }
  };

  const keysOf = (el: Element): Iterable<string> | undefined => {
    const keys = byEl.get(el);

    return typeof keys === "string" ? [keys] : keys;
  };

  const compact = (): void => {
    cells = cells.filter((cell) => cell.issue !== null);
    tombs = 0;
  };

  const liveAt = (index: number): Issue | null => {
    for (let at = index; at < cells.length; at += 1) {
      const issue = cells[at]?.issue;

      if (issue) {
        return issue;
      }
    }

    return null;
  };

  const positionOf = (issue: Issue): number => {
    let low = 0;
    let high = cells.length;

    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      const probe = liveAt(middle);

      if (probe === null || precedes(issue, probe)) {
        high = middle;
      } else {
        low = middle + 1;
      }
    }

    return low;
  };

  const runsOf = (
    fresh: Cell[],
    rankOf: (issue: Issue) => number,
    groupOf: (issue: Issue) => number
  ): Cell[][] | null => {
    const ranked = fresh.toSorted(
      (a, b) =>
        (a.issue ? rankOf(a.issue) : 0) - (b.issue ? rankOf(b.issue) : 0)
    );
    const runs: Cell[][] = [];
    let group = Number.NaN;

    for (const cell of ranked) {
      const next = cell.issue ? groupOf(cell.issue) : -1;
      const last = runs.at(-1);

      if (last && next >= 0 && next === group) {
        last.push(cell);
      } else {
        if (runs.length >= INSERT_LIMIT) {
          return null;
        }

        runs.push([cell]);
      }

      group = next;
    }

    return runs;
  };

  const insertRuns = (runs: Cell[][]): void => {
    for (const run of runs) {
      const first = run[0]?.issue;

      if (first) {
        const at = positionOf(first);

        cells = [...cells.slice(0, at), ...run, ...cells.slice(at)];
      }
    }
  };

  const rerank = (rankOf: (issue: Issue) => number): void => {
    const live: Cell[] = [];

    for (const cell of cells) {
      if (cell.issue) {
        cell.rank = rankOf(cell.issue);
        live.push(cell);
      }
    }

    live.sort(
      (a, b) =>
        a.rank - b.rank ||
        ((a.issue?.key ?? "") < (b.issue?.key ?? "") ? -1 : 1)
    );

    cells = live;
    tombs = 0;
    ordered = true;
  };

  const apply = (
    changes: Map<string, Issue | null>,
    placement: Placement,
    rankOf: (issue: Issue) => number,
    groupOf: (issue: Issue) => number
  ): Applied => {
    const added: Issue[] = [];
    const changed: Issue[] = [];
    const resolved: Issue[] = [];
    const fresh: Cell[] = [];

    for (const [key, next] of changes) {
      const cell = cellOf.get(key);
      const before = cell?.issue ?? null;

      if (next === null) {
        if (cell && before) {
          unlink(before);
          cell.issue = null;
          cellOf.delete(key);
          tombs += 1;
          resolved.push(before);
        }
      } else if (cell && before) {
        if (signature(before) !== signature(next)) {
          changed.push(next);
        }

        unlink(before);
        link(next);
        cell.issue = next;
      } else {
        const created: Cell = { issue: next, rank: 0 };

        cellOf.set(key, created);
        link(next);
        fresh.push(created);
        added.push(next);
      }
    }

    if (tombs * COMPACT_SHARE > cells.length) {
      compact();
    }

    const runs =
      placement === "insert" && ordered ? runsOf(fresh, rankOf, groupOf) : null;

    if (runs) {
      insertRuns(runs);
    } else {
      for (const cell of fresh) {
        cells.push(cell);
      }

      ordered &&= fresh.length === 0;
    }

    if (placement === "rank") {
      rerank(rankOf);
    }

    return { added, changed, resolved };
  };

  const view: ReadonlyMap<string, Issue> = {
    entries: function* entries(): MapIterator<[string, Issue]> {
      for (const issue of all()) {
        yield [issue.key, issue];
      }
    },
    forEach: (visit) => {
      for (const issue of all()) {
        visit(issue, issue.key, view);
      }
    },
    get: (key) => cellOf.get(key)?.issue ?? undefined,
    has: (key) => cellOf.has(key),
    keys: function* keys(): MapIterator<string> {
      for (const issue of all()) {
        yield issue.key;
      }
    },
    get size() {
      return cellOf.size;
    },
    values: all,
    [Symbol.iterator]: function* entriesOf(): MapIterator<[string, Issue]> {
      for (const issue of all()) {
        yield [issue.key, issue];
      }
    },
  };

  return {
    all,
    apply,
    counts: () => ({
      certain: tally.certain,
      improve: tally.improve,
      review: tally.review,
    }),
    get: (key) => cellOf.get(key)?.issue ?? undefined,
    holds: (el) => byEl.has(el),
    keysOf,
    sorted: () => ordered,
    unsort: () => {
      ordered = false;
    },
    view,
  };
};

export type { Placement };
export { createStore, INSERT_LIMIT, precedes };
