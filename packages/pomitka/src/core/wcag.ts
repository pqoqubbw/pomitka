import type { Level } from "../types";

type WcagVersion = "2.1" | "2.2";

type Criterion = {
  sc: string;
  level: Level;
  since: "2.0" | "2.1" | "2.2";
  removed?: "2.2";
};

const row = (
  sc: string,
  level: Level,
  since: Criterion["since"] = "2.0"
): Criterion => ({ level, sc, since });

const CRITERIA: readonly Criterion[] = [
  row("1.1.1", "a"),
  row("1.2.1", "a"),
  row("1.2.2", "a"),
  row("1.2.3", "a"),
  row("1.2.4", "aa"),
  row("1.2.5", "aa"),
  row("1.2.6", "aaa"),
  row("1.2.7", "aaa"),
  row("1.2.8", "aaa"),
  row("1.2.9", "aaa"),
  row("1.3.1", "a"),
  row("1.3.2", "a"),
  row("1.3.3", "a"),
  row("1.3.4", "aa", "2.1"),
  row("1.3.5", "aa", "2.1"),
  row("1.3.6", "aaa", "2.1"),
  row("1.4.1", "a"),
  row("1.4.2", "a"),
  row("1.4.3", "aa"),
  row("1.4.4", "aa"),
  row("1.4.5", "aa"),
  row("1.4.6", "aaa"),
  row("1.4.7", "aaa"),
  row("1.4.8", "aaa"),
  row("1.4.9", "aaa"),
  row("1.4.10", "aa", "2.1"),
  row("1.4.11", "aa", "2.1"),
  row("1.4.12", "aa", "2.1"),
  row("1.4.13", "aa", "2.1"),
  row("2.1.1", "a"),
  row("2.1.2", "a"),
  row("2.1.3", "aaa"),
  row("2.1.4", "a", "2.1"),
  row("2.2.1", "a"),
  row("2.2.2", "a"),
  row("2.2.3", "aaa"),
  row("2.2.4", "aaa"),
  row("2.2.5", "aaa"),
  row("2.2.6", "aaa", "2.1"),
  row("2.3.1", "a"),
  row("2.3.2", "aaa"),
  row("2.3.3", "aaa", "2.1"),
  row("2.4.1", "a"),
  row("2.4.2", "a"),
  row("2.4.3", "a"),
  row("2.4.4", "a"),
  row("2.4.5", "aa"),
  row("2.4.6", "aa"),
  row("2.4.7", "aa"),
  row("2.4.8", "aaa"),
  row("2.4.9", "aaa"),
  row("2.4.10", "aaa"),
  row("2.4.11", "aa", "2.2"),
  row("2.4.12", "aaa", "2.2"),
  row("2.4.13", "aaa", "2.2"),
  row("2.5.1", "a", "2.1"),
  row("2.5.2", "a", "2.1"),
  row("2.5.3", "a", "2.1"),
  row("2.5.4", "a", "2.1"),
  row("2.5.5", "aaa", "2.1"),
  row("2.5.6", "aaa", "2.1"),
  row("2.5.7", "aa", "2.2"),
  row("2.5.8", "aa", "2.2"),
  row("3.1.1", "a"),
  row("3.1.2", "aa"),
  row("3.1.3", "aaa"),
  row("3.1.4", "aaa"),
  row("3.1.5", "aaa"),
  row("3.1.6", "aaa"),
  row("3.2.1", "a"),
  row("3.2.2", "a"),
  row("3.2.3", "aa"),
  row("3.2.4", "aa"),
  row("3.2.5", "aaa"),
  row("3.2.6", "a", "2.2"),
  row("3.3.1", "a"),
  row("3.3.2", "a"),
  row("3.3.3", "aa"),
  row("3.3.4", "aa"),
  row("3.3.5", "aaa"),
  row("3.3.6", "aaa"),
  row("3.3.7", "a", "2.2"),
  row("3.3.8", "aa", "2.2"),
  row("3.3.9", "aaa", "2.2"),
  { ...row("4.1.1", "a"), removed: "2.2" },
  row("4.1.2", "a"),
  row("4.1.3", "aa", "2.1"),
];

const BY_SC: ReadonlyMap<string, Criterion> = new Map(
  CRITERIA.map((criterion) => [criterion.sc, criterion])
);

const NEW_IN_22: ReadonlySet<string> = new Set(
  CRITERIA.filter((criterion) => criterion.since === "2.2").map(
    (criterion) => criterion.sc
  )
);

const LEVEL_RANK: Record<Level, number> = { a: 1, aa: 2, aaa: 3 };

const NOT_IN_21_REASON = "a WCAG 2.2 criterion, not part of WCAG 2.1";

const criterionOf = (sc: string): Criterion | undefined => BY_SC.get(sc);

const inVersion = (criterion: Criterion, version: WcagVersion): boolean =>
  version === "2.2"
    ? criterion.removed === undefined
    : criterion.since !== "2.2";

const criteriaFor = (version: WcagVersion, level: Level): Criterion[] =>
  CRITERIA.filter(
    (criterion) =>
      inVersion(criterion, version) &&
      LEVEL_RANK[criterion.level] <= LEVEL_RANK[level]
  );

export type { Criterion, WcagVersion };
export {
  CRITERIA,
  LEVEL_RANK,
  NEW_IN_22,
  NOT_IN_21_REASON,
  criteriaFor,
  criterionOf,
};
