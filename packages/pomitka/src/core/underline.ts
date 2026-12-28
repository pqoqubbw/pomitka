import type { Type } from "./glyphs";

type Bounds = { low: Uint8ClampedArray; high: Uint8ClampedArray };

type Sheet = {
  bounds: readonly Bounds[];
  cells: Uint8Array;
  height: number;
  width: number;
};

type Reach = { limit: number; thick: number };

type Span = { from: number; to: number };

const THICK = 0.15;

const DROP = 0.4;

const RISE = 0.8;

const BESIDE = 3;

const ALIKE = 3;

const CHANNELS = 3;

const inkedIn = (
  { cells, width }: Sheet,
  top: number,
  bottom: number
): Span | null => {
  let from = width;
  let to = -1;

  for (let y = top; y < bottom; y += 1) {
    const row = cells.subarray(y * width, (y + 1) * width);
    const first = row.findIndex((depth) => depth > 0);

    if (first !== -1) {
      const past = row.findLastIndex((depth) => depth > 0);

      from = Math.min(from, first);
      to = Math.max(to, past);
    }
  }

  return to === -1
    ? null
    : {
        from: Math.max(from - BESIDE, 0),
        to: Math.min(to + BESIDE, width - 1),
      };
};

const rowOf = (
  side: Uint8ClampedArray,
  y: number,
  width: number,
  { from, to }: Span
): Uint8ClampedArray =>
  side.subarray((y * width + from) * CHANNELS, (y * width + to + 1) * CHANNELS);

const alike = (
  { bounds, width }: Sheet,
  one: number,
  other: number,
  span: Span
): boolean =>
  bounds.every(({ high, low }) =>
    [high, low].every((side) => {
      const row = rowOf(side, other, width, span);

      return rowOf(side, one, width, span).every(
        (value, at) => Math.abs(value - (row[at] ?? 0)) <= ALIKE
      );
    })
  );

const lineFrom = (
  sheet: Sheet,
  top: number,
  { limit, thick }: Reach,
  span: Span
): number => {
  if (alike(sheet, top - 1, top, span)) {
    return 0;
  }

  for (let rows = 1; rows <= thick; rows += 1) {
    if (top + rows > limit) {
      return 0;
    }

    if (alike(sheet, top - 1, top + rows, span)) {
      return rows;
    }
  }

  return 0;
};

const wipe = (sheet: Sheet, top: number, rows: number, span: Span): void => {
  const { bounds, cells, width } = sheet;

  for (let y = top; y < Math.min(top + rows, sheet.height); y += 1) {
    cells.fill(0, y * width + span.from, y * width + span.to + 1);

    for (const { high, low } of bounds) {
      rowOf(high, y, width, span).set(rowOf(high, top - 1, width, span));
      rowOf(low, y, width, span).set(rowOf(low, top - 1, width, span));
    }
  }
};

const wipeFirst = (
  sheet: Sheet,
  { from, to }: Span,
  reach: Reach,
  span: Span
): void => {
  for (let y = Math.max(from, 1); y <= Math.min(to, reach.limit); y += 1) {
    const rows = lineFrom(sheet, y, reach, span);

    if (rows > 0) {
      wipe(sheet, y, rows, span);

      return;
    }
  }
};

const withoutUnderlines = (
  { face: { size }, runs }: Type,
  sheet: Sheet,
  scale: number
): void => {
  const thick = Math.ceil(Math.max(1, size * THICK) * scale) + 1;

  const bases = [
    ...new Set(runs.map((run) => Math.floor(run.base * scale))),
  ].toSorted((a, b) => a - b);

  for (const base of bases) {
    const span = inkedIn(
      sheet,
      Math.max(0, base - Math.ceil(size * scale)),
      Math.min(base, sheet.height)
    );

    const next =
      bases.find((other) => other > base + (size * scale) / 2) ??
      Number.POSITIVE_INFINITY;

    if (span !== null) {
      const last = base + Math.ceil(size * DROP * scale);
      const limit = Math.min(
        sheet.height - 1,
        Math.floor(next - size * RISE * scale)
      );

      wipeFirst(
        sheet,
        { from: base - scale, to: last },
        { limit, thick },
        span
      );
    }
  }
};

export { withoutUnderlines };
