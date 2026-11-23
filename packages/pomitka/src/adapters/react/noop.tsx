import type { WcagVersion } from "../../core/wcag";
import type { Rule, Target, TargetSize } from "../../types";

type PomitkaProps = {
  root?: unknown;
  ignore?: string[];
  level?: Target;
  wcag?: WcagVersion;
  targetSize?: TargetSize;
  rules?: readonly Rule[];
  live?: boolean | { port?: number };
};

const Pomitka = (_props: PomitkaProps): null => null;

export type { PomitkaProps };
export { Pomitka };
