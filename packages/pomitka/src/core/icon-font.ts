import type { RuleContext } from "../types";
import { DOC } from "./doc";
import { parentOf } from "./el";
import { PSEUDOS } from "./keywords";

const ICON_FONT =
  /material (?:icons|symbols)|font ?awesome|icomoon|glyphicons|ionicons|remixicon|codicon|bootstrap-icons|lucide|tabler/iu;

const ICON_NAME =
  /(?<!lex|sil)icon|(?<!apple |segoe ui )symbol|glyph|awesome|icomoon/iu;

const QUOTES = /^["']|["']$/gu;

const LETTER = /^[\p{L}\p{N}]$/u;

const setInIcons = (style: CSSStyleDeclaration): boolean =>
  ICON_FONT.test(style.fontFamily.split(",", 1)[0] ?? "");

const firstOf = (family: string): string =>
  (family.split(",", 1)[0] ?? "").trim().replace(QUOTES, "").toLowerCase();

const isIconFont = (family: string): boolean => ICON_NAME.test(firstOf(family));

const WORD = /\p{L}{2}/u;

const MAX_TEXTS = 2000;

const fontsOfWords = (): ReadonlySet<string> => {
  const fonts = new Set<string>();
  const walker = DOC.createTreeWalker(
    document,
    DOC.documentElement(document),
    NodeFilter.SHOW_TEXT
  );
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

const isOwnFont = (family: string, ctx: RuleContext): boolean => {
  const name = firstOf(family);

  return (
    [...DOC.fonts(document)].some((face) => firstOf(face.family) === name) &&
    !ctx.pass("icon-font:words", fontsOfWords).has(name)
  );
};

const drawsLetter = (el: Element, letter: string, ctx: RuleContext): boolean =>
  PSEUDOS.some((pseudo) => {
    const { content, fontFamily } = getComputedStyle(el, pseudo);

    return (
      content.replace(QUOTES, "").toLowerCase() === letter.toLowerCase() &&
      (isIconFont(fontFamily) || isOwnFont(fontFamily, ctx))
    );
  });

const namedByGlyph = (el: Element, name: string, ctx: RuleContext): boolean =>
  LETTER.test(name.trim()) &&
  [el, ...el.querySelectorAll("*")].some((part) =>
    drawsLetter(part, name.trim(), ctx)
  );

export { isIconFont, namedByGlyph, setInIcons };
