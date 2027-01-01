import { DOC } from "../core/doc";
import { textOf } from "../core/dom";
import { hasPrefix } from "../core/native";
import { truncate } from "../core/text";
import { stripUnsafe } from "../core/unsafe";

const MARKUP_MAX = 300;
const TEXT_MAX = 60;
const INLINE_MAX = 160;

const VALUE_ATTRIBUTES = new Set([
  "class",
  "dir",
  "for",
  "id",
  "lang",
  "name",
  "role",
  "scope",
  "tabindex",
  "type",
]);

const ATTRIBUTE_VALUE_MAX = 80;

const TOKEN_VALUE = /^[\w -]{0,24}$/u;

const TEXT_ARIA = new Set([
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
  "aria-braillelabel",
  "aria-keyshortcuts",
]);

const attributeOf = (name: string, value: string): string => {
  if (value === "") {
    return name === "alt" ? 'alt=""' : name;
  }

  if (VALUE_ATTRIBUTES.has(name)) {
    return `${name}="${value.slice(0, ATTRIBUTE_VALUE_MAX)}"`;
  }

  if (
    hasPrefix(name, "aria-") &&
    !TEXT_ARIA.has(name) &&
    TOKEN_VALUE.test(value)
  ) {
    return `${name}="${value}"`;
  }

  return name === "alt" ? 'alt="…"' : name;
};

const visibleTextOf = (el: Element): string =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
    ? ""
    : textOf(el, TEXT_MAX);

const markupOf = (el: Element, max: number = MARKUP_MAX): string => {
  if (el === DOC.documentElement(document)) {
    return "<html>";
  }

  const attributes = [...el.attributes].map((attribute) =>
    attributeOf(attribute.name, attribute.value)
  );
  const open =
    attributes.length === 0
      ? `<${el.localName}>`
      : `<${el.localName} ${attributes.join(" ")}>`;
  const text = visibleTextOf(el);
  const html = text === "" ? open : `${open}${text}</${el.localName}>`;

  return truncate(html, max);
};

const inline = (text: string, max: number = INLINE_MAX): string => {
  const plain = stripUnsafe(text, false, " ").replace(/`/gu, "'").trim();

  return truncate(plain, max);
};

export { TEXT_MAX, inline, markupOf, visibleTextOf };
