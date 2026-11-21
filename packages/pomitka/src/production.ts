import type { WcagVersion } from "./core/wcag";
import type { Instance } from "./instance";
import { detachNothing, noop } from "./noop";
import type { AnswerStorage, StoredAnswer } from "./report/answers";
import type { Coverage } from "./report/coverage";
import type { Rule, Target } from "./types";

const start = (): Instance => noop;

const createPomitka = (): Instance => noop;

const attachOverlay = (): (() => void) => detachNothing;

const RULES: readonly Rule[] = [];

const coverage = (
  _report: unknown,
  _rules: unknown,
  options: { level: Target; wcag?: WcagVersion }
): Coverage => ({
  criteria: [],
  level: options.level,
  totals: { checked: 0, partly: 0, person: 0 },
  wcag: options.wcag ?? "2.2",
});

const localAnswers = (): AnswerStorage => {
  let saved: Record<string, StoredAnswer> = {};

  return {
    load: () => ({ ...saved }),
    save: (answers) => {
      saved = { ...answers };

      return true;
    },
  };
};

export type {
  Change,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Answer,
  Level,
  Options,
  Rule,
  RuleContext,
  RuleMeta,
  RuleResult,
  Source,
  Stats,
  Target,
  TargetSize,
  Tier,
} from "./types";
export type {
  Counts,
  Instance,
  Instance as Pomitka,
  Listener,
  PomitkaEvent,
  PomitkaOptions,
} from "./instance";
export type { StartOptions } from "./lens";
export type { SourceResolver } from "./core/source";
export type { IssueJson, Report } from "./report/json";
export type {
  AnswerEntry,
  AnswerStorage,
  StoredAnswer,
} from "./report/answers";
export type {
  Coverage,
  CoverageOptions,
  CoverageState,
  CriterionCoverage,
} from "./report/coverage";
export type { Criterion, WcagVersion } from "./core/wcag";
export { RULES, attachOverlay, coverage, createPomitka, localAnswers, start };
