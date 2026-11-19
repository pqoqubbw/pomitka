const CONTROL_RANGES: readonly (readonly [number, number])[] = [
  [0x00, 0x08],
  [0x0b, 0x1f],
  [0x7f, 0x9f],
  [0x06_1c, 0x06_1c],
  [0x20_0b, 0x20_0f],
  [0x20_2a, 0x20_2e],
  [0x20_60, 0x20_69],
  [0xfe_ff, 0xfe_ff],
];

const isControl = (char: string): boolean => {
  const code = char.codePointAt(0) ?? 0;

  return CONTROL_RANGES.some(([low, high]) => code >= low && code <= high);
};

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
  let plain = "";

  for (const char of text) {
    if (!isControl(char)) {
      plain += char;
    }
  }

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
