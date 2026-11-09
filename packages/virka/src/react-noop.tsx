import type { Rule, Target } from "./types";

type VirkaProps = {
  root?: unknown;
  ignore?: string[];
  level?: Target;
  rules?: readonly Rule[];
};

const Virka = (_props: VirkaProps): null => null;

export type { VirkaProps };
export { Virka };
