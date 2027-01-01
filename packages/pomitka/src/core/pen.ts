import { hasPrefix, hasSuffix } from "./native";
import { leadingNumber } from "./number";
import { DATA_URL, soleUrl } from "./pixels";
import { tagsIn } from "./svg-growth";
import type { Tag } from "./svg-growth";

type Strokes = {
  even: boolean;
  sides: readonly [number, number];
  view: readonly [number, number];
  width: number;
};

const STRAIGHT =
  /^(?:\s*M\s*-?(?:\d+\.?\d*|\.\d+)(?:[\s,]+|(?=-))-?(?:\d+\.?\d*|\.\d+)(?:\s*[Ll]\s*|[\s,]+|(?=-))-?(?:\d+\.?\d*|\.\d+)(?:[\s,]+|(?=-))-?(?:\d+\.?\d*|\.\d+)\s*[Zz]?)+\s*$/u;

const MOVE = /M/gu;

const UNEVEN = /none|slice/u;

const LENGTH = /^[\d.]+(?:px)?$/u;

const SHEETS = /<(?:style|!DOCTYPE|!ENTITY|!\[CDATA)|<\?xml-stylesheet/iu;

const LINE_ATTRS: ReadonlySet<string> = new Set([
  "d",
  "fill",
  "id",
  "opacity",
  "stroke",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-opacity",
  "stroke-width",
  "x1",
  "x2",
  "y1",
  "y2",
]);

const ROOT_ATTRS: ReadonlySet<string> = new Set([
  "fill",
  "height",
  "id",
  "preserveAspectRatio",
  "stroke",
  "stroke-linecap",
  "stroke-width",
  "version",
  "viewBox",
  "width",
  "xmlns",
  "xmlns:xlink",
]);

const MAX_LINES = 2;

const SAME_SHAPE = 0.01;

const DRAWN = new Map<string, Strokes | null>();

const sourceIn = (url: string): string => {
  const data = DATA_URL.exec(url)?.groups;
  const body = data?.body ?? "";

  try {
    return hasSuffix(data?.head ?? "", ";base64")
      ? atob(body)
      : decodeURIComponent(body);
  } catch {
    return "";
  }
};

const holdsOnly = (tag: Tag, names: ReadonlySet<string>): boolean =>
  [...tag.attrs.keys()].every((name) => names.has(name));

const linesIn = ({ attrs, name }: Tag): number => {
  const path = attrs.get("d") ?? "";

  if (name === "line") {
    return 1;
  }

  return name === "path" && STRAIGHT.test(path)
    ? [...path.matchAll(MOVE)].length
    : Number.POSITIVE_INFINITY;
};

const lengthIn = (value: string): number =>
  LENGTH.test(value.trim()) ? leadingNumber(value) : Number.NaN;

const strokesIn = (source: string): Strokes | null => {
  const [root, ...lines] = (SHEETS.test(source) ? null : tagsIn(source)) ?? [];

  if (
    root?.name !== "svg" ||
    !holdsOnly(root, ROOT_ATTRS) ||
    !lines.every((line) => holdsOnly(line, LINE_ATTRS))
  ) {
    return null;
  }

  const box = (root.attrs.get("viewBox") ?? "").trim().split(/[\s,]+/u);
  const wide = Number(box[2]);
  const tall = Number(box[3]);
  const base = root.attrs.get("stroke-width") ?? "1";
  const width = Math.max(
    0,
    ...lines.map(({ attrs }) => lengthIn(attrs.get("stroke-width") ?? base))
  );
  let count = 0;

  for (const line of lines) {
    count += linesIn(line);
  }

  return count > 0 && count <= MAX_LINES && wide > 0 && tall > 0 && width > 0
    ? {
        even: !UNEVEN.test(root.attrs.get("preserveAspectRatio") ?? ""),
        sides: [
          lengthIn(root.attrs.get("width") ?? "0"),
          lengthIn(root.attrs.get("height") ?? "0"),
        ],
        view: [wide, tall],
        width: width * count,
      }
    : null;
};

const strokesOf = (layer: string): Strokes | null => {
  const url = soleUrl(layer) ?? "";

  if (!hasPrefix(url, "data:image/svg+xml")) {
    return null;
  }

  const known = DRAWN.get(url);

  if (known !== undefined) {
    return known;
  }

  const strokes = strokesIn(sourceIn(url));

  DRAWN.set(url, strokes);

  return strokes;
};

const thickestIn = (
  layer: string,
  { height, width }: DOMRect,
  { inside, once }: { inside: boolean; once: boolean }
): number => {
  const strokes = strokesOf(layer);

  if (strokes === null) {
    return Number.NaN;
  }

  const {
    even,
    sides,
    view: [wide, tall],
  } = strokes;
  const unsized = sides.every((side) => side === 0);
  const across = Math.max(width, sides[0]) / wide;
  const down = Math.max(height, sides[1]) / tall;
  const fits = unsized && Math.abs(across - down) <= down * SAME_SHAPE;

  if (!once && !fits) {
    return Number.NaN;
  }

  return (
    strokes.width *
    (unsized && even && inside
      ? Math.min(across, down)
      : Math.max(across, down))
  );
};

export { thickestIn };
