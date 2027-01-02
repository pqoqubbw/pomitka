import { DOC } from "./doc";
import { isTextNode, nodeAfter } from "./el";
import { lazy } from "./lazy";
import { leadingNumber } from "./number";
import { freshPaint } from "./scratch";
import type { Paint } from "./scratch";

type Run = { text: string; left: number; base: number };

type Type = {
  face: { family: string; size: number; slant: string };
  gap: number;
  kerning: string;
  runs: readonly Run[];
  loose: number;
};

type Room = Readonly<{ width: number; height: number }>;

type Pen = { ascent: number; height: number; loose: number };

type Spaced = {
  fontKerning?: string;
  letterSpacing?: string;
  textRendering?: string;
};

const MAX_RUNS = 400;

const FIT = 1;

const EXACT = 0.06;

const RUN_FIT = 0.5;

const SENTINEL = "7px monospace";

const OPAQUE = "#000";

const ALPHA = 3;

const STEP = 4;

const FAINT = 12;

const HALF = 128;

const EDGE = 1;

const SOLID = 2;

const NON_SPACE = /\S/u;

const RUNS = lazy(
  () =>
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]|[^\s\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu
);

const SHAPED = lazy(
  () =>
    /[\p{Extended_Pictographic}\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069]|[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Common}]/u
);

const AS_DRAWN: readonly (readonly [string, readonly string[]])[] = [
  ["direction", ["ltr"]],
  ["font-size-adjust", ["none"]],
  ["font-optical-sizing", ["auto"]],
  ["font-palette", ["normal"]],
  ["font-stretch", ["100%", "normal"]],
  ["font-variant-alternates", ["normal"]],
  ["font-variant-caps", ["normal"]],
  ["font-variant-east-asian", ["normal"]],
  ["font-variant-ligatures", ["normal"]],
  ["font-variant-numeric", ["normal", "tabular-nums"]],
  ["font-variant-position", ["normal"]],
  ["font-variation-settings", ["normal"]],
  ["hyphens", ["manual", "none"]],
  ["text-emphasis-style", ["none"]],
  ["text-overflow", ["clip", "ellipsis"]],
  ["text-shadow", ["none"]],
  ["text-transform", ["none", "uppercase", "lowercase"]],
  ["writing-mode", ["horizontal-tb"]],
  ["-webkit-text-security", ["none"]],
  ["-webkit-text-stroke-width", ["0px"]],
];

const ON_ANYWAY: ReadonlySet<string> = new Set([
  "calt",
  "ccmp",
  "clig",
  "kern",
  "liga",
  "locl",
  "mark",
  "mkmk",
  "rlig",
]);

const TABULAR = "tnum";

const FEATURE = /^["'](?<tag>.{4})["'](?:\s+(?:1|on))?$/u;

const DIGITS = "0 1 2 3 4 5 6 7 8 9".split(" ");

const NUMBERS = lazy(() => /\p{N}/u);

const SHEET: { paint: Paint | null } = { paint: null };

const paintOf = (): Paint | null => (SHEET.paint ??= freshPaint());

const slantedAlike = (style: CSSStyleDeclaration): boolean =>
  style.fontStyle === "normal" ||
  ["", "auto"].includes(style.getPropertyValue("font-synthesis-style"));

const drawnPlainly = (style: CSSStyleDeclaration): boolean =>
  slantedAlike(style) &&
  keepsGlyphs(style) &&
  AS_DRAWN.every(([name, values]) => {
    const value = style.getPropertyValue(name);

    return value === "" || values.includes(value);
  });

const featuresOf = (style: CSSStyleDeclaration): string[] => {
  const features = style.fontFeatureSettings;

  return features === "" || features === "normal"
    ? []
    : features
        .split(",")
        .map((part) => FEATURE.exec(part.trim())?.groups?.tag ?? "");
};

const keepsGlyphs = (style: CSSStyleDeclaration): boolean => {
  const spaced = (leadingNumber(style.letterSpacing) || 0) !== 0;

  return featuresOf(style).every(
    (tag) =>
      tag === TABULAR || tag === "kern" || (!spaced && ON_ANYWAY.has(tag))
  );
};

const evenDigits = (paint: Paint): boolean =>
  new Set(DIGITS.map((digit) => paint.measureText(digit).width)).size === 1;

const numbersFit = (
  paint: Paint,
  style: CSSStyleDeclaration,
  pieces: readonly Piece[]
): boolean =>
  (style.fontVariantNumeric !== "tabular-nums" &&
    !featuresOf(style).includes(TABULAR)) ||
  !pieces.some(({ text }) => NUMBERS().test(text)) ||
  evenDigits(paint);

const uncut = (
  el: Element,
  style: CSSStyleDeclaration,
  pieces: readonly Piece[]
): boolean => {
  if (style.textOverflow !== "ellipsis" || style.overflowX === "visible") {
    return true;
  }

  const box = el.getBoundingClientRect();
  const end =
    box.right -
    (leadingNumber(style.borderRightWidth) || 0) -
    (leadingNumber(style.paddingRight) || 0);

  return (
    el.scrollWidth <= el.clientWidth &&
    pieces.every(
      ({ rect, right }) =>
        right <= end + EXACT && rect.bottom <= box.bottom + FIT
    )
  );
};

const faceOf = (style: CSSStyleDeclaration): Type["face"] => ({
  family: style.fontFamily,
  size: leadingNumber(style.fontSize) || 0,
  slant: `${style.fontStyle} ${style.fontWeight}`,
});

const fontAt = ({ family, size, slant }: Type["face"], scale: number): string =>
  `${slant} ${size * scale}px ${family}`;

const dressed = (
  paint: Paint,
  { face, gap, kerning }: Pick<Type, "face" | "gap" | "kerning">
): boolean => {
  const pen: Spaced = paint;

  paint.font = SENTINEL;

  const unset = paint.font;

  paint.font = fontAt(face, 1);
  paint.textBaseline = "alphabetic";
  paint.textAlign = "left";
  paint.direction = "ltr";

  if (
    paint.font === unset ||
    (gap !== 0 && pen.letterSpacing === undefined) ||
    (kerning !== "auto" && pen.fontKerning === undefined)
  ) {
    return false;
  }

  if (pen.letterSpacing !== undefined) {
    pen.letterSpacing = `${gap}px`;
  }

  if (pen.fontKerning !== undefined) {
    pen.fontKerning = kerning;
  }

  return true;
};

const penFor = (
  paint: Paint,
  face: Type["face"],
  height: number
): Pen | null => {
  let near: Pen | null = null;

  for (const scale of new Set([1, window.devicePixelRatio])) {
    paint.font = fontAt(face, scale);

    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
      paint.measureText("x");
    const off = Math.abs((up + down) / scale - height);
    const [whole, rest] = [Math.round(up), Math.round(down)];

    if (Math.abs((whole + rest) / scale - height) <= EXACT) {
      return { ascent: whole / scale, height, loose: 0 };
    }

    if (off <= EXACT) {
      return { ascent: up / scale, height, loose: 0 };
    }

    if (off <= FIT) {
      near ??= { ascent: up / scale, height, loose: FIT };
    }
  }

  return near;
};

const cased = (text: string, style: CSSStyleDeclaration): string => {
  if (style.textTransform === "uppercase") {
    return text.toUpperCase();
  }

  return style.textTransform === "lowercase" ? text.toLowerCase() : text;
};

const rectsIn = (range: Range): DOMRect[] =>
  [...range.getClientRects()].filter(
    ({ height, width }) => width > 0 && height > 0
  );

type Piece = { text: string; rect: DOMRect; right: number };

const brokenUp = (
  range: Range,
  node: Text,
  from: number,
  text: string
): Piece[] | null => {
  const pieces: Piece[] = [];
  let at = from;

  for (const char of text) {
    range.setStart(node, at);
    at += char.length;
    range.setEnd(node, at);

    const [rect, ...rest] = rectsIn(range);
    const last = pieces.at(-1);

    if (rect === undefined || rest.length > 0) {
      return null;
    }

    if (last?.rect.top === rect.top) {
      last.right = rect.right;
      last.text += char;
    } else {
      pieces.push({ rect, right: rect.right, text: char });
    }
  }

  return pieces;
};

const piecesIn = (node: Text): Piece[] | null => {
  const range = DOC.createRange(node.ownerDocument);
  const pieces: Piece[] = [];

  for (const match of (node.nodeValue ?? "").matchAll(RUNS())) {
    const [text] = match;

    range.setStart(node, match.index);
    range.setEnd(node, match.index + text.length);

    const [rect, ...rest] = rectsIn(range);

    if (rect === undefined || pieces.length >= MAX_RUNS) {
      return null;
    }

    const broken =
      rest.length === 0
        ? [{ rect, right: rect.right, text }]
        : brokenUp(range, node, match.index, text);

    if (broken === null) {
      return null;
    }

    pieces.push(...broken);
  }

  return pieces;
};

const advances = (paint: Paint, text: string): readonly number[] => {
  const pen: Spaced = paint;
  const plain = paint.measureText(text).width;

  if (pen.textRendering === undefined) {
    return [plain];
  }

  pen.textRendering = "optimizeLegibility";

  const spaced =
    paint.measureText(`${text} `).width - paint.measureText(" ").width;

  pen.textRendering = "auto";

  return [plain, spaced];
};

const typeOf = (el: Element): Type | null => {
  const style = getComputedStyle(el);
  const paint = drawnPlainly(style) ? paintOf() : null;
  const pieces: Piece[] = [];

  if (paint === null) {
    return null;
  }

  for (let node = el.firstChild; node; node = nodeAfter(node)) {
    if (isTextNode(node) && NON_SPACE.test(node.nodeValue ?? "")) {
      const found = SHAPED().test((node.nodeValue ?? "").replace(/\s+/gu, ""))
        ? null
        : piecesIn(node);

      if (found === null) {
        return null;
      }

      pieces.push(...found);
    }
  }

  const height = pieces[0]?.rect.height;
  const type = {
    face: faceOf(style),
    gap: leadingNumber(style.letterSpacing) || 0,
    kerning: style.fontKerning,
  };

  if (
    height === undefined ||
    pieces.length > MAX_RUNS ||
    !uncut(el, style, pieces) ||
    !dressed(paint, type) ||
    !numbersFit(paint, style, pieces)
  ) {
    return null;
  }

  const fits = pieces.every(
    ({ rect, right, text }) =>
      Math.abs(rect.height - height) <= EXACT &&
      advances(paint, cased(text, style)).some(
        (width) => Math.abs(right - rect.left - width) <= RUN_FIT
      )
  );
  const pen = fits ? penFor(paint, type.face, height) : null;

  return pen === null
    ? null
    : {
        ...type,
        loose: pen.loose,
        runs: pieces.map(({ rect, text }) => ({
          base: rect.top + pen.ascent,
          left: rect.left,
          text: cased(text, style),
        })),
      };
};

const inkCells = (
  type: Type,
  { height, width }: Room,
  scale: number
): Uint8Array | null => {
  const paint = paintOf();

  if (paint === null) {
    return null;
  }

  paint.canvas.width = width;
  paint.canvas.height = height;

  if (!dressed(paint, type)) {
    return null;
  }

  paint.fillStyle = OPAQUE;
  paint.setTransform(scale, 0, 0, scale, 0, 0);

  for (const { base, left, text } of type.runs) {
    paint.fillText(text, left, base);
  }

  const { data } = paint.getImageData(0, 0, width, height);
  const cells = new Uint8Array(width * height);
  const reach = type.loose * scale;
  let inked = false;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const ink = data[(y * width + x) * STEP + ALPHA] ?? 0;

      if (ink > FAINT) {
        const depth = ink >= HALF ? SOLID : EDGE;
        const last = Math.min(y + reach, height - 1);

        inked = true;

        for (let row = Math.max(y - reach, 0); row <= last; row += 1) {
          cells[row * width + x] = Math.max(cells[row * width + x] ?? 0, depth);
        }
      }
    }
  }

  return inked ? cells : null;
};

export { SOLID, inkCells, typeOf };
export type { Type };
