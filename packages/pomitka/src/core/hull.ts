import { hasPrefix } from "./affix";
import {
  fromLinear,
  luminance,
  mixOklab,
  oklabToLinear,
  parseColor,
  toOklabOf,
  tonesIn,
} from "./color";
import type { ParsedColor, Rgba } from "./color";
import { ANGLE } from "./keywords";
import {
  zeroSized,
  GRADIENT_CALL,
  GRADIENT_SETUP,
  LINEAR_CALL,
  argsOfList,
  attachedOf,
  boxIn,
  cycled,
  positionOf,
  stopsAt,
  wordsOf,
} from "./layers";
import { indexed, times } from "./native";
import { leadingNumber } from "./number";
import { thickestIn } from "./pen";
import { gridOf, toneSamples, windowTone } from "./pixels";
import type { Grid } from "./pixels";

const COLOR_HEAD =
  /^(?<color>(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?:[^()]|\([^()]*\))*\)|transparent)/iu;

const STEPS = 8;

const PIECES = 32;

const PROBES = 6;

const FULL_RANGE = 128;

const ALPHA_STEP = 0.1;

const LINEAR_SLOPE = 12.92;

const MAX_BEND = 3.02;

const KINK = 0.0014;

const SLACK = 1.25;

const MARGIN = 1 / 4096;

const EDGE = 1e-4;

const FLAT = 1e-12;

const COARSE = 1 / 510;

const BOUNDS = 8;

const MAX_COLORS = 1200;

const KEY_SCALE = 10_000;

const KEY_STEP = KEY_SCALE + 1;

const CORNERS = 16;

const LEGACY = /^(?:rgba?\(|transparent)/u;

const TURNS: Readonly<Record<string, number>> = {
  deg: 1 / 360,
  grad: 1 / 400,
  rad: 1 / (2 * Math.PI),
  turn: 1,
};

const SIDES: Readonly<Record<string, readonly [number, number]>> = {
  bottom: [0, 1],
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
};

type Mixer = (from: Rgba, to: Rgba, t: number) => Rgba;

const CLEAR: Rgba = { a: 0, b: 0, g: 0, r: 0 };

const mix = (from: Rgba, to: Rgba, t: number): Rgba => {
  const a = from.a + (to.a - from.a) * t;

  if (a === 0) {
    return CLEAR;
  }

  const channel = (x: number, y: number): number =>
    (x * from.a + (y * to.a - x * from.a) * t) / a;

  return {
    a,
    b: channel(from.b, to.b),
    g: channel(from.g, to.g),
    r: channel(from.r, to.r),
  };
};

const stopsOf = (inner: string): Rgba[] | null => {
  const colors: Rgba[] = [];

  for (const part of argsOfList(inner)) {
    const head = COLOR_HEAD.exec(part.trim())?.groups?.color;

    if (head !== undefined) {
      const parsed = parseColor(head);

      if (parsed === null || parsed.outOfGamut) {
        return null;
      }

      colors.push(parsed.rgba);
    }
  }

  return colors.length >= 2 ? colors : null;
};

type Point = { a: number; p: readonly [number, number, number] };

type Piece = {
  start: Point;
  end: Point;
  down: readonly number[];
  up: readonly number[];
  shift: readonly number[];
};

type Bound = { p: readonly number[]; q: readonly number[] };

type Knot = { t: number; color: Rgba };

type Segment = {
  from: Rgba;
  to: Rgba;
  blend: Mixer;
  faithful: boolean;
  chords: readonly (readonly Knot[])[];
};

const CHANNELS = [0, 1, 2] as const;

const boundOf = (views: readonly (readonly [number, number])[]): Bound => ({
  p: views.map(([p]) => p),
  q: views.map(([, q]) => q),
});

const pointOf = (color: Rgba): Point => ({
  a: color.a,
  p: [color.r * color.a, color.g * color.a, color.b * color.a],
});

const colorOf = ({ a, p }: Point): Rgba =>
  a > 0
    ? {
        a,
        b: Math.min(1, Math.max(0, p[2] / a)),
        g: Math.min(1, Math.max(0, p[1] / a)),
        r: Math.min(1, Math.max(0, p[0] / a)),
      }
    : CLEAR;

const lerp = (from: number, to: number, t: number): number =>
  from + (to - from) * t;

const firstAt = (knots: readonly Knot[], t: number): number => {
  let low = 0;
  let high = knots.length;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);

    if ((knots[middle]?.t ?? 1) < t) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low;
};

const chordOf = (knots: readonly Knot[], t: number, segment: Segment) => {
  const k = Math.max(1, firstAt(knots, t));
  const left = knots[k - 1];
  const right = knots[k];

  if (
    left === undefined ||
    right === undefined ||
    !(right.t > left.t) ||
    t < left.t ||
    t > right.t
  ) {
    return pointOf(segment.blend(segment.from, segment.to, t));
  }

  const u = left.color;
  const v = right.color;
  const s = (t - left.t) / (right.t - left.t);
  const head = u.a === 0 ? v : u;
  const tail = v.a === 0 ? u : v;

  return pointOf({
    a: lerp(u.a, v.a, s),
    b: lerp(head.b, tail.b, s),
    g: lerp(head.g, tail.g, s),
    r: lerp(head.r, tail.r, s),
  });
};

const knotsIn = (
  knots: readonly Knot[],
  [t0, t1]: readonly [number, number]
): readonly Knot[] =>
  knots.slice(Math.max(0, firstAt(knots, t0) - 1), firstAt(knots, t1) + 1);

const shiftOf = (start: Point, end: Point): number[] => {
  const da = end.a - start.a;
  const slopes = CHANNELS.flatMap((c) => [
    end.p[c] - start.p[c],
    end.p[c] - start.p[c] - da,
  ]);
  const crossing =
    slopes.some((slope) => slope > FLAT) &&
    slopes.some((slope) => slope < -FLAT);

  return CHANNELS.map((c) => {
    const width = Math.max(
      Math.abs(end.p[c] - start.p[c]),
      Math.abs(end.p[c] - start.p[c] - da)
    );

    return crossing
      ? (LINEAR_SLOPE * width * (MAX_BEND * width + KINK)) / 4
      : 0;
  });
};

const peaksOf = (
  knots: readonly Knot[],
  [t0, t1]: readonly [number, number],
  [start, end]: readonly [Point, Point]
): number[] =>
  knots.slice(1).flatMap((right, k) => {
    const left = knots[k] ?? right;
    const u = left.color;
    const v = right.color;
    const head = u.a === 0 ? v : u;
    const tail = v.a === 0 ? u : v;
    const width = right.t - left.t;
    const da = v.a - u.a;

    return CHANNELS.flatMap((c) => {
      const key = (["r", "g", "b"] as const)[c];
      const dr = tail[key] - head[key];
      const slope = ((end.p[c] - start.p[c]) / (t1 - t0)) * width;
      const share = (slope - dr * u.a - head[key] * da) / (2 * dr * da);
      const t = left.t + share * width;

      return dr * da !== 0 &&
        t > Math.max(t0, left.t) &&
        t < Math.min(t1, right.t)
        ? [t]
        : [];
    });
  });

const widen = (value: number): number =>
  value > 0 ? value * SLACK + MARGIN : 0;

const strayOf = (
  segment: Segment,
  [t0, t1]: readonly [number, number],
  [start, end]: readonly [Point, Point]
): { down: number[]; up: number[] } => {
  const down = [0, 0, 0];
  const up = [0, 0, 0];

  if (segment.faithful) {
    return { down, up };
  }

  const near = segment.chords.map((knots) => knotsIn(knots, [t0, t1]));
  const probes = [
    ...times(PROBES + 2, (k) => t0 + ((t1 - t0) * k) / (PROBES + 1)),
    ...near.flatMap((knots) =>
      knots.map((knot) => knot.t).filter((t) => t > t0 && t < t1)
    ),
    ...near.flatMap((knots) => peaksOf(knots, [t0, t1], [start, end])),
  ];

  for (const t of probes) {
    const share = (t - t0) / (t1 - t0);
    const paths = [
      pointOf(segment.blend(segment.from, segment.to, t)),
      ...near.map((knots) => chordOf(knots, t, segment)),
    ];

    for (const path of paths) {
      for (const c of CHANNELS) {
        const gap = path.p[c] - lerp(start.p[c], end.p[c], share);

        down[c] = Math.max(down[c] ?? 0, -gap);
        up[c] = Math.max(up[c] ?? 0, gap);
      }
    }
  }

  return { down: down.map(widen), up: up.map(widen) };
};

const lowerAt = (point: Point, pieces: readonly Piece[]): Bound => {
  const pick = (c: 0 | 1 | 2): [number, number] => {
    const lows = pieces.map((piece): [number, number] => {
      const down = piece.down[c] ?? 0;
      const shift = piece.shift[c] ?? 0;
      const ends = [piece.start, piece.end];
      const p = Math.min(...ends.map((end) => end.p[c])) - down;
      const q = Math.min(...ends.map((end) => end.p[c] - end.a)) - down;
      const chord: [number, number] = [
        point.p[c] - down - shift,
        point.p[c] - point.a - down - shift,
      ];
      const width = Math.max(
        Math.abs(piece.end.p[c] - piece.start.p[c]),
        Math.abs(
          piece.end.p[c] - piece.end.a - piece.start.p[c] + piece.start.a
        )
      );
      const flat = width <= shift || p - shift < 0 || q - shift < -1;

      return flat ? [Math.max(0, p), Math.max(-1, q)] : chord;
    });

    return [
      Math.min(...lows.map(([p]) => p)),
      Math.min(...lows.map(([, q]) => q)),
    ];
  };

  return boundOf(CHANNELS.map(pick));
};

const upperAt = (point: Point, pieces: readonly Piece[]): Bound => {
  const pick = (c: 0 | 1 | 2): [number, number] => {
    const highs = pieces.map((piece): [number, number] => {
      const up = piece.up[c] ?? 0;
      const ends = [piece.start, piece.end];
      const p = Math.max(...ends.map((end) => end.p[c])) + up;
      const q = Math.max(...ends.map((end) => end.p[c] - end.a)) + up;

      return p > 1 || q > 0
        ? [Math.min(1, p), Math.min(0, q)]
        : [point.p[c] + up, point.p[c] - point.a + up];
    });

    return [
      Math.max(...highs.map(([p]) => p)),
      Math.max(...highs.map(([, q]) => q)),
    ];
  };

  return boundOf(CHANNELS.map(pick));
};

const pieceOf = (
  segment: Segment,
  span: readonly [number, number],
  ends: readonly [Point, Point]
): Piece => ({
  end: ends[1],
  shift: shiftOf(...ends),
  start: ends[0],
  ...strayOf(segment, span, ends),
});

const lossOf = (piece: Piece): number =>
  Math.max(
    ...CHANNELS.map((c) =>
      Math.max((piece.down[c] ?? 0) + (piece.shift[c] ?? 0), piece.up[c] ?? 0)
    )
  );

const piecesOf = (
  segment: Segment,
  [u0, u1]: readonly [number, number]
): { points: Point[]; pieces: Piece[] } => {
  const at = (t: number): Point =>
    pointOf(segment.blend(segment.from, segment.to, t));
  const first = at(u0);
  const pieces: Piece[] = [];

  const split = (t0: number, t1: number, start: Point, end: Point): void => {
    const piece = pieceOf(segment, [t0, t1], [start, end]);

    if (lossOf(piece) <= COARSE || (t1 - t0) * PIECES <= 1 + EDGE) {
      pieces.push(piece);

      return;
    }

    const middle = (t0 + t1) / 2;
    const center = at(middle);

    split(t0, middle, start, center);
    split(middle, t1, center, end);
  };

  split(u0, u1, first, at(u1));

  return { pieces, points: [first, ...pieces.map((piece) => piece.end)] };
};

const lowPoint = ({ p, q }: Bound): Point => {
  const a = Math.min(
    1,
    Math.max(...CHANNELS.map((c) => (p[c] ?? 0) - (q[c] ?? 0)))
  );
  const [r = 0, g = 0, b = 0] = CHANNELS.map((c) =>
    Math.max(0, Math.min(p[c] ?? 0, a + (q[c] ?? 0)))
  );

  return { a, p: [r, g, b] };
};

const highPoint = ({ p, q }: Bound): Point => {
  const a = Math.min(
    1,
    Math.max(
      ...CHANNELS.map((c) => p[c] ?? 0),
      Math.min(...CHANNELS.map((c) => (p[c] ?? 0) - (q[c] ?? 0)))
    )
  );
  const [r = 0, g = 0, b = 0] = CHANNELS.map((c) =>
    Math.min(a, Math.max(p[c] ?? 0, a + (q[c] ?? 0)))
  );

  return { a, p: [r, g, b] };
};

const costOf = (first: Bound, second: Bound): number =>
  Math.max(
    ...CHANNELS.flatMap((c) => [
      Math.abs((first.p[c] ?? 0) - (second.p[c] ?? 0)),
      Math.abs((first.q[c] ?? 0) - (second.q[c] ?? 0)),
    ])
  );

const joined = (first: Bound, second: Bound, low: boolean): Bound => {
  const pick = low ? Math.min : Math.max;

  return {
    p: CHANNELS.map((c) => pick(first.p[c] ?? 0, second.p[c] ?? 0)),
    q: CHANNELS.map((c) => pick(first.q[c] ?? 0, second.q[c] ?? 0)),
  };
};

const viewsOf = ({ p, q }: Bound): [number, number] => [
  luminance({ a: 1, b: p[2] ?? 0, g: p[1] ?? 0, r: p[0] ?? 0 }),
  luminance({
    a: 1,
    b: 1 + (q[2] ?? 0),
    g: 1 + (q[1] ?? 0),
    r: 1 + (q[0] ?? 0),
  }),
];

type Pair = { joint: Bound; spread: number; view: [number, number] };

const pairsOf = (first: Bound, second: Bound, low: boolean): Pair => {
  const joint = joined(first, second, low);

  return { joint, spread: costOf(first, second), view: viewsOf(joint) };
};

const cheapest = (
  pairs: readonly Pair[],
  edge: readonly number[],
  { low, over }: { low: boolean; over: boolean }
): number => {
  let best = 0;
  let score = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];

  for (const [index, pair] of indexed(pairs)) {
    const cost = over
      ? Math.max(
          0,
          ...[0, 1].map((k) =>
            low
              ? (edge[k] ?? 0) - (pair.view[k] ?? 0)
              : (pair.view[k] ?? 0) - (edge[k] ?? 0)
          )
        )
      : pair.spread;

    if (
      cost < (score[0] ?? 0) ||
      (cost === score[0] && pair.spread < (score[1] ?? 0))
    ) {
      best = index;
      score = [cost, pair.spread];
    }
  }

  return best;
};

const merged = (bounds: readonly Bound[], low: boolean): Rgba[] => {
  const out = [...bounds];
  const views = out.map(viewsOf);
  const pairs = out
    .slice(1)
    .map((bound, index) => pairsOf(out[index] ?? bound, bound, low));
  const pick = low ? Math.min : Math.max;

  while (pairs.length > 0) {
    const over = out.length > BOUNDS;
    const edge = [0, 1].map((k) => pick(...views.map((view) => view[k] ?? 0)));
    const at = cheapest(pairs, edge, { low, over });
    const pair = pairs[at];

    if (pair === undefined || (!over && pair.spread > COARSE)) {
      break;
    }

    out.splice(at, 2, pair.joint);
    views.splice(at, 2, pair.view);
    pairs.splice(at, 1);

    const before = out[at - 1];
    const after = out[at + 1];

    if (before !== undefined) {
      pairs[at - 1] = pairsOf(before, pair.joint, low);
    }

    if (after !== undefined) {
      pairs[at] = pairsOf(pair.joint, after, low);
    }
  }

  return out.map((bound) => colorOf((low ? lowPoint : highPoint)(bound)));
};

const boundsOf = (
  segment: Segment,
  range: readonly [number, number]
): Rgba[] | null => {
  const { pieces, points } = piecesOf(segment, range);
  const lows: Bound[] = [];
  const highs: Bound[] = [];

  for (const [j, point] of indexed(points)) {
    const near = [pieces[j - 1], pieces[j]].filter(
      (piece): piece is Piece => piece !== undefined
    );
    const low = near.filter((piece) =>
      [...piece.down, ...piece.shift].some((value) => value > 0)
    );
    const high = near.filter((piece) => piece.up.some((value) => value > 0));

    if (low.length > 0) {
      lows.push(lowerAt(point, low));
    }

    if (high.length > 0) {
      highs.push(upperAt(point, high));
    }
  }

  return [...merged(lows, true), ...merged(highs, false)];
};

const floors = (value: number): number[] => [
  ...new Set([
    Math.floor(value * FULL_RANGE - EDGE),
    Math.floor(value * FULL_RANGE + EDGE),
  ]),
];

const counts = (start: number, end: number): number[] => [
  ...new Set(
    floors(end).flatMap((top) =>
      floors(start).map((bottom) =>
        Math.min(FULL_RANGE, Math.max(1, top - bottom))
      )
    )
  ),
];

const firefoxTicks = (start: number, end: number): number[][] => {
  const low = Math.max(0, start);
  const high = Math.min(1, end);
  const clipped = low !== start || high !== end;
  const evenly = counts(start, end).map((n) => times(n + 1, (k) => k / n));

  if (!clipped || !(end > start) || !(high > low)) {
    return evenly;
  }

  const lift = (low - start) / (end - start);
  const scale = (high - low) / (end - start);

  return [
    ...evenly,
    ...counts(low, high).map((n) =>
      times(n + 1, (k) => lift + (scale * k) / n)
    ),
  ];
};

const knotsOf = (
  [from, to]: readonly [Rgba, Rgba],
  blend: Mixer,
  ticks: readonly number[]
): Knot[] => ticks.map((t) => ({ color: blend(from, to, t), t }));

const segmentOf = (
  [from, to]: readonly [Rgba, Rgba],
  head: Pick<Head, "blend" | "curved">,
  place: readonly [number, number] | null
): Segment | null => {
  const flat =
    from.a === 0 ||
    to.a === 0 ||
    (from.r === to.r && from.g === to.g && from.b === to.b);
  const steps = Math.floor(Math.abs(from.a - to.a) / ALPHA_STEP + EDGE);
  const { blend } = head;

  if (!head.curved) {
    const faithful = from.a === to.a || flat;
    const ticks = steps >= 2 ? times(steps + 1, (k) => k / steps) : [0, 1];

    return {
      blend,
      chords: faithful ? [] : [knotsOf([from, to], blend, ticks)],
      faithful,
      from,
      to,
    };
  }

  if (flat) {
    return { blend, chords: [], faithful: true, from, to };
  }

  return place === null || (from.a !== to.a && steps >= 2)
    ? null
    : {
        blend,
        chords: firefoxTicks(...place).map((ticks) =>
          knotsOf([from, to], blend, ticks)
        ),
        faithful: false,
        from,
        to,
      };
};

const samplesOf = (
  stops: readonly Rgba[],
  gaps: boolean,
  head: Pick<Head, "blend" | "curved">,
  places: readonly number[] | null,
  bounded: boolean
): Rgba[] | null => {
  const out: Rgba[] = gaps ? [CLEAR] : [];

  for (let index = 0; index + 1 < stops.length; index += 1) {
    const from = stops[index];
    const to = stops[index + 1];
    const start = places?.[index];
    const end = places?.[index + 1];

    if (from && to) {
      const segment = bounded
        ? segmentOf(
            [from, to],
            head,
            start === undefined || end === undefined ? null : [start, end]
          )
        : undefined;
      const bounds =
        segment === undefined ? [] : segment && boundsOf(segment, [0, 1]);

      if (bounds === null) {
        return null;
      }

      for (let step = 0; step <= STEPS; step += 1) {
        out.push(head.blend(from, to, step / STEPS));
      }

      out.push(...bounds);
    }
  }

  return out;
};

const over = (top: Rgba, bottom: Rgba): Rgba => {
  const a = top.a + bottom.a * (1 - top.a);

  if (a === 0) {
    return CLEAR;
  }

  const channel = (x: number, y: number): number =>
    (x * top.a + y * bottom.a * (1 - top.a)) / a;

  return {
    a,
    b: channel(top.b, bottom.b),
    g: channel(top.g, bottom.g),
    r: channel(top.r, bottom.r),
  };
};

type Span = { start: number; end: number; length: number };

type Stop = { color: Rgba; at: number | null };

const placedStops = (
  args: readonly string[],
  length: number
): Stop[] | null => {
  const stops: Stop[] = [];

  for (const arg of args) {
    const head = COLOR_HEAD.exec(arg.trim())?.groups?.color;
    const parsed = head === undefined ? null : parseColor(head);

    if (head === undefined || parsed === null || parsed.outOfGamut) {
      return null;
    }

    const words = wordsOf(arg.trim().slice(head.length));

    if (words.length === 0) {
      stops.push({ at: null, color: parsed.rgba });
    }

    for (const word of words) {
      const at = positionOf(word, length);

      if (at === null || Number.isNaN(at)) {
        return null;
      }

      stops.push({ at, color: parsed.rgba });
    }
  }

  return stops.length >= 2 ? stops : null;
};

type Head = {
  stops: string[];
  words: string[];
  blend: Mixer;
  curved: boolean;
};

type Direction = readonly [number, number];

const directionOf = (
  words: readonly string[],
  box: DOMRect
): Direction | null => {
  const [first, ...sides] = words;

  if (first === undefined) {
    return SIDES.bottom ?? null;
  }

  if (first !== "to") {
    const groups = ANGLE.exec(first)?.groups;
    const turn =
      2 * Math.PI * Number(groups?.value) * (TURNS[groups?.unit ?? ""] ?? 0);

    return words.length === 1 && groups
      ? [Math.sin(turn), -Math.cos(turn)]
      : null;
  }

  let x = 0;
  let y = 0;

  for (const side of sides) {
    const step = SIDES[side];

    if (step === undefined) {
      return null;
    }

    x += step[0];
    y += step[1];
  }

  const length = Math.hypot(x * box.height, y * box.width);

  return sides.length > 2 || !(length > 0)
    ? null
    : [(x * box.height) / length, (y * box.width) / length];
};

const headOf = (inner: string): Head | null => {
  const args = argsOfList(inner);
  const first = (args[0] ?? "").trim();
  const named = !COLOR_HEAD.test(first);
  const stops = named ? args.slice(1) : args;
  const words = named ? wordsOf(first) : [];
  const at = words.indexOf("in");
  const fallback = stops.every((stop) => LEGACY.test(stop.trim()))
    ? "srgb"
    : "oklab";
  const space = at === -1 ? fallback : words[at + 1];

  if (space !== "srgb" && space !== "oklab") {
    return null;
  }

  return {
    blend: space === "srgb" ? mix : mixOklab,
    curved: space !== "srgb",
    stops,
    words: at === -1 ? words : [...words.slice(0, at), ...words.slice(at + 2)],
  };
};

const boundsAlong = (
  head: Head,
  { at, colors }: { at: readonly number[]; colors: readonly Rgba[] },
  span: Span
): Rgba[] | null => {
  const out: Rgba[] = [];

  for (let i = 1; i < at.length; i += 1) {
    const from = at[i - 1] ?? 0;
    const to = at[i] ?? 0;
    const low = Math.max(from, span.start);
    const high = Math.min(to, span.end);
    const segment =
      to > from && high >= low
        ? segmentOf([colors[i - 1] ?? CLEAR, colors[i] ?? CLEAR], head, [
            from / span.length,
            to / span.length,
          ])
        : undefined;
    const bounds =
      segment === undefined || segment === null
        ? segment
        : boundsOf(segment, [
            (low - from) / (to - from),
            (high - from) / (to - from),
          ]);

    if (bounds === null) {
      return null;
    }

    out.push(...(bounds ?? []));
  }

  return out;
};

const alongSpan = (head: Head, span: Span, bounded: boolean): Rgba[] | null => {
  const stops = placedStops(head.stops, span.length);

  if (stops === null) {
    return null;
  }

  const at = stopsAt(stops, span.length);
  const colors = stops.map((stop) => stop.color);
  const out: Rgba[] = [];

  for (let step = 0; step <= STEPS * 4; step += 1) {
    const t = span.start + ((span.end - span.start) * step) / (STEPS * 4);
    const i = at.findIndex((value) => value >= t);

    if (i <= 0) {
      out.push((i === 0 ? colors[0] : colors.at(-1)) ?? CLEAR);
    } else {
      const from = at[i - 1] ?? 0;
      const to = at[i] ?? 0;
      const share = to > from ? (t - from) / (to - from) : 1;

      out.push(head.blend(colors[i - 1] ?? CLEAR, colors[i] ?? CLEAR, share));
    }
  }

  for (const [index, value] of indexed(at)) {
    const color = colors[index];

    if (color && value >= span.start && value <= span.end) {
      out.push(color);
    }
  }

  const bounds = bounded ? boundsAlong(head, { at, colors }, span) : [];

  return bounds === null ? null : [...out, ...bounds];
};

const spanOf = ([dx, dy]: Direction, box: DOMRect, text: DOMRect): Span => {
  const length = Math.abs(box.width * dx) + Math.abs(box.height * dy);
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const ts = [
    [text.left, text.top],
    [text.right, text.top],
    [text.left, text.bottom],
    [text.right, text.bottom],
  ].map(([x = 0, y = 0]) => (x - cx) * dx + (y - cy) * dy + length / 2);

  return { end: Math.max(...ts), length, start: Math.min(...ts) };
};

const FULL: ReadonlySet<string> = new Set([
  "100%",
  "100% 100%",
  "auto",
  "auto auto",
  "cover",
]);

const REPEATS: Readonly<Record<string, readonly [string, string]>> = {
  "no-repeat": ["no-repeat", "no-repeat"],
  repeat: ["repeat", "repeat"],
  "repeat-x": ["repeat", "no-repeat"],
  "repeat-y": ["no-repeat", "repeat"],
};

type Reach = { low: number; high: number; clear: boolean };

const axisWindow = (
  [from, to]: readonly [number, number],
  start: number,
  size: number,
  natural: number,
  repeat: string | undefined
): Reach | null => {
  if (!(size > 0) || (repeat !== "repeat" && repeat !== "no-repeat")) {
    return null;
  }

  let low = from - start;
  let high = to - start;
  let clear = false;

  if (repeat === "repeat") {
    const shift = Math.floor(low / size) * size;

    low -= shift;
    high -= shift;

    if (high > size) {
      return { clear: false, high: natural, low: 0 };
    }
  } else {
    clear = low < 0 || high > size;
    low = Math.max(low, 0);
    high = Math.min(high, size);

    if (high <= low) {
      return { clear: true, high: -1, low: 0 };
    }
  }

  const scale = natural / size;
  const pad = Math.max(1, scale) + 1;

  return { clear, high: high * scale + pad, low: low * scale - pad };
};

const unscaled = (style: CSSStyleDeclaration, box: DOMRect): boolean => {
  const border = style.boxSizing === "border-box";
  const extra = (sides: readonly string[]): number =>
    border ? 0 : sides.reduce((sum, side) => sum + leadingNumber(side), 0);
  const width =
    leadingNumber(style.width) +
    extra([
      style.paddingLeft,
      style.paddingRight,
      style.borderLeftWidth,
      style.borderRightWidth,
    ]);
  const height =
    leadingNumber(style.height) +
    extra([
      style.paddingTop,
      style.paddingBottom,
      style.borderTopWidth,
      style.borderBottomWidth,
    ]);

  return (
    Math.abs(width - box.width) <= 0.5 && Math.abs(height - box.height) <= 0.5
  );
};

const tileOf = (
  words: readonly string[],
  grid: Grid,
  origin: DOMRect
): readonly [number, number] | null => {
  const [first = "auto", second = "auto"] = words;

  if (first === "cover" || first === "contain") {
    const fit = (first === "cover" ? Math.max : Math.min)(
      origin.width / grid.width,
      origin.height / grid.height
    );

    return [grid.width * fit, grid.height * fit];
  }

  const w = first === "auto" ? null : positionOf(first, origin.width);
  const h = second === "auto" ? null : positionOf(second, origin.height);

  if (Number.isNaN(w) || Number.isNaN(h)) {
    return null;
  }

  if (w === null && h === null) {
    return [grid.width, grid.height];
  }

  return [
    w ?? ((h ?? 0) * grid.width) / grid.height,
    h ?? ((w ?? 0) * grid.height) / grid.width,
  ];
};

const STARTS = /^(?:0%|-?[\d.]+px)$/u;

const OWN_SIZE = /^(?:auto|[\d.]+px)$/u;

const staysFirst = (
  sizes: readonly string[],
  start: string,
  repeat: string | undefined,
  room: number
): boolean =>
  sizes.every((size) => OWN_SIZE.test(size)) &&
  STARTS.test(start) &&
  repeat === "no-repeat" &&
  room >= 0;

const imageWindow = (
  grid: Grid,
  place: Place,
  text: DOMRect
): Rgba[] | null => {
  const { box, index, line, style } = place;

  if (line === null && !unscaled(style, box)) {
    return null;
  }

  const origin = boxIn(
    box,
    style,
    cycled(argsOfList(style.backgroundOrigin), index, "padding-box")
  );
  const sizes = wordsOf(
    cycled(argsOfList(style.backgroundSize), index, "auto")
  );
  const tile = tileOf(sizes, grid, origin);
  const [px = "0%", py = "0%"] = wordsOf(
    cycled(argsOfList(style.backgroundPosition), index, "0% 0%")
  );
  const repeat = wordsOf(
    cycled(argsOfList(style.backgroundRepeat), index, "repeat")
  );
  const [rx, ry] =
    repeat.length === 1 ? (REPEATS[repeat[0] ?? ""] ?? []) : repeat;

  if (tile === null) {
    return null;
  }

  const x = positionOf(px, origin.width - tile[0]);
  const y = positionOf(py, origin.height - tile[1]);

  if (
    x === null ||
    y === null ||
    Number.isNaN(x + y) ||
    (line === "first" && !staysFirst(sizes, px, rx, origin.width - x - tile[0]))
  ) {
    return null;
  }

  const across = axisWindow(
    [text.left, text.right],
    origin.left + x,
    tile[0],
    grid.width,
    rx
  );
  const down = axisWindow(
    [text.top, text.bottom],
    origin.top + y,
    tile[1],
    grid.height,
    ry
  );

  if (across === null || down === null) {
    return null;
  }

  const clear = across.clear || down.clear;

  if (across.high < across.low || down.high < down.low) {
    return [CLEAR];
  }

  const tone = windowTone(grid, {
    x0: across.low,
    x1: across.high,
    y0: down.low,
    y1: down.high,
  });

  return clear ? [CLEAR, ...tone] : tone;
};

type Line = "first" | "only" | null;

type Place = {
  box: DOMRect;
  index: number;
  line: Line;
  style: CSSStyleDeclaration;
};

const TILED: ReadonlySet<string> = new Set(["repeat", "round"]);

const tiles = (style: CSSStyleDeclaration, index: number): boolean =>
  wordsOf(cycled(argsOfList(style.backgroundRepeat), index, "repeat")).every(
    (word) => TILED.has(word)
  );

const sizedFull = (style: CSSStyleDeclaration, index: number): boolean =>
  FULL.has(cycled(argsOfList(style.backgroundSize), index, "auto"));

const UNMOVED = /^(?:0(?:px)?|-?[\d.]+%)$/u;

const unmoved = (style: CSSStyleDeclaration, index: number): boolean =>
  wordsOf(cycled(argsOfList(style.backgroundPosition), index, "0% 0%")).every(
    (word) => UNMOVED.test(word)
  );

const blankets = (style: CSSStyleDeclaration, index: number): boolean =>
  cycled(argsOfList(style.backgroundSize), index, "auto") === "cover" ||
  (sizedFull(style, index) && tiles(style, index));

const urlSamples = (
  layer: string,
  { box, index, line, style }: Omit<Place, "box"> & { box: DOMRect | null },
  text: DOMRect
): Rgba[] | null => {
  const whole = toneSamples(layer);
  const grid = whole === null ? null : gridOf(layer);
  const placed =
    grid === null || box === null
      ? null
      : imageWindow(grid, { box, index, line, style }, text);

  if (placed !== null || whole === null) {
    return placed;
  }

  return blankets(style, index) ? whole : [CLEAR, ...whole];
};

const placesOf = (
  args: readonly string[]
): { at: number[]; colors: Rgba[] } | null => {
  const one = placedStops(args, 1);
  const two = placedStops(args, 2);
  const relative =
    one !== null &&
    two !== null &&
    one.length === two.length &&
    one.every((stop, index) => {
      const other = two[index]?.at ?? null;

      return stop.at === null || other === null
        ? stop.at === other
        : Math.abs(other - stop.at * 2) <= EDGE;
    });

  return relative
    ? { at: stopsAt(one, 1), colors: one.map((stop) => stop.color) }
    : null;
};

const wholeSamples = (
  layer: string,
  gaps: boolean,
  bounded: boolean
): Rgba[] | null => {
  const inner = GRADIENT_CALL.exec(layer)?.groups?.inner;
  const stops = inner === undefined ? null : stopsOf(inner);
  const whole = inner === undefined ? null : headOf(inner);
  const places =
    whole === null || hasPrefix(layer, "repeating-")
      ? null
      : placesOf(whole.stops);

  return stops === null || whole === null
    ? null
    : samplesOf(
        places?.colors ?? stops,
        gaps,
        whole,
        places?.at ?? null,
        bounded
      );
};

const layerSamples = (
  layer: string,
  { box, gaps, text }: { box: DOMRect | null; gaps: boolean; text: DOMRect },
  bounded: boolean
): Rgba[] | null => {
  const linear =
    box === null ? undefined : LINEAR_CALL.exec(layer)?.groups?.inner;
  const head = linear === undefined ? null : headOf(linear);
  const direction =
    head === null || box === null ? null : directionOf(head.words, box);
  const along =
    head === null || box === null || direction === null
      ? null
      : alongSpan(head, spanOf(direction, box, text), bounded);

  if (along !== null) {
    return along;
  }

  return wholeSamples(layer, gaps, bounded);
};

const HINT = /^-?[\d.]+(?:%|[a-z]+)$/u;

const boxOf = (segment: Segment): Rgba[] => {
  const { pieces } = piecesOf(segment, [0, 1]);

  const view = (c: 0 | 1 | 2, low: boolean): [number, number] => {
    const pick = low ? Math.min : Math.max;
    const ends = pieces.flatMap((piece) =>
      [piece.start, piece.end].map((end): [number, number] => {
        const slack = low ? -(piece.down[c] ?? 0) : (piece.up[c] ?? 0);

        return [end.p[c] + slack, end.p[c] - end.a + slack];
      })
    );
    const p = pick(...ends.map(([value]) => value));
    const q = pick(...ends.map(([, value]) => value));

    return low
      ? [Math.max(0, p), Math.max(-1, q)]
      : [Math.min(1, p), Math.min(0, q)];
  };

  return [
    colorOf(lowPoint(boundOf(CHANNELS.map((c) => view(c, true))))),
    colorOf(highPoint(boundOf(CHANNELS.map((c) => view(c, false))))),
  ];
};

const spreadOf = (
  stops: readonly Rgba[],
  head: Pick<Head, "blend" | "curved">,
  hinted: boolean
): Rgba[] | null => {
  const out: Rgba[] = [];

  for (let index = 1; index < stops.length; index += 1) {
    const from = stops[index - 1] ?? CLEAR;
    const to = stops[index] ?? CLEAR;
    const curved =
      head.curved &&
      from.a > 0 &&
      to.a > 0 &&
      (from.r !== to.r || from.g !== to.g || from.b !== to.b);

    if (curved && (from.a !== to.a || hinted)) {
      return null;
    }

    const segment = curved
      ? { blend: head.blend, chords: [], faithful: false, from, to }
      : segmentOf([from, to], { blend: mix, curved: false }, null);

    if (segment !== null && !segment.faithful) {
      out.push(...boxOf(segment));
    }
  }

  return out;
};

const CUBIC_STEPS = 3;

const rootsIn = (a: number, b: number, c: number): number[] => {
  if (Math.abs(a) <= FLAT) {
    return Math.abs(b) <= FLAT ? [] : [-c / b];
  }

  const square = b * b - 4 * a * c;

  if (square < 0) {
    return [];
  }

  const root = Math.sqrt(square);

  return [(-b - root) / (2 * a), (-b + root) / (2 * a)];
};

const cubicRange = ([y0 = 0, y1 = 0, y2 = 0, y3 = 0]: readonly number[]): [
  number,
  number,
] => {
  const d1 = y1 - y0;
  const d2 = y2 - 2 * y1 + y0;
  const d3 = y3 - 3 * y2 + 3 * y1 - y0;
  const at = (s: number): number =>
    y0 + d1 * s + (d2 * s * (s - 1)) / 2 + (d3 * s * (s - 1) * (s - 2)) / 6;
  const values = [
    0,
    CUBIC_STEPS,
    ...rootsIn(d3 / 2, d2 - d3, d1 - d2 / 2 + d3 / 3).filter(
      (s) => s > 0 && s < CUBIC_STEPS
    ),
  ].map(at);

  return [Math.min(...values), Math.max(...values)];
};

const chordBox = (from: Rgba, to: Rgba): Rgba[] => {
  const [l0, a0, b0] = toOklabOf(from);
  const [l1, a1, b1] = toOklabOf(to);
  const samples = times(CUBIC_STEPS + 1, (step) => {
    const t = step / CUBIC_STEPS;

    return oklabToLinear([lerp(l0, l1, t), lerp(a0, a1, t), lerp(b0, b1, t)]);
  });
  const [r, g, b] = CHANNELS.map((c) =>
    cubicRange(samples.map((sample) => sample[c])).map(fromLinear)
  );

  return [
    [0, -MARGIN],
    [1, MARGIN],
  ].map(([k = 0, pad = 0]) => ({
    a: from.a,
    b: (b?.[k] ?? 0) + pad,
    g: (g?.[k] ?? 0) + pad,
    r: (r?.[k] ?? 0) + pad,
  }));
};

const wideSpread = (
  colors: readonly ParsedColor[],
  curved: boolean,
  hinted: boolean
): Rgba[] | null => {
  const out: Rgba[] = [];

  for (let index = 1; index < colors.length; index += 1) {
    const from = colors[index - 1];
    const to = colors[index];

    if (
      curved &&
      from !== undefined &&
      to !== undefined &&
      (from.outOfGamut || to.outOfGamut) &&
      from.rgba.a > 0 &&
      to.rgba.a > 0
    ) {
      if (from.rgba.a !== to.rgba.a || hinted) {
        return null;
      }

      for (const head of tonesIn(from)) {
        for (const tail of tonesIn(to)) {
          out.push(...chordBox(head, tail));
        }
      }
    }
  }

  return out;
};

const listed = (
  parts: readonly string[],
  head: Pick<Head, "blend" | "curved">
): Rgba[] | null => {
  const tones: Rgba[] = [];
  const plain: Rgba[][] = [[]];
  const colors: ParsedColor[] = [];
  let hinted = false;

  for (const part of parts) {
    const color = COLOR_HEAD.exec(part.trim())?.groups?.color;
    const parsed = color === undefined ? null : parseColor(color);

    if (parsed !== null) {
      tones.push(...tonesIn(parsed));
      colors.push(parsed);

      if (parsed.outOfGamut) {
        plain.push([]);
      } else {
        plain.at(-1)?.push(parsed.rgba);
      }
    } else if (HINT.test(part.trim())) {
      hinted = true;
    } else {
      return null;
    }
  }

  for (const run of plain) {
    const spread = spreadOf(run, head, hinted);

    if (spread === null) {
      return null;
    }

    tones.push(...spread);
  }

  const wide = wideSpread(colors, head.curved, hinted);

  if (wide === null) {
    return null;
  }

  tones.push(...wide);

  return tones.length > 0 ? tones : null;
};

const stopTones = (layer: string): Rgba[] | null => {
  const inner = GRADIENT_CALL.exec(layer.trim())?.groups?.inner;
  const first = inner === undefined ? "" : (argsOfList(inner)[0] ?? "").trim();
  const head =
    inner === undefined ||
    !(COLOR_HEAD.test(first) || GRADIENT_SETUP.test(first))
      ? null
      : headOf(inner);

  return head === null ? null : listed(head.stops, head);
};

const inKey = (level: number): boolean => level >= 0 && level <= KEY_SCALE;

const keyOf = (color: Rgba): number | string => {
  const r = Math.round(color.r * KEY_SCALE);
  const g = Math.round(color.g * KEY_SCALE);
  const b = Math.round(color.b * KEY_SCALE);
  const a = Math.round(color.a * KEY_SCALE);

  return inKey(r) && inKey(g) && inKey(b) && inKey(a)
    ? (((a - KEY_SCALE / 2) * KEY_STEP + r) * KEY_STEP + g) * KEY_STEP + b
    : `${r},${g},${b},${a}`;
};

const stack = (top: readonly Rgba[], bottom: readonly Rgba[]): Rgba[] => {
  const found = new Map<number | string, Rgba>();

  for (const upper of top) {
    for (const lower of bottom) {
      const color = over(upper, lower);

      found.set(keyOf(color), color);
    }
  }

  return [...found.values()];
};

const cornerOf = (low: number[], high: number[], mask: number): Rgba => {
  const pick = (bit: number): number =>
    Math.floor(mask / 2 ** bit) % 2 === 0 ? (low[bit] ?? 0) : (high[bit] ?? 0);
  const a = pick(3);

  return a === 0
    ? CLEAR
    : { a, b: pick(2) / a, g: pick(1) / a, r: pick(0) / a };
};

const cornersOf = (tones: readonly Rgba[]): Rgba[] => {
  const low = [1, 1, 1, 1];
  const high = [0, 0, 0, 0];

  for (const { a, b, g, r } of tones) {
    for (const [at, value] of indexed([r * a, g * a, b * a, a])) {
      low[at] = Math.min(low[at] ?? 1, value);
      high[at] = Math.max(high[at] ?? 0, value);
    }
  }

  if (high.slice(0, 3).some((value) => value > (low[3] ?? 0) + FLAT)) {
    return [...tones];
  }

  return [
    ...new Map(
      times(CORNERS, (mask) => {
        const color = cornerOf(low, high, mask);

        return [keyOf(color), color] as const;
      })
    ).values(),
  ];
};

const fewer = (tones: readonly Rgba[]): readonly Rgba[] =>
  tones.length > CORNERS ? cornersOf(tones) : tones;

const stackWithin = (
  top: readonly Rgba[],
  bottom: readonly Rgba[]
): Rgba[] | null => {
  const hull =
    top.length * bottom.length > MAX_COLORS
      ? stack(fewer(top), fewer(bottom))
      : stack(top, bottom);

  return hull.length > MAX_COLORS ? null : hull;
};

const mixesText = ({ backgroundClip }: CSSStyleDeclaration): boolean => {
  const clips = new Set(argsOfList(backgroundClip).map((clip) => clip.trim()));

  return clips.size > 1 && clips.has("text");
};

const WIDE_SIZE = /^(?:auto|[1-9]\d{2,}(?:\.\d+)?%)$/u;

const tilesWide = (style: CSSStyleDeclaration, index: number): boolean =>
  tiles(style, index) &&
  wordsOf(cycled(argsOfList(style.backgroundSize), index, "auto")).every(
    (word) => WIDE_SIZE.test(word)
  );

const opaqueGradient = (style: CSSStyleDeclaration): boolean =>
  !mixesText(style) &&
  argsOfList(style.backgroundImage).some((layer, index) => {
    const inner = GRADIENT_CALL.exec(layer)?.groups?.inner;
    const stops = inner === undefined ? null : stopsOf(inner);

    return (
      stops !== null &&
      stops.every((color) => color.a >= 1) &&
      ((sizedFull(style, index) &&
        (tiles(style, index) || unmoved(style, index))) ||
        tilesWide(style, index))
    );
  });

const piledUp = (layers: readonly Rgba[][]): Rgba[] | null => {
  const [first = null, ...rest] = layers;
  let hull = first;

  for (const layer of rest) {
    hull = hull === null ? null : stackWithin(hull, layer);
  }

  return hull;
};

const INKS = ["r", "g", "b"] as const;

const OPAQUE_CORNERS = 8;

const rangeOver = (
  layers: readonly Rgba[][],
  base: number,
  ink: (typeof INKS)[number]
): readonly [number, number] => {
  let low = base;
  let high = base;

  for (const layer of layers.toReversed()) {
    let least = 1;
    let most = 0;

    for (const { a, [ink]: tone } of layer) {
      least = Math.min(least, tone * a + low * (1 - a));
      most = Math.max(most, tone * a + high * (1 - a));
    }

    low = least;
    high = most;
  }

  return [low, high];
};

const overBase = (
  layers: readonly Rgba[][],
  style: CSSStyleDeclaration
): Rgba[] | null => {
  const color = parseColor(style.backgroundColor);
  const floored = layers.some((layer) => layer.every(({ a }) => a >= 1));
  const base =
    color === null || color.outOfGamut || color.rgba.a < 1 ? null : color.rgba;

  if ((base === null && !floored) || style.backgroundClip.includes("text")) {
    return null;
  }

  const ranges = INKS.map((ink) => rangeOver(layers, base?.[ink] ?? 0, ink));

  return times(OPAQUE_CORNERS, (mask) => {
    const [r = 0, g = 0, b = 0] = ranges.map(([low, high], bit) =>
      Math.floor(mask / 2 ** bit) % 2 === 0 ? low : high
    );

    return { a: 1, b, g, r };
  });
};

type Seat = { box: DOMRect | null; line?: Line; text: DOMRect };

const hullWith = (
  style: CSSStyleDeclaration,
  { box, line = null, text }: Seat,
  bounded: boolean
): Rgba[] | null => {
  if (mixesText(style)) {
    return null;
  }

  if (
    !argsOfList(style.backgroundBlendMode).every((mode) => mode === "normal")
  ) {
    return null;
  }

  const placed = argsOfList(attachedOf(style)).every(
    (value) => value === "scroll"
  );
  const layers = [...indexed(argsOfList(style.backgroundImage))]
    .filter(
      ([index, layer]) =>
        layer !== "none" &&
        !zeroSized(cycled(argsOfList(style.backgroundSize), index, "auto"))
    )
    .map(([index, layer]) => {
      const full = sizedFull(style, index) && unmoved(style, index);

      return hasPrefix(layer, "url(")
        ? urlSamples(
            layer,
            { box: placed ? box : null, index, line, style },
            text
          )
        : layerSamples(
            layer,
            {
              box: placed && full ? box : null,
              gaps: !full && !tiles(style, index),
              text,
            },
            bounded
          );
    });

  const known = layers.filter((layer) => layer !== null);

  return known.length < layers.length || known.length === 0
    ? null
    : (piledUp(known) ?? (bounded ? overBase(known, style) : null));
};

const gradientHull = (
  style: CSSStyleDeclaration,
  box: DOMRect | null,
  text: DOMRect
): Rgba[] | null => hullWith(style, { box, text }, true);

const rectKey = (rect: DOMRect | null): string =>
  rect === null ? "-" : `${rect.left},${rect.top},${rect.width},${rect.height}`;

const keptHull = (
  style: CSSStyleDeclaration,
  { box, line = null, text }: Seat,
  kept: Map<string, Rgba[] | null>
): Rgba[] | null => {
  const image = style.backgroundImage;

  if (image.includes("url(")) {
    return hullWith(style, { box, line, text }, true);
  }

  const key = [
    image,
    style.backgroundSize,
    style.backgroundPosition,
    style.backgroundRepeat,
    attachedOf(style),
    style.backgroundBlendMode,
    style.backgroundClip,
    style.backgroundColor,
    rectKey(box),
    rectKey(text),
  ].join("|");
  let hull = kept.get(key);

  if (hull === undefined) {
    hull = gradientHull(style, box, text);
    kept.set(key, hull);
  }

  return hull === null ? null : [...hull];
};

const gradientSamples = (
  style: CSSStyleDeclaration,
  box: DOMRect | null,
  text: DOMRect
): Rgba[] | null => hullWith(style, { box, text }, false);

type Stripe = {
  height: number;
  thick: number;
  top: number;
  way?: readonly [number, number];
};

const FITS_BOX: ReadonlySet<string> = new Set([
  ...FULL,
  "100% auto",
  "contain",
]);

const STAYS_IN: ReadonlySet<string> = new Set([
  "100% 100%",
  "auto",
  "auto auto",
  "contain",
]);

const SLANT = 0.1;

const gradientStripe = (layer: string, box: DOMRect): Stripe | null => {
  const inner = GRADIENT_CALL.exec(layer)?.groups?.inner;
  const head =
    inner !== undefined && hasPrefix(layer, "linear-gradient(")
      ? headOf(inner)
      : null;
  const [dx, dy] = (head && directionOf(head.words, box)) ?? [0, 0];
  const length = Math.abs(box.width * dx) + Math.abs(box.height * dy);
  const stops = head === null ? null : placedStops(head.stops, length);

  if (stops === null || Math.abs(dy) < SLANT) {
    return null;
  }

  const at = stopsAt(stops, length);
  const start = at[stops.findIndex(({ color }) => color.a > 0) - 1];
  const end = at[stops.findLastIndex(({ color }) => color.a > 0) + 1];

  if (start === undefined || end === undefined) {
    return null;
  }

  return Math.abs(dx) < EDGE
    ? {
        height: end - start,
        thick: end - start,
        top: dy > 0 ? start : length - end,
      }
    : { height: box.height, thick: end - start, top: 0, way: [dx, dy] };
};

const stripeIn = (
  style: CSSStyleDeclaration,
  [index, layer]: readonly [number, string],
  box: DOMRect
): Stripe | null => {
  const size = cycled(argsOfList(style.backgroundSize), index, "auto");
  const full = sizedFull(style, index);

  if (!hasPrefix(layer, "url(")) {
    return full && unmoved(style, index) ? gradientStripe(layer, box) : null;
  }

  const once =
    size === "cover" ||
    size === "100% 100%" ||
    cycled(argsOfList(style.backgroundRepeat), index, "repeat") === "no-repeat";
  const thick = FITS_BOX.has(size)
    ? thickestIn(layer, box, { inside: STAYS_IN.has(size), once })
    : Number.NaN;

  return Number.isNaN(thick) ? null : { height: box.height, thick, top: 0 };
};

const MAX_STRIPES = 2;

const CROSSING = 0.25;

const crossing = ({ way: one }: Stripe, { way: two }: Stripe): boolean =>
  one !== undefined &&
  two !== undefined &&
  Math.abs(one[0] * two[1] - two[0] * one[1]) >= CROSSING;

const stripeAcross = (
  style: CSSStyleDeclaration,
  box: DOMRect
): Stripe | null => {
  const layers = argsOfList(style.backgroundImage);
  const stripes = [...indexed(layers)]
    .map((entry) => stripeIn(style, entry, box))
    .filter((stripe) => stripe !== null);
  const [only, second] = stripes;

  if (
    stripes.length < layers.length ||
    stripes.length > MAX_STRIPES ||
    only === undefined ||
    parseColor(style.backgroundColor)?.rgba.a !== 0
  ) {
    return null;
  }

  return second === undefined
    ? only
    : {
        height: box.height,
        thick: crossing(only, second)
          ? Math.max(only.thick, second.thick)
          : only.thick + second.thick,
        top: 0,
      };
};

export type { Line };
export {
  gradientHull,
  gradientSamples,
  keptHull,
  opaqueGradient,
  stopTones,
  stripeAcross,
  tilesWide,
};
