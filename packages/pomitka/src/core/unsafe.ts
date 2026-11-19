const UNSAFE_RANGES: readonly (readonly [number, number])[] = [
  [0x00, 0x1f],
  [0x7f, 0x9f],
  [0x06_1c, 0x06_1c],
  [0x20_0b, 0x20_0f],
  [0x20_28, 0x20_2e],
  [0x20_60, 0x20_69],
  [0xfe_ff, 0xfe_ff],
];

const isUnsafe = (char: string, keepLines: boolean): boolean => {
  const code = char.codePointAt(0) ?? 0;

  if (keepLines && (code === 0x09 || code === 0x0a)) {
    return false;
  }

  return UNSAFE_RANGES.some(([low, high]) => code >= low && code <= high);
};

const stripUnsafe = (text: string, keepLines = false, swap = ""): string => {
  let plain = "";

  for (const char of text) {
    plain += isUnsafe(char, keepLines) ? swap : char;
  }

  return plain;
};

export { stripUnsafe };
