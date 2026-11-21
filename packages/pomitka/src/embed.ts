export type {
  Change,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Answer,
  Level,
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
  Listener,
  PomitkaEvent,
  PomitkaOptions,
} from "./instance";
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
export type { SourceResolver } from "./core/source";
export { createPomitka, isOwnElement } from "./instance";
export { attachOverlay } from "./ui/attach";
export { RULES } from "./rules";
export { coverage } from "./report/coverage";
export { localAnswers, memoryAnswers } from "./report/answers";
export { markdownOf } from "./report/describe";
export { VERSION } from "./version";
export { REACT_SOURCE } from "./core/source";
