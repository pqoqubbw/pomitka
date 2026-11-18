import type { Pomitka } from "./lens";
import { noop } from "./noop";
import type { Rule } from "./types";

const start = (): Pomitka => noop;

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
  Target,
  Tier,
} from "./types";
export type { Pomitka } from "./lens";
export type { IssueJson, Report } from "./report/json";
export { RULES, start };
