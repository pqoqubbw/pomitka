import { attrOf } from "./el";
import { indexed } from "./native";

type Token =
  | { kind: "string"; value: string }
  | { kind: "function"; name: string; args: string }
  | { kind: "slash" }
  | { kind: "word"; value: string };

type Resolved = { text: string; unsure: boolean };

const SPACE = /[\t\n\f\r ]/u;

const SPACES = /[\t\n\f\r ]+/u;

const IDENT = /^-?[_a-zA-Z\u0080-￿][-\w\u0080-￿]*/u;

const ESCAPE = /\\(?:(?<hex>[0-9a-fA-F]{1,6})[\t\n\f\r ]?|(?<char>[\s\S]))/gu;

const INTEGER = /^[+-]?\d+$/u;

const MAX_CODE_POINT = 0x10_ff_ff;

const HEX = 16;

const REPLACEMENT = "�";

const PICTURES: ReadonlySet<string> = new Set([
  "-webkit-image-set",
  "image-set",
  "url",
]);

const SILENT_WORDS: ReadonlySet<string> = new Set([
  "no-open-quote",
  "no-close-quote",
]);

const unescapeCss = (raw: string): string =>
  raw.replace(
    ESCAPE,
    (_match: string, hex: string | undefined, char: string | undefined) => {
      if (hex === undefined) {
        return char === "\n" ? "" : (char ?? "");
      }

      const code = Number.parseInt(hex, HEX);

      return code === 0 || code > MAX_CODE_POINT
        ? REPLACEMENT
        : String.fromCodePoint(code);
    }
  );

const stringEnd = (text: string, start: number, quote: string): number => {
  let index = start;

  while (index < text.length && text[index] !== quote) {
    index += text[index] === "\\" ? 2 : 1;
  }

  return index < text.length ? index : -1;
};

const closingParen = (text: string, start: number): number => {
  let depth = 1;
  let index = start;

  while (index < text.length) {
    const char = text[index];

    if (char === '"' || char === "'") {
      const end = stringEnd(text, index + 1, char);

      if (end === -1) {
        return -1;
      }

      index = end + 1;

      continue;
    }

    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;

      if (depth === 0) {
        return index;
      }
    }

    index += 1;
  }

  return -1;
};

const tokenize = (text: string): Token[] | null => {
  const tokens: Token[] = [];
  let index = 0;

  while (index < text.length) {
    const char = text[index] ?? "";

    if (SPACE.test(char)) {
      index += 1;

      continue;
    }

    if (char === '"' || char === "'") {
      const end = stringEnd(text, index + 1, char);

      if (end === -1) {
        return null;
      }

      tokens.push({
        kind: "string",
        value: unescapeCss(text.slice(index + 1, end)),
      });

      index = end + 1;

      continue;
    }

    if (char === "/") {
      tokens.push({ kind: "slash" });
      index += 1;

      continue;
    }

    const word = IDENT.exec(text.slice(index))?.[0];

    if (word === undefined) {
      return null;
    }

    index += word.length;

    if (text[index] !== "(") {
      tokens.push({ kind: "word", value: word.toLowerCase() });

      continue;
    }

    const end = closingParen(text, index + 1);

    if (end === -1) {
      return null;
    }

    tokens.push({
      args: text.slice(index + 1, end),
      kind: "function",
      name: word.toLowerCase(),
    });

    index = end + 1;
  }

  return tokens;
};

const counterIn = (
  list: string,
  name: string,
  fallback: number
): number | null => {
  const parts = list.trim().split(SPACES);

  for (const [index, part] of indexed(parts)) {
    if (part === name) {
      const next = parts[index + 1] ?? "";

      return INTEGER.test(next) ? Number(next) : fallback;
    }
  }

  return null;
};

const counterValue = (
  style: CSSStyleDeclaration,
  name: string
): number | null => {
  const set = counterIn(style.getPropertyValue("counter-set"), name, 0);

  if (set !== null) {
    return set;
  }

  const reset = counterIn(style.getPropertyValue("counter-reset"), name, 0);

  if (reset === null) {
    return null;
  }

  return (
    reset +
    (counterIn(style.getPropertyValue("counter-increment"), name, 1) ?? 0)
  );
};

const attrValue = (el: Element, args: string): string | null => {
  const comma = args.indexOf(",");
  const head = (comma === -1 ? args : args.slice(0, comma)).trim();
  const name = head.split(SPACES)[0] ?? "";
  const own = name === "" ? null : attrOf(el, name);

  if (own !== null) {
    return own;
  }

  if (comma === -1) {
    return "";
  }

  const fallback = tokenize(args.slice(comma + 1));
  const [first] = fallback ?? [];

  if (fallback?.length === 1 && first?.kind === "string") {
    return first.value;
  }

  return null;
};

const counterText = (
  style: CSSStyleDeclaration,
  args: string
): string | null => {
  const [name = "", kind = "decimal"] = args
    .split(",")
    .map((part) => part.trim());

  if (kind !== "decimal") {
    return null;
  }

  const value = counterValue(style, name);

  return value === null ? null : ` ${value} `;
};

const tokenText = (
  token: Token,
  el: Element,
  style: CSSStyleDeclaration
): string | null => {
  switch (token.kind) {
    case "string": {
      return token.value;
    }

    case "function": {
      if (token.name === "attr") {
        return attrValue(el, token.args);
      }

      if (token.name === "counter") {
        return counterText(style, token.args);
      }

      return PICTURES.has(token.name) ? "" : null;
    }

    case "word": {
      return SILENT_WORDS.has(token.value) ? "" : null;
    }

    case "slash": {
      return null;
    }

    default: {
      return null;
    }
  }
};

const contentText = (
  el: Element,
  style: CSSStyleDeclaration,
  content: string
): Resolved => {
  const tokens = tokenize(content);

  if (tokens === null) {
    return { text: "", unsure: true };
  }

  const slash = tokens.findIndex((token) => token.kind === "slash");
  const chosen = slash === -1 ? tokens : tokens.slice(slash + 1);
  let text = "";
  let unsure = false;

  for (const token of chosen) {
    const part = tokenText(token, el, style);

    if (part === null) {
      unsure = true;
    } else {
      text += part;
    }
  }

  return { text, unsure };
};

export { contentText, unescapeCss };
