import { hasPrefix, hasSuffix } from "./affix";
import { shrink } from "./layers";
import { indexed } from "./native";

type Point = { x: number; y: number };

const POLYGON = /^polygon\((?<inner>.*)\)$/u;

const TOKEN = /calc\([^()]*\)|-?[\d.]+(?:px|%)?/gu;

const TERM = /(?<sign>[+-])?\s*(?<amount>[\d.]+)(?<unit>px|%)/gu;

const RULE = /^\s*(?<rule>evenodd|nonzero)\s*,/u;

const lengthOf = (token: string, size: number): number => {
  if (hasPrefix(token, "calc(")) {
    const inner = token.slice(5, -1);
    let total = 0;
    let found = false;

    for (const match of inner.matchAll(TERM)) {
      const groups = match.groups ?? {};
      const amount = Number(groups.amount);
      const value = groups.unit === "%" ? (amount / 100) * size : amount;

      total += groups.sign === "-" ? -value : value;
      found = true;
    }

    return found && inner.replace(TERM, "").trim() === "" ? total : Number.NaN;
  }

  if (hasSuffix(token, "%")) {
    return (Number(token.slice(0, -1)) / 100) * size;
  }

  if (hasSuffix(token, "px")) {
    return Number(token.slice(0, -2));
  }

  return Number(token) === 0 ? 0 : Number.NaN;
};

const pointsOf = (
  inner: string,
  width: number,
  height: number
): Point[] | null => {
  const points: Point[] = [];

  for (const part of inner.split(",")) {
    const tokens = part.trim().match(TOKEN) ?? [];
    const [x = "", y = ""] = tokens;
    const point = { x: lengthOf(x, width), y: lengthOf(y, height) };

    if (tokens.length !== 2 || Number.isNaN(point.x + point.y)) {
      return null;
    }

    points.push(point);
  }

  return points.length >= 3 ? points : null;
};

const bandRects = (
  points: readonly Point[],
  evenodd: boolean,
  top: number,
  bottom: number
): { left: number; right: number }[] => {
  const middle = (top + bottom) / 2;
  const crossings: { x: number; turn: number }[] = [];

  for (const [index, from] of indexed(points)) {
    const to = points[(index + 1) % points.length] ?? from;

    if (
      from.x === to.x &&
      Math.min(from.y, to.y) < middle &&
      Math.max(from.y, to.y) > middle
    ) {
      crossings.push({ turn: to.y > from.y ? 1 : -1, x: from.x });
    }
  }

  crossings.sort((a, b) => a.x - b.x);

  const spans: { left: number; right: number }[] = [];
  let count = 0;
  let start = 0;

  for (const { turn, x } of crossings) {
    const inside = evenodd ? count % 2 !== 0 : count !== 0;

    count += evenodd ? 1 : turn;

    const now = evenodd ? count % 2 !== 0 : count !== 0;

    if (!inside && now) {
      start = x;
    } else if (inside && !now && x > start) {
      spans.push({ left: start, right: x });
    }
  }

  return spans;
};

const rectilinear = (points: readonly Point[]): boolean => {
  const edges = points.map((from, index) => {
    const to = points[(index + 1) % points.length] ?? from;

    return { from, to };
  });

  return edges.every(
    ({ from, to }) =>
      from.x === to.x ||
      from.y === to.y ||
      edges.some(
        (other) =>
          other.from.x === to.x &&
          other.from.y === to.y &&
          other.to.x === from.x &&
          other.to.y === from.y
      )
  );
};

const INSET = /^inset\((?<inner>(?:calc\([^()]*\)|[^()])*)\)$/u;

const SIDES = /calc\([^()]*\)|\S+/gu;

const insetRect = (value: string, box: DOMRect): DOMRect | null => {
  const inner = INSET.exec(value.trim())?.groups?.inner?.split(" round ")[0];
  const tokens = inner?.match(SIDES) ?? [];

  if (tokens.length === 0 || tokens.length > 4) {
    return null;
  }

  const [t = "", r = t, b = t, l = r] = tokens;
  const top = lengthOf(t, box.height);
  const right = lengthOf(r, box.width);
  const bottom = lengthOf(b, box.height);
  const left = lengthOf(l, box.width);

  if (Number.isNaN(top + right + bottom + left)) {
    return null;
  }

  return shrink(box, [top, right, bottom, left]);
};

const clipRects = (value: string, box: DOMRect): DOMRect[] | null => {
  if (value === "none") {
    return [box];
  }

  if (INSET.test(value)) {
    const inset = value.includes("round") ? null : insetRect(value, box);

    return inset === null ? null : [inset];
  }

  const inner = POLYGON.exec(value.trim())?.groups?.inner;

  if (inner === undefined) {
    return null;
  }

  const rule = RULE.exec(inner)?.groups?.rule;
  const points = pointsOf(
    rule === undefined ? inner : inner.replace(RULE, ""),
    box.width,
    box.height
  );

  if (points === null || !rectilinear(points)) {
    return null;
  }

  const ys = [...new Set(points.map((point) => point.y))].toSorted(
    (a, b) => a - b
  );
  const rects: DOMRect[] = [];

  for (const [index, top] of indexed(ys)) {
    const bottom = ys[index + 1];

    if (bottom !== undefined && bottom > top) {
      for (const span of bandRects(points, rule === "evenodd", top, bottom)) {
        rects.push(
          new DOMRect(
            box.left + span.left,
            box.top + top,
            span.right - span.left,
            bottom - top
          )
        );
      }
    }
  }

  return rects;
};

const SHUT = /^(?:circle\(0(?:px|%)?[\s)]|ellipse\((?:\S+\s)?0(?:px|%)?[\s)])/u;

const SHARE = /^(?<amount>-?[\d.]+)%$|^0(?:px)?$/u;

const flattened = (value: string): boolean => {
  const inner = POLYGON.exec(value)?.groups?.inner;
  const points = (inner ?? "")
    .replace(RULE, "")
    .split(",")
    .map((part) => part.trim().match(TOKEN) ?? []);

  return (
    points.every((point) => point.length === 2) &&
    [0, 1].some(
      (axis) => new Set(points.map((point) => point[axis])).size === 1
    )
  );
};

const clipsAway = (value: string): boolean => {
  if (SHUT.test(value) || flattened(value)) {
    return true;
  }

  const inner = INSET.exec(value)?.groups?.inner?.split(" round ")[0];
  const shares = (inner?.match(SIDES) ?? []).map((token) => {
    const match = SHARE.exec(token);

    return match ? Number(match.groups?.amount ?? 0) : Number.NaN;
  });

  if (shares.length === 0 || shares.length > 4) {
    return false;
  }

  const [top = 0, right = top, bottom = top, left = right] = shares;

  return top + bottom >= 100 || left + right >= 100;
};

const polygonRect = (value: string, box: DOMRect): DOMRect | null => {
  const inner = POLYGON.exec(value.trim())?.groups?.inner;
  const points =
    inner === undefined
      ? null
      : pointsOf(inner.replace(RULE, ""), box.width, box.height);

  if (points === null) {
    return null;
  }

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);

  return new DOMRect(
    box.left + left,
    box.top + top,
    Math.max(...xs) - left,
    Math.max(...ys) - top
  );
};

const clipBounds = (value: string, box: DOMRect): DOMRect | null =>
  insetRect(value, box) ?? polygonRect(value, box);

const ROUND = /^(?<kind>circle|ellipse)\((?<radii>.*?)(?:\bat (?<at>.*))?\)$/u;

const GRID = [0.1, 0.3, 0.5, 0.7, 0.9];

const RIM = 1.001;

const roundTest = (
  value: string,
  box: DOMRect
): ((point: Point) => boolean) | null => {
  const { at, kind, radii } = ROUND.exec(value)?.groups ?? {};

  if (kind === undefined) {
    return null;
  }

  const [x = "50%", y = "50%"] = at?.match(TOKEN) ?? [];
  const sizes = radii?.match(TOKEN) ?? [];
  const middle = {
    x: box.left + lengthOf(x, box.width),
    y: box.top + lengthOf(y, box.height),
  };
  const across =
    kind === "circle"
      ? lengthOf(
          sizes[0] ?? "?",
          Math.hypot(box.width, box.height) / Math.SQRT2
        )
      : lengthOf(sizes[0] ?? "?", box.width);
  const down =
    kind === "circle" ? across : lengthOf(sizes[1] ?? "?", box.height);

  if (Number.isNaN(middle.x + middle.y + across + down)) {
    return null;
  }

  return (point) =>
    Math.hypot((point.x - middle.x) / across, (point.y - middle.y) / down) <=
    RIM;
};

const holdsPoint = (
  points: readonly Point[],
  { x, y }: Point,
  evenodd: boolean
): boolean => {
  let turns = 0;
  let crossings = 0;

  for (const [index, from] of indexed(points)) {
    const to = points[(index + 1) % points.length] ?? from;

    if (
      from.y > y !== to.y > y &&
      x < ((to.x - from.x) * (y - from.y)) / (to.y - from.y) + from.x
    ) {
      crossings += 1;
      turns += to.y > from.y ? 1 : -1;
    }
  }

  return evenodd ? crossings % 2 === 1 : turns !== 0;
};

const clipTest = (
  value: string,
  box: DOMRect
): ((point: Point) => boolean) | null => {
  const inset = insetRect(value, box);

  if (inset !== null) {
    return ({ x, y }) =>
      x >= inset.left &&
      x <= inset.right &&
      y >= inset.top &&
      y <= inset.bottom;
  }

  const inner = POLYGON.exec(value)?.groups?.inner;

  if (inner === undefined) {
    return roundTest(value, box);
  }

  const points = pointsOf(inner.replace(RULE, ""), box.width, box.height)?.map(
    ({ x, y }) => ({ x: x + box.left, y: y + box.top })
  );

  const evenodd = RULE.exec(inner)?.groups?.rule === "evenodd";

  return points === undefined
    ? null
    : (point) => holdsPoint(points, point, evenodd);
};

const clipShare = (clip: string, box: DOMRect, view: DOMRect): number => {
  const holds = clip === "none" ? null : clipTest(clip.trim(), box);

  if (holds === null) {
    return 1;
  }

  const points = GRID.flatMap((x) =>
    GRID.map((y) => ({
      x: view.left + view.width * x,
      y: view.top + view.height * y,
    }))
  );

  return points.filter(holds).length / points.length;
};

export { clipBounds, clipRects, clipShare, clipsAway, insetRect };
