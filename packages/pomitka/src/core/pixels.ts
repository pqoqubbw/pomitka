import type { Rgba } from "./color";
import { DOC } from "./doc";
import { NATIVE_PROMISE } from "./native";

type Box = { low: number[]; high: number[]; alphas: number[] };

const URL_IN = /url\("(?<url>[^"]+)"\)/gu;

const URL_ONLY = /^url\("(?<url>[^"]+)"\)$/u;

const DATA_URL = /^data:(?<head>[^,]*),(?<body>.*)$/su;

const MOVING_SVG = /<(?:animate|set)\b|@keyframes|@media|animation/iu;

const MAX_PIXELS = 4_000_000;

const MAX_IMAGES = 64;

const SLICE_PIXELS = 32_768;

const SLICE_MS = 3;

const WAIT = 1000;

const BYTE = 255;

const CLEAR: Rgba = { a: 0, b: 0, g: 0, r: 0 };

const TONES = new Map<string, Rgba[] | null>();

const WANTED = new Set<string>();

const textOf = (bytes: Uint8Array, from: number, to: number): string =>
  String.fromCodePoint(...bytes.subarray(from, to));

const wordAt = (bytes: Uint8Array, at: number): number =>
  at + 4 <= bytes.length
    ? new DataView(bytes.buffer, bytes.byteOffset).getUint32(at)
    : 0;

const stillPng = (bytes: Uint8Array): boolean => {
  for (let at = 8; at + 8 <= bytes.length; at += wordAt(bytes, at) + 12) {
    const type = textOf(bytes, at + 4, at + 8);

    if (type === "IDAT") {
      return true;
    }

    if (type === "acTL") {
      return false;
    }
  }

  return false;
};

const stillWebp = (bytes: Uint8Array): boolean =>
  textOf(bytes, 12, 16) !== "VP8X" ||
  Math.floor((bytes[20] ?? 0) / 2) % 2 === 0;

const stillAvif = (bytes: Uint8Array): boolean => {
  const brands = textOf(bytes, 8, Math.min(wordAt(bytes, 0), bytes.length));

  return brands.includes("avif") && !brands.includes("avis");
};

const kindOf = (bytes: Uint8Array): "raster" | "svg" | null => {
  if (textOf(bytes, 1, 4) === "PNG") {
    return stillPng(bytes) ? "raster" : null;
  }

  if (bytes[0] === BYTE && bytes[1] === 0xd8) {
    return "raster";
  }

  if (textOf(bytes, 0, 4) === "RIFF" && textOf(bytes, 8, 12) === "WEBP") {
    return stillWebp(bytes) ? "raster" : null;
  }

  if (textOf(bytes, 4, 8) === "ftyp") {
    return stillAvif(bytes) ? "raster" : null;
  }

  const text = new TextDecoder().decode(bytes);

  return text.includes("<svg") && !MOVING_SVG.test(text) ? "svg" : null;
};

const bytesOf = async (
  url: string
): Promise<Uint8Array<ArrayBuffer> | null> => {
  const data = DATA_URL.exec(url)?.groups;

  if (data?.body !== undefined) {
    return data.head?.endsWith(";base64") === true
      ? Uint8Array.from(atob(data.body), (char) => char.codePointAt(0) ?? 0)
      : new TextEncoder().encode(decodeURIComponent(data.body));
  }

  const response = await fetch(url, { credentials: "same-origin" });

  return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
};

const pictureOf = async (
  bytes: Uint8Array<ArrayBuffer>,
  kind: "raster" | "svg"
): Promise<ImageBitmap> => {
  if (kind === "raster") {
    return await createImageBitmap(new Blob([bytes]));
  }

  const img = DOC.createTag(document, "img");
  const url = URL.createObjectURL(new Blob([bytes], { type: "image/svg+xml" }));

  try {
    img.src = url;
    await img.decode();

    return await createImageBitmap(img);
  } finally {
    URL.revokeObjectURL(url);
  }
};

const newBox = (): Box => ({
  alphas: [BYTE, 0],
  high: [0, 0, 0],
  low: [BYTE, BYTE, BYTE],
});

const widen = (box: Box, data: Uint8ClampedArray, at: number): void => {
  const alpha = data[at + 3] ?? 0;

  box.alphas[0] = Math.min(box.alphas[0] ?? BYTE, alpha);
  box.alphas[1] = Math.max(box.alphas[1] ?? 0, alpha);

  for (let channel = 0; channel < 3; channel += 1) {
    const value = data[at + channel] ?? 0;

    box.low[channel] = Math.min(box.low[channel] ?? BYTE, value);
    box.high[channel] = Math.max(box.high[channel] ?? 0, value);
  }
};

const colorOf = (rgb: readonly number[], alpha: number): Rgba => ({
  a: alpha / BYTE,
  b: (rgb[2] ?? 0) / BYTE,
  g: (rgb[1] ?? 0) / BYTE,
  r: (rgb[0] ?? 0) / BYTE,
});

const cornersOf = (box: Box): Rgba[] =>
  (box.alphas[1] ?? 0) === 0
    ? []
    : [box.low, box.high].flatMap((rgb) =>
        [...new Set(box.alphas)].map((alpha) => colorOf(rgb, alpha))
      );

const pause = async (): Promise<void> => {
  await new NATIVE_PROMISE<void>((resolve) => {
    setTimeout(resolve, 0);
  });
};

const scan = async (
  picture: ImageBitmap,
  svg: boolean
): Promise<Rgba[] | null> => {
  const { height, width } = picture;
  const rows = Math.max(1, Math.floor(SLICE_PIXELS / Math.max(width, 1)));
  const paint =
    width * height === 0 || width * height > MAX_PIXELS
      ? null
      : new OffscreenCanvas(width, rows).getContext("2d", {
          willReadFrequently: true,
        });

  if (paint === null) {
    return null;
  }

  const solid = newBox();
  const soft = newBox();
  let clear = false;
  let since = performance.now();

  for (let top = 0; top < height; top += rows) {
    const count = Math.min(rows, height - top);

    paint.clearRect(0, 0, width, rows);
    paint.drawImage(picture, 0, top, width, count, 0, 0, width, count);

    const { data } = paint.getImageData(0, 0, width, count);

    for (let at = 0; at < data.length; at += 4) {
      const alpha = data[at + 3] ?? 0;

      if (alpha === 0) {
        clear = true;
      } else {
        widen(alpha === BYTE ? solid : soft, data, at);
      }
    }

    if (performance.now() - since > SLICE_MS) {
      await pause();
      since = performance.now();
    }
  }

  if (svg && (soft.alphas[1] ?? 0) > 0) {
    soft.alphas = [0, BYTE];
  }

  return [...(clear ? [CLEAR] : []), ...cornersOf(solid), ...cornersOf(soft)];
};

const measure = async (url: string): Promise<Rgba[] | null> => {
  const bytes = await bytesOf(url);
  const kind = bytes === null ? null : kindOf(bytes);

  if (
    bytes === null ||
    kind === null ||
    typeof OffscreenCanvas !== "function"
  ) {
    return null;
  }

  const picture = await pictureOf(bytes, kind);

  try {
    return await scan(picture, kind === "svg");
  } finally {
    picture.close();
  }
};

const load = async (url: string): Promise<void> => {
  let tone: Rgba[] | null = null;

  try {
    tone = await measure(url);
  } catch {
    tone = null;
  }

  if (!TONES.has(url)) {
    TONES.set(url, tone);
  }
};

const loadAll = async (urls: readonly string[]): Promise<void> => {
  await NATIVE_PROMISE.race([
    NATIVE_PROMISE.all(urls.map(load)),
    new NATIVE_PROMISE<void>((resolve) => {
      setTimeout(resolve, WAIT);
    }),
  ]);
};

const noteImages = (value: string): void => {
  for (const match of value.matchAll(URL_IN)) {
    const url = match.groups?.url;

    if (
      url !== undefined &&
      !TONES.has(url) &&
      TONES.size + WANTED.size < MAX_IMAGES
    ) {
      WANTED.add(url);
    }
  }
};

const readImages = function* readImages(): Generator<
  Promise<void>,
  void,
  undefined
> {
  if (WANTED.size === 0) {
    return;
  }

  const urls = [...WANTED];

  WANTED.clear();

  yield loadAll(urls);

  for (const url of urls) {
    if (!TONES.has(url)) {
      TONES.set(url, null);
    }
  }
};

const toneSamples = (layer: string): Rgba[] | null => {
  const url = URL_ONLY.exec(layer)?.groups?.url;

  return url === undefined ? null : (TONES.get(url) ?? null);
};

export { noteImages, readImages, toneSamples };
