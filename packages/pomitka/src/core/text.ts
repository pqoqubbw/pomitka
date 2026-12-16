const ELLIPSIS = "…";

const SNIPPET_LENGTH = 60;

const SVG_NS = "http://www.w3.org/2000/svg";

const HTML_NS = "http://www.w3.org/1999/xhtml";

const SPACE_RUN: Readonly<RegExp> = /[\t\n\f\r ]+/gu;

const NON_SPACE_CHAR: Readonly<RegExp> = /[^\t\n\f\r ]/u;

const LAST_WORD: Readonly<RegExp> = /\s+\S*$/u;

const capitalize = (text: string): string =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

const truncate = (text: string, max: number): string =>
  text.length > max ? `${text.slice(0, max - 1)}${ELLIPSIS}` : text;

const clip = (text: string, max: number): string =>
  text.length > max
    ? `${text
        .slice(0, max)
        .replace(LAST_WORD, "")
        .slice(0, max - 1)}${ELLIPSIS}`
    : text;

export {
  ELLIPSIS,
  HTML_NS,
  NON_SPACE_CHAR,
  SNIPPET_LENGTH,
  SPACE_RUN,
  SVG_NS,
  capitalize,
  clip,
  truncate,
};
