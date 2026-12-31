import type { RuleContext } from "../types";
import { flatParentOf } from "./el";
import { clearOfCorner, cornersOf, gapsTo, reachOfPseudo } from "./fills";
import { paintsOver } from "./order";
import { mayHavePseudos } from "./pseudo";
import { linearOf, steadyBox } from "./tilt";

type Spot = { x: number; y: number };

type Taps = "free" | "none" | "unsure";

type Shape = {
  box: DOMRect;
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

const shapesOf = (el: Element, style: CSSStyleDeclaration): Shape[] => {
  const inline = style.display === "inline";
  const boxes = inline
    ? [...el.getClientRects()]
    : [el.getBoundingClientRect()];
  const flat = steadyBox(el) && style.clipPath === "none";

  if (style.borderRadius === "0px") {
    return boxes.map((box) => ({ box, corners: [], sure: flat }));
  }

  const [sx, b, c, sy] = linearOf(el) ?? [0, 0, 0, 0];

  if (inline || !flat || b !== 0 || c !== 0 || sx <= 0 || sy <= 0) {
    return boxes.map((box) => ({ box, corners: [], sure: false }));
  }

  return boxes.map((box) => ({
    box,
    corners: cornersOf(style, box.width / sx, box.height / sy).map(
      ([rx, ry]) => [rx * sx, ry * sy] as const
    ),
    sure: true,
  }));
};

const inBox = (box: DOMRect, { x, y }: Spot): boolean =>
  x >= box.left - SLACK &&
  x <= box.right + SLACK &&
  y >= box.top - SLACK &&
  y <= box.bottom + SLACK;

const inShape = ({ box, corners }: Shape, spot: Spot): boolean => {
  if (!inBox(box, spot) || corners.length === 0) {
    return inBox(box, spot);
  }

  const gaps = gapsTo(box, new DOMRect(spot.x, spot.y, 0, 0));

  return corners.every((corner, index) => {
    const [x, y] = gaps[index] ?? [0, 0];

    return clearOfCorner(corner, x, y);
  });
};

const spotsIn = ({ x, y }: Spot, reach: number, box: DOMRect): Spot[] => {
  const near = {
    x: Math.min(Math.max(x, box.left), box.right),
    y: Math.min(Math.max(y, box.top), box.bottom),
  };

  if (Math.hypot(near.x - x, near.y - y) >= reach - SLACK) {
    return [];
  }

  const spots = [near];

  for (let across = 0.5 - reach; across < reach; across += 1) {
    for (let down = 0.5 - reach; down < reach; down += 1) {
      const spot = { x: x + across, y: y + down };

      if (
        Math.hypot(across, down) < reach - SLACK &&
        spot.x > box.left &&
        spot.x < box.right &&
        spot.y > box.top &&
        spot.y < box.bottom
      ) {
        spots.push(spot);
      }
    }
  }

  return spots;
};

type Neighbor = { spots: readonly Spot[]; vague: boolean };

const shownOf = (
  other: Element,
  target: Element,
  all: readonly Spot[]
): Neighbor => {
  let spots = all;
  let vague = getComputedStyle(other).pointerEvents === "none";

  for (
    let at: Element | null = other;
    at !== null && !at.contains(target);
    at = flatParentOf(at)
  ) {
    const style = getComputedStyle(at);
    const shaped = style.borderRadius !== "0px" || style.clipPath !== "none";

    if (
      shaped &&
      (at === other || (cuts(style) && !SCROLLS.test(style.overflow)))
    ) {
      const shapes = shapesOf(at, style);

      vague ||= shapes.some(({ sure }) => !sure);

      spots = spots.filter((spot) =>
        shapes.some((shape) => inShape(shape, spot))
      );
    }
  }

  return { spots, vague };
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
  cut: boolean;
  hoods: readonly DOMRect[];
  scrolls: boolean;
  shapes: readonly Shape[];
  taking: boolean;
};

const layerOf = (at: Element, other: Element, ctx: RuleContext): Layer => {
  const style = getComputedStyle(at);

  return {
    cut: cuts(style),
    hoods: takingPseudos(at, ctx)
      .filter(({ position }) => position === "absolute")
      .map((pseudo) => reachOfPseudo(at, "absolute", pseudo)),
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
  const layers: Layer[] = [];

  for (
    let at = flatParentOf(target);
    at !== null && !at.contains(other);
    at = flatParentOf(at)
  ) {
    layers.push(layerOf(at, other, ctx));
  }

  return layers;
};

const raised = (
  level: number,
  { cut, hoods, shapes, taking }: Layer,
  spot: Spot
): number => {
  const inside = shapes.filter((shape) => inShape(shape, spot));
  const held = inside.some(({ sure }) => sure);
  const own = held ? TAKEN : DOUBTED;

  return Math.max(
    cut && !held ? Math.min(level, DOUBTED) : level,
    taking && inside.length > 0 ? own : OPEN,
    hoods.some((hood) => inBox(hood, spot)) ? DOUBTED : OPEN
  );
};

const levelAt = (spot: Spot, layers: readonly Layer[]): number => {
  let level = OPEN;

  for (const layer of layers) {
    level = raised(level, layer, spot);
  }

  return level;
};

const tapsOn = (
  target: Element,
  other: Element,
  all: readonly Spot[],
  ctx: RuleContext
): Taps => {
  if (all.length === 0) {
    return "free";
  }

  const { spots, vague } = shownOf(other, target, all);
  const layers = layersOf(target, other, ctx);

  if (spots.some((spot) => levelAt(spot, layers) === OPEN)) {
    return vague ? "unsure" : "free";
  }

  return spots.length > 0 &&
    spots.every((spot) => levelAt(spot, layers) === TAKEN) &&
    !layers.some(({ scrolls }) => scrolls) &&
    takingPseudos(other, ctx).length === 0
    ? "none"
    : "unsure";
};

export type { Spot, Taps };
export { spotsIn, tapsOn };
