import { indexed } from "./native";

type Flat = { lines: number[][]; points: number; limit: number };

const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/uy;

const SEPARATORS = /[\s,]*/uy;

const COMMAND = /[MmLlHhVvCcSsQqTtAaZz]/u;

const ARITY: Readonly<Record<string, number>> = {
  a: 7,
  c: 6,
  h: 1,
  l: 2,
  m: 2,
  q: 4,
  s: 4,
  t: 2,
  v: 1,
  z: 0,
};

type Cursor = { at: number; text: string };

const skip = (cursor: Cursor): void => {
  SEPARATORS.lastIndex = cursor.at;
  SEPARATORS.exec(cursor.text);
  cursor.at = SEPARATORS.lastIndex;
};

const numberAt = (cursor: Cursor): number | null => {
  skip(cursor);
  NUMBER.lastIndex = cursor.at;

  const found = NUMBER.exec(cursor.text);

  if (found === null) {
    return null;
  }

  cursor.at = NUMBER.lastIndex;

  return Number(found[0]);
};

const flagAt = (cursor: Cursor): number | null => {
  skip(cursor);

  const char = cursor.text[cursor.at];

  if (char !== "0" && char !== "1") {
    return null;
  }

  cursor.at += 1;

  return Number(char);
};

const argsAt = (cursor: Cursor, kind: string): number[] | null => {
  const args: number[] = [];

  for (let index = 0; index < (ARITY[kind] ?? 0); index += 1) {
    const value =
      kind === "a" && (index === 3 || index === 4)
        ? flagAt(cursor)
        : numberAt(cursor);

    if (value === null || !Number.isFinite(value)) {
      return null;
    }

    args.push(value);
  }

  return args;
};

const add = (flat: Flat, x: number, y: number): boolean => {
  const line = flat.lines.at(-1);

  flat.points += 1;

  if (line === undefined || flat.points > flat.limit) {
    return false;
  }

  line.push(x, y);

  return true;
};

const pieces = (length: number, step: number): number =>
  Math.max(1, Math.ceil(length / step));

const curve = (
  flat: Flat,
  controls: readonly number[],
  step: number
): boolean => {
  const degree = controls.length / 2 - 1;
  let length = 0;

  for (let index = 2; index < controls.length; index += 2) {
    length += Math.hypot(
      (controls[index] ?? 0) - (controls[index - 2] ?? 0),
      (controls[index + 1] ?? 0) - (controls[index - 1] ?? 0)
    );
  }

  const count = pieces(degree * length, step);

  for (let piece = 1; piece <= count; piece += 1) {
    const t = piece / count;
    const u = 1 - t;
    const weights =
      degree === 2
        ? [u * u, 2 * u * t, t * t]
        : [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    let x = 0;
    let y = 0;

    for (const [index, weight] of indexed(weights)) {
      x += weight * (controls[index * 2] ?? 0);
      y += weight * (controls[index * 2 + 1] ?? 0);
    }

    if (!add(flat, x, y)) {
      return false;
    }
  }

  return true;
};

const turn = (ux: number, uy: number, vx: number, vy: number): number => {
  const angle = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);

  return Number.isFinite(angle) ? angle : 0;
};

const arc = (
  flat: Flat,
  [x1, y1, rxIn, ryIn, rotation, large, sweep, x2, y2]: readonly number[],
  step: number
): boolean => {
  let rx = Math.abs(rxIn ?? 0);
  let ry = Math.abs(ryIn ?? 0);
  const from = { x: x1 ?? 0, y: y1 ?? 0 };
  const to = { x: x2 ?? 0, y: y2 ?? 0 };

  if (rx === 0 || ry === 0 || (from.x === to.x && from.y === to.y)) {
    return add(flat, to.x, to.y);
  }

  const phi = ((rotation ?? 0) * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (from.x - to.x) / 2;
  const dy = (from.y - to.y) / 2;
  const px = cos * dx + sin * dy;
  const py = -sin * dx + cos * dy;
  const grow = (px * px) / (rx * rx) + (py * py) / (ry * ry);

  if (grow > 1) {
    rx *= Math.sqrt(grow);
    ry *= Math.sqrt(grow);
  }

  const top = rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px;
  const bottom = rx * rx * py * py + ry * ry * px * px;
  const sign = large === sweep ? -1 : 1;
  const root = sign * Math.sqrt(Math.max(0, top / bottom));
  const cx = (root * rx * py) / ry;
  const cy = (-root * ry * px) / rx;
  const centerX = cos * cx - sin * cy + (from.x + to.x) / 2;
  const centerY = sin * cx + cos * cy + (from.y + to.y) / 2;
  const start = turn(1, 0, (px - cx) / rx, (py - cy) / ry);
  let delta = turn(
    (px - cx) / rx,
    (py - cy) / ry,
    (-px - cx) / rx,
    (-py - cy) / ry
  );

  if (sweep === 0 && delta > 0) {
    delta -= 2 * Math.PI;
  } else if (sweep === 1 && delta < 0) {
    delta += 2 * Math.PI;
  }

  const count = pieces(Math.abs(delta) * Math.max(rx, ry), step);

  for (let piece = 1; piece <= count; piece += 1) {
    const angle = start + (delta * piece) / count;
    const ex = rx * Math.cos(angle);
    const ey = ry * Math.sin(angle);

    if (
      !add(flat, cos * ex - sin * ey + centerX, sin * ex + cos * ey + centerY)
    ) {
      return false;
    }
  }

  return true;
};

type Pen = {
  x: number;
  y: number;
  startX: number;
  startY: number;
  controlX: number;
  controlY: number;
  last: string;
};

type Point = { x: number; y: number };

type Step = { to: Point; control: Point; ok: boolean };

type Move = {
  flat: Flat;
  pen: Pen;
  origin: Point;
  value: (index: number) => number;
  step: number;
};

const reflect = (pen: Pen, kinds: string): Point =>
  kinds.includes(pen.last)
    ? { x: 2 * pen.x - pen.controlX, y: 2 * pen.y - pen.controlY }
    : { x: pen.x, y: pen.y };

const at = ({ origin, value }: Move, index: number): Point => ({
  x: origin.x + value(index),
  y: origin.y + value(index + 1),
});

const moveTo = (move: Move): Step => {
  const to = at(move, 0);

  move.flat.lines.push([]);
  move.pen.startX = to.x;
  move.pen.startY = to.y;

  return { control: to, ok: add(move.flat, to.x, to.y), to };
};

const lineTo = (move: Move, to: Point): Step => ({
  control: to,
  ok: add(move.flat, to.x, to.y),
  to,
});

const cubicTo = (move: Move, smooth: boolean): Step => {
  const { pen } = move;
  const first = smooth ? reflect(pen, "cs") : at(move, 0);
  const control = at(move, smooth ? 0 : 2);
  const to = at(move, smooth ? 2 : 4);

  return {
    control,
    ok: curve(
      move.flat,
      [pen.x, pen.y, first.x, first.y, control.x, control.y, to.x, to.y],
      move.step
    ),
    to,
  };
};

const quadTo = (move: Move, smooth: boolean): Step => {
  const { pen } = move;
  const control = smooth ? reflect(pen, "qt") : at(move, 0);
  const to = at(move, smooth ? 0 : 2);

  return {
    control,
    ok: curve(
      move.flat,
      [pen.x, pen.y, control.x, control.y, to.x, to.y],
      move.step
    ),
    to,
  };
};

const arcTo = (move: Move): Step => {
  const { pen, value } = move;
  const to = at(move, 5);

  return {
    control: to,
    ok: arc(
      move.flat,
      [
        pen.x,
        pen.y,
        value(0),
        value(1),
        value(2),
        value(3),
        value(4),
        to.x,
        to.y,
      ],
      move.step
    ),
    to,
  };
};

const STEPS: Readonly<Record<string, (move: Move) => Step>> = {
  a: arcTo,
  c: (move) => cubicTo(move, false),
  h: (move) =>
    lineTo(move, { x: move.origin.x + move.value(0), y: move.pen.y }),
  l: (move) => lineTo(move, at(move, 0)),
  m: moveTo,
  q: (move) => quadTo(move, false),
  s: (move) => cubicTo(move, true),
  t: (move) => quadTo(move, true),
  v: (move) =>
    lineTo(move, { x: move.pen.x, y: move.origin.y + move.value(0) }),
  z: (move) => lineTo(move, { x: move.pen.startX, y: move.pen.startY }),
};

const draw = (
  flat: Flat,
  pen: Pen,
  kind: string,
  relative: boolean,
  args: readonly number[],
  step: number
): boolean => {
  const run = STEPS[kind];

  if (run === undefined) {
    return false;
  }

  const { control, ok, to } = run({
    flat,
    origin: relative ? { x: pen.x, y: pen.y } : { x: 0, y: 0 },
    pen,
    step,
    value: (index) => args[index] ?? 0,
  });

  pen.x = to.x;
  pen.y = to.y;
  pen.controlX = control.x;
  pen.controlY = control.y;
  pen.last = kind;

  return ok;
};

const flattenPath = (
  d: string,
  step: number,
  limit: number
): number[][] | null | undefined => {
  const cursor: Cursor = { at: 0, text: d };
  const flat: Flat = { limit, lines: [], points: 0 };
  const pen: Pen = {
    controlX: 0,
    controlY: 0,
    last: "",
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
  };
  let command = "";

  for (;;) {
    skip(cursor);

    if (cursor.at >= d.length) {
      break;
    }

    const char = d[cursor.at] ?? "";

    if (COMMAND.test(char)) {
      command = char;
      cursor.at += 1;
    } else if (command === "" || command === "z" || command === "Z") {
      return null;
    }

    const kind = command.toLowerCase();
    const relative = command !== command.toUpperCase();
    const args = argsAt(cursor, kind);

    if (args === null || (kind !== "m" && flat.lines.length === 0)) {
      return null;
    }

    if (!draw(flat, pen, kind, relative, args, step)) {
      return flat.points > flat.limit ? undefined : null;
    }

    if (kind === "m") {
      command = relative ? "l" : "L";
    }
  }

  return flat.lines.filter((line) => line.length >= 4);
};

const ellipseLines = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  step: number,
  limit: number
): number[][] | undefined => {
  const count = pieces(2 * Math.PI * Math.max(rx, ry), step);

  if (count + 1 > limit) {
    return undefined;
  }

  const line: number[] = [];

  for (let piece = 0; piece <= count; piece += 1) {
    const angle = (2 * Math.PI * piece) / count;

    line.push(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle));
  }

  return [line];
};

export { ellipseLines, flattenPath };
