import { hasPrefix, hasSuffix } from "./affix";
import { parseColor } from "./color";
import type { Rgba } from "./color";
import { tagOf } from "./dom";
import { filterSpill, inertFilter, visibleShadow } from "./fills";
import { byIdIn, rootOf } from "./ids";
import type { IdRoot } from "./ids";
import { GRADIENTS } from "./keywords";
import { microtask } from "./native";
import { leadingNumber } from "./number";
import { spriteReach } from "./sprite";
import { ellipseLines, flattenPath } from "./svg-path";
import { SVG_NS } from "./text";

type SvgInk = { tones: Rgba[]; keep: number };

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

const LIMIT = 2000;

const DEPTH = 3;

const REFERENCE = /^url\("?#(?<id>[^")]+)"?\)/u;

const MARKERS = ["markerStart", "markerMid", "markerEnd"] as const;

type Walk = {
  budget: Budget;
  alpha: number;
  region: DOMRect | null;
  depth: number;
  ink: SvgInk;
  root: IdRoot;
  seen: { count: number };
  spots: Spots | null;
};

type Spots = { boxes: Map<Element, DOMRect | null>; region: DOMRect };

const SOFT_ONLY = /^(?:(?:blur|drop-shadow)\((?:[^()]|\([^()]*\))*\)\s*)+$/u;

const plain = (s: CSSStyleDeclaration): boolean =>
  inertFilter(s.filter) && unmixed(s);

const unmixed = (s: CSSStyleDeclaration): boolean =>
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

    if (
      color === null ||
      color.outOfGamut ||
      stop.firstElementChild !== null ||
      s.animationName !== "none"
    ) {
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
    childrenInk(target, {
      ...walk,
      depth: walk.depth + 1,
      region: null,
      spots: null,
    })
  );
};

const OUTLINE = new Set(["text", "textPath", "tspan"]);

const TOLERANCE = 0.5;

const encloses = (outer: DOMRect, inner: DOMRect): boolean =>
  inner.left >= outer.left - TOLERANCE &&
  inner.top >= outer.top - TOLERANCE &&
  inner.right <= outer.right + TOLERANCE &&
  inner.bottom <= outer.bottom + TOLERANCE;

const mappedBox = (
  m: DOMMatrix,
  left: number,
  top: number,
  right: number,
  bottom: number
): DOMRect => {
  const xs: number[] = [];
  const ys: number[] = [];

  for (const [x, y] of [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
  ] as const) {
    xs.push(m.a * x + m.c * y + m.e);
    ys.push(m.b * x + m.d * y + m.f);
  }

  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);

  return new DOMRect(x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0);
};

const shapeBox = (el: SVGGraphicsElement): DOMRect => {
  const shown = el.getBoundingClientRect();
  const m = el.getScreenCTM();

  if (m === null) {
    return shown;
  }

  const user = el.getBBox();
  const box = mappedBox(
    m,
    user.x,
    user.y,
    user.x + user.width,
    user.y + user.height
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

type Placed = { box: DOMRect; scale: number };

const TICK: { placed: Map<Element, Placed> | null } = { placed: null };

const placedOf = (el: Element, s: CSSStyleDeclaration): Placed => {
  if (TICK.placed === null) {
    TICK.placed = new Map();

    microtask(() => {
      TICK.placed = null;
    });
  }

  let placed = TICK.placed.get(el);

  if (placed === undefined) {
    const box =
      el instanceof SVGGraphicsElement
        ? shapeBox(el)
        : el.getBoundingClientRect();

    placed = { box, scale: scaleOf(el, s, box) };
    TICK.placed.set(el, placed);
  }

  return placed;
};

const MARKS = /\p{M}/u;

const EM_REACH = 2;

const beyond = (box: DOMRect, region: DOMRect, grow: number): boolean =>
  box.right + grow <= region.left ||
  box.left - grow >= region.right ||
  box.bottom + grow <= region.top ||
  box.top - grow >= region.bottom;

const growthOf = (
  el: Element,
  s: CSSStyleDeclaration,
  stroked: boolean
): number => {
  const worded = OUTLINE.has(tagOf(el));

  if (
    (worded && MARKS.test(el.textContent ?? "")) ||
    (stroked && Number(s.strokeMiterlimit) > 4)
  ) {
    return Number.NaN;
  }

  const { scale } = placedOf(el, s);
  const parts = worded
    ? [...el.querySelectorAll("*")].map((part) => getComputedStyle(part))
    : [];
  const own = stroked ? leadingNumber(s.strokeWidth) : 0;

  const width =
    Math.max(
      own,
      ...parts.map((part) =>
        part.stroke === "none" ? 0 : leadingNumber(part.strokeWidth)
      )
    ) * scale;

  const em = worded
    ? Math.max(...[s, ...parts].map((part) => leadingNumber(part.fontSize))) *
      scale *
      EM_REACH
    : 0;

  return width * 2 + em + 1;
};

const reachOf = (
  el: Element,
  s: CSSStyleDeclaration,
  stroked: boolean
): DOMRect | null => {
  const grow = growthOf(el, s, stroked);
  const { box } = placedOf(el, s);

  return Number.isNaN(grow)
    ? null
    : new DOMRect(
        box.left - grow,
        box.top - grow,
        box.width + grow * 2,
        box.height + grow * 2
      );
};

const STEP = 8;

const CLOSE_STEP = 2;

const PASS_POINTS = 20_000;

const GAP = 1;

const CHUNK = 32;

type Drawing = {
  height: number;
  shapes: Map<Element, DOMRect | null> | null;
  width: number;
};

type Budget = {
  boxes: Map<Element, Drawing>;
  era: object | null;
  left: number;
  seen: Map<number, Map<Element, Trace | null>>;
  waits: boolean;
  wake: (() => void) | null;
};

type Chunk = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  points: readonly number[];
};

type Trace = { key: string; chunks: readonly Chunk[] | null };

const TRACES = new Map<number, WeakMap<Element, Trace>>([
  [STEP, new WeakMap()],
  [CLOSE_STEP, new WeakMap()],
]);

const singular = (m: DOMMatrix): [number, number] => {
  const sum = m.a * m.a + m.b * m.b + m.c * m.c + m.d * m.d;
  const det = m.a * m.d - m.b * m.c;
  const spread = Math.sqrt(Math.max(0, sum * sum - 4 * det * det));

  return [
    Math.sqrt(Math.max(0, (sum + spread) / 2)),
    Math.sqrt(Math.max(0, (sum - spread) / 2)),
  ];
};

const GEOMETRY = ["x", "y", "width", "height", "rx", "ry", "cx", "cy", "r"];

const pathData = (el: Element): string => {
  const own = getComputedStyle(el).getPropertyValue("d").trim();
  const shown = own === "" || own === "none" ? "" : own;

  if (shown !== "") {
    return hasPrefix(shown, "path(")
      ? shown.slice(shown.indexOf('"') + 1, shown.lastIndexOf('"'))
      : shown;
  }

  return el.getAttribute("d") ?? "";
};

const shapeOf = (el: SVGGeometryElement): string => {
  const tag = tagOf(el);

  if (tag === "path") {
    return pathData(el);
  }

  if (tag === "line") {
    return ["x1", "y1", "x2", "y2"]
      .map((name) => el.getAttribute(name))
      .join(",");
  }

  if (tag === "polyline" || tag === "polygon") {
    return el.getAttribute("points") ?? "";
  }

  const s = getComputedStyle(el);

  return GEOMETRY.map(
    (name) => `${s.getPropertyValue(name)}/${el.getAttribute(name) ?? ""}`
  ).join(",");
};

const pointList = (el: SVGGeometryElement, close: boolean): string => {
  const raw = (el.getAttribute("points") ?? "").trim();

  return raw === "" ? "" : `M${raw}${close ? "Z" : ""}`;
};

const lineData = (el: SVGGeometryElement): string => {
  const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((name) =>
    Number(el.getAttribute(name) ?? "0")
  );

  return `M${x1} ${y1}L${x2} ${y2}`;
};

const radiusOf = (value: string, whole: number): number | null => {
  if (value === "auto" || value === "") {
    return null;
  }

  const size = leadingNumber(value) || 0;

  return hasSuffix(value, "%") ? (size / 100) * whole : size;
};

const rectData = (el: SVGGeometryElement): string => {
  const { height, width, x, y } = el.getBBox();
  const { rx, ry } = getComputedStyle(el);
  const wide = radiusOf(rx, width);
  const tall = radiusOf(ry, height);
  const across = Math.min(width / 2, wide ?? tall ?? 0);
  const down = Math.min(height / 2, tall ?? wide ?? 0);

  if (width === 0 || height === 0) {
    return "";
  }

  if (across === 0 || down === 0) {
    return `M${x} ${y}h${width}v${height}h${-width}Z`;
  }

  const arc = (dx: number, dy: number): string =>
    `a${across} ${down} 0 0 1 ${dx} ${dy}`;

  return [
    `M${x + across} ${y}`,
    `H${x + width - across}`,
    arc(across, down),
    `V${y + height - down}`,
    arc(-across, down),
    `H${x + across}`,
    arc(-across, -down),
    `V${y + down}`,
    `${arc(across, -down)}Z`,
  ].join("");
};

const linesOf = (
  el: SVGGeometryElement,
  step: number,
  limit: number
): number[][] | null | undefined => {
  const tag = tagOf(el);

  if (tag === "circle" || tag === "ellipse") {
    const box = el.getBBox();

    return ellipseLines(
      box.x + box.width / 2,
      box.y + box.height / 2,
      box.width / 2,
      box.height / 2,
      step,
      limit
    );
  }

  let data = "";

  if (tag === "path") {
    data = pathData(el);
  } else if (tag === "line") {
    data = lineData(el);
  } else if (tag === "rect") {
    data = rectData(el);
  } else if (tag === "polyline" || tag === "polygon") {
    data = pointList(el, tag === "polygon");
  }

  return data === "" ? null : flattenPath(data, step, limit);
};

const chunked = (lines: readonly number[][]): Chunk[] => {
  const chunks: Chunk[] = [];

  for (const line of lines) {
    for (let from = 0; from < line.length - 2; from += CHUNK * 2) {
      const points = line.slice(from, from + CHUNK * 2 + 2);
      const xs = points.filter((_, index) => index % 2 === 0);
      const ys = points.filter((_, index) => index % 2 === 1);

      chunks.push({
        bottom: Math.max(...ys),
        left: Math.min(...xs),
        points,
        right: Math.max(...xs),
        top: Math.min(...ys),
      });
    }
  }

  return chunks;
};

const agrees = (
  chunks: readonly Chunk[],
  box: DOMRect,
  slack: number
): boolean => {
  const left = Math.min(...chunks.map((chunk) => chunk.left));
  const top = Math.min(...chunks.map((chunk) => chunk.top));
  const right = Math.max(...chunks.map((chunk) => chunk.right));
  const bottom = Math.max(...chunks.map((chunk) => chunk.bottom));

  return (
    Math.abs(left - box.x) <= slack &&
    Math.abs(top - box.y) <= slack &&
    Math.abs(right - (box.x + box.width)) <= slack &&
    Math.abs(bottom - (box.y + box.height)) <= slack
  );
};

const traceOf = (
  el: SVGGeometryElement,
  pace: number,
  high: number,
  budget: Budget
): Trace | null => {
  const seen = budget.seen.get(pace) ?? new Map<Element, Trace | null>();
  const known = seen.get(el);

  if (known !== undefined) {
    return known;
  }

  const trace = freshTrace(el, pace, pace / high, budget);

  seen.set(el, trace);
  budget.seen.set(pace, seen);

  return trace;
};

const freshTrace = (
  el: SVGGeometryElement,
  pace: number,
  step: number,
  budget: Budget
): Trace | null => {
  const local = el.getCTM();

  if (local === null) {
    return null;
  }

  const key = `${tagOf(el)}|${local.a},${local.b},${local.c},${local.d},${local.e},${local.f}|${step}|${shapeOf(el)}`;
  const kept = TRACES.get(pace)?.get(el);

  if (kept?.key === key) {
    return kept;
  }

  const lines = budget.left > 0 ? linesOf(el, step, budget.left) : undefined;

  if (lines === undefined) {
    budget.left = 0;

    return null;
  }

  budget.left -= lines?.reduce((sum, line) => sum + line.length / 2, 0) ?? 0;

  const chunks = lines === null || lines.length === 0 ? null : chunked(lines);
  const trace: Trace = {
    chunks:
      chunks !== null && agrees(chunks, el.getBBox(), step / 2 + GAP)
        ? chunks
        : null,
    key,
  };

  TRACES.get(pace)?.set(el, trace);

  return trace;
};

const crosses = (
  points: readonly number[],
  box: { left: number; top: number; right: number; bottom: number }
): boolean => {
  for (let index = 0; index + 3 < points.length; index += 2) {
    const x1 = points[index] ?? 0;
    const y1 = points[index + 1] ?? 0;
    const dx = (points[index + 2] ?? 0) - x1;
    const dy = (points[index + 3] ?? 0) - y1;
    let low = 0;
    let high = 1;
    const edges = [
      [-dx, x1 - box.left],
      [dx, box.right - x1],
      [-dy, y1 - box.top],
      [dy, box.bottom - y1],
    ] as const;
    let inside = true;

    for (const [p, q] of edges) {
      if (p === 0) {
        inside &&= q >= 0;
      } else {
        const r = q / p;

        if (p < 0) {
          low = Math.max(low, r);
        } else {
          high = Math.min(high, r);
        }
      }
    }

    if (inside && low <= high) {
      return true;
    }
  }

  return false;
};

const unpaintedFill = (fill: string): boolean =>
  fill === "none" || parseColor(fill)?.rgba.a === 0;

const TIMED = "animate, animateMotion, animateTransform, set";

const timed = (el: Element): boolean =>
  el.firstElementChild !== null && el.querySelector(TIMED) !== null;

const partReach = (el: Element, s: CSSStyleDeclaration): DOMRect | null =>
  !plain(s) || timed(el)
    ? null
    : reachOf(
        el,
        s,
        s.stroke !== "none" && s.strokeWidth !== "0px" && s.strokeWidth !== "0"
      );

const staysClear = (
  chunks: readonly Chunk[],
  user: DOMRect,
  reach: number
): boolean => {
  const box = {
    bottom: user.bottom + reach,
    left: user.left - reach,
    right: user.right + reach,
    top: user.top - reach,
  };

  return chunks.every(
    (chunk) =>
      chunk.right < box.left ||
      chunk.left > box.right ||
      chunk.bottom < box.top ||
      chunk.top > box.bottom ||
      !crosses(chunk.points, box)
  );
};

const traced = (
  el: Element,
  s: CSSStyleDeclaration,
  region: DOMRect,
  budget: Budget
): boolean => {
  if (
    !(el instanceof SVGGeometryElement) ||
    OUTLINE.has(tagOf(el)) ||
    !unpaintedFill(s.fill) ||
    Number(s.strokeMiterlimit) > 4
  ) {
    return false;
  }

  const screen = el.getScreenCTM();

  if (screen === null) {
    return false;
  }

  const [high, low] = singular(screen);
  const width =
    leadingNumber(s.strokeWidth) *
    (s.vectorEffect === "non-scaling-stroke" ? 1 : high);

  if (!(high > 0) || !(low > 0) || Number.isNaN(width)) {
    return false;
  }

  const user = userBox(el, region);

  return (
    user !== null &&
    [STEP, CLOSE_STEP].some((pace) => {
      const trace = traceOf(el, pace, high, budget);

      return (
        trace !== null &&
        trace.chunks !== null &&
        staysClear(trace.chunks, user, (width * 2 + GAP + pace / 2) / low)
      );
    })
  );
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

const openings = (mask: Element, mode: string): DOMRect[] | null => {
  if (
    (mask.getAttribute("maskContentUnits") ?? "userSpaceOnUse") !==
    "userSpaceOnUse"
  ) {
    return null;
  }

  const alphaOnly =
    mode === "alpha" ||
    ((mode === "" || mode === "match-source") &&
      getComputedStyle(mask).maskType === "alpha");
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

  return mappedBox(m, region.left, region.top, region.right, region.bottom);
};

const maskedAway = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk
): boolean => {
  const id = ONE_MASK.exec(s.maskImage)?.groups?.id;
  const mask = id === undefined ? null : byIdIn(walk.root, id);
  const open =
    mask === null || tagOf(mask) !== "mask" || tagOf(el) === "svg"
      ? null
      : openings(mask, s.maskMode ?? "");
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

const spriteMisses = (
  el: Element,
  s: CSSStyleDeclaration,
  { budget, region }: Walk
): boolean => {
  const screen = el instanceof SVGGraphicsElement ? el.getScreenCTM() : null;
  const box = el.getBoundingClientRect();

  if (
    region === null ||
    screen === null ||
    box.width + box.height === 0 ||
    Number(s.strokeMiterlimit) > 4 ||
    !beyond(box, region, GAP)
  ) {
    return false;
  }

  const { wake } = budget;

  const reach = spriteReach(el, s, () => {
    wake?.();
  });

  if (reach === undefined) {
    budget.waits = true;
  }

  if (reach === null || reach === undefined) {
    return false;
  }

  const [scale] = singular(screen);

  return beyond(
    box,
    region,
    (reach.stroke * 2 + reach.em * EM_REACH) * scale + GAP
  );
};

const liesAway = (
  el: Element,
  s: CSSStyleDeclaration,
  stroked: boolean,
  region: DOMRect,
  spots: Spots | null
): boolean => {
  const reach = reachOf(el, s, stroked);

  spots?.boxes.set(
    el,
    reach &&
      new DOMRect(
        reach.left + spots.region.left - region.left,
        reach.top + spots.region.top - region.top,
        reach.width,
        reach.height
      )
  );

  return reach !== null && beyond(reach, region, 0);
};

const knownAway = (el: Element, { spots }: Walk): boolean => {
  const box = spots?.boxes.get(el) ?? null;

  return spots !== null && box !== null && beyond(box, spots.region, 0);
};

const overspent = ({ seen }: Walk): boolean => {
  seen.count += 1;

  return seen.count > LIMIT;
};

const shapeInk = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  alpha: number
): boolean => {
  const stroked = s.strokeWidth !== "0px" && s.strokeWidth !== "0";

  const region = timed(el) ? null : walk.region;

  if (region !== null && liesAway(el, s, stroked, region, walk.spots)) {
    return true;
  }

  if (overspent(walk)) {
    return false;
  }

  if (region !== null && traced(el, s, region, walk.budget)) {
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

const softMisses = (
  el: Element,
  s: CSSStyleDeclaration,
  { budget, region }: Walk
): boolean => {
  const screen = el instanceof SVGGeometryElement ? el.getScreenCTM() : null;

  if (
    region === null ||
    screen === null ||
    !SOFT_ONLY.test(s.filter) ||
    !unmixed(s) ||
    timed(el)
  ) {
    return false;
  }

  const by = filterSpill(s.filter).by * Math.max(1, singular(screen)[0]);
  const near = new DOMRect(
    region.left - by,
    region.top - by,
    region.width + by * 2,
    region.height + by * 2
  );
  const stroked = s.strokeWidth !== "0px" && s.strokeWidth !== "0";

  return liesAway(el, s, stroked, near, null) || traced(el, s, near, budget);
};

const nodeInk = (el: Element, walk: Walk): boolean => {
  if (knownAway(el, walk)) {
    return true;
  }

  if (el.namespaceURI !== SVG_NS) {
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
    return !overspent(walk) && softMisses(el, s, walk);
  }

  const alpha = walk.alpha * Number(s.opacity);

  if (GROUPS.has(tag)) {
    return maskedAway(el, s, walk) || childrenInk(el, { ...walk, alpha });
  }

  if (tag === "use") {
    return !overspent(walk) && spriteMisses(el, s, walk);
  }

  if (!SHAPES.has(tag)) {
    return false;
  }

  return shapeInk(el, s, walk, alpha);
};

const childrenInk = (el: Element, walk: Walk): boolean => {
  for (const child of el.children) {
    if (!nodeInk(child, walk)) {
      return false;
    }
  }

  return true;
};

const svgBudget = (): Budget => ({
  boxes: new Map(),
  era: null,
  left: PASS_POINTS,
  seen: new Map(),
  waits: false,
  wake: null,
});

const MAX_NODES = 4000;

const spotsOf = (
  svg: Element,
  region: DOMRect | null,
  { boxes }: Budget
): Spots | null => {
  if (region === null) {
    return null;
  }

  const { height, left, top, width } = svg.getBoundingClientRect();
  let known = boxes.get(svg);

  if (known?.width !== width || known.height !== height) {
    known = {
      height,
      shapes:
        svg.getAnimations({ subtree: true }).length > 0 ? null : new Map(),
      width,
    };

    boxes.set(svg, known);
  }

  return (
    known.shapes && {
      boxes: known.shapes,
      region: new DOMRect(
        region.left - left,
        region.top - top,
        region.width,
        region.height
      ),
    }
  );
};

const svgInk = (
  svg: Element,
  s: CSSStyleDeclaration,
  region: DOMRect | null,
  budget: Budget
): SvgInk | null => {
  if (
    svg.namespaceURI !== SVG_NS ||
    tagOf(svg) !== "svg" ||
    s.backgroundImage !== "none" ||
    parseColor(s.backgroundColor)?.rgba.a !== 0 ||
    visibleShadow(s.boxShadow) ||
    !["top", "right", "bottom", "left"].every(
      (side) => s.getPropertyValue(`border-${side}-width`) === "0px"
    ) ||
    !plain(s)
  ) {
    return null;
  }

  const root = rootOf(svg);

  if (root === null || svg.querySelectorAll("*").length > MAX_NODES) {
    return null;
  }

  const ink: SvgInk = { keep: 1, tones: [] };

  return childrenInk(svg, {
    alpha: Number(s.opacity),
    budget,
    depth: 0,
    ink,
    region,
    root,
    seen: { count: 0 },
    spots: spotsOf(svg, region, budget),
  })
    ? ink
    : null;
};

export type { Budget, SvgInk };
export { partReach, svgBudget, svgInk };
