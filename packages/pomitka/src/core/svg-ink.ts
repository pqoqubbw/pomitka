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

const scaleOf = (el: Element, s: CSSStyleDeclaration): number => {
  if (s.vectorEffect === "non-scaling-stroke") {
    return 1;
  }

  if (!(el instanceof SVGGraphicsElement)) {
    return Number.NaN;
  }

  const m = el.getScreenCTM();
  const user = el.getBBox();
  const shown = el.getBoundingClientRect();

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

  const width = stroked ? leadingNumber(s.strokeWidth) * scaleOf(el, s) : 0;

  if (Number.isNaN(width)) {
    return false;
  }

  const grow = width * 2 + 1;
  const box = el.getBoundingClientRect();

  return (
    box.right + grow <= region.left ||
    box.left - grow >= region.right ||
    box.bottom + grow <= region.top ||
    box.top - grow >= region.bottom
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
    return childrenInk(el, { ...walk, alpha });
  }

  if (!SHAPES.has(tag)) {
    return false;
  }

  const stroked = s.strokeWidth !== "0px" && s.strokeWidth !== "0";

  if (walk.region !== null && misses(el, s, stroked, walk.region)) {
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
