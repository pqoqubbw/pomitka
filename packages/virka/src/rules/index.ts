import type { Rule } from "../types";
import { ariaAttr } from "./aria-attr";
import { ariaProhibited } from "./aria-prohibited";
import { ariaRequired } from "./aria-required";
import { ariaValue } from "./aria-value";
import { contrast } from "./contrast";
import { hiddenFocus } from "./hidden-focus";
import { role } from "./role";

const RULES: readonly Rule[] = [
  contrast,
  role,
  ariaAttr,
  ariaValue,
  ariaRequired,
  ariaProhibited,
  hiddenFocus,
];

export { RULES };
