import { start as startLens } from "./lens";
import type { Virka } from "./lens";
import { noop } from "./noop";
import type { Options } from "./types";

declare const process: { env: { NODE_ENV?: string } };

const isProduction = (): boolean => {
  try {
    return process.env.NODE_ENV === "production";
  } catch {
    return false;
  }
};

const start = (options?: Options): Virka =>
  isProduction() ? noop : startLens(options);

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
export type { Virka } from "./lens";
export type { IssueJson, Report } from "./report/json";
export { RULES } from "./rules";
export { start };
