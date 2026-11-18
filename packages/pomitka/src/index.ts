import { createPomitka as createInstance } from "./instance";
import type { Instance, PomitkaOptions } from "./instance";
import { start as startLens } from "./lens";
import type { StartOptions } from "./lens";
import { detachNothing, noop } from "./noop";
import { attachOverlay as attachLayer } from "./ui/attach";

declare const process: { env: { NODE_ENV?: string } };

const isProduction = (): boolean => {
  try {
    return process.env.NODE_ENV === "production";
  } catch {
    return false;
  }
};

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
export { RULES } from "./rules";
export { attachOverlay, createPomitka, start };
