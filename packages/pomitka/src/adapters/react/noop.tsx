import type { Rule, Target } from "../../types";

type PomitkaProps = {
  root?: unknown;
  ignore?: string[];
  level?: Target;
  rules?: readonly Rule[];
  live?: boolean | { port?: number };
};

const Pomitka = (_props: PomitkaProps): null => null;

export type { PomitkaProps };
export { Pomitka };
