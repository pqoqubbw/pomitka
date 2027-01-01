import { hasSuffix } from "./native";
import { WIN } from "./win";

type Box = { width: number; height: number; font: number; root: number };

type Shift = { x: number; y: number; sx: number; sy: number; depth: boolean };

const SMALL_TRAVEL = 16;

const FAR = Number.POSITIVE_INFINITY;

const CALL = /(?<name>[a-z\d]+)\((?<args>[^()]*)\)/giu;

const VAR = /var\(\s*(?<name>--[\w-]+)\s*(?:,(?<fallback>[^()]*))?\)/u;

const SPLIT = /[\s,]+/u;

const LENGTH = /^(?<amount>-?[\d.]+(?:e-?\d+)?)(?<unit>px|%|r?em|vw|vh)?$/iu;

const still = (): Shift => ({ depth: false, sx: 1, sy: 1, x: 0, y: 0 });

const lengthOf = (raw: string, size: number, box: Box): number => {
  const groups = LENGTH.exec(raw.trim())?.groups;

  if (groups === undefined) {
    return Number.NaN;
  }

  const amount = Number(groups.amount);
  const unit = groups.unit?.toLowerCase() ?? "";

  if (unit === "%") {
    return (amount / 100) * size;
  }

  if (unit === "rem") {
    return amount * box.root;
  }

  if (unit === "em") {
    return amount * box.font;
  }

  if (unit === "vw") {
    return (amount / 100) * WIN.innerWidth;
  }

  if (unit === "vh") {
    return (amount / 100) * WIN.innerHeight;
  }

  return unit === "px" || amount === 0 ? amount : Number.NaN;
};

const factorOf = (raw: string): number => {
  const text = raw.trim();

  return hasSuffix(text, "%") ? Number(text.slice(0, -1)) / 100 : Number(text);
};

const resolve = (
  value: string,
  lookup: (name: string) => string | undefined
): string => {
  let text = value;

  for (let guard = 0; guard < 8; guard += 1) {
    const match = VAR.exec(text);

    if (match === null) {
      return text;
    }

    const name = match.groups?.name ?? "";
    const found = lookup(name)?.trim();
    const swap =
      found === undefined || found === ""
        ? (match.groups?.fallback ?? "unknown(0)")
        : found;

    text = text.replace(match[0], swap);
  }

  return text;
};

type Apply = (shift: Shift, args: readonly string[], box: Box) => void;

const moveX: Apply = (shift, [x = "0"], box) => {
  shift.x += lengthOf(x, box.width, box);
};

const moveY: Apply = (shift, [y = "0"], box) => {
  shift.y += lengthOf(y, box.height, box);
};

const moveXY: Apply = (shift, [x = "0", y = "0", z = "0"], box) => {
  shift.x += lengthOf(x, box.width, box);
  shift.y += lengthOf(y, box.height, box);
  shift.depth ||= lengthOf(z, 0, box) !== 0;
};

const scaleXY: Apply = (shift, [x = "1", y]) => {
  shift.sx *= factorOf(x);
  shift.sy *= factorOf(y ?? x);
};

const matrix: Apply = (shift, args) => {
  const [a = 1, b = 0, c = 0, d = 1, e = Number.NaN, f = Number.NaN] =
    args.map(Number);

  shift.sx *= Math.hypot(a, b);
  shift.sy *= Math.hypot(c, d);
  shift.x += e;
  shift.y += f;
};

const deep: Apply = (shift) => {
  shift.depth = true;
};

const flat: Apply = (shift) => {
  shift.depth ||= false;
};

const CALLS: Readonly<Record<string, Apply>> = {
  matrix,
  matrix3d: deep,
  perspective: deep,
  rotate: flat,
  rotate3d: deep,
  rotatex: deep,
  rotatey: deep,
  rotatez: flat,
  scale: scaleXY,
  scale3d: scaleXY,
  scalex: (shift, [x = "1"]) => {
    shift.sx *= factorOf(x);
  },
  scaley: (shift, [y = "1"]) => {
    shift.sy *= factorOf(y);
  },
  translate: moveXY,
  translate3d: moveXY,
  translatex: moveX,
  translatey: moveY,
  translatez: (shift, [z = "0"], box) => {
    shift.depth ||= lengthOf(z, 0, box) !== 0;
  },
};

const applyCall = (
  shift: Shift,
  name: string,
  args: readonly string[],
  box: Box
): void => {
  const apply = CALLS[name];

  if (apply === undefined) {
    shift.x = Number.NaN;
  } else {
    apply(shift, args, box);
  }
};

const transformShift = (value: string, box: Box): Shift => {
  const shift = still();
  const text = value.trim();

  if (text === "" || text === "none") {
    return shift;
  }

  for (const match of text.matchAll(CALL)) {
    const name = (match.groups?.name ?? "").toLowerCase();
    const args = (match.groups?.args ?? "")
      .split(SPLIT)
      .filter((arg) => arg !== "");

    applyCall(shift, name, args, box);
  }

  return shift;
};

const propertyShift = (name: string, value: string, box: Box): Shift => {
  const text = value.trim();

  if (name === "transform") {
    return transformShift(text, box);
  }

  const shift = still();

  if (text === "" || text === "none") {
    return shift;
  }

  const parts = text.split(SPLIT).filter((part) => part !== "");

  if (name === "translate") {
    shift.x = lengthOf(parts[0] ?? "0", box.width, box);
    shift.y = lengthOf(parts[1] ?? "0", box.height, box);
    shift.depth = lengthOf(parts[2] ?? "0", 0, box) !== 0;
  } else if (name === "scale") {
    shift.sx = factorOf(parts[0] ?? "1");
    shift.sy = factorOf(parts[1] ?? parts[0] ?? "1");
  } else if (name === "rotate") {
    shift.depth = parts.length > 1;
  } else {
    shift.x = Number.NaN;
  }

  return shift;
};

const OFFSETS: ReadonlySet<string> = new Set([
  "bottom",
  "left",
  "right",
  "top",
  "margin-bottom",
  "margin-left",
  "margin-right",
  "margin-top",
  "inset-block-end",
  "inset-block-start",
  "inset-inline-end",
  "inset-inline-start",
]);

const travelOf = (
  name: string,
  value: string,
  rest: string,
  box: Box
): number => {
  if (OFFSETS.has(name)) {
    const size =
      name.includes("left") || name.includes("right") || name.includes("inline")
        ? box.width
        : box.height;
    const moved = Math.abs(
      lengthOf(value, size, box) - lengthOf(rest, size, box)
    );

    return Number.isNaN(moved) ? FAR : moved;
  }

  if (
    name !== "transform" &&
    name !== "translate" &&
    name !== "scale" &&
    name !== "rotate"
  ) {
    return FAR;
  }

  const to = propertyShift(name, value, box);
  const from = propertyShift(name, rest, box);

  if (to.depth || from.depth) {
    return FAR;
  }

  const moved =
    Math.hypot(to.x - from.x, to.y - from.y) +
    Math.max(
      (Math.abs(to.sx - from.sx) * box.width) / 2,
      (Math.abs(to.sy - from.sy) * box.height) / 2
    );

  return Number.isNaN(moved) ? FAR : moved;
};

export type { Box };
export { resolve, SMALL_TRAVEL, travelOf };
