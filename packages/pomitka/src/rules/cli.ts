import type { Rule } from "../types";
import { altQuality } from "./alt-quality";
import { altText } from "./alt-text";
import { ariaActivedescendant } from "./aria-activedescendant";
import { ariaAllowed } from "./aria-allowed";
import { ariaAttr } from "./aria-attr";
import { ariaChildren } from "./aria-children";
import { ariaConflict } from "./aria-conflict";
import { ariaKeyshortcuts } from "./aria-keyshortcuts";
import { ariaOwns } from "./aria-owns";
import { ariaProhibited } from "./aria-prohibited";
import { ariaRange } from "./aria-range";
import { ariaRef } from "./aria-ref";
import { ariaRequired } from "./aria-required";
import { ariaValue } from "./aria-value";
import { autoAdvance } from "./auto-advance";
import { autocomplete } from "./autocomplete";
import { autocompleteMissing } from "./autocomplete-missing";
import { autoplayAudio } from "./autoplay-audio";
import { autoplayLoop } from "./autoplay-loop";
import { bodyHidden } from "./body-hidden";
import { bypass } from "./bypass";
import { characterShortcuts } from "./character-shortcuts";
import { clippedText } from "./clipped-text";
import { colorScheme } from "./color-scheme";
import { containerName } from "./container-name";
import { contrast } from "./contrast";
import { coveredControl } from "./covered-control";
import { cursorDisabled } from "./cursor-disabled";
import { cursorLink } from "./cursor-link";
import { deprecatedAria } from "./deprecated-aria";
import { descriptiveLabels } from "./descriptive-labels";
import { dl } from "./dl";
import { dupId } from "./dup-id";
import { emptyCaption } from "./empty-caption";
import { emptyHeading } from "./empty-heading";
import { emptyRoledescription } from "./empty-roledescription";
import { emptyTh } from "./empty-th";
import { errorSuggestion } from "./error-suggestion";
import { fieldBoundary } from "./field-boundary";
import { flashes } from "./flashes";
import { focusEscape } from "./focus-escape";
import { forcedFocus } from "./forced-focus";
import { forcedIcon } from "./forced-icon";
import { formGroup } from "./form-group";
import { frameNames } from "./frame-names";
import { genericTitle } from "./generic-title";
import { headerData } from "./header-data";
import { headingOrder } from "./heading-order";
import { hiddenFocus } from "./hidden-focus";
import { hoverShift } from "./hover-shift";
import { iframeTabindex } from "./iframe-tabindex";
import { imageAlt } from "./image-alt";
import { imgNoSize } from "./img-no-size";
import { inputNavigates } from "./input-navigates";
import { inputType } from "./input-type";
import { inputZoomIos } from "./input-zoom-ios";
import { invalidMessage } from "./invalid-message";
import { justifiedText } from "./justified-text";
import { labelFor } from "./label-for";
import { labelInName } from "./label-in-name";
import { lang } from "./lang";
import { langScript } from "./lang-script";
import { langValid } from "./lang-valid";
import { layoutAnimation } from "./layout-animation";
import { layoutTable } from "./layout-table";
import { linkInText } from "./link-in-text";
import { linkPurpose } from "./link-purpose";
import { list } from "./list";
import { liveRegionFilled } from "./live-region-filled";
import { marquee } from "./marquee";
import { meaningfulSequence } from "./meaningful-sequence";
import { mediaAlternative } from "./media-alternative";
import { metaRefresh } from "./meta-refresh";
import { motionReduced } from "./motion-reduced";
import { name } from "./name";
import { nested } from "./nested";
import { nonTextContrast } from "./non-text-contrast";
import { orientationLock } from "./orientation-lock";
import { pasteBlocked } from "./paste-blocked";
import { placeholderContrast } from "./placeholder";
import { placeholderLabel } from "./placeholder-label";
import { positiveTabindex } from "./positive-tabindex";
import { reducedMotion } from "./reduced-motion";
import { reflow } from "./reflow";
import { requiredMarker } from "./required-marker";
import { requiredParent } from "./required-parent";
import { role } from "./role";
import { roleAllowed } from "./role-allowed";
import { safeArea } from "./safe-area";
import { sameNameLinks } from "./same-name-links";
import { selectColors } from "./select-colors";
import { sensoryInstructions } from "./sensory-instructions";
import { serverImageMap } from "./server-image-map";
import { skipLink } from "./skip-link";
import { spellcheckCodes } from "./spellcheck-codes";
import { stickyHover } from "./sticky-hover";
import { tableHeaders } from "./table-headers";
import { target } from "./target";
import { targetBlank } from "./target-blank";
import { tdHeaders } from "./td-headers";
import { textSpacing } from "./text-spacing";
import { thScope } from "./th-scope";
import { timedRedirect } from "./timed-redirect";
import { title } from "./title";
import { toolbarName } from "./toolbar-name";
import { touchAction } from "./touch-action";
import { transitionAll } from "./transition-all";
import { unreachableScroller } from "./unreachable-scroller";
import { userSelect } from "./user-select";
import { videoAutoplayMuted } from "./video-autoplay-muted";
import { videoCaptions } from "./video-captions";
import { videoInline } from "./video-inline";
import { viewport } from "./viewport";
import { viewportFont } from "./viewport-font";
import { zoom } from "./zoom";

const CLI_RULES: readonly Rule[] = [
  contrast,
  placeholderContrast,
  fieldBoundary,
  nonTextContrast,
  linkInText,
  sameNameLinks,
  textSpacing,
  clippedText,
  name,
  containerName,
  toolbarName,
  frameNames,
  imageAlt,
  altText,
  altQuality,
  labelInName,
  linkPurpose,
  autocomplete,
  autocompleteMissing,
  pasteBlocked,
  inputNavigates,
  placeholderLabel,
  invalidMessage,
  errorSuggestion,
  requiredMarker,
  target,
  focusEscape,
  iframeTabindex,
  characterShortcuts,
  unreachableScroller,
  positiveTabindex,
  role,
  roleAllowed,
  ariaAttr,
  deprecatedAria,
  ariaValue,
  ariaRequired,
  ariaProhibited,
  ariaAllowed,
  ariaConflict,
  ariaRange,
  ariaOwns,
  ariaActivedescendant,
  ariaRef,
  ariaKeyshortcuts,
  liveRegionFilled,
  requiredParent,
  ariaChildren,
  bodyHidden,
  hiddenFocus,
  nested,
  list,
  dl,
  tdHeaders,
  thScope,
  headerData,
  emptyTh,
  tableHeaders,
  emptyHeading,
  headingOrder,
  descriptiveLabels,
  meaningfulSequence,
  sensoryInstructions,
  layoutTable,
  serverImageMap,
  emptyCaption,
  formGroup,
  labelFor,
  emptyRoledescription,
  viewportFont,
  skipLink,
  bypass,
  dupId,
  lang,
  langValid,
  langScript,
  title,
  genericTitle,
  zoom,
  reflow,
  justifiedText,
  orientationLock,
  metaRefresh,
  timedRedirect,
  marquee,
  autoAdvance,
  flashes,
  reducedMotion,
  videoCaptions,
  mediaAlternative,
  autoplayAudio,
  autoplayLoop,
  videoInline,
  videoAutoplayMuted,
  inputZoomIos,
  touchAction,
  viewport,
  safeArea,
  stickyHover,
  inputType,
  spellcheckCodes,
  transitionAll,
  layoutAnimation,
  motionReduced,
  targetBlank,
  cursorLink,
  coveredControl,
  cursorDisabled,
  userSelect,
  colorScheme,
  selectColors,
  forcedFocus,
  forcedIcon,
  imgNoSize,
  hoverShift,
];

export { CLI_RULES };
