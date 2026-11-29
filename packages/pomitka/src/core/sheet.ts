import type { SheetRow, Sign } from "../types";

const code = (sign: Sign, text: string): SheetRow => ({
  kind: "code",
  sign,
  text,
});

const note = (text: string): SheetRow => ({ kind: "note", text });

const replaced = (from: string, to: string): SheetRow[] => [
  code("-", from),
  code("+", to),
];

export { code, note, replaced };
