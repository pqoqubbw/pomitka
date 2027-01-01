import type { RuleContext } from "../types";
import { playingOn } from "./animated";
import { parentOf } from "./el";
import { filterSpill } from "./fills";
import { shiftOf } from "./motion";
import { hasPrefix, hasSuffix } from "./native";
import { leadingNumber } from "./number";

type Size = { height: number; width: number };

type Point = { x: number; y: number };

type Move = Size & {
  now: Point;
  origin: Point;
  shifts: DOMRect;
  sizes: { max: number; min: number };
  turns: boolean;
};

type Part = { box: DOMRect | null; dashed: boolean };

const ANYWHERE: Part = { box: null, dashed: false };

const SMIL = "animate, animateColor, animateMotion, animateTransform, set";

const DASHES: ReadonlySet<string> = new Set([
  "stroke-dasharray",
  "stroke-dashoffset",
  "strokeDasharray",
  "strokeDashoffset",
]);

const TONES: ReadonlySet<string> = new Set([
  "color",
  "fill",
  "fill-opacity",
  "fillOpacity",
  "opacity",
  "stroke",
  "stroke-opacity",
  "strokeOpacity",
  "visibility",
]);

const SHAPING: ReadonlySet<string> = new Set([
  "d",
  "filter",
  "offsetDistance",
  "offsetPath",
  "strokeWidth",
]);

const OUTLINES: ReadonlySet<string> = new Set([
  "cx",
  "cy",
  "height",
  "r",
  "rx",
  "ry",
  "width",
  "x",
  "y",
]);

const ORDER = ["translate", "rotate", "scale", "transform"] as const;

const MOVES: ReadonlySet<string> = new Set(ORDER);

const PAINTED: ReadonlySet<string> = new Set([
  ...DASHES,
  ...MOVES,
  ...OUTLINES,
  ...SHAPING,
  ...TONES,
]);

const TURNS = /rotateZ?\([^()]*\)/gu;

const GROWS = /scale[XY]?\((?<args>[^()]*)\)/gu;

const REFUSED = /skew|perspective|rotate(?:3d|X|Y)|scale(?:3d|Z)|path|url/u;

const AMOUNTS = /-?[\d.]+/gu;

const ORBITS = /rotate.*translate|scale.*translate/u;

const CURVE = /cubic-bezier\((?<points>[^()]*)\)/u;

const ZOOM_SLACK = 0.02;

const EDGE = 1;

const near = (a: number, b: number): boolean => Math.abs(a - b) <= EDGE;

const meets = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const within = (box: DOMRect, outer: DOMRect): boolean =>
  box.left >= outer.left - EDGE &&
  box.right <= outer.right + EDGE &&
  box.top >= outer.top - EDGE &&
  box.bottom <= outer.bottom + EDGE;

const framesOn = (el: Element): ComputedKeyframe[] | null => {
  const frames: ComputedKeyframe[] = [];

  for (const { effect, playState } of playingOn(el)) {
    if (playState !== "finished" && playState !== "idle") {
      if (!(effect instanceof KeyframeEffect)) {
        return null;
      }

      frames.push(...effect.getKeyframes());
    }
  }

  return frames;
};

const keysIn = (frames: readonly ComputedKeyframe[]): string[] => [
  ...new Set(frames.flatMap((frame) => Object.keys(frame))),
];

const callsOf = (key: string, value: unknown): string => {
  if (typeof value !== "string" || value === "none") {
    return "";
  }

  return key === "transform"
    ? value
    : `${key}(${value.trim().replace(/\s+/gu, ",")})`;
};

const sizesIn = (call: string): number[] =>
  [...call.matchAll(GROWS)].flatMap(({ groups }) =>
    [...(groups?.args ?? "").matchAll(AMOUNTS)].map(([by]) => Number(by))
  );

const stopsOf = (easing: string): number[] =>
  easing
    .slice(easing.indexOf("(") + 1, -1)
    .split(",")
    .flatMap((stop) =>
      stop
        .trim()
        .split(" ")
        .filter((part) => !hasSuffix(part, "%"))
        .map(Number)
    );

const overshoot = (easing: string): number => {
  if (hasPrefix(easing, "linear(")) {
    const stops = stopsOf(easing);

    return Math.max(0, -Math.min(...stops), Math.max(...stops) - 1);
  }

  const [, y1 = 0, , y2 = 1] = (CURVE.exec(easing)?.groups?.points ?? "")
    .split(",")
    .map((point) => (point === "" ? undefined : Number(point)));

  return Math.max(0, -y1, -y2, y1 - 1, y2 - 1);
};

const overshootOn = (
  el: Element,
  frames: readonly ComputedKeyframe[]
): number =>
  Math.max(
    0,
    ...[
      ...frames.map(({ easing }) => easing),
      ...playingOn(el).map(({ effect }) => effect?.getTiming().easing ?? ""),
    ].map(overshoot)
  );

const spanOf = (values: readonly number[], over: number): [number, number] => {
  const low = Math.min(...values);
  const high = Math.max(...values);

  return [low - (high - low) * over, high + (high - low) * over];
};

const steadyBeside = (
  style: CSSStyleDeclaration,
  keys: readonly string[]
): boolean =>
  ORDER.every(
    (key) =>
      key === "translate" ||
      keys.includes(key) ||
      style.getPropertyValue(key) === "none"
  );

const orbits = (
  frames: readonly ComputedKeyframe[],
  keys: readonly string[]
): boolean =>
  (keys.includes("rotate") || keys.includes("scale")) &&
  frames.some((frame) =>
    callsOf("transform", frame.transform).includes("translate")
  );

const moveOf = (
  frames: readonly ComputedKeyframe[],
  el: Element,
  size: Size
): Move | null => {
  const style = getComputedStyle(el);
  const keys = keysIn(frames);
  const box = new DOMRect(0, 0, size.width, size.height);
  const over = overshootOn(el, frames);
  const fixed = shiftOf(callsOf("translate", style.translate), el, box);

  if (
    !Number.isFinite(over) ||
    fixed === null ||
    !steadyBeside(style, keys) ||
    orbits(frames, keys)
  ) {
    return null;
  }

  const resting = keys.includes("translate") ? { x: 0, y: 0 } : fixed;
  const xs: number[] = [];
  const ys: number[] = [];
  const sizes = [1];
  let turns = false;

  for (const frame of frames) {
    const calls = ORDER.map((key) => callsOf(key, frame[key])).join(" ");
    const shift = shiftOf(
      calls.replace(TURNS, "").replace(GROWS, "").trim(),
      el,
      box
    );

    if (shift === null || REFUSED.test(calls) || ORBITS.test(calls)) {
      return null;
    }

    sizes.push(...sizesIn(calls));
    turns ||= calls.search(TURNS) !== -1;
    xs.push(shift.x + resting.x);
    ys.push(shift.y + resting.y);
  }

  if (![0, 1].every((at) => frames.some((f) => f.computedOffset === at))) {
    xs.push(resting.x);
    ys.push(resting.y);
  }

  const { e, f } = new DOMMatrix(
    style.transform === "none" ? "" : style.transform
  );
  const now = { x: e + fixed.x, y: f + fixed.y };
  const [left, right] = spanOf(xs, over);
  const [top, bottom] = spanOf(ys, over);
  const [min, max] = spanOf(sizes, over);
  const [x = 0, y = 0] = style.transformOrigin.split(" ").map(leadingNumber);

  return now.x < left - EDGE ||
    now.x > right + EDGE ||
    now.y < top - EDGE ||
    now.y > bottom + EDGE
    ? null
    : {
        ...size,
        now,
        origin: { x, y },
        shifts: new DOMRect(left, top, right - left, bottom - top),
        sizes: { max, min },
        turns,
      };
};

const boxOf = (xs: readonly number[], ys: readonly number[]): DOMRect => {
  const left = Math.min(...xs);
  const top = Math.min(...ys);

  return new DOMRect(left, top, Math.max(...xs) - left, Math.max(...ys) - top);
};

const spread = (
  from: DOMRect,
  { shifts, sizes, turns }: Move,
  origin: Point
): DOMRect => {
  const sides = [from.left - origin.x, from.right - origin.x];
  const ends = [from.top - origin.y, from.bottom - origin.y];
  const radius =
    Math.hypot(...[sides, ends].map((by) => Math.max(...by.map(Math.abs)))) *
    Math.max(Math.abs(sizes.min), Math.abs(sizes.max));
  const xs = turns
    ? [-radius, radius]
    : sides.flatMap((by) => [by * sizes.min, by * sizes.max]);
  const ys = turns
    ? [-radius, radius]
    : ends.flatMap((by) => [by * sizes.min, by * sizes.max]);

  return boxOf(
    xs.flatMap((by) => [
      origin.x + by + shifts.left,
      origin.x + by + shifts.right,
    ]),
    ys.flatMap((by) => [
      origin.y + by + shifts.top,
      origin.y + by + shifts.bottom,
    ])
  );
};

const onScreen = (box: DOMRect, matrix: DOMMatrix): DOMRect => {
  const corners = [
    [box.left, box.top],
    [box.right, box.top],
    [box.left, box.bottom],
    [box.right, box.bottom],
  ].map(([x, y]) => new DOMPoint(x, y).matrixTransform(matrix));

  return boxOf(
    corners.map(({ x }) => x),
    corners.map(({ y }) => y)
  );
};

const viewOf = (svg: SVGSVGElement | null): Size => {
  const view = svg?.viewBox.baseVal ?? null;

  return view !== null && view.width > 0
    ? { height: view.height, width: view.width }
    : { height: svg?.clientHeight ?? 0, width: svg?.clientWidth ?? 0 };
};

const FILL_BOXES: ReadonlySet<string> = new Set(["content-box", "fill-box"]);

const sweptShape = (
  el: SVGGraphicsElement,
  frames: readonly ComputedKeyframe[]
): DOMRect | null => {
  const parent = parentOf(el);
  const matrix =
    parent instanceof SVGGraphicsElement ? parent.getScreenCTM() : null;
  const { transformBox } = getComputedStyle(el);
  const own = FILL_BOXES.has(transformBox);

  if (matrix === null || !(own || transformBox === "view-box")) {
    return null;
  }

  const { height, width, x, y } = el.getBBox();
  const box = new DOMRect(x, y, width, height);
  const move = moveOf(frames, el, own ? box : viewOf(el.ownerSVGElement));

  return (
    move &&
    grown(
      onScreen(
        spread(box, move, {
          x: move.origin.x + (own ? box.x : 0),
          y: move.origin.y + (own ? box.y : 0),
        }),
        matrix
      ),
      strokeOf(el) *
        scaleIn(matrix) *
        Math.max(1, Math.abs(move.sizes.min), Math.abs(move.sizes.max))
    )
  );
};

const scaleIn = ({ a, b, c, d }: DOMMatrix): number =>
  Math.max(Math.hypot(a, b), Math.hypot(c, d));

const strokeOf = (el: SVGGraphicsElement): number => {
  let by = 0;

  for (const part of [el, ...el.querySelectorAll("*")]) {
    const style = getComputedStyle(part);
    const line = style.stroke === "none" ? 0 : leadingNumber(style.strokeWidth);

    by = Math.max(by, line + filterSpill(style.filter).by);
  }

  return by;
};

const spillOf = (el: SVGGraphicsElement): number =>
  strokeOf(el) * scaleIn(el.getScreenCTM() ?? new DOMMatrix());

const grown = (box: DOMRect, by: number): DOMRect =>
  new DOMRect(
    box.left - by,
    box.top - by,
    box.width + by * 2,
    box.height + by * 2
  );

const grownRect = (el: SVGGraphicsElement): DOMRect =>
  grown(el.getBoundingClientRect(), spillOf(el));

const smilPart = (node: Element): Part => {
  const name = node.getAttribute("attributeName") ?? "";
  const target =
    (node instanceof SVGAnimationElement ? node.targetElement : null) ??
    parentOf(node);
  const dashed = DASHES.has(name);

  return {
    box:
      target instanceof SVGGraphicsElement && (dashed || TONES.has(name))
        ? grownRect(target)
        : null,
    dashed,
  };
};

const partsOn = (el: Element, carried: boolean): Part[] => {
  const frames = framesOn(el);

  if (frames === null) {
    return [ANYWHERE];
  }

  const keys = keysIn(frames);

  if (!keys.some((key) => PAINTED.has(key))) {
    return [];
  }

  if (
    carried ||
    !(el instanceof SVGGraphicsElement) ||
    keys.some((key) => SHAPING.has(key) || OUTLINES.has(key))
  ) {
    return [ANYWHERE];
  }

  if (keys.some((key) => MOVES.has(key))) {
    return [{ box: sweptShape(el, frames), dashed: false }];
  }

  return [{ box: grownRect(el), dashed: keys.every((key) => !TONES.has(key)) }];
};

const partsOf = (svg: Element): Part[] => {
  const parts = [...svg.querySelectorAll(SMIL)].map(smilPart);
  const targets = new Set<Element>();

  for (const { effect } of Element.prototype.getAnimations.call(svg, {
    subtree: true,
  })) {
    const target = effect instanceof KeyframeEffect ? effect.target : null;

    if (target !== null && target !== svg) {
      targets.add(target);
    }
  }

  const movers = [...targets].filter((el) =>
    keysIn(framesOn(el) ?? []).some((key) => MOVES.has(key))
  );

  return [
    ...parts,
    ...[...targets].flatMap((el) =>
      partsOn(
        el,
        movers.some((mover) => mover !== el && mover.contains(el))
      )
    ),
  ];
};

const partsIn = (svg: Element, ctx: RuleContext): readonly Part[] => {
  const known = ctx.slice(
    "svg-moves:parts",
    (): Map<Element, readonly Part[]> => new Map()
  );
  let parts = known.get(svg);

  if (parts === undefined) {
    parts = partsOf(svg);
    known.set(svg, parts);
  }

  return parts;
};

const partsStir = (
  svg: Element,
  region: DOMRect | null,
  { ctx, inked }: { ctx: RuleContext; inked: boolean }
): boolean => {
  const clip =
    getComputedStyle(svg).overflow === "visible"
      ? null
      : svg.getBoundingClientRect();

  return partsIn(svg, ctx).some(
    ({ box, dashed }) =>
      (inked || !dashed) &&
      (region === null ||
        ((clip === null || meets(clip, region)) &&
          (box === null || meets(box, region))))
  );
};

const flips = (el: Element): boolean => {
  const { rotate, scale, transform } = getComputedStyle(el);
  const { a, b, c, d } = new DOMMatrix(transform === "none" ? "" : transform);

  return (
    rotate !== "none" ||
    scale.includes("-") ||
    a < 0 ||
    d < 0 ||
    b !== 0 ||
    c !== 0
  );
};

const zoomAbove = (at: Element): number | null => {
  for (let above = parentOf(at); above !== null; above = parentOf(above)) {
    if (flips(above)) {
      return null;
    }
  }

  for (let above = parentOf(at); above !== null; above = parentOf(above)) {
    if (
      above instanceof HTMLElement &&
      above.offsetWidth > 0 &&
      above.offsetHeight > 0
    ) {
      const { height, width } = above.getBoundingClientRect();
      const across = width / above.offsetWidth;
      const down = height / above.offsetHeight;

      if (Math.abs(across - down) > ZOOM_SLACK) {
        return null;
      }

      return Math.abs(across - 1) <= ZOOM_SLACK ? 1 : across;
    }
  }

  return 1;
};

const stretchedBy = (
  region: DOMRect,
  { now, shifts }: Move,
  zoom: number
): DOMRect =>
  new DOMRect(
    region.left - (shifts.right - now.x) * zoom,
    region.top - (shifts.bottom - now.y) * zoom,
    region.width + shifts.width * zoom,
    region.height + shifts.height * zoom
  );

const outerSize = (at: Element): Size => {
  const style = getComputedStyle(at);

  return at instanceof HTMLElement
    ? { height: at.offsetHeight, width: at.offsetWidth }
    : {
        height: leadingNumber(style.height),
        width: leadingNumber(style.width),
      };
};

const sweptOuter = (at: Element, move: Move, zoom: number): DOMRect | null => {
  const { height, origin, width } = move;

  if (!near(origin.x, width / 2) || !near(origin.y, height / 2)) {
    return null;
  }

  const rect = at.getBoundingClientRect();
  const box = spread(new DOMRect(0, 0, width, height), move, origin);
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;

  return new DOMRect(
    x + (box.left - move.now.x - origin.x) * zoom,
    y + (box.top - move.now.y - origin.y) * zoom,
    box.width * zoom,
    box.height * zoom
  );
};

type Reach = { boxes: DOMRect[]; moved: boolean; region: DOMRect };

const reachOn = (at: Element, svg: Element, reach: Reach): Reach | null => {
  const frames = framesOn(at);
  const keys = frames && keysIn(frames);

  if (
    frames === null ||
    keys === null ||
    keys.some((key) => SHAPING.has(key)) ||
    (keys.includes("opacity") &&
      leadingNumber(getComputedStyle(at).opacity) === 0)
  ) {
    return null;
  }

  if (!keys.some((key) => MOVES.has(key))) {
    return reach;
  }

  const zoom = zoomAbove(at);
  const move = moveOf(frames, at, outerSize(at));

  if (move === null || zoom === null) {
    return null;
  }

  if (!move.turns && move.sizes.max === 1 && move.sizes.min === 1) {
    return {
      ...reach,
      moved: true,
      region: stretchedBy(reach.region, move, zoom),
    };
  }

  const box = sweptOuter(at, move, zoom);

  return box === null ||
    reach.moved ||
    getComputedStyle(svg).overflow === "visible" ||
    !within(svg.getBoundingClientRect(), at.getBoundingClientRect())
    ? null
    : { ...reach, boxes: [...reach.boxes, box], moved: true };
};

const movedReach = (
  svg: Element,
  el: Element,
  region: DOMRect
): DOMRect | null => {
  let reach: Reach | null = { boxes: [], moved: false, region };

  for (
    let at: Element | null = svg;
    at !== null && reach !== null && !at.contains(el);
    at = parentOf(at)
  ) {
    reach = reachOn(at, svg, reach);
  }

  const seen = reach?.region ?? null;

  return seen !== null && reach?.boxes.some((box) => meets(box, seen)) === false
    ? seen
    : null;
};

export { movedReach, partsStir };
