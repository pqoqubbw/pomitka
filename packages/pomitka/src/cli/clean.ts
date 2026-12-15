import { stripUnsafe } from "../core/unsafe";

const TEXT_MAX = 2000;

const UNTRUSTED = [
  "rule",
  "headline",
  "reason",
  "data",
  "selector",
  "element",
  "text",
  "markup",
  "component",
  "fix",
  "elsewhere",
  "frame",
  "url",
  "tab",
  "moved",
  "landed",
] as const;

const cleanText = (
  text: string,
  max: number = TEXT_MAX,
  keepLines = false
): string => {
  const plain = stripUnsafe(text, keepLines, keepLines ? "" : " ");

  return plain.length > max ? `${plain.slice(0, max - 1)}…` : plain;
};

const cleanDeep = (value: unknown, keepLines = false): unknown => {
  if (typeof value === "string") {
    return cleanText(value, TEXT_MAX, keepLines);
  }

  if (Array.isArray(value)) {
    return value.map((item) => cleanDeep(item, keepLines));
  }

  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        cleanText(key),
        cleanDeep(item, keepLines),
      ])
    );
  }

  return value;
};

export { UNTRUSTED, cleanDeep, cleanText };
