import { indexed } from "../../core/native";

type Box = { x: number; y: number; w: number; h: number };

type Point = { x: number; y: number };

type Line = { left: number; right: number; top: number; bottom: number };

const LEVEL = 4;

const MIN_STEP = 6;

const grown = (box: Box, off: number): Line => ({
  bottom: box.y + box.h + off,
  left: box.x - off,
  right: box.x + box.w + off,
  top: box.y - off,
});

const touching = (a: Line, b: Line): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const joinedParts = (parts: readonly Box[], reach: number): Box[][] => {
  const groups: Box[][] = [];

  for (const part of parts) {
    const group = groups.at(-1);
    const last = group?.at(-1);

    if (
      group !== undefined &&
      last !== undefined &&
      touching(grown(last, reach), grown(part, reach))
    ) {
      group.push(part);
    } else {
      groups.push([part]);
    }
  }

  return groups;
};

const leveled = (edges: readonly number[], sign: 1 | -1): number[] => {
  const out = edges.map((edge) => edge * sign);

  for (let at = 1; at < out.length; at += 1) {
    const before = out[at - 1] ?? 0;
    const edge = out[at] ?? 0;

    if (Math.abs(before - edge) < LEVEL) {
      const most = Math.max(before, edge);

      for (let back = at - 1; back >= 0 && out[back] === before; back -= 1) {
        out[back] = most;
      }

      out[at] = most;
    }
  }

  return out.map((edge) => edge * sign);
};

const sideOf = (
  lines: readonly Line[],
  edges: readonly number[],
  sign: 1 | -1
): Point[] => {
  const points: Point[] = [];

  for (const [at, line] of indexed(lines)) {
    const x = edges[at] ?? 0;
    const next = lines[at + 1];
    const beyond = edges[at + 1];

    if (at === 0) {
      points.push({ x, y: line.top });
    }

    if (next === undefined || beyond === undefined) {
      points.push({ x, y: line.bottom });
    } else if (beyond !== x) {
      const y = x * sign > beyond * sign ? line.bottom : next.top;

      points.push({ x, y }, { x: beyond, y });
    }
  }

  return points;
};

const opened = (
  lines: readonly Line[],
  edges: readonly number[],
  sign: 1 | -1
): number[] =>
  edges.map((edge, at) => {
    const above = edges[at - 1];
    const below = edges[at + 1];
    const from = lines[at - 1]?.bottom;
    const to = lines[at + 1]?.top;

    if (
      above === undefined ||
      below === undefined ||
      from === undefined ||
      to === undefined ||
      above * sign <= edge * sign ||
      below * sign <= edge * sign ||
      to - from >= MIN_STEP
    ) {
      return edge;
    }

    return Math.min(above * sign, below * sign) * sign;
  });

const edgesOf = (lines: readonly Line[], sign: 1 | -1): number[] =>
  opened(
    lines,
    leveled(
      lines.map((line) => (sign === 1 ? line.right : line.left)),
      sign
    ),
    sign
  );

const outlineOf = (group: readonly Box[], off: number): Point[] => {
  const lines = group.map((box) => grown(box, off));

  return [
    ...sideOf(lines, edgesOf(lines, 1), 1),
    ...sideOf(lines, edgesOf(lines, -1), -1).toReversed(),
  ];
};

export type { Box, Point };
export { joinedParts, outlineOf };
