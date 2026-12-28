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
  (family.split(",", 1)[0] ?? "").trim().replaceAll(QUOTES, "");

const isIconFont = (family: string): boolean => ICON_NAME.test(firstOf(family));

const isOwnFont = (el: Element, family: string): boolean => {
  const host = parentOf(el);
  const name = firstOf(family);

  return (
    host !== null &&
    firstOf(getComputedStyle(host).fontFamily) !== name &&
    [...DOC.fonts(document)].some((face) => firstOf(face.family) === name)
  );
};

const drawsLetter = (el: Element, letter: string): boolean =>
  PSEUDOS.some((pseudo) => {
    const { content, fontFamily } = getComputedStyle(el, pseudo);

    return (
      content.replaceAll(QUOTES, "").toLowerCase() === letter.toLowerCase() &&
      (isIconFont(fontFamily) || isOwnFont(el, fontFamily))
    );
  });

const namedByGlyph = (el: Element, name: string): boolean =>
  LETTER.test(name.trim()) &&
  [el, ...el.querySelectorAll("*")].some((part) =>
    drawsLetter(part, name.trim())
  );

export { isIconFont, namedByGlyph, setInIcons };
