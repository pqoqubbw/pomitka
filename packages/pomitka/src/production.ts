import type { Instance } from "./instance";
import { detachNothing, noop } from "./noop";
import type { Rule } from "./types";

const start = (): Instance => noop;

const createPomitka = (): Instance => noop;

const attachOverlay = (): (() => void) => detachNothing;

const RULES: readonly Rule[] = [];

export type {
  Change,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Level,
  Options,
  Rule,
  RuleContext,
  RuleMeta,
  RuleResult,
  Stats,
  Target,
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
export { RULES, attachOverlay, createPomitka, start };
