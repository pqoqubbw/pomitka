import type { RuleContext } from "../types";
import { transformed } from "./accname";
import { DOC } from "./doc";
import { isTextNode, parentOf } from "./el";
import { PSEUDOS } from "./keywords";
import { leadingNumber } from "./number";
import { freshPaint } from "./scratch";
import type { Paint } from "./scratch";

const ICON_FONT =
  /material (?:icons|symbols)|font ?awesome|icomoon|glyphicons|ionicons|remixicon|codicon|bootstrap-icons|lucide|tabler/iu;

const ICON_NAME =
  /(?<!lex|sil)icon|(?<!apple |segoe ui )symbol|glyph|awesome|icomoon/iu;

const QUOTES = /^["']|["']$/gu;

const LETTER = /^[\p{L}\p{N}]$/u;

const setInIcons = (style: CSSStyleDeclaration): boolean =>
  leadingNumber(style.fontSize) > 0 &&
  ICON_FONT.test(style.fontFamily.split(",", 1)[0] ?? "");

const firstOf = (family: string): string =>
  (family.split(",", 1)[0] ?? "").trim().replace(QUOTES, "").toLowerCase();

const isIconFont = (family: string): boolean => ICON_NAME.test(firstOf(family));

const LIGATURE = /^[a-z][\w-]{2,}$/iu;

const NARROWS = 0.25;

const LIGATURES_OFF = /no-common-ligatures|^none$/u;

const LIGA = /["']liga["'](?:\s+(?<state>\w+))?/u;

const joinsLetters = (style: CSSStyleDeclaration): boolean => {
  const liga = LIGA.exec(style.fontFeatureSettings);

  return liga === null
    ? ["normal", "0px"].includes(style.letterSpacing) &&
        !LIGATURES_OFF.test(style.fontVariantLigatures)
    : !["0", "off"].includes(liga.groups?.state ?? "1");
};

const PEN: { paint: Paint | null } = { paint: null };

const penOf = (): Paint | null => (PEN.paint ??= freshPaint());

const oneGlyph = (word: string, style: CSSStyleDeclaration): boolean => {
  const paint = penOf();
  const text = transformed(word, style.textTransform);

  if (paint === null || !joinsLetters(style)) {
    return false;
  }

  paint.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

  const whole = paint.measureText(text).width;
  let apart = 0;

  for (const letter of text) {
    apart += paint.measureText(letter).width;
  }

  return whole > 0 && Math.abs(whole - apart) > apart * NARROWS;
};

const wordsOf = (node: Text): string[] =>
  [...(parentOf(node) ?? node).childNodes].flatMap((child) => {
    const text = isTextNode(child) ? (child.nodeValue ?? "").trim() : "";

    return text === "" ? [] : [text];
  });

const drawsIcon = (node: Text | null, style: CSSStyleDeclaration): boolean =>
  setInIcons(style) ||
  (node !== null &&
    isIconFont(style.fontFamily) &&
    wordsOf(node).every(
      (text) => LIGATURE.test(text) && oneGlyph(text, style)
    ));

const WORD = /\p{L}{2}/u;

const MAX_TEXTS = 2000;

const fontsOfWords = (root: Node): ReadonlySet<string> => {
  const fonts = new Set<string>();
  const walker = DOC.createTreeWalker(document, root, NodeFilter.SHOW_TEXT);
  let seen = 0;

  for (
    let node = walker.nextNode();
    node !== null && seen < MAX_TEXTS;
    node = walker.nextNode()
  ) {
    const parent = parentOf(node);

    if (parent !== null && WORD.test(node.nodeValue ?? "")) {
      seen += 1;
      fonts.add(firstOf(getComputedStyle(parent).fontFamily));
    }
  }

  return fonts;
};

const newFonts = (): Map<Node, ReadonlySet<string>> => new Map();

const rootsOver = (el: Element): Node[] => {
  const roots: Node[] = [document];

  for (
    let root = el.getRootNode();
    root instanceof ShadowRoot;
    root = root.host.getRootNode()
  ) {
    roots.push(root);
  }

  return roots;
};

const setsWords = (name: string, el: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("icon-font:words", newFonts);

  return rootsOver(el).some((root) => {
    const fonts = known.get(root) ?? fontsOfWords(root);

    known.set(root, fonts);

    return fonts.has(name);
  });
};

const isOwnFont = (el: Element, family: string, ctx: RuleContext): boolean => {
  const name = firstOf(family);

  return (
    [...DOC.fonts(document)].some((face) => firstOf(face.family) === name) &&
    !setsWords(name, el, ctx)
  );
};

const drawsLetter = (el: Element, letter: string, ctx: RuleContext): boolean =>
  PSEUDOS.some((pseudo) => {
    const { content, fontFamily } = getComputedStyle(el, pseudo);

    return (
      content.replace(QUOTES, "").toLowerCase() === letter.toLowerCase() &&
      (isIconFont(fontFamily) || isOwnFont(el, fontFamily, ctx))
    );
  });

const namedByGlyph = (el: Element, name: string, ctx: RuleContext): boolean =>
  LETTER.test(name.trim()) &&
  [el, ...el.querySelectorAll("*")].some((part) =>
    drawsLetter(part, name.trim(), ctx)
  );

export { drawsIcon, isIconFont, namedByGlyph, setInIcons };
