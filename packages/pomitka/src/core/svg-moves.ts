import type { RuleContext } from "../types";
import { playingOn } from "./animated";
import { parentOf } from "./el";
import { filterSpill } from "./fills";
import { shiftOf } from "./motion";
import { leadingNumber } from "./number";

type Size = { height: number; width: number };

type Stay = Size & { centered: boolean; kx: number; ky: number };

type Move = { grows: number; turns: boolean; xs: number[]; ys: number[] };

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

const MOVES: ReadonlySet<string> = new Set([
  "rotate",
  "scale",
  "transform",
  "translate",
]);

const PAINTED: ReadonlySet<string> = new Set([
  ...DASHES,
  ...MOVES,
  ...SHAPING,
  ...TONES,
]);

const TURNS = /rotateZ?\([^()]*\)/gu;

const GROWS = /scale[XY]?\((?<args>[^()]*)\)/gu;

const REFUSED = /skew|perspective|rotate(?:3d|X|Y)|scale(?:3d|Z)|path|url/u;

const AMOUNTS = /-?[\d.]+/gu;

const ORBITS = /rotate.*translate|scale.*translate/u;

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
    : `${key}(${value.trim().replaceAll(/\s+/gu, ",")})`;
};

const grownBy = (call: string): number =>
  Math.max(
    1,
    ...[...call.matchAll(GROWS)].flatMap(({ groups }) =>
      [...(groups?.args ?? "").matchAll(AMOUNTS)].map(([by]) =>
        Math.abs(Number(by))
      )
    )
  );

const moveOf = (
  frames: readonly ComputedKeyframe[],
  el: Element,
  { height, width }: Size
): Move | null => {
  const style = getComputedStyle(el);
  const box = new DOMRect(0, 0, width, height);
  const { e, f } = new DOMMatrix(
    style.transform === "none" ? "" : style.transform
  );
  const slid = shiftOf(callsOf("translate", style.translate), el, box);
  const move: Move = { grows: 1, turns: false, xs: [0], ys: [0] };

  if (slid === null) {
    return null;
  }

  for (const frame of frames) {
    const calls = Object.entries(frame)
      .filter(([key]) => MOVES.has(key))
      .map(([key, value]) => callsOf(key, value))
      .join(" ");
    const shift = shiftOf(
      calls.replaceAll(TURNS, "").replaceAll(GROWS, "").trim(),
      el,
      box
    );

    if (shift === null || REFUSED.test(calls) || ORBITS.test(calls)) {
      return null;
    }

    move.grows = Math.max(move.grows, grownBy(calls));
    move.turns ||= calls.search(TURNS) !== -1;
    move.xs.push(shift.x - e - slid.x);
    move.ys.push(shift.y - f - slid.y);
  }

  return move.turns && [...move.xs, ...move.ys].some((by) => !near(by, 0))
    ? null
    : move;
};

const originOf = (style: CSSStyleDeclaration): readonly number[] =>
  style.transformOrigin.split(" ").map(leadingNumber);

const boxStay = (el: Element): Stay => {
  const style = getComputedStyle(el);
  const outer = el instanceof HTMLElement;
  const width = outer ? el.offsetWidth : leadingNumber(style.width);
  const height = outer ? el.offsetHeight : leadingNumber(style.height);
  const [x = 0, y = 0] = originOf(style);

  return {
    centered: near(x, width / 2) && near(y, height / 2),
    height,
    kx: 1,
    ky: 1,
    width,
  };
};

const shapeStay = (el: SVGGraphicsElement): Stay | null => {
  const parent = parentOf(el);
  const matrix =
    parent instanceof SVGGraphicsElement ? parent.getScreenCTM() : null;

  if (matrix === null || !near(matrix.b, 0) || !near(matrix.c, 0)) {
    return null;
  }

  const style = getComputedStyle(el);
  const { height, width, x, y } = el.getBBox();
  const [left = 0, top = 0] = originOf(style);
  const view = el.ownerSVGElement?.viewBox.baseVal ?? null;
  const own = style.transformBox === "fill-box";
  const from = own ? { x, y } : { x: view?.x ?? 0, y: view?.y ?? 0 };

  return {
    centered:
      near(from.x + left, x + width / 2) && near(from.y + top, y + height / 2),
    height,
    kx: matrix.a,
    ky: matrix.d,
    width,
  };
};

const scaleOf = (el: SVGGraphicsElement): number => {
  const matrix = el.getScreenCTM();

  return matrix === null
    ? 1
    : Math.max(Math.hypot(matrix.a, matrix.b), Math.hypot(matrix.c, matrix.d));
};

const spillOf = (el: SVGGraphicsElement): number => {
  let by = 0;

  for (const part of [el, ...el.querySelectorAll("*")]) {
    const style = getComputedStyle(part);
    const line = style.stroke === "none" ? 0 : leadingNumber(style.strokeWidth);

    by = Math.max(by, line + filterSpill(style.filter).by);
  }

  return by * scaleOf(el);
};

const sweptBox = (
  el: Element,
  frames: readonly ComputedKeyframe[],
  stay: Stay | null
): DOMRect | null => {
  const move = stay && moveOf(frames, el, stay);

  if (
    stay === null ||
    move === null ||
    ((move.turns || move.grows > 1) && !stay.centered)
  ) {
    return null;
  }

  const rect = el.getBoundingClientRect();
  const wide = stay.width * Math.abs(stay.kx) * move.grows;
  const tall = stay.height * Math.abs(stay.ky) * move.grows;
  const across = move.turns ? Math.hypot(wide, tall) : wide;
  const down = move.turns ? across : tall;
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const xs = move.xs.map((by) => x + by * stay.kx);
  const ys = move.ys.map((by) => y + by * stay.ky);
  const left = Math.min(...xs) - across / 2;
  const top = Math.min(...ys) - down / 2;

  return new DOMRect(
    left,
    top,
    Math.max(...xs) + across / 2 - left,
    Math.max(...ys) + down / 2 - top
  );
};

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
    keys.some((key) => SHAPING.has(key))
  ) {
    return [ANYWHERE];
  }

  if (keys.some((key) => MOVES.has(key))) {
    const box = sweptBox(el, frames, shapeStay(el));

    return [{ box: box && grown(box, spillOf(el)), dashed: false }];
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

const stretchedBy = (region: DOMRect, { xs, ys }: Move): DOMRect =>
  new DOMRect(
    region.left - Math.max(...xs),
    region.top - Math.max(...ys),
    region.width + Math.max(...xs) - Math.min(...xs),
    region.height + Math.max(...ys) - Math.min(...ys)
  );

const reachOn = (
  at: Element,
  svg: Element,
  region: DOMRect
): DOMRect | null => {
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
    return region;
  }

  const stay = boxStay(at);
  const move = moveOf(frames, at, stay);

  if (move === null) {
    return null;
  }

  if (!move.turns && move.grows === 1) {
    return stretchedBy(region, move);
  }

  const box = sweptBox(at, frames, stay);

  return box !== null &&
    getComputedStyle(svg).overflow !== "visible" &&
    within(svg.getBoundingClientRect(), at.getBoundingClientRect()) &&
    !meets(box, region)
    ? region
    : null;
};

const movedReach = (
  svg: Element,
  el: Element,
  region: DOMRect
): DOMRect | null => {
  let reach: DOMRect | null = region;

  for (
    let at: Element | null = svg;
    at !== null && reach !== null && !at.contains(el);
    at = parentOf(at)
  ) {
    reach = reachOn(at, svg, reach);
  }

  return reach;
};

export { movedReach, partsStir };
