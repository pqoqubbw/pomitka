import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import { parseColor } from "../core/color";
import { DOC } from "../core/doc";
import {
  describe,
  isAriaHidden,
  isInert,
  isInvisible,
  tagOf,
} from "../core/dom";
import {
  attrOf,
  hasAttrOf,
  matchesOf,
  parentOf,
  isElementNode,
  isTextNode,
} from "../core/el";
import { lazy } from "../core/lazy";
import { leadingNumber } from "../core/number";
import { inPresentationalChildren } from "../core/presentational";
import { UNSURE_REASON } from "../core/reasons";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

const RULE_ID = "label-in-name";

type Flags = {
  clip: boolean;
  structure: boolean;
  shadow: boolean;
  pseudo: boolean;
  font: boolean;
  icon: boolean;
  hidden: boolean;
};

type Piece = { text: string; plain: boolean };

type Word = { raw: string; word: string; plain: boolean };

type Recurse = (
  el: Element,
  plain: boolean,
  style: CSSStyleDeclaration,
  state: Collect
) => void;

type Collect = { flags: Flags; pieces: Piece[]; root: Element; font: string };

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

const STRUCTURE =
  'h1, h2, h3, h4, h5, h6, p, ul, ol, li, dl, table, kbd, input, select, textarea, video, canvas, [role="heading"], [role="paragraph"], [role="list"]';

const IMAGES = 'img, svg, picture, [role="img"]';

const INLINE: ReadonlySet<string> = new Set(["inline", "contents"]);

const ICON_FONT = /icon|symbol|glyph|awesome|icomoon/iu;

const FAMILY_SPLIT = /,/u;

const QUOTES = /^["']|["']$/gu;

const isIconFont = (family: string): boolean =>
  ICON_FONT.test(
    (family.split(FAMILY_SPLIT)[0] ?? "").trim().replaceAll(QUOTES, "")
  );

const INVISIBLE_CHARS = /[­​-‍⁠﻿]/gu;

const MARKS = /\p{M}/gu;

const RAW_WORD = /[\p{L}\p{N}\p{M}­​-‍⁠﻿]+/gu;

const SEPARATOR = /[^\p{L}\p{N}]+/u;

const PARENTHESES = /\([^)]*\)/gu;

const LETTERS = lazy(
  () => /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]{2,}$/u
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

const PSEUDO_TEXT = /[\p{L}\p{N}]/u;

const CLOSE_GLYPH = /^[xX]$/u;

const MAX_WORDS = 6;

const ABBREVIATION = 4;

const CLIP_SIZE = 1;

const SHOWN = 40;

const ORDER_REASON =
  "the visible words are in the name but in another order or split";

const clean = (text: string): string =>
  text
    .replaceAll(INVISIBLE_CHARS, "")
    .normalize("NFKD")
    .replaceAll(MARKS, "")
    .toLowerCase();

const tokens = (text: string): string[] =>
  clean(text).split(SEPARATOR).filter(Boolean);

const pseudoContent = (el: Element, pseudo: string): string => {
  const { content } = getComputedStyle(el, pseudo);

  return content === "none" || content === "normal" ? "" : content;
};

const hasPseudoText = (el: Element): boolean =>
  PSEUDO_TEXT.test(pseudoContent(el, "::before")) ||
  PSEUDO_TEXT.test(pseudoContent(el, "::after"));

const transparent = (color: string): boolean =>
  (parseColor(color)?.rgba.a ?? 1) === 0;

const clipped = (style: CSSStyleDeclaration, el: Element): boolean => {
  const clip = style.getPropertyValue("clip");

  if ((clip !== "" && clip !== "auto") || style.clipPath !== "none") {
    return true;
  }

  if (style.overflow === "visible") {
    return false;
  }

  const rect = el.getBoundingClientRect();

  return rect.width <= CLIP_SIZE || rect.height <= CLIP_SIZE;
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

const partlyClipped = (node: Text, root: Element): boolean => {
  const range = DOC.createRange(node.ownerDocument);

  range.selectNodeContents(node);

  const rects = [...range.getClientRects()].filter(
    (rect) => rect.width > 0 && rect.height > 0
  );

  for (
    let el: Element | null = parentOf(node);
    el !== null && el !== parentOf(root);
    el = parentOf(el)
  ) {
    const style = getComputedStyle(el);

    if (
      (style.overflowX !== "visible" || style.overflowY !== "visible") &&
      rects.some((rect) => !insideBox(rect, el))
    ) {
      return true;
    }
  }

  return false;
};

const textVisible = (node: Text, root: Element): boolean => {
  const parent = parentOf(node);

  if (parent === null || isInvisible(parent)) {
    return false;
  }

  const style = getComputedStyle(parent);

  if (leadingNumber(style.fontSize) === 0 || transparent(style.color)) {
    return false;
  }

  const range = DOC.createRange(node.ownerDocument);

  range.selectNodeContents(node);

  const rects = [...range.getClientRects()].filter(
    (rect) => rect.width > 0 && rect.height > 0
  );
  const win = DOC.defaultView(node.ownerDocument) ?? window;

  if (
    rects.every(
      (rect) => rect.right + win.scrollX <= 0 || rect.bottom + win.scrollY <= 0
    )
  ) {
    return false;
  }

  for (
    let el: Element | null = parent;
    el !== null && el !== parentOf(root);
    el = parentOf(el)
  ) {
    if (clipped(getComputedStyle(el), el)) {
      return false;
    }
  }

  return true;
};

const sameLook = (
  style: CSSStyleDeclaration,
  parent: CSSStyleDeclaration
): boolean =>
  INLINE.has(style.display) &&
  transparent(style.backgroundColor) &&
  style.backgroundImage === "none" &&
  style.boxShadow === "none" &&
  [
    style.borderTopWidth,
    style.borderRightWidth,
    style.borderBottomWidth,
    style.borderLeftWidth,
    style.paddingTop,
    style.paddingRight,
    style.paddingBottom,
    style.paddingLeft,
  ].every((value) => leadingNumber(value) === 0) &&
  style.color === parent.color &&
  style.fontSize === parent.fontSize &&
  style.fontWeight === parent.fontWeight &&
  style.fontStyle === parent.fontStyle;

const isImage = (el: Element): boolean =>
  matchesOf(el, IMAGES) &&
  attrOf(el, "aria-hidden") !== "true" &&
  !(el.localName === "img" && attrOf(el, "alt") === "");

const collectChild = (
  child: Element,
  plain: boolean,
  parentStyle: CSSStyleDeclaration,
  state: Collect,
  recurse: Recurse
): void => {
  if (child.localName === "br") {
    state.pieces.push({ plain, text: " " });

    return;
  }

  if (isInvisible(child)) {
    return;
  }

  const hidden = attrOf(child, "aria-hidden")?.trim().toLowerCase() === "true";
  const before = state.pieces.length;

  if (matchesOf(child, STRUCTURE) || isImage(child)) {
    state.flags.structure = true;
  }

  const style = getComputedStyle(child);

  if (isIconFont(style.fontFamily)) {
    state.flags.icon ||= !hidden;

    return;
  }

  if (style.fontFamily !== state.font) {
    state.flags.font = true;
  }

  const block = !INLINE.has(style.display);

  if (block) {
    state.pieces.push({ plain, text: " " });
  }

  recurse(child, plain && sameLook(style, parentStyle), style, state);

  if (block) {
    state.pieces.push({ plain, text: " " });
  }

  if (
    hidden &&
    state.pieces.slice(before).some((piece) => PSEUDO_TEXT.test(piece.text))
  ) {
    state.flags.hidden = true;
  }
};

const collect = (
  el: Element,
  plain: boolean,
  style: CSSStyleDeclaration,
  state: Collect
): void => {
  if (el.shadowRoot || el.localName === "slot" || tagOf(el).includes("-")) {
    state.flags.shadow = true;
  }

  if (hasPseudoText(el)) {
    state.flags.pseudo = true;
  }

  for (const node of el.childNodes) {
    if (isTextNode(node)) {
      if (textVisible(node, state.root)) {
        state.pieces.push({ plain, text: node.textContent ?? "" });

        if (partlyClipped(node, state.root)) {
          state.flags.clip = true;
        }
      }
    } else if (isElementNode(node)) {
      collectChild(node, plain, style, state, collect);
    }
  }
};

const wordsOf = (pieces: readonly Piece[]): Word[] => {
  let text = "";
  const mask: boolean[] = [];

  for (const piece of pieces) {
    text += piece.text;
    mask.push(...Array.from({ length: piece.text.length }, () => piece.plain));
  }

  text = text.replaceAll(PARENTHESES, (match) => " ".repeat(match.length));

  return [...text.matchAll(RAW_WORD)].flatMap((match) => {
    const { 0: raw, index: start } = match;
    const plain = mask.slice(start, start + raw.length).every(Boolean);

    return tokens(raw).map((word) => ({ plain, raw, word }));
  });
};

const containsRun = (haystack: readonly string[], needle: readonly string[]) =>
  haystack.some((_, start) =>
    needle.every((word, offset) => haystack[start + offset] === word)
  );

const isAbbreviation = (raw: string): boolean =>
  raw.length <= ABBREVIATION &&
  raw === raw.toUpperCase() &&
  raw !== raw.toLowerCase();

const PREFIX_MAX = 2;

const prefixed = (one: string, other: string): boolean => {
  const [short, long] = one.length < other.length ? [one, other] : [other, one];

  return long.endsWith(short) && long.length - short.length <= PREFIX_MAX;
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

const doubt = (
  flags: Flags,
  words: readonly Word[],
  missing: readonly Word[],
  named: readonly string[]
) => {
  if (flags.hidden) {
    return "part of the visible text is hidden from assistive tech";
  }

  if (flags.structure) {
    return "the control holds headings, paragraphs, images or keys";
  }

  if (flags.clip) {
    return "part of the text may be cut off by overflow, so it may not be visible";
  }

  if (flags.shadow) {
    return "part of the text lives in shadow dom or a custom element";
  }

  if (flags.pseudo) {
    return "part of the visible text comes from css content";
  }

  if (flags.font) {
    return "part of the text uses another font and may be an icon";
  }

  if (words.length > MAX_WORDS) {
    return "the visible text is long, so it may not be the label";
  }

  if (
    words.some((word) => !LETTERS().test(word.word)) &&
    !sameScript(words, named, missing)
  ) {
    return "the visible text has digits, symbols, single letters or another script";
  }

  if (words.some((word) => isAbbreviation(word.raw))) {
    return "the visible text may be an abbreviation";
  }

  if (missing.some((word) => !word.plain)) {
    return "the missing word sits in a styled part, like a badge or counter";
  }

  return null;
};

const closeGlyph = (words: readonly Word[]): boolean =>
  words.length === 1 && CLOSE_GLYPH.test(words[0]?.raw ?? "");

const filled = (el: Element, attribute: string): boolean =>
  (attrOf(el, attribute)?.trim() ?? "") !== "";

const check = (el: Element): Finding | null => {
  const role = roleOf(el);

  if (
    !ROLES.has(role) ||
    !(filled(el, "aria-label") || filled(el, "aria-labelledby")) ||
    isAriaHidden(el) ||
    isInert(el) ||
    isInvisible(el) ||
    inPresentationalChildren(el)
  ) {
    return null;
  }

  const style = getComputedStyle(el);
  const state: Collect = {
    flags: {
      clip: false,
      font: false,
      hidden: false,
      icon: isIconFont(style.fontFamily),
      pseudo: false,
      shadow: false,
      structure: false,
    },
    font: style.fontFamily,
    pieces: [],
    root: el,
  };

  if (el instanceof HTMLInputElement && VALUE_BUTTONS.has(el.type)) {
    state.pieces.push({ plain: true, text: el.value });
  } else {
    collect(el, true, style, state);
  }

  const words = wordsOf(state.pieces);

  if (state.flags.icon || words.length === 0 || closeGlyph(words)) {
    return null;
  }

  const { name, unsure } = accessibleName(el);
  const named = tokens(name);
  const visible = words.map((word) => word.word);

  if (containsRun(named, visible)) {
    return null;
  }

  const present = new Set(named);
  const missing = words.filter((word) => !present.has(word.word));
  const shown = state.pieces
    .map((piece) => piece.text)
    .join("")
    .replaceAll(/\s+/gu, " ")
    .trim()
    .slice(0, SHOWN);
  const data = {
    missing: missing.map((word) => word.raw).join(" "),
    name: name.slice(0, SHOWN),
    role,
    visible: shown,
  };

  if (missing.length === 0 || named.join("").includes(visible.join(""))) {
    return {
      data,
      reason: ORDER_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  const reason =
    doubt(state.flags, words, missing, named) ??
    (unsure ? UNSURE_REASON : null);

  return reason === null
    ? { data, rule: RULE_ID, tier: "certain" }
    : { data, reason, rule: RULE_ID, tier: "review" };
};

const VALUE_MAX = 20;

const clip = (text: string): string =>
  text.length > VALUE_MAX ? `${text.slice(0, VALUE_MAX - 1)}…` : text;

const headline = (): string => "accessible name lacks the visible label";

const noteOf = (issue: Issue, labelled: boolean): string | null => {
  if (issue.reason === ORDER_REASON) {
    return "fine if it reads the same";
  }

  if (issue.tier === "review") {
    return "fine if the text is not its label";
  }

  return labelled ? "or drop aria-label" : null;
};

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

  const hint = noteOf(issue, label !== null);

  if (hint !== null) {
    sheet.push(note(hint));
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
    text: "start the accessible name with the visible label, or drop aria-label",
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["visible", String(issue.data?.visible)],
    ["name", String(issue.data?.name)],
    ["missing", String(issue.data?.missing) || "none, order differs"],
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
