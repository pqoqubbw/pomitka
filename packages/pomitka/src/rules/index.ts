import type { Rule } from "../types";
import { ariaAttr } from "./aria-attr";
import { ariaChildren } from "./aria-children";
import { ariaProhibited } from "./aria-prohibited";
import { ariaRequired } from "./aria-required";
import { ariaValue } from "./aria-value";
import { autocomplete } from "./autocomplete";
import { bodyHidden } from "./body-hidden";
import { characterShortcuts } from "./character-shortcuts";
import { contrast } from "./contrast";
import { dl } from "./dl";
import { dupId } from "./dup-id";
import { focusAppearance } from "./focus-appearance";
import { focusEscape } from "./focus-escape";
import { focusLost } from "./focus-lost";
import { focusNavigation } from "./focus-navigation";
import { focusObscured } from "./focus-obscured";
import { focusVisible } from "./focus-visible";
import { hiddenFocus } from "./hidden-focus";
import { iframeTabindex } from "./iframe-tabindex";
import { imageAlt } from "./image-alt";
import { inputNavigates } from "./input-navigates";
import { labelInName } from "./label-in-name";
import { lang } from "./lang";
import { langValid } from "./lang-valid";
import { linkInText } from "./link-in-text";
import { list } from "./list";
import { marquee } from "./marquee";
import { metaRefresh } from "./meta-refresh";
import { name } from "./name";
import { nested } from "./nested";
import { orientationLock } from "./orientation-lock";
import { pasteBlocked } from "./paste-blocked";
import { placeholderContrast } from "./placeholder";
import { requiredParent } from "./required-parent";
import { role } from "./role";
import { target } from "./target";
import { tdHeaders } from "./td-headers";
import { title } from "./title";
import { zoom } from "./zoom";

const RULES: readonly Rule[] = [
  contrast,
  placeholderContrast,
  linkInText,
  name,
  imageAlt,
  labelInName,
  autocomplete,
  pasteBlocked,
  inputNavigates,
  target,
  focusVisible,
  focusAppearance,
  focusObscured,
  focusEscape,
  focusLost,
  iframeTabindex,
  focusNavigation,
  characterShortcuts,
  role,
  ariaAttr,
  ariaValue,
  ariaRequired,
  ariaProhibited,
  requiredParent,
  ariaChildren,
  bodyHidden,
  hiddenFocus,
  nested,
  list,
  dl,
  tdHeaders,
  dupId,
  lang,
  langValid,
  title,
  zoom,
  orientationLock,
  metaRefresh,
  marquee,
];

export { RULES };
