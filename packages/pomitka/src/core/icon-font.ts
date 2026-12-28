import { PSEUDOS } from "./keywords";

const ICON_FONT =
  /material (?:icons|symbols)|font ?awesome|icomoon|glyphicons|ionicons|remixicon|codicon|bootstrap-icons|lucide|tabler/iu;

const ICON_NAME =
  /(?<!lex|sil)icon|(?<!apple |segoe ui )symbol|glyph|awesome|icomoon/iu;

const QUOTES = /^["']|["']$/gu;

const LETTER = /^[\p{L}\p{N}]$/u;

const setInIcons = (style: CSSStyleDeclaration): boolean =>
  ICON_FONT.test(style.fontFamily.split(",", 1)[0] ?? "");

const isIconFont = (family: string): boolean =>
  ICON_NAME.test((family.split(",", 1)[0] ?? "").trim().replaceAll(QUOTES, ""));

const drawsLetter = (el: Element, letter: string): boolean =>
  PSEUDOS.some((pseudo) => {
    const { content, fontFamily } = getComputedStyle(el, pseudo);

    return (
      isIconFont(fontFamily) &&
      content.replaceAll(QUOTES, "").toLowerCase() === letter.toLowerCase()
    );
  });

const namedByGlyph = (el: Element, name: string): boolean =>
  LETTER.test(name.trim()) &&
  [el, ...el.querySelectorAll("*")].some((part) =>
    drawsLetter(part, name.trim())
  );

export { isIconFont, namedByGlyph, setInIcons };
