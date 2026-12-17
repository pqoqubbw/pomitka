import { createPomitka as createInstance } from "./instance";
import type { Instance, PomitkaOptions } from "./instance";
import { start as startLens } from "./lens";
import type { StartOptions } from "./lens";
import { detachNothing, noop } from "./noop";
import { attachOverlay as attachLayer } from "./ui/attach";

declare const process: { env: { NODE_ENV?: string } };

let production: boolean;

try {
  production = process.env.NODE_ENV === "production";
} catch {
  production = false;
}

const PRODUCTION = production;

const start = (options?: StartOptions): Instance =>
  PRODUCTION ? noop : startLens(options);

const createPomitka = (options?: PomitkaOptions): Instance =>
  PRODUCTION ? noop : createInstance(options);

const attachOverlay = (instance: Instance): (() => void) =>
  PRODUCTION || instance === noop ? detachNothing : attachLayer(instance);

export type * from "./api";
export { RULES } from "./rules";
export { coverage } from "./report/coverage";
export { localAnswers } from "./report/answers";
export { attachOverlay, createPomitka, start };
