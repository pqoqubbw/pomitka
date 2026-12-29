import { DOC } from "./doc";
import { tagOf } from "./dom";
import { flatParentOf } from "./el";
import { sliceIn } from "./epoch";
import { CONTAINED } from "./holds";
import { SCROLLING } from "./keywords";
import { positionOf, wordsOf } from "./layers";
import { leadingNumber } from "./number";

type Landing = { box: DOMRect; root: HTMLElement; unsure: boolean };

type Pan = readonly [number, number];

type Sheet = { box: DOMRect; rim: number };

type Climb = {
  stands: (el: Element) => boolean;
  still: boolean;
  strict: boolean;
};

const MATRIX_3D = /^matrix3d\((?<values>[^()]+)\)$/u;

const AXES: Readonly<Record<string, readonly [number, number, number]>> = {
  x: [1, 0, 0],
  y: [0, 1, 0],
  z: [0, 0, 1],
};

const NEAREST = 0.1;

const ROUNDED = 1;

const MAX_CLIMB = 32;

const px = (value: string): number => leadingNumber(value) || 0;

const tokensOf = (style: CSSStyleDeclaration, name: string): string[] => {
  const value = style.getPropertyValue(name);

  return value === "" || value === "none" ? [] : wordsOf(value);
};

const lengthIn = (token: string, size: number): number => {
  if (token.startsWith("calc(")) {
    return positionOf(token, size) ?? 0;
  }

  return token.endsWith("%")
    ? (leadingNumber(token) * size) / 100
    : leadingNumber(token);
};

const axisOf = (words: readonly string[]): readonly number[] =>
  words.length === 1 ? (AXES[words[0] ?? ""] ?? []) : words.map(Number);

const shapeOf = (
  style: CSSStyleDeclaration,
  width: number,
  height: number
): DOMMatrix => {
  const [x = "0px", y = "0px", z = "0px"] = tokensOf(style, "translate");
  const turn = tokensOf(style, "rotate");
  const angle = turn.at(-1);
  const [ax = 0, ay = 0, az = 1] = axisOf(turn.slice(0, -1));
  const [sx = 1, sy = sx, sz = 1] = tokensOf(style, "scale").map(Number);
  const [ox = "0px", oy = "0px", oz = "0px"] = style.transformOrigin.split(" ");
  const origin = [px(ox), px(oy), px(oz)] as const;

  return new DOMMatrix()
    .translate(...origin)
    .translate(lengthIn(x, width), lengthIn(y, height), lengthIn(z, 0))
    .rotateAxisAngle(ax, ay, az, angle === undefined ? 0 : leadingNumber(angle))
    .multiply(new DOMMatrix().scale(sx, sy, sz))
    .multiply(new DOMMatrixReadOnly(style.transform))
    .translate(-origin[0], -origin[1], -origin[2]);
};

const hasDepth = (style: CSSStyleDeclaration): boolean =>
  MATRIX_3D.test(style.transform) ||
  (leadingNumber(tokensOf(style, "translate")[2] ?? "") || 0) !== 0 ||
  tokensOf(style, "rotate").length > 1;

const GROUPED = {
  "backdrop-filter": "none",
  "clip-path": "none",
  filter: "none",
  isolation: "auto",
  "mask-image": "none",
  "mix-blend-mode": "normal",
  opacity: "1",
  "overflow-x": "visible",
  "overflow-y": "visible",
} as const;

const DISPUTED =
  /\b(?:opacity|filter|clip-path|mask|mix-blend-mode|isolation)\b/u;

const disputed = (style: CSSStyleDeclaration): boolean =>
  style.transformStyle === "preserve-3d" &&
  (DISPUTED.test(style.willChange) || CONTAINED.test(style.contain));

const keepsDepth = (style: CSSStyleDeclaration, strict = false): boolean =>
  style.transformStyle === "preserve-3d" &&
  !(strict && disputed(style)) &&
  Object.entries(GROUPED).every(([name, initial]) =>
    ["", initial].includes(style.getPropertyValue(name))
  );

const boxParentOf = (el: Element): Element | null => {
  let parent = flatParentOf(el);

  while (parent !== null && getComputedStyle(parent).display === "contents") {
    parent = flatParentOf(parent);
  }

  return parent;
};

const inDepth = (el: Element, climb = 0): boolean => {
  const style = getComputedStyle(el);

  if (style.perspective !== "none") {
    return true;
  }

  if (!keepsDepth(style)) {
    return false;
  }

  const parent = boxParentOf(el);

  return (
    hasDepth(style) ||
    (parent !== null && climb < MAX_CLIMB && inDepth(parent, climb + 1))
  );
};

const lensOf = (style: CSSStyleDeclaration): DOMMatrix => {
  if (style.perspective === "none") {
    return new DOMMatrix();
  }

  const [x = "0px", y = "0px"] = style.perspectiveOrigin.split(" ");
  const eye = new DOMMatrix();

  eye.m34 = -1 / Math.max(px(style.perspective), 1);

  return new DOMMatrix()
    .translate(px(x), px(y))
    .multiply(eye)
    .translate(-px(x), -px(y));
};

const rolled = (node: Element): { x: number; y: number } =>
  node === DOC.scrollingElement(document)
    ? { x: 0, y: 0 }
    : { x: node.scrollLeft, y: node.scrollTop };

const offPage = (parent: Element): boolean =>
  tagOf(parent) === "body" && getComputedStyle(parent).position === "static";

const placeIn = (
  el: HTMLElement,
  parent: Element
): readonly [number, number] | null => {
  const holder = el.offsetParent;

  if (getComputedStyle(el).position === "fixed") {
    return null;
  }

  if (holder === parent && offPage(parent)) {
    const { left, top } = parent.getBoundingClientRect();

    return [el.offsetLeft - left - scrollX, el.offsetTop - top - scrollY];
  }

  if (holder === parent) {
    const { x, y } = rolled(parent);

    return [
      el.offsetLeft + parent.clientLeft - x,
      el.offsetTop + parent.clientTop - y,
    ];
  }

  if (!(parent instanceof HTMLElement) || parent.offsetParent !== holder) {
    return null;
  }

  const { x, y } = rolled(parent);

  return [
    el.offsetLeft - parent.offsetLeft - x,
    el.offsetTop - parent.offsetTop - y,
  ];
};

const flattenedTo = (
  matrix: DOMMatrix,
  { box, rim }: Sheet,
  slack: number
): DOMRect | null => {
  const corners = [box.left - rim, box.right + rim].flatMap((x) =>
    [box.top - rim, box.bottom + rim].map((y) =>
      matrix.transformPoint(new DOMPoint(x, y))
    )
  );

  if (!corners.every(({ w, x, y }) => w > NEAREST && Number.isFinite(x + y))) {
    return null;
  }

  const xs = corners.map(({ w, x }) => x / w);
  const ys = corners.map(({ w, y }) => y / w);
  const left = Math.min(...xs) - slack;
  const top = Math.min(...ys) - slack;

  return new DOMRect(
    left,
    top,
    Math.max(...xs) + slack - left,
    Math.max(...ys) + slack - top
  );
};

const HELD: readonly Pan[] = [[0, 0]];

const panOf = (el: Element, style: CSSStyleDeclaration): readonly Pan[] => {
  if (el === DOC.scrollingElement(document)) {
    return HELD;
  }

  const wide = SCROLLING.has(style.overflowX)
    ? el.scrollWidth - el.clientWidth
    : 0;
  const tall = SCROLLING.has(style.overflowY)
    ? el.scrollHeight - el.clientHeight
    : 0;
  const { x, y } = rolled(el);

  return wide > 0 || tall > 0
    ? [
        [-x, -y],
        [(style.direction === "rtl" ? -wide : wide) - x, tall - y],
      ]
    : HELD;
};

const climbFrom = (el: Element, above: Element | null): DOMMatrix | null => {
  const place =
    above !== null && el instanceof HTMLElement ? placeIn(el, above) : null;

  return above === null ||
    place === null ||
    !(el instanceof HTMLElement) ||
    above.currentCSSZoom !== el.currentCSSZoom
    ? null
    : new DOMMatrix()
        .translate(...place)
        .multiply(
          shapeOf(getComputedStyle(el), el.offsetWidth, el.offsetHeight)
        );
};

const pressed = (matrix: DOMMatrix): DOMMatrix =>
  new DOMMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]).multiply(
    matrix
  );

const fallen = (
  el: HTMLElement,
  matrix: DOMMatrix,
  sheet: Sheet,
  slack: number,
  still: boolean
): DOMRect | null => {
  const style = getComputedStyle(el);
  const lens = lensOf(style);
  const boxes = (still ? HELD : panOf(el, style)).map(([x, y]) => {
    const box = flattenedTo(
      lens.translate(-x, -y).multiply(matrix),
      sheet,
      slack
    );

    return box === null
      ? null
      : new DOMRect(box.x + x, box.y + y, box.width, box.height);
  });
  const known = boxes.filter((box) => box !== null);
  const left = Math.min(...known.map((box) => box.left));
  const top = Math.min(...known.map((box) => box.top));

  return known.length < boxes.length
    ? null
    : new DOMRect(
        left,
        top,
        Math.max(...known.map((box) => box.right)) - left,
        Math.max(...known.map((box) => box.bottom)) - top
      );
};

const landOf = (
  host: Element,
  sheet: Sheet,
  shape: DOMMatrix,
  { stands, still, strict }: Climb
): Landing | null => {
  const { x, y } = rolled(host);
  let el = host;
  let shown = sheet;
  let matrix = new DOMMatrix()
    .translate(
      host.clientLeft - x + sheet.box.left,
      host.clientTop - y + sheet.box.top
    )
    .multiply(shape)
    .translate(-sheet.box.left, -sheet.box.top);
  let landing: Landing | null = null;
  let unsure = false;

  for (let climbs = 0; climbs < MAX_CLIMB; climbs += 1) {
    const style = getComputedStyle(el);

    unsure ||= disputed(style);

    if (keepsDepth(style, strict)) {
      matrix = lensOf(style).multiply(matrix);
    } else {
      const box =
        el instanceof HTMLElement
          ? fallen(el, matrix, shown, climbs > 0 && !still ? ROUNDED : 0, still)
          : null;

      if (box === null || !(el instanceof HTMLElement)) {
        return landing;
      }

      landing = {
        box: new DOMRect(
          box.x - el.clientLeft,
          box.y - el.clientTop,
          box.width,
          box.height
        ),
        root: el,
        unsure,
      };

      if (stands(el)) {
        return landing;
      }

      if (!still && panOf(el, style).length > 1) {
        shown = { box, rim: 0 };
        matrix = new DOMMatrix();
      } else {
        matrix = pressed(lensOf(style).multiply(matrix));
      }
    }

    const above = boxParentOf(el);
    const step = climbFrom(el, above);

    if (above === null || step === null) {
      return landing;
    }

    matrix = step.multiply(matrix);
    el = above;
  }

  return landing;
};

const EXACT = 1e-6;

const facesBack = (m: DOMMatrix): boolean => {
  const x = m.m12 * m.m23 - m.m13 * m.m22;
  const y = m.m13 * m.m21 - m.m11 * m.m23;
  const z = m.m11 * m.m22 - m.m12 * m.m21;
  const turn = x * m.m31 + y * m.m32 + z * m.m33;

  return Math.sign(turn) * z < (EXACT - 1) * Math.hypot(x, y, z);
};

const shaped = (style: CSSStyleDeclaration): boolean =>
  ["transform", "translate", "rotate", "scale"].some(
    (name) => !["", "none"].includes(style.getPropertyValue(name))
  );

type Pose = DOMMatrix | "lost" | null;

const poseOf = (el: Element): Pose =>
  sliceIn("depth:pose", el, () => {
    const style = getComputedStyle(el);
    const own = shaped(style) ? shapeOf(style, 0, 0) : null;
    const above = boxParentOf(el);
    const held = above === null ? null : getComputedStyle(above);

    if (above === null || held === null) {
      return own;
    }

    if (disputed(held)) {
      return "lost";
    }

    const pose = keepsDepth(held) ? poseOf(above) : null;

    return pose === null || pose === "lost" || own === null
      ? (pose ?? own)
      : pose.multiply(own);
  });

const turning = (el: Element): boolean => {
  for (let at: Element | null = el; at !== null; at = boxParentOf(at)) {
    if (at !== el && !keepsDepth(getComputedStyle(at))) {
      return false;
    }

    if (at.getAnimations().some(({ playState }) => playState === "running")) {
      return true;
    }
  }

  return false;
};

const MAX_PARTS = 100;

const isPlain = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    !shaped(style) &&
    style.transformStyle !== "preserve-3d" &&
    ["", "auto"].includes(style.willChange)
  );
};

const inOnePlane = (el: Element, style: CSSStyleDeclaration): boolean => {
  if (!keepsDepth(style)) {
    return true;
  }

  const parts = el.querySelectorAll("*");

  return parts.length <= MAX_PARTS && [...parts].every(isPlain);
};

const hidesBack = (el: Element, style: CSSStyleDeclaration): boolean => {
  if (style.backfaceVisibility !== "hidden" || style.display === "inline") {
    return false;
  }

  const pose = poseOf(el);

  return (
    pose !== null &&
    pose !== "lost" &&
    facesBack(pose) &&
    !turning(el) &&
    inOnePlane(el, style)
  );
};

export {
  hidesBack,
  landOf,
  flattenedTo,
  hasDepth,
  inDepth,
  rolled,
  shapeOf,
  tokensOf,
};
export type { Landing };
