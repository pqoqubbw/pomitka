import type { RuleContext } from "../types";
import { flatParentOf } from "./el";
import { clearOfCorner, cornersOf, reachOfPseudo } from "./fills";
import { pixelsOf } from "./number";
import { paintsOver } from "./order";
import { mayHavePseudos } from "./pseudo";
import { linearOf, steadyBox } from "./tilt";

type Spot = { x: number; y: number };

type Taps = "free" | "none" | "unsure";

type Side = { bottom: number; left: number; right: number; top: number };

type Shape = Side & {
  corners: ReturnType<typeof cornersOf>;
  sure: boolean;
};

const SLACK = 0.05;

const OPEN = 0;

const DOUBTED = 1;

const TAKEN = 2;

const SCROLLS = /auto|scroll/u;

const cuts = ({ clipPath, overflow }: CSSStyleDeclaration): boolean =>
  overflow !== "visible" || clipPath !== "none";

const sidesOf = ({ bottom, left, right, top }: DOMRect): Side => ({
  bottom,
  left,
  right,
  top,
});

const shapesOf = (el: Element, style: CSSStyleDeclaration): Shape[] => {
  const inline = style.display === "inline";
  const boxes = inline
    ? [...el.getClientRects()]
    : [el.getBoundingClientRect()];
  const flat = steadyBox(el) && style.clipPath === "none";

  if (style.borderRadius === "0px") {
    return boxes.map((box) => ({ ...sidesOf(box), corners: [], sure: flat }));
  }

  const [sx, b, c, sy] = linearOf(el) ?? [0, 0, 0, 0];

  if (inline || !flat || b !== 0 || c !== 0 || sx <= 0 || sy <= 0) {
    return boxes.map((box) => ({ ...sidesOf(box), corners: [], sure: false }));
  }

  return boxes.map((box) => ({
    ...sidesOf(box),
    corners: cornersOf(style, box.width / sx, box.height / sy).map(
      ([rx, ry]) => [rx * sx, ry * sy] as const
    ),
    sure: true,
  }));
};

const inBox = (
  { bottom, left, right, top }: Side,
  { x, y }: Spot,
  slack = SLACK
): boolean =>
  x >= left - slack &&
  x <= right + slack &&
  y >= top - slack &&
  y <= bottom + slack;

const inShape = (shape: Shape, spot: Spot): boolean => {
  if (!inBox(shape, spot)) {
    return false;
  }

  const [first, second, third, fourth] = shape.corners;
  const left = spot.x - shape.left;
  const right = shape.right - spot.x;
  const top = spot.y - shape.top;
  const bottom = shape.bottom - spot.y;

  return (
    (first === undefined || clearOfCorner(first, left, top)) &&
    (second === undefined || clearOfCorner(second, right, top)) &&
    (third === undefined || clearOfCorner(third, right, bottom)) &&
    (fourth === undefined || clearOfCorner(fourth, left, bottom))
  );
};

const innerOf = (el: Element, style: CSSStyleDeclaration): Shape[] => {
  const [top = 0, right = 0, bottom = 0, left = 0] = [
    "top",
    "right",
    "bottom",
    "left",
  ].map((side) => pixelsOf(style.getPropertyValue(`border-${side}-width`)));
  const shapes = shapesOf(el, style);

  if (top + right + bottom + left === 0) {
    return shapes;
  }

  const linear = linearOf(el);
  const sx = linear?.[0] ?? Infinity;
  const sy = linear?.[3] ?? Infinity;

  return shapes.map((shape) => ({
    ...shape,
    bottom: shape.bottom - bottom * sy,
    left: shape.left + left * sx,
    right: shape.right - right * sx,
    top: shape.top + top * sy,
  }));
};

const RIM = 32;

type Disc = { points: readonly Spot[]; reach: number };

const discOf = (reach: number): Disc => {
  const points: Spot[] = [];
  const edge = reach - SLACK * 2;

  for (let across = 0.5 - reach; across < reach; across += 1) {
    for (let down = 0.5 - reach; down < reach; down += 1) {
      if (Math.hypot(across, down) < edge) {
        points.push({ x: across, y: down });
      }
    }
  }

  for (let step = 0; step < RIM; step += 1) {
    const turn = (step * 2 * Math.PI) / RIM;

    points.push({ x: Math.cos(turn) * edge, y: Math.sin(turn) * edge });
  }

  return { points, reach };
};

const spotsIn = (
  { x, y }: Spot,
  { points, reach }: Disc,
  box: DOMRect
): Spot[] => {
  const sides = sidesOf(box);
  const near = {
    x: Math.min(Math.max(x, sides.left), sides.right),
    y: Math.min(Math.max(y, sides.top), sides.bottom),
  };

  if (Math.hypot(near.x - x, near.y - y) >= reach - SLACK) {
    return [];
  }

  const spots = points
    .map((point) => ({ x: x + point.x, y: y + point.y }))
    .filter((spot) => inBox(sides, spot, 0));

  spots.push(near);

  return spots;
};

type Neighbor = { scrolls: boolean; spots: readonly Spot[]; vague: boolean };

const shownOf = (
  other: Element,
  target: Element,
  all: readonly Spot[]
): Neighbor => {
  let spots = all;
  let vague = getComputedStyle(other).pointerEvents === "none";
  let scrolls = false;

  for (
    let at: Element | null = other;
    at !== null && !at.contains(target);
    at = flatParentOf(at)
  ) {
    const style = getComputedStyle(at);
    const moves = at !== other && SCROLLS.test(style.overflow);
    const shaped = style.borderRadius !== "0px" || style.clipPath !== "none";

    scrolls ||= moves;

    if (shaped && !moves && (at === other || cuts(style))) {
      const shapes = shapesOf(at, style);

      vague ||= shapes.some(({ sure }) => !sure);

      spots = spots.filter((spot) =>
        shapes.some((shape) => inShape(shape, spot))
      );
    }
  }

  return { scrolls, spots, vague };
};

const PSEUDOS = ["::before", "::after"] as const;

const takingPseudos = (el: Element, ctx: RuleContext): CSSStyleDeclaration[] =>
  mayHavePseudos(el, ctx)
    ? PSEUDOS.map((pseudo) => getComputedStyle(el, pseudo)).filter(
        ({ content, display, pointerEvents, position }) =>
          content !== "none" &&
          content !== "normal" &&
          display !== "none" &&
          pointerEvents !== "none" &&
          position !== "static"
      )
    : [];

const takes = (
  at: Element,
  { display, pointerEvents, visibility }: CSSStyleDeclaration,
  other: Element
): boolean =>
  pointerEvents !== "none" &&
  visibility === "visible" &&
  display !== "contents" &&
  paintsOver(at, other);

type Layer = {
  hoods: readonly DOMRect[];
  port: readonly Shape[] | null;
  scrolls: boolean;
  shapes: readonly Shape[];
  taking: boolean;
};

const layerOf = (at: Element, other: Element, ctx: RuleContext): Layer => {
  const style = getComputedStyle(at);

  return {
    hoods: takingPseudos(at, ctx)
      .filter(({ position }) => position === "absolute")
      .map((pseudo) => reachOfPseudo(at, "absolute", pseudo)),
    port: cuts(style) ? innerOf(at, style) : null,
    scrolls: SCROLLS.test(style.overflow),
    shapes: shapesOf(at, style),
    taking: takes(at, style, other),
  };
};

const layersOf = (
  target: Element,
  other: Element,
  ctx: RuleContext
): Layer[] => {
  const layers: Layer[] = [
    { ...layerOf(target, other, ctx), hoods: [], port: null, scrolls: false },
  ];

  for (
    let at = flatParentOf(target);
    at !== null && !at.contains(other);
    at = flatParentOf(at)
  ) {
    layers.push(layerOf(at, other, ctx));
  }

  return layers;
};

const heldBy = (shapes: readonly Shape[], spot: Spot): boolean =>
  shapes.some((shape) => shape.sure && inShape(shape, spot));

const ownLevel = ({ shapes, taking }: Layer, spot: Spot): number => {
  if (!taking) {
    return OPEN;
  }

  if (heldBy(shapes, spot)) {
    return TAKEN;
  }

  return shapes.some((shape) => inShape(shape, spot)) ? DOUBTED : OPEN;
};

const raised = (level: number, layer: Layer, spot: Spot): number =>
  Math.max(
    level === TAKEN && layer.port !== null && !heldBy(layer.port, spot)
      ? DOUBTED
      : level,
    ownLevel(layer, spot),
    layer.hoods.some((hood) => inBox(hood, spot)) ? DOUBTED : OPEN
  );

const levelAt = (spot: Spot, layers: readonly Layer[]): number => {
  let level = OPEN;

  for (const layer of layers) {
    level = raised(level, layer, spot);
  }

  return level;
};

const loose = (
  other: Element,
  spots: readonly Spot[],
  ctx: RuleContext
): boolean =>
  takingPseudos(other, ctx).some((pseudo) => {
    if (pseudo.position !== "absolute") {
      return true;
    }

    const reach = reachOfPseudo(other, "absolute", pseudo);

    return spots.some((spot) => inBox(reach, spot));
  });

const tapsOn = (
  target: Element,
  other: Element,
  all: readonly Spot[],
  ctx: RuleContext
): Taps => {
  if (all.length === 0) {
    return "free";
  }

  const { scrolls, spots, vague } = shownOf(other, target, all);
  const layers = layersOf(target, other, ctx);

  if (spots.some((spot) => levelAt(spot, layers) === OPEN)) {
    return vague ? "unsure" : "free";
  }

  return spots.length > 0 &&
    spots.every((spot) => levelAt(spot, layers) === TAKEN) &&
    !scrolls &&
    !layers.some((layer) => layer.scrolls) &&
    !loose(other, spots, ctx)
    ? "none"
    : "unsure";
};

export type { Spot, Taps };
export { discOf, spotsIn, tapsOn };
