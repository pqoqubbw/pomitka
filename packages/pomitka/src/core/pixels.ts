import type { Rgba } from "./color";
import { DOC } from "./doc";
import { NATIVE_PROMISE } from "./native";

const URL_IN = /url\("(?<url>[^"]+)"\)/gu;

const URL_ONLY = /^url\("(?<url>[^"]+)"\)$/u;

const MAX_IMAGES = 64;

const MAX_PIXELS = 4_000_000;

const WAIT = 1000;

const BYTE = 255;

const CLEAR: Rgba = { a: 0, b: 0, g: 0, r: 0 };

const TONES = new Map<string, Rgba[] | null>();

const WANTED = new Set<string>();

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

type Box = { low: number[]; high: number[]; alphas: number[] };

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

const measure = (img: HTMLImageElement): Rgba[] | null => {
  const width = img.naturalWidth;
  const height = img.naturalHeight;

  if (
    width === 0 ||
    height === 0 ||
    width * height > MAX_PIXELS ||
    typeof OffscreenCanvas !== "function"
  ) {
    return null;
  }

  const paint = new OffscreenCanvas(width, height).getContext("2d", {
    willReadFrequently: true,
  });

  if (paint === null) {
    return null;
  }

  paint.drawImage(img, 0, 0);

  const { data } = paint.getImageData(0, 0, width, height);
  const solid = newBox();
  const soft = newBox();
  let clear = false;

  for (let at = 0; at < data.length; at += 4) {
    const alpha = data[at + 3] ?? 0;

    if (alpha === 0) {
      clear = true;
    } else {
      widen(alpha === BYTE ? solid : soft, data, at);
    }
  }

  return [...(clear ? [CLEAR] : []), ...cornersOf(solid), ...cornersOf(soft)];
};

const load = async (url: string): Promise<void> => {
  const img = DOC.createTag(document, "img");

  img.crossOrigin = "anonymous";
  img.src = url;

  const tone = await new NATIVE_PROMISE<Rgba[] | null>((resolve) => {
    img.addEventListener("load", () => {
      try {
        resolve(measure(img));
      } catch {
        resolve(null);
      }
    });

    img.addEventListener("error", () => {
      resolve(null);
    });
  });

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
