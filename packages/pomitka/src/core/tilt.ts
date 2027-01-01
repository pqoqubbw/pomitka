import { flatParentOf } from "./el";
import { hasPrefix, hasSuffix } from "./native";
import { leadingNumber } from "./number";

type Linear = readonly [number, number, number, number];

type Point = readonly [number, number];

type Frame = { center: Point; linear: Linear; width: number; height: number };

const IDENTITY: Linear = [1, 0, 0, 1];

const MIN_GRIP = 0.1;

const MATRIX = /^matrix\((?<values>[^()]+)\)$/u;

const ANGLE = /^(?<value>-?[\d.]+(?:e-?\d+)?)(?<unit>deg|rad|turn|grad)$/u;

const TO_RADIANS: Readonly<Record<string, number>> = {
  deg: Math.PI / 180,
  grad: Math.PI / 200,
  rad: 1,
  turn: Math.PI * 2,
};

const times = (a: Linear, b: Linear): Linear => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
];

const turnOf = (value: string): Linear | null => {
  if (value === "none") {
    return IDENTITY;
  }

  const groups = ANGLE.exec(value.trim())?.groups;
  const scale = TO_RADIANS[groups?.unit ?? ""];

  if (groups?.value === undefined || scale === undefined) {
    return null;
  }

  const angle = Number(groups.value) * scale;

  return [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle)];
};

const scaleOf = (value: string): Linear | null => {
  if (value === "none") {
    return IDENTITY;
  }

  const parts = value.trim().split(/\s+/u);

  if (parts.length > 2 || parts.some((part) => !/^-?[\d.]+$/u.test(part))) {
    return null;
  }

  const x = Number(parts[0]);
  const y = Number(parts[1] ?? parts[0]);

  return [x, 0, 0, y];
};

const FLAT_3D =
  /^matrix3d\((?<x>[^,]+, [^,]+), 0, 0, (?<y>[^,]+, [^,]+), 0, 0, [^,]+, [^,]+, [^,]+, [^,]+, (?<shift>[^,]+, [^,]+), 0, 1\)$/u;

const planeOf = (value: string): string => {
  const parts = FLAT_3D.exec(value)?.groups;

  return parts === undefined
    ? value
    : `matrix(${parts.x}, ${parts.y}, ${parts.shift})`;
};

const matrixOf = (value: string): Linear | null => {
  if (value === "none") {
    return IDENTITY;
  }

  const values = MATRIX.exec(planeOf(value))
    ?.groups?.values?.split(",")
    .map(Number);

  if (values?.length !== 6 || !values.every(Number.isFinite)) {
    return null;
  }

  const [a = 1, b = 0, c = 0, d = 1] = values;

  return [a, b, c, d];
};

const ownLinear = (style: CSSStyleDeclaration): Linear | null => {
  if (style.zoom !== undefined && style.zoom !== "" && style.zoom !== "1") {
    return null;
  }

  const turn = turnOf(style.rotate);
  const scale = scaleOf(style.scale);
  const matrix = matrixOf(style.transform);

  return turn === null || scale === null || matrix === null
    ? null
    : times(times(turn, scale), matrix);
};

const linearOf = (el: Element): Linear | null => {
  let linear = IDENTITY;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const own = ownLinear(getComputedStyle(at));

    if (own === null) {
      return null;
    }

    linear = times(own, linear);
  }

  return linear;
};

const unturned = (el: Element): boolean =>
  linearOf(el)?.every((value, index) => value === IDENTITY[index]) === true;

const AXIAL = /^matrix\((?!-)[^,]+, 0, 0, (?!-)[^,]+, [^,]+, [^,]+\)$/u;

const leans = (s: CSSStyleDeclaration): boolean =>
  !(s.rotate === "none" || s.rotate === "0deg") ||
  !(
    s.scale === "none" || s.scale.split(" ").every((part) => Number(part) > 0)
  ) ||
  !(s.transform === "none" || AXIAL.test(planeOf(s.transform))) ||
  !["", "none"].includes(s.getPropertyValue("offset-path"));

const steadyBox = (el: Element): boolean => {
  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (leans(getComputedStyle(at))) {
      return false;
    }
  }

  return true;
};

const sizeOf = (style: CSSStyleDeclaration): [number, number] | null => {
  if (!hasSuffix(style.width, "px") || !hasSuffix(style.height, "px")) {
    return null;
  }

  const padded = style.boxSizing === "border-box";
  const extra = (sides: readonly string[]): number =>
    padded
      ? 0
      : sides.reduce(
          (sum, side) =>
            sum +
            leadingNumber(style.getPropertyValue(`padding-${side}`)) +
            leadingNumber(style.getPropertyValue(`border-${side}-width`)),
          0
        );

  return [
    leadingNumber(style.width) + extra(["left", "right"]),
    leadingNumber(style.height) + extra(["top", "bottom"]),
  ];
};

const centerOf = (rect: DOMRect): Point => [
  rect.left + rect.width / 2,
  rect.top + rect.height / 2,
];

const frameOf = (el: Element): Frame | null => {
  const linear = linearOf(el);
  const style = getComputedStyle(el);
  const size = sizeOf(style);

  if (
    linear === null ||
    size === null ||
    hasPrefix(style.display, "inline") ||
    el.getClientRects().length !== 1
  ) {
    return null;
  }

  return {
    center: centerOf(el.getBoundingClientRect()),
    height: size[1],
    linear,
    width: size[0],
  };
};

const solved = (rect: DOMRect, linear: Linear): Frame | null => {
  const [a, b, c, d] = [
    Math.abs(linear[0]),
    Math.abs(linear[1]),
    Math.abs(linear[2]),
    Math.abs(linear[3]),
  ];
  const grip = a * d - b * c;
  const reach = Math.max(a * a + b * b, c * c + d * d);

  if (Math.abs(grip) < MIN_GRIP * reach) {
    return null;
  }

  const width = (d * rect.width - c * rect.height) / grip;
  const height = (a * rect.height - b * rect.width) / grip;

  return width > 0 && height > 0
    ? { center: centerOf(rect), height, linear, width }
    : null;
};

const textFrame = (el: Element): Frame | null => {
  if (el.childElementCount > 0) {
    return null;
  }

  const linear = linearOf(el);
  const range = el.ownerDocument.createRange();

  range.selectNodeContents(el);

  const lines = range.getClientRects();
  const [line] = lines;

  return linear === null || lines.length !== 1 || line === undefined
    ? null
    : solved(line, linear);
};

const cornersOf = ({ center, height, linear, width }: Frame): Point[] =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx = 0, sy = 0]): Point => {
    const x = (sx * width) / 2;
    const y = (sy * height) / 2;

    return [
      center[0] + linear[0] * x + linear[2] * y,
      center[1] + linear[1] * x + linear[3] * y,
    ];
  });

const rectCorners = (rect: DOMRect): Point[] => [
  [rect.left, rect.top],
  [rect.right, rect.top],
  [rect.right, rect.bottom],
  [rect.left, rect.bottom],
];

const intoFrame = (frame: Frame, points: readonly Point[]): Point[] | null => {
  const [a, b, c, d] = frame.linear;
  const det = a * d - b * c;

  if (Math.abs(det) < Number.EPSILON) {
    return null;
  }

  return points.map(([x, y]): Point => {
    const dx = x - frame.center[0];
    const dy = y - frame.center[1];

    return [
      (d * dx - c * dy) / det + frame.width / 2,
      (-b * dx + a * dy) / det + frame.height / 2,
    ];
  });
};

const inside = ([x, y]: Point, rect: DOMRect): boolean =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

const toSegment = (
  [px, py]: Point,
  [ax, ay]: Point,
  [bx, by]: Point
): number => {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t =
    length === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));

  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

const toRect = ([x, y]: Point, rect: DOMRect): number =>
  Math.hypot(
    Math.max(rect.left - x, x - rect.right, 0),
    Math.max(rect.top - y, y - rect.bottom, 0)
  );

const crossOf = (o: Point, a: Point, b: Point): number =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

const holds = (polygon: readonly Point[], point: Point): boolean => {
  const signs = polygon.map((corner, at) =>
    Math.sign(
      crossOf(corner, polygon[(at + 1) % polygon.length] ?? corner, point)
    )
  );

  return signs.every((sign) => sign >= 0) || signs.every((sign) => sign <= 0);
};

const gapTo = (polygon: readonly Point[], rect: DOMRect): number => {
  const corners = rectCorners(rect);

  if (
    polygon.some((point) => inside(point, rect)) ||
    corners.some((corner) => holds(polygon, corner))
  ) {
    return 0;
  }

  const edges = polygon.map((point, at): [Point, Point] => [
    point,
    polygon[(at + 1) % polygon.length] ?? point,
  ]);
  const crossing = edges.some(([a, b]) =>
    corners.some((corner, at) => {
      const next = corners[(at + 1) % corners.length] ?? corner;

      return (
        crossOf(a, b, corner) * crossOf(a, b, next) < 0 &&
        crossOf(corner, next, a) * crossOf(corner, next, b) < 0
      );
    })
  );

  if (crossing) {
    return 0;
  }

  return Math.min(
    ...polygon.map((point) => toRect(point, rect)),
    ...corners.flatMap((corner) =>
      edges.map(([a, b]) => toSegment(corner, a, b))
    )
  );
};

export type { Frame, Linear, Point };
export {
  cornersOf,
  planeOf,
  frameOf,
  gapTo,
  intoFrame,
  linearOf,
  ownLinear,
  rectCorners,
  steadyBox,
  textFrame,
  times,
  turnOf,
  unturned,
};
