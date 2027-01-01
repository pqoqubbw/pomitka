import { DOC } from "./doc";
import {
  checkVisibilityOf,
  closestOf,
  domIdOf,
  flatClosestOf,
  flatParentOf,
  hasAttrOf,
  isTextNode,
  matchesOf,
  nodeAfter,
  parentOf,
} from "./el";
import { truncate } from "./text";

const STYLE_VISIBLE: CheckVisibilityOptions = {
  checkVisibilityCSS: true,
  visibilityProperty: true,
};

const VISIBILITY_OPTIONS = {
  checkVisibilityCSS: true,
  contentVisibilityAuto: false,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const OPAQUE_OPTIONS = {
  ...VISIBILITY_OPTIONS,
  checkOpacity: true,
  opacityProperty: true,
} as CheckVisibilityOptions;

const STYLE_OPAQUE = {
  ...STYLE_VISIBLE,
  checkOpacity: true,
  opacityProperty: true,
} as CheckVisibilityOptions;

const FOCUSABLE =
  'a[href], a[*|href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, [tabindex], [contenteditable=""], [contenteditable="true" i], [contenteditable="plaintext-only" i], audio[controls], video[controls]';

const removeNode = (node: Element | null | undefined): void => {
  if (node?.parentNode) {
    Node.prototype.removeChild.call(node.parentNode, node);
  }
};

const tagOf = (el: Element): string => {
  const name: unknown = el.localName;

  if (typeof name === "string") {
    return name;
  }

  const native: unknown = Reflect.get(Element.prototype, "localName", el);

  return typeof native === "string" ? native : "";
};

const FORM_STATE = ":enabled, :disabled";

const formAssociated = (el: Element): boolean | null => {
  if (!tagOf(el).includes("-")) {
    return false;
  }

  return matchesOf(el, ":defined") ? matchesOf(el, FORM_STATE) : null;
};

const lastStyle: { el: Element | null; style: CSSStyleDeclaration | null } = {
  el: null,
  style: null,
};

const styleOf = (el: Element): CSSStyleDeclaration => {
  if (lastStyle.el === el && lastStyle.style) {
    return lastStyle.style;
  }

  const style = getComputedStyle(el);

  lastStyle.el = el;
  lastStyle.style = style;

  return style;
};

const hasTabIndex = (el: Element): el is HTMLElement => "tabIndex" in el;

const isRendered = (el: Element): boolean => {
  if (checkVisibilityOf(el, VISIBILITY_OPTIONS)) {
    return true;
  }

  if (getComputedStyle(el).display === "contents") {
    const parent = parentOf(el);

    return parent ? isRendered(parent) : true;
  }

  return false;
};

const boxedBy = (el: Element): Element => {
  let at = el;

  for (
    let next = flatParentOf(at);
    next !== null && getComputedStyle(at).display === "contents";
    next = flatParentOf(at)
  ) {
    at = next;
  }

  return at;
};

const isInvisible = (el: Element): boolean =>
  !checkVisibilityOf(el, OPAQUE_OPTIONS);

const liftedIn = (holder: Element, el: Element): boolean => {
  for (let at: Element | null = holder; at && at !== el; at = parentOf(at)) {
    const { position } = getComputedStyle(at);

    if (position === "absolute" || position === "fixed") {
      return true;
    }
  }

  return false;
};

const hidesWords = (el: Element): boolean => {
  const walker = DOC.createTreeWalker(document, el, NodeFilter.SHOW_TEXT);

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const holder = node.parentElement;

    if (
      holder !== null &&
      NON_SPACE.test(node.textContent ?? "") &&
      checkVisibilityOf(holder) &&
      !checkVisibilityOf(holder, STYLE_VISIBLE) &&
      !isAriaHidden(holder) &&
      !liftedIn(holder, el)
    ) {
      return true;
    }
  }

  return false;
};

const isInvisibleWith = (
  el: Element,
  held: ReadonlyMap<Element, number>
): boolean => {
  if (held.size === 0) {
    return isInvisible(el);
  }

  if (!checkVisibilityOf(el, VISIBILITY_OPTIONS)) {
    return true;
  }

  for (let at: Element | null = el; at; at = parentOf(at)) {
    if ((held.get(at) ?? Number(getComputedStyle(at).opacity)) === 0) {
      return true;
    }
  }

  return false;
};

const isAriaHidden = (el: Element): boolean =>
  flatClosestOf(el, '[aria-hidden="true" i]') !== null;

const isInert = (el: Element): boolean =>
  flatClosestOf(el, "[inert], dialog:modal")?.hasAttribute("inert") === true;

const isUnexposed = (el: Element): boolean => isAriaHidden(el) || isInert(el);

const isDisabled = (el: Element): boolean =>
  matchesOf(el, ":disabled") ||
  closestOf(el, '[aria-disabled="true" i]') !== null;

const PRESSABLE = 'a[href], button, [role="button" i], [role="link" i]';

const looksOff = (
  el: Element,
  held?: ReadonlyMap<Element, number>
): boolean => {
  let at: Element | null = el;
  let control = false;
  let faded = false;
  let whole = false;

  for (; at !== null; at = flatParentOf(at)) {
    const { opacity, pointerEvents } = getComputedStyle(at);

    if (pointerEvents !== "none") {
      break;
    }

    const dims = (held?.get(at) ?? Number(opacity)) < 1;
    const presses = matchesOf(at, PRESSABLE);

    control ||= presses;
    faded ||= dims;
    whole = dims || presses;
  }

  return (
    control &&
    faded &&
    whole &&
    at !== null &&
    tagOf(at) !== "html" &&
    flatClosestOf(at, PRESSABLE) === null
  );
};

const isFirstSummary = (el: Element): boolean => {
  const parent = parentOf(el);

  return (
    parent !== null &&
    tagOf(parent) === "details" &&
    parent.querySelector(":scope > summary") === el
  );
};

const isFocusable = (el: Element): boolean => {
  if (!matchesOf(el, FOCUSABLE)) {
    return false;
  }

  if (matchesOf(el, ":disabled")) {
    return false;
  }

  if (hasAttrOf(el, "tabindex") && hasTabIndex(el) && el.tabIndex < 0) {
    return false;
  }

  if (el.localName === "summary" && !isFirstSummary(el)) {
    return false;
  }

  return true;
};

const takesFocus = (el: Element): boolean =>
  isFocusable(el) && getComputedStyle(el).display !== "contents";

const behindModal = (el: Element): boolean => {
  const modal = DOC.querySelector(el.ownerDocument, "dialog:modal");

  return modal !== null && !modal.contains(el);
};

const describe = (el: Element): string => {
  const tag = tagOf(el);
  const id = domIdOf(el) ? `#${domIdOf(el)}` : "";
  const cls = [...el.classList]
    .slice(0, 2)
    .map((c) => `.${c}`)
    .join("");

  return `${tag}${id}${cls}`;
};

const NON_SPACE = /\S/u;

const CLIP_RECT =
  /^rect\((?<top>-?[\d.]+)(?:px)?[ ,]+(?<right>-?[\d.]+)(?:px)?[ ,]+(?<bottom>-?[\d.]+)(?:px)?[ ,]+(?<left>-?[\d.]+)(?:px)?\)$/u;

const HALVED = /^inset\((?:50|100)%\)$/u;

const ONE_POINT =
  /^polygon\((?:(?:evenodd|nonzero), )?(?<point>[^,()]+)(?:, \k<point>)*\)$/u;

const shut = (value: string): boolean => {
  const { bottom, left, right, top } = CLIP_RECT.exec(value)?.groups ?? {};

  return (
    HALVED.test(value) ||
    ONE_POINT.test(value) ||
    (top !== undefined &&
      (Number(right) <= Number(left) || Number(bottom) <= Number(top)))
  );
};

const clipsAll = (style: CSSStyleDeclaration): boolean =>
  shut(style.getPropertyValue("clip")) || shut(style.clipPath);

const LIFTED: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const clippedAway = (style: CSSStyleDeclaration): boolean =>
  style.display !== "contents" &&
  (shut(style.clipPath) ||
    (LIFTED.has(style.position) && shut(style.getPropertyValue("clip"))));

const TOP_LAYER = "dialog:modal, :popover-open, :fullscreen";

const cutAway = (el: Element): boolean => {
  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (clippedAway(getComputedStyle(at))) {
      return true;
    }

    if (matchesOf(at, TOP_LAYER)) {
      return false;
    }
  }

  return false;
};

const tiny = (el: Element, style: CSSStyleDeclaration): boolean => {
  const rect = el.getBoundingClientRect();

  return (
    (rect.width <= 1 || rect.height <= 1) &&
    (style.overflow !== "visible" || style.position === "absolute")
  );
};

const visuallyHidden = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return clippedAway(style) || tiny(el, style) || Number(style.opacity) === 0;
};

const hasOwnText = (el: Element): boolean => {
  for (let node = el.firstChild; node; node = nodeAfter(node)) {
    if (isTextNode(node) && NON_SPACE.test(node.nodeValue ?? "")) {
      return true;
    }
  }

  return false;
};

const textOf = (el: Element, max = 32): string => {
  let text = "";
  const walker = DOC.createTreeWalker(document, el, NodeFilter.SHOW_TEXT);

  for (
    let node = walker.nextNode();
    node && text.length <= max * 2;
    node = walker.nextNode()
  ) {
    if (isTextNode(node)) {
      text = `${text}${node.data}`.replace(/\s+/gu, " ").trimStart();
    }
  }

  return truncate(text.trim(), max);
};

const firstOwnHit = (
  doc: Document,
  x: number,
  y: number,
  isOwn: (el: Element) => boolean
): Element | null => {
  const top = DOC.elementFromPoint(doc, x, y);

  if (top === null || !isOwn(top)) {
    return top;
  }

  return DOC.elementsFromPoint(doc, x, y).find((hit) => !isOwn(hit)) ?? null;
};

const pointerOrigin = (target: Element): Element | null => {
  let origin: Element | null = null;

  for (let node: Element | null = target; node; node = parentOf(node)) {
    if (styleOf(node).cursor !== "pointer") {
      break;
    }

    origin = node;
  }

  return origin;
};

const isContents = (el: Element): boolean =>
  getComputedStyle(el).display === "contents";

const probeControl = <T>(
  doc: Document,
  tag: string,
  setup: (control: HTMLElement) => void,
  read: (control: HTMLElement) => T
): T => {
  const holder = DOC.createElement(doc, "pomitka-probe");
  const control = DOC.createElement(doc, tag);

  setup(control);
  holder.style.setProperty("display", "inline", "important");
  holder.attachShadow({ mode: "open" }).append(control);
  DOC.documentElement(doc).append(holder);

  const value = read(control);

  holder.remove();

  return value;
};

export {
  FOCUSABLE,
  boxedBy,
  OPAQUE_OPTIONS,
  TOP_LAYER,
  STYLE_OPAQUE,
  STYLE_VISIBLE,
  VISIBILITY_OPTIONS,
  behindModal,
  clippedAway,
  clipsAll,
  cutAway,
  describe,
  firstOwnHit,
  formAssociated,
  hasOwnText,
  hasTabIndex,
  hidesWords,
  isAriaHidden,
  isContents,
  isDisabled,
  isFirstSummary,
  isFocusable,
  isInert,
  isUnexposed,
  isInvisible,
  isInvisibleWith,
  isRendered,
  looksOff,
  pointerOrigin,
  probeControl,
  removeNode,
  styleOf,
  tagOf,
  takesFocus,
  textOf,
  visuallyHidden,
};
