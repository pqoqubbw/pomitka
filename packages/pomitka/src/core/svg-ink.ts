import { parseColor } from "./color";
import type { Rgba } from "./color";
import { tagOf } from "./dom";
import { inertFilter } from "./fills";
import { byIdIn, rootOf } from "./ids";
import type { IdRoot } from "./ids";
import { leadingNumber } from "./number";

type SvgInk = { tones: Rgba[]; keep: number };

const SVG_NS = "http://www.w3.org/2000/svg";

const SHAPES: ReadonlySet<string> = new Set([
  "circle",
  "ellipse",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
  "text",
  "textPath",
  "tspan",
]);

const GROUPS: ReadonlySet<string> = new Set(["a", "g", "svg"]);

const SILENT: ReadonlySet<string> = new Set([
  "clipPath",
  "defs",
  "desc",
  "filter",
  "linearGradient",
  "marker",
  "mask",
  "metadata",
  "pattern",
  "radialGradient",
  "script",
  "style",
  "symbol",
  "title",
]);

const GRADIENTS: ReadonlySet<string> = new Set([
  "linearGradient",
  "radialGradient",
]);

const LIMIT = 2000;

const DEPTH = 3;

const REFERENCE = /^url\("?#(?<id>[^")]+)"?\)/u;

const MARKERS = ["markerStart", "markerMid", "markerEnd"] as const;

type Walk = {
  alpha: number;
  region: DOMRect | null;
  depth: number;
  ink: SvgInk;
  root: IdRoot;
  seen: { count: number };
};

const plain = (s: CSSStyleDeclaration): boolean =>
  inertFilter(s.filter) &&
  s.mixBlendMode === "normal" &&
  MARKERS.every((marker) => s[marker] === "none" || s[marker] === "");

const addTone = (ink: SvgInk, color: Rgba, alpha: number): void => {
  const a = Math.min(1, color.a * alpha);

  if (a <= 0) {
    return;
  }

  ink.tones.push({ ...color, a: 1 });
  ink.keep *= 1 - a;
};

const hasHref = (el: Element): boolean =>
  el.hasAttribute("href") || el.hasAttribute("xlink:href");

const gradientInk = (target: Element, walk: Walk): boolean => {
  if (hasHref(target)) {
    return false;
  }

  for (const stop of target.querySelectorAll("stop")) {
    const s = getComputedStyle(stop);
    const color = parseColor(s.stopColor);

    if (color === null || color.outOfGamut) {
      return false;
    }

    addTone(walk.ink, color.rgba, walk.alpha * Number(s.stopOpacity));
  }

  return true;
};

const paintInk = (paint: string, walk: Walk): boolean => {
  if (paint === "none" || paint === "") {
    return true;
  }

  const ref = REFERENCE.exec(paint)?.groups;

  if (ref === undefined) {
    const color = parseColor(paint);

    if (color === null || color.outOfGamut) {
      return false;
    }

    addTone(walk.ink, color.rgba, walk.alpha);

    return true;
  }

  const target = byIdIn(walk.root, ref.id ?? "");

  if (target === null || target.namespaceURI !== SVG_NS) {
    return false;
  }

  const tag = tagOf(target);

  if (GRADIENTS.has(tag)) {
    return gradientInk(target, walk);
  }

  return (
    tag === "pattern" &&
    !hasHref(target) &&
    walk.depth < DEPTH &&
    childrenInk(target, { ...walk, depth: walk.depth + 1, region: null })
  );
};

const OUTLINE = new Set(["text", "textPath", "tspan"]);

const TOLERANCE = 0.5;

const encloses = (outer: DOMRect, inner: DOMRect): boolean =>
  inner.left >= outer.left - TOLERANCE &&
  inner.top >= outer.top - TOLERANCE &&
  inner.right <= outer.right + TOLERANCE &&
  inner.bottom <= outer.bottom + TOLERANCE;

const shapeBox = (el: SVGGraphicsElement): DOMRect => {
  const shown = el.getBoundingClientRect();
  const m = el.getScreenCTM();

  if (m === null) {
    return shown;
  }

  const user = el.getBBox();
  const xs: number[] = [];
  const ys: number[] = [];

  const right = user.x + user.width;
  const bottom = user.y + user.height;

  for (const [x, y] of [
    [user.x, user.y],
    [right, user.y],
    [user.x, bottom],
    [right, bottom],
  ] as const) {
    xs.push(m.a * x + m.c * y + m.e);
    ys.push(m.b * x + m.d * y + m.f);
  }

  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const box = new DOMRect(
    left,
    top,
    Math.max(...xs) - left,
    Math.max(...ys) - top
  );

  return encloses(shown, box) ? box : shown;
};

const scaleOf = (
  el: Element,
  s: CSSStyleDeclaration,
  shown: DOMRect
): number => {
  if (s.vectorEffect === "non-scaling-stroke") {
    return 1;
  }

  if (!(el instanceof SVGGraphicsElement)) {
    return Number.NaN;
  }

  const m = el.getScreenCTM();
  const user = el.getBBox();

  if (m === null) {
    return Number.NaN;
  }

  return Math.max(
    Math.hypot(m.a, m.b),
    Math.hypot(m.c, m.d),
    user.width > 0 ? shown.width / user.width : 0,
    user.height > 0 ? shown.height / user.height : 0
  );
};

const misses = (
  el: Element,
  s: CSSStyleDeclaration,
  stroked: boolean,
  region: DOMRect
): boolean => {
  if (OUTLINE.has(tagOf(el)) || (stroked && Number(s.strokeMiterlimit) > 4)) {
    return false;
  }

  const box =
    el instanceof SVGGraphicsElement
      ? shapeBox(el)
      : el.getBoundingClientRect();
  const width = stroked
    ? leadingNumber(s.strokeWidth) * scaleOf(el, s, box)
    : 0;

  if (Number.isNaN(width)) {
    return false;
  }

  const grow = width * 2 + 1;

  return (
    box.right + grow <= region.left ||
    box.left - grow >= region.right ||
    box.bottom + grow <= region.top ||
    box.top - grow >= region.bottom
  );
};

const STEP = 8;

const BUDGET = 4000;

const GAP = 1;

type Trace = { key: string; xs: Float64Array; ys: Float64Array };

const TRACES = new WeakMap<Element, Trace>();

const NO_POINTS = new Float64Array();

const shapeOf = (el: SVGGeometryElement): string => {
  const tag = tagOf(el);

  if (tag === "path") {
    return getComputedStyle(el).getPropertyValue("d");
  }

  if (tag === "line") {
    return ["x1", "y1", "x2", "y2"]
      .map((name) => el.getAttribute(name))
      .join(",");
  }

  return tag === "polyline" || tag === "polygon"
    ? (el.getAttribute("points") ?? "")
    : "";
};

const shapeKey = (el: SVGGeometryElement, m: DOMMatrix): string => {
  const box = el.getBBox();

  return `${tagOf(el)}|${m.a},${m.b},${m.c},${m.d},${m.e},${m.f}|${box.x},${box.y},${box.width},${box.height}|${shapeOf(el)}`;
};

const sampled = (
  el: SVGGeometryElement,
  m: DOMMatrix,
  key: string
): Trace | null => {
  const scale = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  const length = el.getTotalLength();

  if (!(scale > 0) || !Number.isFinite(length)) {
    return null;
  }

  const step = STEP / scale;
  const count = Math.ceil(length / step) + 1;

  if (count > BUDGET) {
    return null;
  }

  const xs = new Float64Array(count);
  const ys = new Float64Array(count);

  for (let index = 0; index < count; index += 1) {
    const point = el.getPointAtLength(Math.min(length, index * step));

    xs[index] = m.a * point.x + m.c * point.y + m.e;
    ys[index] = m.b * point.x + m.d * point.y + m.f;
  }

  return { key, xs, ys };
};

const agrees = (trace: Trace, shown: DOMRect): boolean => {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;

  for (const [index, x] of trace.xs.entries()) {
    const y = trace.ys[index] ?? Number.NaN;

    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }

  const slack = STEP / 2 + GAP;

  return (
    Math.abs(left - shown.left) <= slack &&
    Math.abs(top - shown.top) <= slack &&
    Math.abs(right - shown.right) <= slack &&
    Math.abs(bottom - shown.bottom) <= slack
  );
};

const traceOf = (el: SVGGeometryElement): Trace | null => {
  const m = el.getScreenCTM();

  if (m === null) {
    return null;
  }

  const key = shapeKey(el, m);
  const kept = TRACES.get(el);

  if (kept?.key === key) {
    return kept.xs.length === 0 ? null : kept;
  }

  const fresh = sampled(el, m, key);
  const trace =
    fresh !== null && agrees(fresh, el.getBoundingClientRect()) ? fresh : null;

  TRACES.set(el, trace ?? { key, xs: NO_POINTS, ys: NO_POINTS });

  return trace;
};

const unpaintedFill = (fill: string): boolean =>
  fill === "none" || parseColor(fill)?.rgba.a === 0;

const traced = (
  el: Element,
  s: CSSStyleDeclaration,
  region: DOMRect
): boolean => {
  if (
    !(el instanceof SVGGeometryElement) ||
    OUTLINE.has(tagOf(el)) ||
    !unpaintedFill(s.fill) ||
    Number(s.strokeMiterlimit) > 4
  ) {
    return false;
  }

  const width = leadingNumber(s.strokeWidth) * scaleOf(el, s, shapeBox(el));
  const trace = traceOf(el);

  if (Number.isNaN(width) || trace === null) {
    return false;
  }

  const reach = width * 2 + GAP + STEP / 2;
  const left = region.left - reach;
  const right = region.right + reach;
  const top = region.top - reach;
  const bottom = region.bottom + reach;

  for (const [index, x] of trace.xs.entries()) {
    const y = trace.ys[index] ?? Number.NaN;

    if (!(x <= left || x >= right || y <= top || y >= bottom)) {
      return false;
    }
  }

  return true;
};

const ONE_MASK = /^url\("?#(?<id>[^")]+)"?\)$/u;

const lit = (child: Element, alphaOnly: boolean): boolean | null => {
  const s = getComputedStyle(child);

  if (s.display === "none") {
    return false;
  }

  const fill = parseColor(s.fill);

  if (
    tagOf(child) !== "rect" ||
    fill === null ||
    s.transform !== "none" ||
    !unpaintedFill(s.stroke) ||
    !plain(s)
  ) {
    return null;
  }

  const { a, b, g, r } = fill.rgba;
  const alpha = a * Number(s.fillOpacity) * Number(s.opacity);

  return alpha > 0 && (alphaOnly || r > 0 || g > 0 || b > 0);
};

const PIXELS = /^-?[\d.]+(?:e[+-]?\d+)?px$/u;

const rectBox = (rect: Element): DOMRect | null => {
  const s = getComputedStyle(rect);
  const sides = [s.x, s.y, s.width, s.height];

  if (!sides.every((side) => PIXELS.test(side))) {
    return null;
  }

  const [x = 0, y = 0, width = 0, height = 0] = sides.map(leadingNumber);

  return new DOMRect(x, y, width, height);
};

const openings = (mask: Element): DOMRect[] | null => {
  if (
    (mask.getAttribute("maskContentUnits") ?? "userSpaceOnUse") !==
    "userSpaceOnUse"
  ) {
    return null;
  }

  const alphaOnly = getComputedStyle(mask).maskType === "alpha";
  const open: DOMRect[] = [];

  for (const child of mask.children) {
    const shown = lit(child, alphaOnly);
    const box = shown === true ? rectBox(child) : null;

    if (shown === null || (shown && box === null)) {
      return null;
    }

    if (box !== null) {
      open.push(box);
    }
  }

  return open;
};

const userBox = (el: SVGGraphicsElement, region: DOMRect): DOMRect | null => {
  const m = el.getScreenCTM()?.inverse();

  if (m === undefined) {
    return null;
  }

  const xs: number[] = [];
  const ys: number[] = [];

  for (const [x, y] of [
    [region.left, region.top],
    [region.right, region.top],
    [region.left, region.bottom],
    [region.right, region.bottom],
  ] as const) {
    xs.push(m.a * x + m.c * y + m.e);
    ys.push(m.b * x + m.d * y + m.f);
  }

  const left = Math.min(...xs);
  const top = Math.min(...ys);

  return new DOMRect(left, top, Math.max(...xs) - left, Math.max(...ys) - top);
};

const maskedAway = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk
): boolean => {
  const id = ONE_MASK.exec(s.maskImage)?.groups?.id;
  const mask = id === undefined ? null : byIdIn(walk.root, id);
  const open = mask === null || tagOf(mask) !== "mask" ? null : openings(mask);
  const box =
    open === null || walk.region === null || !(el instanceof SVGGraphicsElement)
      ? null
      : userBox(el, walk.region);

  return (
    open !== null &&
    box !== null &&
    open.every(
      (rect) =>
        rect.right + GAP <= box.left ||
        rect.left - GAP >= box.right ||
        rect.bottom + GAP <= box.top ||
        rect.top - GAP >= box.bottom
    )
  );
};

const nodeInk = (el: Element, walk: Walk): boolean => {
  walk.seen.count += 1;

  if (walk.seen.count > LIMIT || el.namespaceURI !== SVG_NS) {
    return false;
  }

  const tag = tagOf(el);

  if (SILENT.has(tag)) {
    return true;
  }

  const s = getComputedStyle(el);

  if (s.display === "none") {
    return true;
  }

  if (!plain(s)) {
    return false;
  }

  const alpha = walk.alpha * Number(s.opacity);

  if (GROUPS.has(tag)) {
    return maskedAway(el, s, walk) || childrenInk(el, { ...walk, alpha });
  }

  if (!SHAPES.has(tag)) {
    return false;
  }

  const stroked = s.strokeWidth !== "0px" && s.strokeWidth !== "0";

  if (
    walk.region !== null &&
    (misses(el, s, stroked, walk.region) || traced(el, s, walk.region))
  ) {
    return true;
  }

  return (
    paintInk(s.fill, { ...walk, alpha: alpha * Number(s.fillOpacity) }) &&
    (!stroked ||
      paintInk(s.stroke, {
        ...walk,
        alpha: alpha * Number(s.strokeOpacity),
      })) &&
    childrenInk(el, { ...walk, alpha })
  );
};

const childrenInk = (el: Element, walk: Walk): boolean => {
  for (const child of el.children) {
    if (!nodeInk(child, walk)) {
      return false;
    }
  }

  return true;
};

const svgInk = (
  svg: Element,
  s: CSSStyleDeclaration,
  region: DOMRect | null
): SvgInk | null => {
  if (
    svg.namespaceURI !== SVG_NS ||
    tagOf(svg) !== "svg" ||
    s.backgroundImage !== "none" ||
    parseColor(s.backgroundColor)?.rgba.a !== 0 ||
    s.boxShadow !== "none" ||
    !["top", "right", "bottom", "left"].every(
      (side) => s.getPropertyValue(`border-${side}-width`) === "0px"
    ) ||
    !plain(s)
  ) {
    return null;
  }

  const root = rootOf(svg);

  if (root === null) {
    return null;
  }

  const ink: SvgInk = { keep: 1, tones: [] };

  return childrenInk(svg, {
    alpha: Number(s.opacity),
    depth: 0,
    ink,
    region,
    root,
    seen: { count: 0 },
  })
    ? ink
    : null;
};

export type { SvgInk };
export { svgInk };
