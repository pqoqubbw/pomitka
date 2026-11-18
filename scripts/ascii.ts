import { readFileSync, writeFileSync } from "node:fs";

const HEX = 16;
const WIDTH = 4;
const ASCII_MAX = 0x7f;
const BMP_MAX = 0xff_ff;
const ASTRAL_BASE = 0x1_00_00;
const HIGH = 0xd8_00;
const LOW = 0xdc_00;
const SPAN = 0x4_00;

const unit = (code: number): string =>
  `\\u${code.toString(HEX).toUpperCase().padStart(WIDTH, "0")}`;

const escapeChar = (char: string): string => {
  const code = char.codePointAt(0) ?? 0;

  if (code <= ASCII_MAX) {
    return char;
  }

  if (code <= BMP_MAX) {
    return unit(code);
  }

  const offset = code - ASTRAL_BASE;

  return `${unit(HIGH + Math.floor(offset / SPAN))}${unit(LOW + (offset % SPAN))}`;
};

const escape = (text: string): string =>
  Array.from(text, (char) => escapeChar(char)).join("");

for (const file of process.argv.slice(2)) {
  writeFileSync(file, escape(readFileSync(file, "utf-8")));
}
