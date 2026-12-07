import type { Rgba } from "./color";
import { DOC } from "./doc";
import { NATIVE_PROMISE } from "./native";

type Tone = { low: number[]; high: number[]; clear: boolean };

const URL_IN = /url\("(?<url>[^"]+)"\)/gu;

const URL_ONLY = /^url\("(?<url>[^"]+)"\)$/u;

const MAX_IMAGES = 64;

const MAX_PIXELS = 4_000_000;

const WAIT = 1000;

const STEPS = 8;

const ALPHAS: readonly number[] = [1, 0.75, 0.5, 0.25];

const BYTE = 255;

const CLEAR: Rgba = { a: 0, b: 0, g: 0, r: 0 };

const TONES = new Map<string, Tone | null>();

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

const measure = (img: HTMLImageElement): Tone | null => {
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
  const low = [BYTE, BYTE, BYTE];
  const high = [0, 0, 0];
  let clear = false;

  for (let at = 0; at < data.length; at += 4) {
    const alpha = data[at + 3] ?? 0;

    clear ||= alpha < BYTE;

    if (alpha > 0) {
      for (let channel = 0; channel < 3; channel += 1) {
        const value = data[at + channel] ?? 0;

        low[channel] = Math.min(low[channel] ?? BYTE, value);
        high[channel] = Math.max(high[channel] ?? 0, value);
      }
    }
  }

  return { clear, high, low };
};

const load = (url: string, done: () => void): void => {
  const img = DOC.createTag(document, "img");
  const settle = (tone: Tone | null): void => {
    if (!TONES.has(url)) {
      TONES.set(url, tone);
    }

    done();
  };

  img.crossOrigin = "anonymous";
  img.addEventListener("load", () => {
    try {
      settle(measure(img));
    } catch {
      settle(null);
    }
  });
  img.addEventListener("error", () => settle(null));
  img.src = url;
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

  yield NATIVE_PROMISE.race([
    NATIVE_PROMISE.all(
      urls.map(
        (url) =>
          new NATIVE_PROMISE<void>((resolve) => {
            load(url, resolve);
          })
      )
    ).then(() => undefined),
    new NATIVE_PROMISE<void>((resolve) => {
      setTimeout(resolve, WAIT);
    }),
  ]);

  for (const url of urls) {
    if (!TONES.has(url)) {
      TONES.set(url, null);
    }
  }
};

const toneSamples = (layer: string): Rgba[] | null => {
  const url = URL_ONLY.exec(layer)?.groups?.url;
  const tone = url === undefined ? undefined : TONES.get(url);

  if (tone === undefined || tone === null) {
    return null;
  }

  const out: Rgba[] = [CLEAR];

  if (tone.low.some((value, channel) => value > (tone.high[channel] ?? 0))) {
    return out;
  }

  for (let step = 0; step <= STEPS; step += 1) {
    const [r = 0, g = 0, b = 0] = tone.low.map(
      (value, channel) =>
        (value + (((tone.high[channel] ?? 0) - value) * step) / STEPS) / BYTE
    );

    for (const a of tone.clear ? ALPHAS : ALPHAS.slice(0, 1)) {
      out.push({ a, b, g, r });
    }
  }

  return out;
};

export { noteImages, readImages, toneSamples };
