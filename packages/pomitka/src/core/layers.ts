import { hasSuffix } from "./native";
import { leadingNumber } from "./number";

type Region = { x: number; y: number; w: number; h: number };

const PARENS = /[()]/u;

const whole = (parts: readonly string[]): string[] =>
  parts.map((item) => item.trim()).filter((item) => item !== "");

const COMMA_MARKS = /["(),]/u;

const SPACE_MARKS = /["()\s]/u;

const STRING_MARKS = /\\.|"/su;

const quoteEnd = (value: string, open: number): number => {
  const first = value.indexOf('"', open + 1);

  if (first === -1 || value[first - 1] !== "\\") {
    return first === -1 ? open : first;
  }

  const marks = new RegExp(STRING_MARKS, "gsu");

  marks.lastIndex = open + 1;

  for (let mark = marks.exec(value); mark; mark = marks.exec(value)) {
    if (mark[0] === '"') {
      return mark.index;
    }
  }

  return open;
};

const splitTop = (value: string, comma: boolean): string[] => {
  if (!PARENS.test(value) || (comma && !value.includes(","))) {
    return whole(value.split(comma ? "," : /\s+/u));
  }

  const parts: string[] = [];
  const marks = new RegExp(comma ? COMMA_MARKS : SPACE_MARKS, "gu");
  let depth = 0;
  let from = 0;

  for (let mark = marks.exec(value); mark; mark = marks.exec(value)) {
    const [char] = mark;

    if (char === '"') {
      marks.lastIndex = quoteEnd(value, mark.index) + 1;
    } else if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;
    } else if (depth === 0) {
      parts.push(value.slice(from, mark.index));
      from = mark.index + 1;
    }
  }

  parts.push(value.slice(from));

  return whole(parts);
};

const argsOfList = (value: string): string[] => splitTop(value, true);

const UNSCROLLED: ReadonlySet<string> = new Set(["clip", "visible"]);

const attachedOf = (style: CSSStyleDeclaration): string => {
  const { backgroundAttachment, overflowX, overflowY } = style;

  return UNSCROLLED.has(overflowX) && UNSCROLLED.has(overflowY)
    ? backgroundAttachment.replace(/local/gu, "scroll")
    : backgroundAttachment;
};

const wordsOf = (value: string): string[] => splitTop(value, false);

const SLACK = 0.5;

const TOKENS = /\d*\.?\d+(?:e-?\d+)?(?:px|%)?|[a-z]+\(|[-+*/(),]/giu;

type Cursor = {
  tokens: string[];
  at: number;
  total: number;
  read: (cursor: Cursor) => number;
};

const peek = (cursor: Cursor): string => cursor.tokens[cursor.at] ?? "";

const take = (cursor: Cursor): string => {
  const token = peek(cursor);

  cursor.at += 1;

  return token;
};

const argsOf = (cursor: Cursor): number[] => {
  const values = [cursor.read(cursor)];

  while (peek(cursor) === ",") {
    take(cursor);
    values.push(cursor.read(cursor));
  }

  if (take(cursor) !== ")") {
    return [Number.NaN];
  }

  return values;
};

const FUNCTIONS: Readonly<Record<string, (values: number[]) => number>> = {
  "calc(": (values) => values[0] ?? Number.NaN,
  "clamp(": ([low = Number.NaN, value = Number.NaN, high = Number.NaN]) =>
    Math.max(low, Math.min(value, high)),
  "max(": (values) => Math.max(...values),
  "min(": (values) => Math.min(...values),
};

const unitOf = (token: string, total: number): number => {
  if (hasSuffix(token, "%")) {
    return (Number(token.slice(0, -1)) / 100) * total;
  }

  return hasSuffix(token, "px") ? Number(token.slice(0, -2)) : Number(token);
};

const factor = (cursor: Cursor): number => {
  const token = take(cursor);
  const fn = FUNCTIONS[token.toLowerCase()];

  if (fn) {
    return fn(argsOf(cursor));
  }

  if (token === "(") {
    return argsOf(cursor)[0] ?? Number.NaN;
  }

  if (token === "-") {
    return -factor(cursor);
  }

  return unitOf(token, cursor.total);
};

const product = (cursor: Cursor): number => {
  let value = factor(cursor);

  while (peek(cursor) === "*" || peek(cursor) === "/") {
    const op = take(cursor);
    const next = factor(cursor);

    value = op === "*" ? value * next : value / next;
  }

  return value;
};

const sum = (cursor: Cursor): number => {
  let value = product(cursor);

  while (peek(cursor) === "+" || peek(cursor) === "-") {
    const op = take(cursor);
    const next = product(cursor);

    value = op === "+" ? value + next : value - next;
  }

  return value;
};

const positionOf = (raw: string, length: number): number | null => {
  const value = raw.trim();

  if (value === "") {
    return null;
  }

  const tokens = value.match(TOKENS) ?? [];

  if (tokens.join("") !== value.replace(/\s+/gu, "")) {
    return Number.NaN;
  }

  const cursor: Cursor = { at: 0, read: sum, tokens, total: length };
  const result = sum(cursor);

  return cursor.at === tokens.length ? result : Number.NaN;
};

const stopsAt = (
  stops: readonly { at: number | null }[],
  length: number
): number[] => {
  const at = stops.map((stop) => stop.at);

  at[0] ??= 0;
  at[at.length - 1] ??= length;

  let last = Number.NEGATIVE_INFINITY;

  for (let index = 0; index < at.length; index += 1) {
    let value = at[index];

    if (value === null || value === undefined) {
      const next = at.findIndex((item, j) => j > index && item !== null);
      const end = at[next] ?? length;

      value = last + (end - last) / (next - index + 1);
    }

    last = Math.max(last, value);
    at[index] = last;
  }

  return at.map((value) => value ?? 0);
};

const GRADIENT_SETUP: Readonly<RegExp> =
  /^(?:to |in |from |at |circle|ellipse|closest-|farthest-|-?[\d.])/u;

const cycled = (
  list: readonly string[],
  index: number,
  fallback: string
): string =>
  list.length === 0 ? fallback : (list[index % list.length] ?? fallback);

const sizeOf = (token: string | undefined, total: number): number | null => {
  if (token === undefined || token === "auto") {
    return total;
  }

  const value = positionOf(token, total);

  return value === null || Number.isNaN(value) ? null : value;
};

const regionOf = (
  size: string,
  position: string,
  repeat: string,
  box: { width: number; height: number }
): Region | null => {
  const sizes = wordsOf(size);
  const full = sizes[0] === "cover" || sizes[0] === "contain";
  const w = full ? box.width : sizeOf(sizes[0], box.width);
  const h = full ? box.height : sizeOf(sizes[1] ?? "auto", box.height);

  if (w === null || h === null) {
    return null;
  }

  const [px = "0px", py = "0px"] = wordsOf(position);
  const x = positionOf(px, box.width - w);
  const y = positionOf(py, box.height - h);

  if (x === null || y === null || Number.isNaN(x) || Number.isNaN(y)) {
    return null;
  }

  const covering = w >= box.width - SLACK && h >= box.height - SLACK;
  const larger = w > box.width + SLACK || h > box.height + SLACK;
  const repeats = wordsOf(repeat);

  return repeats.every((word) => word === "no-repeat") ||
    (covering && !(larger && repeats.includes("round")))
    ? { h, w, x, y }
    : null;
};

const shrink = (rect: DOMRect, by: readonly number[]): DOMRect => {
  const [top = 0, right = 0, bottom = 0, left = 0] = by;

  return new DOMRect(
    rect.left + left,
    rect.top + top,
    Math.max(rect.width - left - right, 0),
    Math.max(rect.height - top - bottom, 0)
  );
};

const boxIn = (
  rect: DOMRect,
  style: CSSStyleDeclaration,
  box: string
): DOMRect => {
  if (box !== "content-box" && box !== "padding-box") {
    return rect;
  }

  const borders = [
    style.borderTopWidth,
    style.borderRightWidth,
    style.borderBottomWidth,
    style.borderLeftWidth,
  ].map((value) => leadingNumber(value));
  const paddings = [
    style.paddingTop,
    style.paddingRight,
    style.paddingBottom,
    style.paddingLeft,
  ].map((value) => leadingNumber(value));

  if (box === "content-box") {
    return shrink(
      rect,
      borders.map((value, index) => value + (paddings[index] ?? 0))
    );
  }

  return shrink(rect, borders);
};

const LINEAR_CALL: Readonly<RegExp> = /^linear-gradient\((?<inner>.*)\)$/su;

const GRADIENT_CALL: Readonly<RegExp> =
  /^(?:repeating-)?(?:linear|radial|conic)-gradient\((?<inner>.*)\)$/su;

const NO_URL = 'url("")';

const CLEAR_STOPS = "transparent, transparent";

const noImage = (image: string): boolean =>
  image === "none" || argsOfList(image).every((layer) => layer === NO_URL);

const ZERO_SIZE: ReadonlySet<string> = new Set(["0", "0%", "0px"]);

const zeroSized = (size: string): boolean =>
  wordsOf(size).some((word) => ZERO_SIZE.has(word));

const paintsNoImage = (style: CSSStyleDeclaration): boolean => {
  const { backgroundImage } = style;

  if (backgroundImage === "none") {
    return true;
  }

  const sizes = argsOfList(style.backgroundSize);

  return argsOfList(backgroundImage).every(
    (layer, index) => noImage(layer) || zeroSized(cycled(sizes, index, "auto"))
  );
};

const unblended = (style: CSSStyleDeclaration): boolean =>
  argsOfList(style.backgroundBlendMode).every((mode) => mode === "normal");

const hasFrame = (style: CSSStyleDeclaration): boolean =>
  !noImage(style.borderImageSource ?? "");

const FRAME_SIDES = ["top", "right", "bottom", "left"] as const;

const rimOnly = (style: CSSStyleDeclaration): boolean => {
  const [top = "", right = top, bottom = top, left = right] =
    style.borderImageWidth.split(" ");
  const widths = { bottom, left, right, top };

  return FRAME_SIDES.every((side) => {
    const room =
      leadingNumber(style.getPropertyValue(`padding-${side}`)) +
      leadingNumber(style.getPropertyValue(`border-${side}-width`));
    const width = widths[side];

    return (
      width === "0" || (hasSuffix(width, "px") && leadingNumber(width) <= room)
    );
  });
};

const frameFills = (style: CSSStyleDeclaration): boolean =>
  hasFrame(style) &&
  (style.borderImageSlice.includes("fill") ||
    (style.borderImageWidth !== "1" && !rimOnly(style)));

const linearLayers = (image: string): string[] | null => {
  const inners = argsOfList(image).map((layer) =>
    layer === NO_URL
      ? CLEAR_STOPS
      : (LINEAR_CALL.exec(layer)?.groups?.inner ?? null)
  );

  return inners.length > 0 && inners.every((inner) => inner !== null)
    ? inners.filter((inner): inner is string => inner !== null)
    : null;
};

export type { Region };
export {
  GRADIENT_CALL,
  GRADIENT_SETUP,
  LINEAR_CALL,
  argsOfList,
  attachedOf,
  boxIn,
  shrink,
  stopsAt,
  cycled,
  linearLayers,
  frameFills,
  hasFrame,
  paintsNoImage,
  noImage,
  positionOf,
  regionOf,
  unblended,
  wordsOf,
  zeroSized,
};
