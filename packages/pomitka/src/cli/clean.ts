import { stripUnsafe } from "../core/unsafe";

const TEXT_MAX = 2000;

const UNTRUSTED = [
  "headline",
  "reason",
  "data",
  "selector",
  "element",
  "text",
  "markup",
  "component",
  "fix",
  "frame",
  "url",
] as const;

const cleanText = (text: string, max: number = TEXT_MAX): string => {
  const plain = stripUnsafe(text, true);

  return plain.length > max ? `${plain.slice(0, max - 1)}…` : plain;
};

const cleanDeep = (value: unknown): unknown => {
  if (typeof value === "string") {
    return cleanText(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => cleanDeep(item));
  }

  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        cleanText(key),
        cleanDeep(item),
      ])
    );
  }

  return value;
};

export { UNTRUSTED, cleanDeep, cleanText };
