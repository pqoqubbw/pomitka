import { criteriaFor } from "../core/wcag";
import type { Criterion, WcagVersion } from "../core/wcag";
import type { Level, Rule, Target } from "../types";
import type { Report } from "./json";

type CoverageState = "checked" | "partly" | "person";

type CriterionCoverage = Criterion & {
  state: CoverageState;
  rules: string[];
  findings: { certain: number; review: number };
};

type Coverage = {
  wcag: WcagVersion;
  level: Target;
  criteria: CriterionCoverage[];
  totals: Record<CoverageState, number>;
};

type CoverageOptions = {
  level: Target;
  wcag?: WcagVersion;
  full?: ReadonlySet<string>;
};

const ALSO: Readonly<Record<string, readonly string[]>> = {
  "context-change": ["3.2.2"],
  contrast: ["1.4.6"],
  "dup-id": ["4.1.1"],
  "error-identification": ["1.3.1", "1.4.1"],
  flashes: ["2.3.2"],
  "focus-obscured": ["2.4.12"],
  "iframe-tabindex": ["2.1.3"],
  "lang-script": ["3.1.2"],
  "meta-refresh": ["2.2.4", "3.2.5"],
  "paste-blocked": ["3.3.9"],
  target: ["2.5.5"],
};

const FULL: ReadonlySet<string> = new Set();

const LEVEL_RANK: Record<Level, number> = { a: 1, aa: 2, aaa: 3 };

const criteriaOf = (rule: Rule): readonly string[] => [
  rule.meta.wcag,
  ...(ALSO[rule.meta.id] ?? []),
];

const rulesBySc = (
  rules: readonly Rule[],
  level: Target
): Map<string, Rule[]> => {
  const out = new Map<string, Rule[]>();

  for (const rule of rules) {
    if (LEVEL_RANK[rule.meta.level] <= LEVEL_RANK[level]) {
      for (const sc of criteriaOf(rule)) {
        const list = out.get(sc) ?? [];

        list.push(rule);
        out.set(sc, list);
      }
    }
  }

  return out;
};

const stateOf = (
  sc: string,
  rules: readonly Rule[],
  full: ReadonlySet<string>
): CoverageState => {
  if (rules.length === 0) {
    return "person";
  }

  return full.has(sc) && rules.some((rule) => rule.meta.tier === "certain")
    ? "checked"
    : "partly";
};

const coverage = (
  report: Pick<Report, "issues">,
  rules: readonly Rule[],
  options: CoverageOptions
): Coverage => {
  const wcag = options.wcag ?? "2.2";
  const full = options.full ?? FULL;
  const bySc = rulesBySc(rules, options.level);
  const found = new Map<string, { certain: number; review: number }>();

  for (const issue of report.issues) {
    if (issue.answered !== "fine" && issue.spec !== "platform guideline") {
      const tally = found.get(issue.wcag) ?? { certain: 0, review: 0 };

      tally[issue.tier] += 1;
      found.set(issue.wcag, tally);
    }
  }

  const totals: Record<CoverageState, number> = {
    checked: 0,
    partly: 0,
    person: 0,
  };

  const criteria = criteriaFor(wcag, options.level).map(
    (criterion): CriterionCoverage => {
      const mapped = bySc.get(criterion.sc) ?? [];
      const state = stateOf(criterion.sc, mapped, full);

      totals[state] += 1;

      return {
        ...criterion,
        findings: found.get(criterion.sc) ?? { certain: 0, review: 0 },
        rules: mapped.map((rule) => rule.meta.id),
        state,
      };
    }
  );

  return { criteria, level: options.level, totals, wcag };
};

export type { Coverage, CoverageOptions, CoverageState, CriterionCoverage };
export { ALSO, FULL, coverage, criteriaOf };
