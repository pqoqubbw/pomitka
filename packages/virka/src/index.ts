import { start as startLens } from "./lens";
import type { Virka } from "./lens";
import { noop } from "./noop";
import type { Options } from "./types";

declare const process: { env: { NODE_ENV?: string } } | undefined;

const isProduction = (): boolean =>
  process !== undefined && process.env.NODE_ENV === "production";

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
export { RULES } from "./rules";
export { start };
