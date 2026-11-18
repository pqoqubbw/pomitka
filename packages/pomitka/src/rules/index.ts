import type { Rule } from "../types";
import { ariaAttr } from "./aria-attr";
import { ariaProhibited } from "./aria-prohibited";
import { ariaRequired } from "./aria-required";
import { ariaValue } from "./aria-value";
import { contrast } from "./contrast";
import { dupId } from "./dup-id";
import { focusEscape } from "./focus-escape";
import { focusLost } from "./focus-lost";
import { focusObscured } from "./focus-obscured";
import { focusVisible } from "./focus-visible";
import { hiddenFocus } from "./hidden-focus";
import { iframeTabindex } from "./iframe-tabindex";
import { imageAlt } from "./image-alt";
import { labelInName } from "./label-in-name";
import { lang } from "./lang";
import { langValid } from "./lang-valid";
import { linkInText } from "./link-in-text";
import { list } from "./list";
import { name } from "./name";
import { nested } from "./nested";
import { orientationLock } from "./orientation-lock";
import { placeholderContrast } from "./placeholder";
import { requiredParent } from "./required-parent";
import { role } from "./role";
import { target } from "./target";
import { title } from "./title";
import { zoom } from "./zoom";

const RULES: readonly Rule[] = [
  contrast,
  placeholderContrast,
  linkInText,
  name,
  imageAlt,
  labelInName,
  target,
  focusVisible,
  focusObscured,
  focusEscape,
  focusLost,
  iframeTabindex,
  role,
  ariaAttr,
  ariaValue,
  ariaRequired,
  ariaProhibited,
  requiredParent,
  hiddenFocus,
  nested,
  list,
  dupId,
  lang,
  langValid,
  title,
  zoom,
  orientationLock,
];

export { RULES };
