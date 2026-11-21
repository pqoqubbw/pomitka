import { createPomitka as createInstance } from "./instance";
import type { Instance, PomitkaOptions } from "./instance";
import { start as startLens } from "./lens";
import type { StartOptions } from "./lens";
import { detachNothing, noop } from "./noop";
import { attachOverlay as attachLayer } from "./ui/attach";

declare const process: { env: { NODE_ENV?: string } };

const PRODUCTION: boolean = process.env.NODE_ENV === "production";

const isProduction = (): boolean => PRODUCTION;

const start = (options?: StartOptions): Instance =>
  isProduction() ? noop : startLens(options);

const createPomitka = (options?: PomitkaOptions): Instance =>
  isProduction() ? noop : createInstance(options);

const attachOverlay = (instance: Instance): (() => void) =>
  isProduction() || instance === noop ? detachNothing : attachLayer(instance);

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
export { RULES } from "./rules";
export { coverage } from "./report/coverage";
export { localAnswers } from "./report/answers";
export { attachOverlay, createPomitka, start };
