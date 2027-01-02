import { accessibleName } from "../core/accname";
import { hasSuffix } from "../core/affix";
import { roleOf } from "../core/aria";
import { wakeOnLoad } from "../core/awaited";
import { parseColor } from "../core/color";
import { unescapeCss } from "../core/css-content";
import { DOC } from "../core/doc";
import { describe, isInvisible, isUnexposed, tagOf } from "../core/dom";
import {
  attrOf,
  hasAttrOf,
  matchesOf,
  parentOf,
  isElementNode,
  isTextNode,
} from "../core/el";
import { isIconFont } from "../core/icon-font";
import { OUT_OF_FLOW } from "../core/keywords";
import { lazy } from "../core/lazy";
import { times } from "../core/native";
import { leadingNumber } from "../core/number";
import { offStart } from "../core/off-start";
import { inPresentationalChildren } from "../core/presentational";
import { code, note } from "../core/sheet";
import { wakeOnSwell } from "../core/swelling";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
  SheetRow,
} from "../types";

const RULE_ID = "label-in-name";

const PLAIN = 2;
const BOXED = 1;
const APART = 0;

type Piece = { fit: number; node?: Text; text: string };

type Word = {
  alone: boolean;
  dotted: boolean;
  fit: number;
  joined: boolean;
  raw: string;
  word: string;
};

type Recurse = (
  el: Element,
  fit: number,
  style: CSSStyleDeclaration,
  state: Collect
) => void;

type Collect = {
  caps: boolean;
  font: string;
  pieces: Piece[];
  root: Element;
  styled: boolean;
  unsure: boolean;
};

const ROLES: ReadonlySet<string> = new Set(
  "button link menuitem menuitemcheckbox menuitemradio tab switch checkbox radio".split(
    " "
  )
);

const VALUE_BUTTONS: ReadonlySet<string> = new Set([
  "button",
  "reset",
  "submit",
]);

const TITLES =
  'h1, h2, h3, h4, h5, h6, p, [role="heading"], [role="paragraph"]';

const STRUCTURE =
  'ul, ol, li, dl, table, kbd, input, select, textarea, video, canvas, [role="list"]';

const IMAGES = 'img, svg, picture, [role="img"]';

const PICTURES = "img, svg, canvas, video, object, iframe";

const DECORATIVE =
  '[aria-hidden="true"], svg[role="none" i], svg[role="presentation" i], img[alt=""]';

const ICONS = 'svg:not([role]), svg[role="img" i], picture, img:not([alt])';

const BLANK_IMAGES =
  'svg[role="none" i], svg[role="presentation" i], img[alt=""]';

const WRITTEN = "title, text, foreignObject, img[alt]:not([alt=''])";

const INLINE: ReadonlySet<string> = new Set(["inline", "contents"]);

const INVISIBLE_CHARS = /[­​-‍⁠﻿]/gu;

const SPACE = /\s/u;

const MARKS = /\p{M}/gu;

const RAW_WORD = /[\p{L}\p{N}\p{M}­​-‍⁠﻿]+/gu;

const SEPARATOR = /[^\p{L}\p{N}]+/u;

const PARENTHESES = /\([^)]*\)/gu;

const LETTERS = lazy(
  () => /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]{2,}$/u
);

const ARTICLE = lazy(
  () => /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]$/u
);

const SPACED_SCRIPTS = lazy((): readonly RegExp[] => [
  /^\p{Script=Hebrew}{2,}$/u,
  /^\p{Script=Arabic}{2,}$/u,
  /^\p{Script=Armenian}{2,}$/u,
  /^\p{Script=Georgian}{2,}$/u,
  /^\p{Script=Devanagari}{2,}$/u,
  /^\p{Script=Bengali}{2,}$/u,
  /^\p{Script=Gujarati}{2,}$/u,
  /^\p{Script=Gurmukhi}{2,}$/u,
  /^\p{Script=Tamil}{2,}$/u,
  /^\p{Script=Telugu}{2,}$/u,
  /^\p{Script=Kannada}{2,}$/u,
  /^\p{Script=Malayalam}{2,}$/u,
  /^\p{Script=Ethiopic}{2,}$/u,
]);

const UNSPACED = lazy(
  () =>
    /^[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{Script=Hangul}\p{Script=Thai}]{2,}$/u
);

const TWIN_LETTERS: ReadonlyMap<string, string> = new Map([
  ["ı", "i"],
  ["ß", "ss"],
  ["œ", "oe"],
  ["æ", "ae"],
  ["ø", "o"],
  ["đ", "d"],
  ["ł", "l"],
]);

const TWIN = /[ıßœæøđł]/gu;

const DIGRAPH = /(?<vowel>[aou])e/gu;

const WHOLE = /^inset\((?:0(?:px)?\s*)+(?:round [^)]*)?\)$/u;

const LINE_ROOM = 1.5;

const AMPERSAND = /[&+]/u;

const CONJUNCTIONS: ReadonlySet<string> = new Set(
  "and e en et i ja og och plus und ve y и και та".split(" ")
);

const PSEUDO_TEXT = /[\p{L}\p{N}]/u;

const PSEUDO_PICTURE = /^url\("(?:[^"\\]|\\.)*"\)$/u;

const CODE = /[{}<>=\\]|:\/\//u;

const ARROW = "(?:<+[=-]*|[=-]*>+)";

const ARROWS_BEFORE = new RegExp(`^\\s*(?:${ARROW}\\s+)+`, "u");

const ARROWS_AFTER = new RegExp(`(?:\\s+${ARROW})+\\s*$`, "u");

const ARROW_ATTACHED = /[=-]*>+\s*$/u;

const CLITIC = 2;

const APOSTROPHE = /\p{L}['’]$/u;

const CLOSE_GLYPH = /^[xX]$/u;

const MAX_WORDS = 6;

const TELLING = 4;

const MAX_LINE = 20;

const MAX_UNSPACED = 18;

const ABBREVIATION = 4;

const SHORT_CAPS = 3;

const OKAY = /^ok$/iu;

const SAYS_OKAY =
  /(?:^|[^a-zа-яα-ω])(?:ok(?:ay|e[iyj]?|еи)?|o[.\s-]{1,2}k)(?![a-zа-яα-ω])/u;

const JOINS_OKAY = /(?:^|[^A-Za-z]|[a-z](?=O))[Oo][Kk](?![a-z])/u;

const OKAY_SPELLED = /odnokl|oднokл|oklahoma/u;

const WORDY = 5;

const SNUG = 4;

const CLIP_SIZE = 1;

const SHOWN = 40;

const ICON_SIZE = 24;

const BESIDE_SIZE = 40;

const THINNEST_LETTER = 0.34;

const SCRIPT_REASON =
  "the name says it in other words or another language, check that it still holds the label";

const VALUE_REASON =
  "the words may be a value, a status or a badge, not the label";

const TRADE_SIGNS = /[™®©℠]/gu;

const clean = (text: string): string =>
  text
    .replace(INVISIBLE_CHARS, "")
    .replace(TRADE_SIGNS, " ")
    .normalize("NFKD")
    .replace(MARKS, "")
    .toLowerCase()
    .replace(TWIN, (letter) => TWIN_LETTERS.get(letter) ?? letter);

const tokens = (text: string): string[] =>
  clean(text).split(SEPARATOR).filter(Boolean);

const pseudoContent = (el: Element, pseudo: string): string => {
  const { content } = getComputedStyle(el, pseudo);

  return content === "none" || content === "normal" ? "" : content;
};

const smallPicture = (el: Element, pseudo: string): boolean => {
  const { height, width } = getComputedStyle(el, pseudo);

  return (
    leadingNumber(height) > 0 &&
    leadingNumber(height) <= BESIDE_SIZE &&
    leadingNumber(width) > 0 &&
    leadingNumber(width) <= BESIDE_SIZE
  );
};

const hasPseudoText = (el: Element): boolean =>
  ["::before", "::after"].some((pseudo) => {
    const content = pseudoContent(el, pseudo);

    return PSEUDO_PICTURE.test(content)
      ? !smallPicture(el, pseudo)
      : PSEUDO_TEXT.test(unescapeCss(content));
  });

const transparent = (color: string): boolean =>
  (parseColor(color)?.rgba.a ?? 1) === 0;

const clipped = (style: CSSStyleDeclaration, el: Element): boolean => {
  const clip = style.getPropertyValue("clip");

  if (
    (clip !== "" && clip !== "auto") ||
    (style.clipPath !== "none" && !WHOLE.test(style.clipPath))
  ) {
    return true;
  }

  if (style.overflow === "visible" || style.display === "inline") {
    return false;
  }

  const rect = el.getBoundingClientRect();

  return rect.width <= CLIP_SIZE || rect.height <= CLIP_SIZE;
};

const inkless = (style: CSSStyleDeclaration): boolean =>
  leadingNumber(style.fontSize) === 0 ||
  transparent(style.color) ||
  transparent(style.getPropertyValue("-webkit-text-fill-color"));

const veiled = (el: Element): boolean => {
  for (let at: Element | null = el; at !== null; at = parentOf(at)) {
    const style = getComputedStyle(at);

    if (leadingNumber(style.opacity) === 0 || clipped(style, at)) {
      return true;
    }
  }

  return false;
};

const CLIP_SLACK = 1;

const insideBox = (rect: DOMRect, box: Element): boolean => {
  const outer = box.getBoundingClientRect();
  const left = outer.left + box.clientLeft;
  const top = outer.top + box.clientTop;
  const right = left + box.clientWidth;
  const bottom = top + box.clientHeight;

  return (
    rect.left >= left - CLIP_SLACK &&
    rect.top >= top - CLIP_SLACK &&
    rect.right <= right + CLIP_SLACK &&
    rect.bottom <= bottom + CLIP_SLACK
  );
};

const clips = (style: CSSStyleDeclaration): boolean =>
  style.overflowX !== "visible" || style.overflowY !== "visible";

const CUT: ReadonlySet<string> = new Set(["clip", "hidden"]);

const cuts = (style: CSSStyleDeclaration): boolean =>
  CUT.has(style.overflowX) || CUT.has(style.overflowY);

const cutBelow = (rects: readonly DOMRect[], box: Element): boolean => {
  if (!CUT.has(getComputedStyle(box).overflowY)) {
    return false;
  }

  const top = box.getBoundingClientRect().top + box.clientTop;
  const bottom = top + box.clientHeight;
  const middles = rects.map((rect) => (rect.top + rect.bottom) / 2);

  return (
    middles.some((at) => at > top && at < bottom) &&
    middles.some((at) => at < top || at > bottom)
  );
};

const SCROLLS: ReadonlySet<string> = new Set(["auto", "scroll"]);

const scrollsDown = (el: Element): boolean =>
  SCROLLS.has(getComputedStyle(el).overflowY) &&
  el.scrollHeight > el.clientHeight;

const partlyClipped = (node: Text, root: Element): boolean => {
  const range = DOC.createRange(node.ownerDocument);

  range.selectNodeContents(node);

  const rects = [...range.getClientRects()].filter(
    (rect) => rect.width > 0 && rect.height > 0
  );

  let outside = false;

  for (
    let el: Element | null = parentOf(node);
    el !== null;
    el = parentOf(el)
  ) {
    if (outside) {
      if (rects.length > 1 && cutBelow(rects, el)) {
        return true;
      }

      if (scrollsDown(el)) {
        return false;
      }

      continue;
    }

    const style = getComputedStyle(el);

    const above = el !== root && el.contains(root);

    outside = (above || el === root) && !INLINE.has(style.display);

    if (
      style.display !== "inline" &&
      (above ? cuts(style) : clips(style)) &&
      rects.some((rect) => !insideBox(rect, el))
    ) {
      return true;
    }
  }

  return false;
};

const textVisible = (node: Text): boolean => {
  const parent = parentOf(node);

  if (parent === null || inkless(getComputedStyle(parent))) {
    return false;
  }

  const range = DOC.createRange(node.ownerDocument);

  range.selectNodeContents(node);

  const rects = [...range.getClientRects()].filter(
    (rect) => rect.width > 0 && rect.height > 0
  );

  return !(offStart(parent, rects) || veiled(parent));
};

const borderless = (style: CSSStyleDeclaration): boolean =>
  [
    style.borderTopWidth,
    style.borderRightWidth,
    style.borderBottomWidth,
    style.borderLeftWidth,
  ].every((value) => leadingNumber(value) === 0);

const fitOf = (
  style: CSSStyleDeclaration,
  parent: CSSStyleDeclaration
): number => {
  const size = leadingNumber(style.fontSize);
  const around = leadingNumber(parent.fontSize);
  const bare =
    transparent(style.backgroundColor) &&
    style.backgroundImage === "none" &&
    style.boxShadow === "none" &&
    borderless(style);
  const same =
    style.color === parent.color &&
    style.fontWeight === parent.fontWeight &&
    style.fontStyle === parent.fontStyle;

  if (!bare || size < around || OUT_OF_FLOW.has(style.position)) {
    return APART;
  }

  return same &&
    size === around &&
    INLINE.has(style.display) &&
    [
      style.paddingTop,
      style.paddingRight,
      style.paddingBottom,
      style.paddingLeft,
    ].every((value) => leadingNumber(value) === 0)
    ? PLAIN
    : BOXED;
};

const iconSized = (el: Element): boolean => {
  const { height, width } = el.getBoundingClientRect();

  return width > 0 && width <= ICON_SIZE && height > 0 && height <= ICON_SIZE;
};

const isIcon = (el: Element): boolean =>
  matchesOf(el, ICONS) &&
  !hasAttrOf(el, "aria-label") &&
  !hasAttrOf(el, "aria-labelledby") &&
  el.querySelector(WRITTEN) === null &&
  iconSized(el);

const isImage = (el: Element): boolean =>
  matchesOf(el, IMAGES) && !matchesOf(el, DECORATIVE) && !isIcon(el);

const beside = (image: Element): boolean => {
  const { height, width } = image.getBoundingClientRect();

  return height <= BESIDE_SIZE && width <= BESIDE_SIZE;
};

const collectChild = (
  child: Element,
  fit: number,
  parentStyle: CSSStyleDeclaration,
  state: Collect,
  recurse: Recurse
): void => {
  if (child.localName === "br") {
    state.pieces.push({ fit, text: " " });

    return;
  }

  if (isInvisible(child)) {
    return;
  }

  const hidden = attrOf(child, "aria-hidden")?.trim().toLowerCase() === "true";
  const before = state.pieces.length;

  state.styled ||= matchesOf(child, TITLES);

  state.unsure ||=
    matchesOf(child, STRUCTURE) || (isImage(child) && !beside(child));

  state.styled ||= isImage(child);

  const style = getComputedStyle(child);

  if (isIconFont(style.fontFamily)) {
    state.unsure ||= !(hidden || iconSized(child));

    return;
  }

  state.styled ||= style.fontFamily !== state.font;

  const apart =
    !INLINE.has(style.display) ||
    leadingNumber(style.marginLeft) !== 0 ||
    leadingNumber(style.marginRight) !== 0;

  if (apart) {
    state.pieces.push({ fit, text: " " });
  }

  recurse(child, Math.min(fit, fitOf(style, parentStyle)), style, state);

  if (apart) {
    state.pieces.push({ fit, text: " " });
  }

  if (
    hidden &&
    state.pieces.slice(before).some((piece) => PSEUDO_TEXT.test(piece.text))
  ) {
    state.unsure = true;
  }
};

const collect = (
  el: Element,
  fit: number,
  style: CSSStyleDeclaration,
  state: Collect
): void => {
  state.unsure ||=
    el.shadowRoot !== null ||
    el.localName === "slot" ||
    tagOf(el).includes("-") ||
    hasPseudoText(el);

  for (const node of el.childNodes) {
    if (isTextNode(node)) {
      if (textVisible(node)) {
        state.caps ||= style.textTransform === "uppercase";
        state.pieces.push({ fit, node, text: node.textContent ?? "" });
        state.unsure ||= partlyClipped(node, state.root);
      }
    } else if (isElementNode(node)) {
      collectChild(node, fit, style, state, collect);
    }
  }
};

const wordsOf = (pieces: readonly Piece[]): Word[] => {
  let text = "";
  const mask: number[] = [];

  for (const piece of pieces) {
    text += piece.text;
    mask.push(...times(piece.text.length, () => piece.fit));
  }

  text = text.replace(PARENTHESES, (match) => " ".repeat(match.length));

  return [...text.matchAll(RAW_WORD)].flatMap((match) => {
    const { 0: raw, index: start } = match;
    const end = start + raw.length;
    const fit = Math.min(...mask.slice(start, end));
    const dotted = text[end] === ".";
    const alone =
      SPACE.test(text[start - 1] ?? "") && SPACE.test(text[end] ?? "");

    const joined =
      raw.length <= CLITIC && APOSTROPHE.test(text.slice(start - 2, start));

    return tokens(raw).map((word) => ({
      alone,
      dotted,
      fit,
      joined,
      raw,
      word,
    }));
  });
};

const isAbbreviation = (raw: string): boolean =>
  raw.length <= ABBREVIATION &&
  raw === raw.toUpperCase() &&
  raw !== raw.toLowerCase();

const isOkay = (words: readonly Word[]): boolean =>
  words.length === 1 && OKAY.test(words[0]?.raw ?? "");

const PREFIX_MAX = 2;

const prefixed = (one: string, other: string): boolean => {
  const [short, long] = one.length < other.length ? [one, other] : [other, one];

  return hasSuffix(long, short) && long.length - short.length <= PREFIX_MAX;
};

const scriptOf = (word: string): number =>
  SPACED_SCRIPTS().findIndex((script) => script.test(word));

const sameScript = (
  words: readonly Word[],
  named: readonly string[],
  missing: readonly Word[]
): boolean => {
  const scripts = new Set(words.map((word) => scriptOf(word.word)));
  const [script = -1] = scripts;

  return (
    scripts.size === 1 &&
    script !== -1 &&
    named.some((word) => scriptOf(word) === script) &&
    missing.some((word) => !named.some((part) => prefixed(word.word, part)))
  );
};

const unspaced = (words: readonly Word[]): boolean =>
  words.every(({ word }) => UNSPACED().test(word));

const saidElsewhere = (
  words: readonly Word[],
  named: readonly string[]
): boolean => {
  const scripts = new Set(words.map(({ word }) => scriptOf(word)));
  const [script = -1] = scripts;

  return (
    unspaced(words) ||
    (scripts.size === 1 &&
      script !== -1 &&
      named.some((word) => LETTERS().test(word)) &&
      !named.some((word) => scriptOf(word) === script))
  );
};

const shortens = (short: string, long: string): boolean => {
  let at = 0;

  for (const letter of long) {
    if (letter === short[at]) {
      at += 1;
    } else if (at === 0) {
      return false;
    }
  }

  return at === short.length;
};

const unmasked = (style: CSSStyleDeclaration): boolean =>
  style.backgroundImage === "none" &&
  (style.maskImage === "" || style.maskImage === "none");

const paintsNoBox = (style: CSSStyleDeclaration): boolean =>
  transparent(style.backgroundColor) &&
  style.boxShadow === "none" &&
  unmasked(style) &&
  borderless(style);

const drawsNoPseudo = (el: Element, pseudo: string): boolean => {
  const style = getComputedStyle(el, pseudo);
  const content = pseudoContent(el, pseudo);

  return (
    content === "" ||
    leadingNumber(style.opacity) === 0 ||
    (content === '""' && paintsNoBox(style))
  );
};

const onlySigns = (el: Element): boolean =>
  el.localName === "span" &&
  el.children.length === 0 &&
  !PSEUDO_TEXT.test(el.textContent ?? "") &&
  paintsNoBox(getComputedStyle(el)) &&
  drawsNoPseudo(el, "::before") &&
  drawsNoPseudo(el, "::after");

const onlyIcons = (el: Element): boolean =>
  isIcon(el) ||
  (matchesOf(el, BLANK_IMAGES) &&
    iconSized(el) &&
    el.querySelector(WRITTEN) === null) ||
  (el.children.length > 0 &&
    !PSEUDO_TEXT.test(el.textContent ?? "") &&
    paintsNoBox(getComputedStyle(el)) &&
    drawsNoPseudo(el, "::before") &&
    drawsNoPseudo(el, "::after") &&
    [...el.children].every(onlyIcons));

const opensAlike = (words: string, name: string): boolean => {
  const [first = ""] = tokens(words);

  return first.length >= TELLING && tokens(name)[0] === first;
};

const holdsOnly = (at: Element, text: Text, iconed: boolean): boolean =>
  unmasked(getComputedStyle(at)) &&
  drawsNoPseudo(at, "::before") &&
  drawsNoPseudo(at, "::after") &&
  [...at.children].every((kid) =>
    kid.contains(text)
      ? holdsOnly(kid, text, iconed)
      : getComputedStyle(kid).display === "none" ||
        onlySigns(kid) ||
        (iconed && onlyIcons(kid))
  );

const snug = (el: Element, text: Text, wide: boolean): boolean => {
  if (OUT_OF_FLOW.has(getComputedStyle(el).position)) {
    return false;
  }

  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(text);

  const { height, width } = range.getBoundingClientRect();
  const box = el.getBoundingClientRect();

  return (
    box.height <= height * SNUG &&
    (wide || box.width <= width + box.height * SNUG)
  );
};

const loneText = (
  el: Element,
  pieces: readonly Piece[],
  { name, wide }: { name: string; wide: boolean }
): Text | null => {
  const said = pieces.filter((piece) => PSEUDO_TEXT.test(piece.text));
  const node = said[0]?.node;
  const words = said[0]?.text.trim() ?? "";

  return said.length === 1 &&
    node !== undefined &&
    (words.length > SHORT_CAPS || OKAY.test(words) || UNSPACED().test(words)) &&
    !shortens(clean(words), clean(name)) &&
    snug(el, node, wide)
    ? node
    : null;
};

const floorOf = (el: Element, node: Text | null, name: string): number =>
  node !== null && holdsOnly(el, node, opensAlike(node.data.trim(), name))
    ? BOXED
    : PLAIN;

const saysWords = (missing: readonly Word[]): boolean => {
  const spelledOut = missing.filter((word) => !isAbbreviation(word.raw));

  return (
    spelledOut.length === missing.length ||
    spelledOut.some((word) => word.raw.length >= WORDY)
  );
};

const isArticle = (words: readonly Word[], at: number): boolean => {
  const { alone = false, raw = "" } = words[at] ?? {};

  return (
    alone &&
    at > 0 &&
    at < words.length - 1 &&
    raw === raw.toLowerCase() &&
    ARTICLE().test(raw)
  );
};

const saysOkay = (name: string): boolean => {
  const text = clean(name).replace(/[оο]/gu, "o").replace(/[кκ]/gu, "k");

  return (
    SAYS_OKAY.test(text) || OKAY_SPELLED.test(text) || JOINS_OKAY.test(name)
  );
};

const holdsJoined = (
  words: readonly Word[],
  name: string,
  named: readonly string[]
): boolean =>
  isOkay(words)
    ? saysOkay(name)
    : named.join("").includes(words.map(({ word }) => word).join(""));

const roomFor = (el: Element, pieces: readonly Piece[]): number => {
  const said = pieces.filter((piece) => PSEUDO_TEXT.test(piece.text));

  return said.length === 1 &&
    said[0]?.node?.parentElement === el &&
    getComputedStyle(el).display === "inline"
    ? MAX_LINE
    : MAX_WORDS;
};

const tooLong = (
  words: readonly Word[],
  missing: readonly Word[],
  room: number
): boolean =>
  words.length > room ||
  (words.length > MAX_WORDS && missing.length * 2 < words.length) ||
  (unspaced(words) &&
    words.map(({ word }) => word).join("").length > MAX_UNSPACED);

const readsAsLabel = (
  words: readonly Word[],
  missing: readonly Word[],
  named: readonly string[]
): boolean =>
  (words.every(
    ({ joined, word }, at) =>
      joined || LETTERS().test(word) || isArticle(words, at)
  ) ||
    sameScript(words, named, missing)) &&
  (isOkay(words) || saysWords(missing));

const flowsIn = (node: Text, el: Element): boolean => {
  for (let at = parentOf(node); at !== null && at !== el; at = parentOf(at)) {
    if (OUT_OF_FLOW.has(getComputedStyle(at).position)) {
      return false;
    }
  }

  return true;
};

const plainBeside = (el: Element): boolean =>
  [el, ...el.querySelectorAll("*")].every(
    (node) =>
      beside(node) ||
      (!matchesOf(node, PICTURES) &&
        getComputedStyle(node).backgroundImage === "none")
  );

const drawnAsIcon = (text: Text, el: Element): boolean => {
  const parent = parentOf(text);

  if (parent === null) {
    return false;
  }

  const style = getComputedStyle(parent);
  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(text);

  let width = 0;

  for (const rect of range.getClientRects()) {
    width += rect.width;
  }

  return (
    style.fontFamily !== getComputedStyle(el).fontFamily &&
    width <
      text.data.trim().length * leadingNumber(style.fontSize) * THINNEST_LETTER
  );
};

const unsized = (el: Element): HTMLImageElement[] =>
  [...el.querySelectorAll("img")].filter((img) => {
    const { height, width } = img.getBoundingClientRect();
    const failed = img.complete && img.currentSrc !== "";

    return (
      img.naturalWidth === 0 &&
      !failed &&
      (width === 0 || height === 0) &&
      !isInvisible(img)
    );
  });

const asks = (el: Element, alone: Text | null, ctx: RuleContext): boolean => {
  if (
    alone === null ||
    !flowsIn(alone, el) ||
    drawnAsIcon(alone, el) ||
    !plainBeside(el)
  ) {
    return false;
  }

  const awaited = unsized(el);

  wakeOnSwell(el, el, ctx);

  for (const img of awaited) {
    wakeOnLoad(img, el, ctx);
  }

  return awaited.length === 0;
};

const closeGlyph = (words: readonly Word[]): boolean =>
  words.length === 1 && CLOSE_GLYPH.test(words[0]?.raw ?? "");

const showsState = (el: Element, role: string): boolean =>
  role === "switch" ||
  hasAttrOf(el, "aria-pressed") ||
  hasAttrOf(el, "aria-expanded") ||
  hasAttrOf(el, "aria-haspopup");

const shortCaps = (words: readonly Word[], { caps }: Collect): boolean =>
  caps &&
  words.length === 1 &&
  !isOkay(words) &&
  (words[0]?.raw.length ?? 0) <= SHORT_CAPS;

const withoutArrows = (text: string): string => {
  const bare = text.replace(ARROWS_BEFORE, "").replace(ARROWS_AFTER, "");

  return bare.includes("<") ? bare : bare.replace(ARROW_ATTACHED, "");
};

const holdsCode = ({ pieces }: Collect): boolean =>
  CODE.test(withoutArrows(pieces.map(({ text }) => text).join("")));

const unspoken = (words: readonly Word[], state: Collect): boolean =>
  closeGlyph(words) || shortCaps(words, state) || holdsCode(state);

const roomy = (el: Element, style: CSSStyleDeclaration): boolean => {
  const size = leadingNumber(style.fontSize);
  const wide =
    el.clientWidth -
    leadingNumber(style.paddingLeft) -
    leadingNumber(style.paddingRight);
  const tall =
    el.clientHeight -
    leadingNumber(style.paddingTop) -
    leadingNumber(style.paddingBottom);
  const line =
    style.lineHeight === "normal" ? 0 : leadingNumber(style.lineHeight);

  return wide >= size && tall >= size && line <= el.clientHeight * LINE_ROOM;
};

const valueShown = (el: Element, style: CSSStyleDeclaration): boolean =>
  !inkless(style) &&
  leadingNumber(style.textIndent) === 0 &&
  roomy(el, style) &&
  !offStart(el, [el.getBoundingClientRect()]) &&
  !veiled(el);

const folded = (word: string): string => word.replace(DIGRAPH, "$<vowel>");

const spelled = (word: string, named: readonly string[]): boolean =>
  named.some((part) => folded(part) === folded(word));

const missingFrom = (
  words: readonly Word[],
  name: string,
  named: readonly string[]
): Word[] =>
  words.filter(
    ({ dotted, joined, word }, at) =>
      !joined &&
      !isArticle(words, at) &&
      !spelled(word, named) &&
      words[at + 1]?.joined !== true &&
      !(dotted && named.some((part) => shortens(word, part))) &&
      !(CONJUNCTIONS.has(word) && AMPERSAND.test(name))
  );

const filled = (el: Element, attribute: string): boolean =>
  (attrOf(el, attribute)?.trim() ?? "") !== "";

const gathered = (el: Element): Collect => {
  const style = getComputedStyle(el);
  const state: Collect = {
    caps: style.textTransform === "uppercase",
    font: style.fontFamily,
    pieces: [],
    root: el,
    styled: false,
    unsure: isIconFont(style.fontFamily),
  };

  if (el instanceof HTMLInputElement && VALUE_BUTTONS.has(el.type)) {
    state.unsure ||= !valueShown(el, style);
    state.pieces.push({ fit: PLAIN, text: el.value });
  } else {
    collect(el, PLAIN, style, state);
  }

  return state;
};

const tierOf = (
  el: Element,
  state: Collect,
  {
    elsewhere,
    missing,
    name,
  }: { elsewhere: boolean; missing: readonly Word[]; name: string },
  ctx: RuleContext
): "certain" | "review" | null => {
  const alone = loneText(el, state.pieces, { name, wide: elsewhere });
  const floor = floorOf(el, alone, name);

  if (
    !elsewhere &&
    !state.styled &&
    missing.every((word) => word.fit >= floor)
  ) {
    return "certain";
  }

  return asks(el, alone, ctx) ? "review" : null;
};

const passedOver = (el: Element, role: string): boolean =>
  !ROLES.has(role) ||
  showsState(el, role) ||
  !(filled(el, "aria-label") || filled(el, "aria-labelledby")) ||
  isUnexposed(el) ||
  isInvisible(el) ||
  inPresentationalChildren(el);

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const role = roleOf(el);

  if (passedOver(el, role)) {
    return null;
  }

  const state = gathered(el);
  const words = wordsOf(state.pieces);

  if (state.unsure || words.length === 0 || unspoken(words, state)) {
    return null;
  }

  const { name, unsure } = accessibleName(el);
  const named = tokens(name);
  const missing = missingFrom(words, name, named);

  if (
    unsure ||
    missing.length === 0 ||
    holdsJoined(words, name, named) ||
    tooLong(words, missing, roomFor(el, state.pieces))
  ) {
    return null;
  }

  const elsewhere = saidElsewhere(words, named);

  if (!elsewhere && !readsAsLabel(words, missing, named)) {
    return null;
  }

  const tier = tierOf(el, state, { elsewhere, missing, name }, ctx);

  if (tier === null) {
    return null;
  }

  return {
    data: {
      missing: missing.map((word) => word.raw).join(" "),
      name: name.slice(0, SHOWN),
      role,
      visible: state.pieces
        .map((piece) => piece.text)
        .join("")
        .replace(/\s+/gu, " ")
        .trim()
        .slice(0, SHOWN),
    },
    rule: RULE_ID,
    tier,
    ...(tier === "review" && {
      reason: elsewhere ? SCRIPT_REASON : VALUE_REASON,
    }),
  };
};

const VALUE_MAX = 20;

const clip = (text: string): string =>
  text.length > VALUE_MAX ? `${text.slice(0, VALUE_MAX - 1)}…` : text;

const headline = (issue: Issue): string =>
  issue.tier === "review"
    ? "accessible name lacks the visible words"
    : "accessible name lacks the visible label";

const card = (issue: Issue): CardCopy => {
  const visible = clip(String(issue.data?.visible ?? ""));
  const label = attrOf(issue.el, "aria-label");

  if (hasAttrOf(issue.el, "aria-labelledby")) {
    return {
      line: "The text it points to lacks the label",
      sheet: [note(`start that text with “${visible}”`)],
    };
  }

  const sheet: SheetRow[] = [];

  if (label !== null) {
    sheet.push(code("-", `aria-label="${clip(label.trim())}"`));
  }

  sheet.push(code("+", `aria-label="${visible}"`));

  if (label !== null) {
    sheet.push(note("or drop aria-label"));
  }

  return { line: "Renamed to the words people see", sheet };
};

const value = (): string => "label mismatch";

const fix = (issue: Issue): Fix => {
  const visible = String(issue.data?.visible ?? "");

  if (hasAttrOf(issue.el, "aria-labelledby")) {
    return {
      text: `make the referenced text include "${visible}", ideally at the start`,
    };
  }

  return {
    code: `aria-label="${visible}"`,
    text:
      issue.tier === "review"
        ? "if the words are its label, start the accessible name with them or drop aria-label"
        : "start the accessible name with the visible label, or drop aria-label",
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["visible", String(issue.data?.visible)],
    ["name", String(issue.data?.name)],
    ["missing", String(issue.data?.missing)],
    ["where", describe(issue.el)],
  ],
});

const labelInName: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Label in name?",
    family: "names",
    gate: { attrs: ["aria-label", "aria-labelledby"] },
    help: "speech users say what they see. the accessible name must contain the visible label, best at the start.",
    id: RULE_ID,
    label: "label in name",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "accessible name does not contain the visible label",
    wcag: "2.5.3",
  },
  scope: "element",
  value,
};

export { labelInName };
