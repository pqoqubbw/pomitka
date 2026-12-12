import { DOC } from "./doc";
import { stillAt, stillLoading } from "./pixels";

type Box = { left: number; top: number; width: number; height: number };

type Picture = Box & { box: Box; low: string; high: string; token: string };

type Bounds = { low: Uint8ClampedArray; high: Uint8ClampedArray };

type Grid = {
  data: Uint8ClampedArray;
  cols: number;
  rows: number;
  xs: Uint8Array;
  ys: Uint8Array;
};

const MAX_SCRATCH = 1_048_576;

const MAX_FINE = 4;

const MAX_KEPT = 8;

const BYTE = 255;

const SLIP = 0.01;

const WITHIN = 2;

const ACROSS = 1;

const PNG = "data:image/png;base64,";

const PLACE = /^(?<x>-?[\d.]+)(?<xu>%|px) (?<y>-?[\d.]+)(?<yu>%|px)$/u;

const KEPT = new WeakMap<Element, Map<string, Picture | null>>();

const MARK: { url: string | null | undefined } = { url: undefined };

const scratch = (
  width: number,
  height: number
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null => {
  if (typeof OffscreenCanvas === "function") {
    return new OffscreenCanvas(width, height).getContext("2d", {
      willReadFrequently: true,
    });
  }

  const canvas = DOC.createTag(document, "canvas");

  canvas.width = width;
  canvas.height = height;

  return canvas.getContext("2d", { willReadFrequently: true });
};

const encoded = (
  data: Uint8ClampedArray<ArrayBuffer>,
  width: number,
  height: number
): string | null => {
  try {
    const canvas = DOC.createTag(document, "canvas");

    canvas.width = width;
    canvas.height = height;

    const paint = canvas.getContext("2d");

    if (paint === null) {
      return null;
    }

    paint.putImageData(new ImageData(data, width, height), 0, 0);

    const url = canvas.toDataURL("image/png");

    return url.startsWith(PNG) ? url : null;
  } catch {
    return null;
  }
};

const pictureMark = (): string | null => {
  if (MARK.url === undefined) {
    MARK.url = encoded(
      new Uint8ClampedArray([0, 0, 0, BYTE, BYTE, BYTE, BYTE, BYTE]),
      2,
      1
    );
  }

  return MARK.url;
};

const shift = (value = "", unit = "", spare = 0): number =>
  unit === "%" ? (spare * Number(value)) / 100 : Number(value);

const objectOf = (
  style: CSSStyleDeclaration,
  box: Box,
  wide: number,
  tall: number
): Box | null => {
  const place = PLACE.exec(style.objectPosition)?.groups;
  const view = style.getPropertyValue("object-view-box");
  const contain = Math.min(box.width / wide, box.height / tall);
  const scales: Readonly<Record<string, number>> = {
    contain,
    cover: Math.max(box.width / wide, box.height / tall),
    none: 1,
    "scale-down": Math.min(1, contain),
  };
  const scale = scales[style.objectFit];

  if (
    place === undefined ||
    !(view === "" || view === "none") ||
    (scale === undefined && style.objectFit !== "fill")
  ) {
    return null;
  }

  const width = scale === undefined ? box.width : wide * scale;
  const height = scale === undefined ? box.height : tall * scale;
  const left = box.left + shift(place.x, place.xu, box.width - width);
  const top = box.top + shift(place.y, place.yu, box.height - height);

  return left <= box.left + SLIP &&
    top <= box.top + SLIP &&
    left + width >= box.left + box.width - SLIP &&
    top + height >= box.top + box.height - SLIP
    ? { height, left, top, width }
    : null;
};

const regionOf = (box: Box, reach: Box): Box | null => {
  const left = Math.max(Math.floor(box.left + SLIP), reach.left);
  const top = Math.max(Math.floor(box.top + SLIP), reach.top);
  const right = Math.min(
    Math.ceil(box.left + box.width - SLIP),
    reach.left + reach.width
  );
  const bottom = Math.min(
    Math.ceil(box.top + box.height - SLIP),
    reach.top + reach.height
  );

  return right > left && bottom > top
    ? { height: bottom - top, left, top, width: right - left }
    : null;
};

const placed = (
  count: number,
  fine: number,
  from: number,
  to: number
): Uint8Array => {
  const kinds = new Uint8Array(count);

  for (let at = 0; at < count; at += 1) {
    const start = at / fine;
    const end = (at + 1) / fine;

    if (start >= from - SLIP && end <= to + SLIP) {
      kinds[at] = WITHIN;
    } else if (end > from + SLIP && start < to - SLIP) {
      kinds[at] = ACROSS;
    }
  }

  return kinds;
};

const across = (
  { cols, data, rows, xs, ys }: Grid,
  width: number,
  fine: number
): (Bounds & { solid: Uint8Array }) | null => {
  const low = new Uint8ClampedArray(rows * width * 3).fill(BYTE);
  const high = new Uint8ClampedArray(rows * width * 3);
  const solid = new Uint8Array(rows * width).fill(1);

  for (let row = 0; row < rows; row += 1) {
    for (let x = 0; x < width; x += 1) {
      const to = (row * width + x) * 3;

      for (let col = x * fine; col < (x + 3) * fine; col += 1) {
        const from = (row * cols + col) * 4;
        const kind = Math.min(xs[col] ?? 0, ys[row] ?? 0);

        if (kind > 0 && data[from + 3] === BYTE) {
          for (let channel = 0; channel < 3; channel += 1) {
            const value = data[from + channel] ?? 0;

            low[to + channel] = Math.min(low[to + channel] ?? 0, value);
            high[to + channel] = Math.max(high[to + channel] ?? 0, value);
          }
        } else if (
          kind === WITHIN &&
          col >= (x + 1) * fine &&
          col < (x + 2) * fine
        ) {
          solid[row * width + x] = 0;
        }
      }
    }
  }

  return { high, low, solid };
};

const boundsOf = (grid: Grid, region: Box, fine: number): Bounds | null => {
  const { height, width } = region;
  const lines = across(grid, width, fine);
  const low = new Uint8ClampedArray(width * height * 4).fill(BYTE);
  const high = new Uint8ClampedArray(width * height * 4);

  if (lines === null) {
    return null;
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const to = (y * width + x) * 4;

      for (let row = y * fine; row < (y + 3) * fine; row += 1) {
        const from = (row * width + x) * 3;
        const own = row >= (y + 1) * fine && row < (y + 2) * fine;

        if (own && lines.solid[row * width + x] === 0) {
          return null;
        }

        for (let channel = 0; channel < 3; channel += 1) {
          low[to + channel] = Math.min(
            low[to + channel] ?? 0,
            lines.low[from + channel] ?? 0
          );

          high[to + channel] = Math.max(
            high[to + channel] ?? 0,
            lines.high[from + channel] ?? 0
          );
        }
      }

      if ((low[to] ?? 0) > (high[to] ?? 0)) {
        return null;
      }

      high[to + 3] = BYTE;
    }
  }

  return { high, low };
};

const sampled = (
  img: HTMLImageElement,
  object: Box,
  region: Box
): Bounds | null => {
  const sx = img.naturalWidth / object.width;
  const sy = img.naturalHeight / object.height;
  const area = (region.width + 2) * (region.height + 2);
  const fine = Math.max(
    1,
    Math.min(
      MAX_FINE,
      Math.ceil(Math.max(sx, sy)),
      Math.floor(Math.sqrt(MAX_SCRATCH / area))
    )
  );
  const cols = (region.width + 2) * fine;
  const rows = (region.height + 2) * fine;
  const paint = cols * rows > MAX_SCRATCH ? null : scratch(cols, rows);

  if (paint === null) {
    return null;
  }

  paint.imageSmoothingEnabled = Math.max(sx, sy) > fine;

  try {
    paint.drawImage(
      img,
      (region.left - 1 - object.left) * sx,
      (region.top - 1 - object.top) * sy,
      (region.width + 2) * sx,
      (region.height + 2) * sy,
      0,
      0,
      cols,
      rows
    );

    const left = object.left - region.left + 1;
    const top = object.top - region.top + 1;

    return boundsOf(
      {
        cols,
        data: paint.getImageData(0, 0, cols, rows).data,
        rows,
        xs: placed(cols, fine, left, left + object.width),
        ys: placed(rows, fine, top, top + object.height),
      },
      region,
      fine
    );
  } catch {
    return null;
  }
};

const drawn = (
  img: HTMLImageElement,
  box: Box,
  style: CSSStyleDeclaration,
  reach: Box,
  token: string
): Picture | null => {
  const object = objectOf(style, box, img.naturalWidth, img.naturalHeight);
  const region = regionOf(box, reach);
  const bounds =
    object === null || region === null ? null : sampled(img, object, region);

  if (region === null || bounds === null) {
    return null;
  }

  const low = encoded(
    new Uint8ClampedArray(bounds.low),
    region.width,
    region.height
  );
  const high = encoded(
    new Uint8ClampedArray(bounds.high),
    region.width,
    region.height
  );

  return low === null || high === null
    ? null
    : { ...region, box, high, low, token };
};

const pictureIn = (
  el: Element,
  box: Box,
  style: CSSStyleDeclaration,
  reach: Box
): Picture | "blank" | "loading" | null => {
  if (!(el instanceof HTMLImageElement)) {
    return null;
  }

  if (!el.complete) {
    return el.naturalWidth === 0 && el.alt === "" ? "blank" : "loading";
  }

  if (el.naturalWidth === 0 || el.naturalHeight === 0 || el.currentSrc === "") {
    return null;
  }

  if (stillAt(el.currentSrc) !== true) {
    return stillLoading(el.currentSrc) ? "loading" : null;
  }

  const inner = {
    ...box,
    left: box.left - reach.left,
    top: box.top - reach.top,
  };
  const frame = { ...reach, left: 0, top: 0 };
  const token = [
    el.currentSrc,
    el.naturalWidth,
    el.naturalHeight,
    inner.left,
    inner.top,
    inner.width,
    inner.height,
    style.objectFit,
    style.objectPosition,
    frame.width,
    frame.height,
  ].join("|");
  const kept = KEPT.get(el) ?? new Map<string, Picture | null>();
  let picture = kept.get(token);

  if (picture === undefined) {
    if (kept.size >= MAX_KEPT) {
      kept.clear();
    }

    picture = drawn(el, inner, style, frame, token);
    kept.set(token, picture);
    KEPT.set(el, kept);
  }

  return picture;
};

export type { Picture };
export { pictureIn, pictureMark };
