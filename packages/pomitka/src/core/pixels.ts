import type { RuleContext } from "../types";
import { hasSuffix } from "./affix";
import type { Rgba } from "./color";
import { DOC } from "./doc";
import { attrOf, loadFrom } from "./el";
import type { Answer } from "./fetch";
import { askFor } from "./fetch";
import { pageOrigin } from "./here";
import { URL_ONLY } from "./keywords";
import { argsOfList } from "./layers";
import { NATIVE_PROMISE } from "./native";
import { filterGrowth } from "./svg-growth";
import { SVG_NS, HTML_NS } from "./text";

type Box = { low: number[]; high: number[]; alphas: number[] };

type Grid = { width: number; height: number; cols: number; cells: Uint8Array };

type CorsMode = HTMLImageElement["crossOrigin"];

type Window = { x0: number; x1: number; y0: number; y1: number };

type Load = { since: number; done: Promise<void> };

type Drawing = {
  dark: string | null;
  data: string;
  blur: number;
  sides: readonly [number, number] | null;
  strength: number;
  tones: readonly [readonly number[], readonly number[]];
  view: readonly [number, number] | null;
};

const SET = /^(?:-webkit-)?image-set\((?<options>.*)\)$/su;

const PLAIN_OPTION =
  /^(?<image>url\("[^"]+"\)) 1(?:dppx|x)(?: type\("(?<type>[^"]*)"\))?$/u;

const KNOWN_TYPES: ReadonlySet<string> = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const chosenIn = (layer: string): string => {
  const options = SET.exec(layer)?.groups?.options;

  if (options === undefined) {
    return layer;
  }

  const read = argsOfList(options).map(
    (option) => PLAIN_OPTION.exec(option)?.groups
  );
  const known = read.every(
    (option) =>
      option !== undefined && KNOWN_TYPES.has(option.type ?? "image/png")
  );

  return (known ? read[0]?.image : undefined) ?? "";
};

const soleUrl = (layer: string): string | undefined =>
  URL_ONLY.exec(chosenIn(layer))?.groups?.url;

const DATA_URL: Readonly<RegExp> = /^data:(?<head>[^,]*),(?<body>.*)$/su;

const BARE_PERCENT = /%(?![\da-f]{2})/giu;

const MOVING_SVG =
  /<(?:animate\w*|set|image|foreignObject|filter)\b|@keyframes|@media|@container|animation/iu;

const STIRRING_SVG =
  /<(?:animate\w*|set|image|foreignObject|feImage|script)\b|@keyframes|@media|@container|@import|animation|blur\(|drop-shadow\(|light-dark\(|<style\b[^>]*\smedia\b/iu;

const VIEW_BOX = /<svg\b[^>]*?\sviewBox\s*=\s*["'](?<box>[^"']*)["']/iu;

const SIDES_IN =
  /<svg\b(?=[^>]*?\swidth\s*=\s*["'](?<wide>[\d.]+)(?:px)?["'])[^>]*?\sheight\s*=\s*["'](?<tall>[\d.]+)(?:px)?["']/iu;

const NOISE = /<feTurbulence\b/iu;

const NOISE_SLACK = 1.25;

const DEVIATION = /\sstdDeviation\s*=\s*["'](?<amount>[^"']*)["']/giu;

const MAX_DRAWING = 131_072;

const SCHEMED =
  /@media\s*\(\s*prefers-color-scheme\s*:\s*(?<asked>light|dark)\s*\)(?=\s*\{)/giu;

const STRENGTH_SIDE = 512;

const LEAST_SIDE = 64;

const STRENGTH_SLACK = 0.02;

const MAX_PIXELS = 4_000_000;

const MAX_TONES = 1024;

const SLICE_PIXELS = 32_768;

const SLICE_MS = 3;

const WAIT = 500;

const LATE = 3000;

const BYTE = 255;

const CLEAR: Rgba = { a: 0, b: 0, g: 0, r: 0 };

const TONES = new Map<string, Rgba[] | null>();

const GRIDS = new Map<string, Grid>();

const CELL = 16;

const STRIDE = 17;

const SOLID = 14;

const SOFT = 15;

const SEE_THROUGH = 16;

const SIZES = new Map<string, readonly [number, number]>();

const DEFAULT_SIZE = [300, 150] as const;

const ROOT_TAG = /<svg\b[^>]*>/iu;

const OWN_SIDE =
  /\s(?:width|height)\s*=\s*["'](?!\s*auto|[^"']*%)|\sstyle\s*=\s*["'](?:[^"']*;)?\s*(?:width|height|aspect-ratio)\s*:/iu;

const LOCKED_RATIO = /\spreserveAspectRatio\s*=\s*["']\s*none/iu;

const RASTER_FILE = /\.(?:avif|gif|jpe?g|png|webp)$/iu;

type Natural = {
  kind: "fixed" | "guessed" | "loose" | "ratio";
  size: readonly [number, number];
};

const RATIOS = new Map<string, readonly [number, number] | "loose" | null>();

const LOADS = new Map<string, Load>();

const MISSED = new Set<string>();

const ASKED = new Set<string>();

const READING = new Map<string, Set<() => void>>();

const READERS = new Set<WeakRef<RuleContext>>();

const KNOWN = new WeakSet<RuleContext>();

const textOf = (bytes: Uint8Array, from: number, to: number): string =>
  [...bytes.subarray(from, to)]
    .map((byte) => String.fromCodePoint(byte))
    .join("");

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

const GIF_TABLE = 0x80;

const GIF_EXTRA = 0x21;

const GIF_FRAME = 0x2c;

const GIF_END = 0x3b;

const paletteOf = (flags: number): number =>
  Math.floor(flags / GIF_TABLE) % 2 === 1 ? 3 * 2 ** ((flags % 8) + 1) : 0;

const pastBlocks = (bytes: Uint8Array, from: number): number => {
  let at = from;

  while ((bytes[at] ?? 0) > 0) {
    at += (bytes[at] ?? 0) + 1;
  }

  return at + 1;
};

const stillGif = (bytes: Uint8Array): boolean => {
  let at = 13 + paletteOf(bytes[10] ?? 0);
  let frames = 0;

  while (at < bytes.length && bytes[at] !== GIF_END) {
    if (bytes[at] === GIF_EXTRA) {
      at = pastBlocks(bytes, at + 2);
    } else if (bytes[at] === GIF_FRAME) {
      frames += 1;
      at = pastBlocks(bytes, at + 11 + paletteOf(bytes[at + 9] ?? 0));
    } else {
      return false;
    }
  }

  return frames === 1 && bytes[at] === GIF_END;
};

const stillWebp = (bytes: Uint8Array): boolean =>
  textOf(bytes, 12, 16) !== "VP8X" ||
  Math.floor((bytes[20] ?? 0) / 2) % 2 === 0;

const stillAvif = (bytes: Uint8Array): boolean => {
  const brands = textOf(bytes, 8, Math.min(wordAt(bytes, 0), bytes.length));

  return brands.includes("avif") && !brands.includes("avis");
};

const ORIENTATION = 0x01_12;

const turned = (bytes: Uint8Array, from: number, to: number): boolean => {
  const head = textOf(bytes, from, from + 6) === "Exif\0\0" ? from + 6 : from;
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const little = textOf(bytes, head, head + 2) === "II";

  if (!little && textOf(bytes, head, head + 2) !== "MM") {
    return true;
  }

  const ifd = head + view.getUint32(head + 4, little);
  const count = ifd + 2 <= to ? view.getUint16(ifd, little) : 0;

  for (let entry = ifd + 2; entry < ifd + 2 + count * 12; entry += 12) {
    if (entry + 10 > to) {
      return true;
    }

    if (view.getUint16(entry, little) === ORIENTATION) {
      return view.getUint16(entry + 8, little) !== 1;
    }
  }

  return false;
};

const uprightPng = (bytes: Uint8Array): boolean => {
  for (let at = 8; at + 8 <= bytes.length; at += wordAt(bytes, at) + 12) {
    const type = textOf(bytes, at + 4, at + 8);

    if (type === "IDAT") {
      return true;
    }

    if (
      type === "eXIf" &&
      turned(bytes, at + 8, Math.min(bytes.length, at + 8 + wordAt(bytes, at)))
    ) {
      return false;
    }
  }

  return false;
};

const littleWord = (bytes: Uint8Array, at: number): number =>
  new DataView(bytes.buffer, bytes.byteOffset).getUint32(at, true);

const uprightWebp = (bytes: Uint8Array): boolean => {
  for (let at = 12; at + 8 <= bytes.length;) {
    const size = littleWord(bytes, at + 4);

    if (
      textOf(bytes, at, at + 4) === "EXIF" &&
      turned(bytes, at + 8, Math.min(bytes.length, at + 8 + size))
    ) {
      return false;
    }

    at += 8 + size + (size % 2);
  }

  return true;
};

const upright = (bytes: Uint8Array): boolean => {
  try {
    return textOf(bytes, 1, 4) === "PNG"
      ? uprightPng(bytes)
      : textOf(bytes, 0, 4) === "RIFF" &&
          textOf(bytes, 8, 12) === "WEBP" &&
          uprightWebp(bytes);
  } catch {
    return false;
  }
};

const kindOf = (bytes: Uint8Array): "raster" | "svg" | null => {
  if (textOf(bytes, 1, 4) === "PNG") {
    return stillPng(bytes) ? "raster" : null;
  }

  if (bytes[0] === BYTE && bytes[1] === 0xd8) {
    return "raster";
  }

  if (textOf(bytes, 0, 4) === "GIF8") {
    return stillGif(bytes) ? "raster" : null;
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

const AS_IMAGE =
  "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8";

const COPIES = new Map<string, HTMLImageElement | null>();

const COPYING = new Map<string, Promise<void>>();

const WEB_URL = /^https?:/iu;

const COPY_POLL = 100;

const modesOf = (url: string): CorsMode[] => {
  const modes = new Set<CorsMode>();

  for (const img of document.images) {
    if (img.currentSrc === url) {
      modes.add(img.crossOrigin);
    }
  }

  return modes.size === 0 ? [null] : [...modes];
};

const probeCopy = (url: string, mode: CorsMode): HTMLImageElement => {
  const img = DOC.createTag(document, "img");

  img.loading = "lazy";
  img.crossOrigin = mode;
  loadFrom(img, url);

  return img;
};

type Answers = { all: Set<number>; styled: Set<number> };

const FETCHED = new Map<string, Answers>();

const FULL_LOG = 250;

const WATCH: {
  full: boolean;
  observer: PerformanceObserver | null;
  on: boolean;
} = { full: false, observer: null, on: false };

const keepFetched = (entries: PerformanceEntryList): void => {
  for (const entry of entries) {
    if (FETCHED.size >= MAX_TONES && !FETCHED.has(entry.name)) {
      FETCHED.clear();
    }

    const { initiatorType, responseStatus } =
      entry as PerformanceResourceTiming;
    const answers = FETCHED.get(entry.name) ?? {
      all: new Set(),
      styled: new Set(),
    };

    answers.all.add(responseStatus);

    if (initiatorType === "css") {
      answers.styled.add(responseStatus);
    }

    FETCHED.set(entry.name, answers);
  }
};

const watchFetches = (): void => {
  if (WATCH.on || typeof PerformanceObserver !== "function") {
    return;
  }

  WATCH.on = true;
  WATCH.full = performance.getEntriesByType("resource").length >= FULL_LOG;

  try {
    WATCH.observer = new PerformanceObserver((list) => {
      keepFetched(list.getEntries());
    });

    WATCH.observer.observe({ buffered: true, type: "resource" });
  } catch {
    WATCH.on = false;
  }
};

const fetchedBy = (url: string): boolean =>
  FETCHED.has(url) || performance.getEntriesByName(url, "resource").length > 0;

const shownBy = (img: HTMLImageElement | undefined): HTMLImageElement | null =>
  img !== undefined && img.complete && img.naturalWidth > 0 ? img : null;

const eagerCopy = async (url: string): Promise<HTMLImageElement | null> => {
  const [mode = null] = modesOf(url);
  const img = DOC.createTag(document, "img");

  img.crossOrigin = mode;
  loadFrom(img, url);
  await img.decode().catch(() => null);

  return shownBy(img);
};

const loadedCopy = async (url: string): Promise<HTMLImageElement | null> => {
  if (
    isOwnUrl(url) &&
    (await sureBytes(url, AS_IMAGE).catch(() => null)) === null
  ) {
    return null;
  }

  return await eagerCopy(url);
};

const LATECOMERS = new Map<string, Promise<HTMLImageElement | null>>();

const lateCopy = async (url: string): Promise<void> => {
  COPIES.set(url, await (LATECOMERS.get(url) ?? eagerCopy(url)));
  LATECOMERS.delete(url);

  for (const key of [url, `still ${url}`]) {
    const load = LOADS.get(key);

    if (load !== undefined) {
      load.since = performance.now();
    }
  }
};

const stallsEarlyCopies = (): boolean =>
  "webkitConvertPointFromNodeToPage" in window;

const awaitCopy = async (url: string, since: number): Promise<void> => {
  const done = fetchedBy(url);
  const late = since + LATE < performance.now();

  if (stallsEarlyCopies() && WATCH.on && !WATCH.full && !done && !late) {
    await new NATIVE_PROMISE<void>((resolve) => {
      setTimeout(resolve, COPY_POLL);
    });

    await awaitCopy(url, since);

    return;
  }

  const probes = modesOf(url).map((mode) => probeCopy(url, mode));
  const img = probes.find((probe) => probe.complete) ?? probes[0];

  if (img === undefined || img.complete || done || late) {
    if (COPIES.size >= MAX_TONES) {
      COPIES.clear();
      LATECOMERS.clear();
    }

    if (late && !done && shownBy(img) === null && isOwnUrl(url)) {
      LATECOMERS.set(url, eagerCopy(url));
    }

    COPIES.set(url, shownBy(img) ?? (done ? await loadedCopy(url) : null));

    return;
  }

  await new NATIVE_PROMISE<void>((resolve) => {
    setTimeout(resolve, COPY_POLL);
  });

  await awaitCopy(url, since);
};

const copied = async (url: string): Promise<void> => {
  if (!WEB_URL.test(url) || COPIES.has(url)) {
    return;
  }

  watchFetches();

  const running = COPYING.get(url) ?? awaitCopy(url, performance.now());

  COPYING.set(url, running);

  try {
    await running;
  } finally {
    COPYING.delete(url);
  }
};

const copiedFor = async (url: string, key: string): Promise<void> => {
  await copied(url);

  const load = LOADS.get(key);

  if (load !== undefined) {
    load.since = performance.now();
  }
};

const pageCopy = (url: string): HTMLImageElement | null =>
  COPIES.get(url) ?? null;

const SKEW_MS = 3_600_000;

const MAX_AGE = /(?:^|[\s,])max-age=(?<seconds>\d+)/iu;

const LASTING_S = 2_592_000;

const keptFor = (headers: Headers): number => {
  const control = headers.get("cache-control") ?? "";

  return /no-store|no-cache/iu.test(control)
    ? 0
    : Number(MAX_AGE.exec(control)?.groups?.seconds ?? 0);
};

const lasting = (headers: Headers): boolean =>
  headers.get("last-modified") === null && keptFor(headers) >= LASTING_S;

const settledBefore = (response: Answer, since: number): boolean => {
  const modified = Date.parse(response.headers.get("last-modified") ?? "");

  return (
    response.ok &&
    !response.redirected &&
    ((Number.isFinite(modified) && modified <= since - SKEW_MS) ||
      lasting(response.headers))
  );
};

const FAR = 60_000;

const SWATCH = 32;

const DRIFT = 8;

const datedAt = (url: string, response: Answer): boolean => {
  if (settledBefore(response, performance.timeOrigin)) {
    return true;
  }

  const modified = Date.parse(response.headers.get("last-modified") ?? "");

  return (
    response.ok &&
    !response.redirected &&
    isOwnUrl(url) &&
    modified <= performance.timeOrigin - FAR
  );
};

const isOwnUrl = (url: string): boolean =>
  new URL(url, DOC.baseURI(document)).origin === pageOrigin();

const sameBytes = (first: Uint8Array, second: Uint8Array): boolean =>
  first.length === second.length &&
  first.every((byte, at) => byte === second[at]);

const answered = async (
  url: string,
  accept: string,
  cache: RequestCache
): Promise<Answer | null> =>
  await askFor(url, {
    cache,
    credentials: "same-origin",
    headers: { accept },
  });

const bodyOf = async (
  response: Answer | null
): Promise<Uint8Array<ArrayBuffer> | null> =>
  response?.ok === true ? await response.bytes() : null;

const fetchedBytes = async (
  url: string,
  accept: string
): Promise<Uint8Array<ArrayBuffer> | null> =>
  await bodyOf(await answered(url, accept, "default"));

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
    loadFrom(img, url);
    await img.decode();

    return await createImageBitmap(img);
  } finally {
    URL.revokeObjectURL(url);
  }
};

const swatch = (image: CanvasImageSource): Uint8ClampedArray | null => {
  const paint = new OffscreenCanvas(SWATCH, SWATCH).getContext("2d");

  paint?.drawImage(image, 0, 0, SWATCH, SWATCH);

  return paint?.getImageData(0, 0, SWATCH, SWATCH).data ?? null;
};

const asShown = async (
  url: string,
  bytes: Uint8Array<ArrayBuffer>
): Promise<boolean | null> => {
  const shown = pageCopy(url);
  const kind = kindOf(bytes);

  if (
    shown === null ||
    kind === null ||
    typeof OffscreenCanvas !== "function"
  ) {
    return null;
  }

  const [page, picture] = await NATIVE_PROMISE.all([
    createImageBitmap(shown),
    pictureOf(bytes, kind),
  ]);

  try {
    const first = swatch(page);
    const second = swatch(picture);

    return (
      page.width === picture.width &&
      page.height === picture.height &&
      first !== null &&
      second !== null &&
      first.every((byte, at) => Math.abs(byte - (second[at] ?? 0)) <= DRIFT)
    );
  } finally {
    page.close();
    picture.close();
  }
};

const sureBytes = async (
  url: string,
  accept: string,
  patient = false
): Promise<Uint8Array<ArrayBuffer> | null> => {
  const kept = await answered(url, accept, "force-cache").catch(() => null);
  const response = kept ?? (await answered(url, accept, "no-store"));

  if (response === null) {
    return null;
  }

  if (datedAt(url, response)) {
    return await bodyOf(response);
  }

  if (kept === null) {
    return null;
  }

  const first = await bodyOf(kept);

  if (first === null) {
    return null;
  }

  const own = isOwnUrl(url);

  if (patient && own && pageCopy(url) === null && !kept.headers.has("etag")) {
    await lateCopy(url);
  }

  const same = own ? await asShown(url, first) : null;

  if (same !== null) {
    return same ? first : null;
  }

  if (
    own
      ? !kept.headers.has("etag")
      : kept.redirected || keptFor(kept.headers) === 0
  ) {
    return null;
  }

  const second = await bodyOf(await answered(url, accept, "no-store"));

  return second !== null && sameBytes(first, second) ? first : null;
};

const bytesOf = async (
  url: string,
  accept = "*/*"
): Promise<Uint8Array<ArrayBuffer> | null> => {
  const data = DATA_URL.exec(url)?.groups;

  if (data?.body !== undefined) {
    return hasSuffix(data.head ?? "", ";base64")
      ? Uint8Array.from(atob(data.body), (char) => char.codePointAt(0) ?? 0)
      : new TextEncoder().encode(
          decodeURIComponent(data.body.replace(BARE_PERCENT, "%25"))
        );
  }

  await copied(url);

  return accept === "*/*" && WEB_URL.test(url)
    ? await sureBytes(url, accept, true)
    : await fetchedBytes(url, accept);
};

const POLICIES: ReadonlySet<string> = new Set([
  "",
  "no-referrer",
  "no-referrer-when-downgrade",
  "origin",
  "origin-when-cross-origin",
  "same-origin",
  "strict-origin",
  "strict-origin-when-cross-origin",
  "unsafe-url",
]);

const isPolicy = (value: string): value is ReferrerPolicy =>
  POLICIES.has(value);

const servedTwice = async (
  url: string,
  referrer: string,
  signal: AbortSignal
): Promise<Uint8Array<ArrayBuffer> | null> => {
  if (!isPolicy(referrer)) {
    return null;
  }

  const ask = async (cache: RequestCache): Promise<Answer | null> =>
    await askFor(
      url,
      {
        cache,
        credentials: "same-origin",
        headers: { accept: AS_IMAGE },
        mode: "cors",
        referrerPolicy: referrer,
      },
      signal
    );
  const kept = await ask("force-cache");
  const fresh = await ask("no-store");

  if (
    kept === null ||
    fresh === null ||
    !settledBefore(kept, performance.timeOrigin) ||
    !settledBefore(fresh, performance.timeOrigin)
  ) {
    return null;
  }

  const first = await kept.bytes();
  const second = await fresh.bytes();

  return sameBytes(first, second) ? first : null;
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

const bound = (
  cells: Uint8Array,
  low: number,
  high: number,
  value: number,
  fresh: boolean
): void => {
  if (fresh || value < (cells[low] ?? 0)) {
    cells[low] = value;
  }

  if (fresh || value > (cells[high] ?? 0)) {
    cells[high] = value;
  }
};

const note = (
  cells: Uint8Array,
  cell: number,
  data: Uint8ClampedArray,
  at: number
): void => {
  const alpha = data[at + 3] ?? 0;
  const base = cell * STRIDE;

  if (alpha === 0) {
    cells[base + SEE_THROUGH] = 1;

    return;
  }

  const solid = alpha === BYTE;
  const flag = base + (solid ? SOLID : SOFT);
  const from = base + (solid ? 0 : 6);
  const fresh = cells[flag] === 0;

  cells[flag] = 1;

  for (let channel = 0; channel < 3; channel += 1) {
    bound(
      cells,
      from + channel,
      from + 3 + channel,
      data[at + channel] ?? 0,
      fresh
    );
  }

  if (!solid) {
    bound(cells, base + 12, base + 13, alpha, fresh);
  }
};

const ENDS = new Uint8ClampedArray(8).fill(BYTE);

const readRun = (
  data: Uint8ClampedArray,
  { cell, from, to }: { cell: number; from: number; to: number },
  { soft, solid }: { soft: Box; solid: Box },
  cells: Uint8Array | null
): boolean => {
  let clear = false;
  let opaque = false;
  let r = BYTE;
  let g = BYTE;
  let b = BYTE;
  let red = 0;
  let green = 0;
  let blue = 0;

  for (let at = from; at < to; at += 4) {
    const alpha = data[at + 3] ?? 0;

    if (alpha === BYTE) {
      const x = data[at] ?? 0;
      const y = data[at + 1] ?? 0;
      const z = data[at + 2] ?? 0;

      opaque = true;
      r = Math.min(r, x);
      g = Math.min(g, y);
      b = Math.min(b, z);
      red = Math.max(red, x);
      green = Math.max(green, y);
      blue = Math.max(blue, z);
    } else {
      clear ||= alpha === 0;

      if (alpha > 0) {
        widen(soft, data, at);
      }

      if (cells !== null) {
        note(cells, cell, data, at);
      }
    }
  }

  if (opaque) {
    ENDS.set([r, g, b, BYTE, red, green, blue, BYTE]);

    for (const at of [0, 4]) {
      widen(solid, ENDS, at);

      if (cells !== null) {
        note(cells, cell, ENDS, at);
      }
    }
  }

  return clear;
};

const scan = async (
  picture: ImageBitmap,
  svg: boolean,
  url: string | null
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

  const sums = { soft: newBox(), solid: newBox() };
  const { soft, solid } = sums;
  const cols = Math.ceil(width / CELL);
  const cells =
    url === null
      ? null
      : new Uint8Array(cols * Math.ceil(height / CELL) * STRIDE);
  let clear = false;
  let since = performance.now();

  for (let top = 0; top < height; top += rows) {
    const count = Math.min(rows, height - top);

    paint.clearRect(0, 0, width, rows);
    paint.drawImage(picture, 0, top, width, count, 0, 0, width, count);

    const { data } = paint.getImageData(0, 0, width, count);

    for (let y = 0; y < count; y += 1) {
      const base = Math.floor((top + y) / CELL) * cols;

      for (let col = 0; col < cols; col += 1) {
        const from = (y * width + col * CELL) * 4;
        const to = Math.min(from + CELL * 4, (y + 1) * width * 4);

        clear =
          readRun(data, { cell: base + col, from, to }, sums, cells) || clear;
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

  if (url !== null && cells !== null) {
    GRIDS.set(url, { cells, cols, height, width });
  }

  return [...(clear ? [CLEAR] : []), ...cornersOf(solid), ...cornersOf(soft)];
};

const ratioIn = (text: string): readonly [number, number] | undefined => {
  const root = ROOT_TAG.exec(text)?.[0] ?? "";
  const [wide = 0, tall = 0] = (VIEW_BOX.exec(root)?.groups?.box ?? "")
    .trim()
    .split(/[\s,]+/u)
    .slice(2)
    .map(Number);

  return wide > 0 &&
    tall > 0 &&
    !OWN_SIDE.test(root) &&
    !LOCKED_RATIO.test(root)
    ? [wide, tall]
    : undefined;
};

const noteRatio = (
  url: string,
  bytes: Uint8Array,
  kind: ReturnType<typeof kindOf>
): void => {
  const text = kind === "raster" ? "" : new TextDecoder().decode(bytes);
  const ratio = ratioIn(text);

  RATIOS.set(
    url,
    ratio ?? (!text.includes("<svg") || SIDES_IN.test(text) ? null : "loose")
  );
};

const measure = async (url: string): Promise<Rgba[] | null> => {
  const bytes = await bytesOf(url);
  const kind = bytes === null ? null : kindOf(bytes);

  if (bytes !== null) {
    noteRatio(url, bytes, kind);
  }

  if (
    bytes === null ||
    kind === null ||
    typeof OffscreenCanvas !== "function"
  ) {
    return null;
  }

  const picture = await pictureOf(bytes, kind);

  try {
    return await scan(
      picture,
      kind === "svg",
      kind === "raster" && upright(bytes) ? url : null
    );
  } finally {
    picture.close();
  }
};

const rescanReaders = (url: string): void => {
  for (const reader of READERS) {
    const ctx = reader.deref();

    if (ctx === undefined) {
      READERS.delete(reader);
    } else {
      ctx.rescan?.(url);
    }
  }
};

const settle = (url: string, tone: Rgba[] | null, sized: boolean): void => {
  const late = (LOADS.get(url)?.since ?? 0) + LATE < performance.now();

  const waiting = READING.get(url);

  LOADS.delete(url);
  READING.delete(url);
  TONES.set(url, tone);

  for (const wake of waiting ?? []) {
    wake();
  }

  if (MISSED.delete(url) && !late && (tone !== null || sized)) {
    rescanReaders(url);
  }
};

const askAnew = (): void => {
  ASKED.clear();
};

const whenRead = (wake: () => void): boolean => {
  const now = performance.now();
  let reading = false;

  for (const url of ASKED) {
    const load = LOADS.get(url);

    if (load !== undefined && load.since + LATE > now) {
      const waiting = READING.get(url) ?? new Set();

      reading = true;
      waiting.add(wake);
      READING.set(url, waiting);
    }
  }

  return reading;
};

const imagesLoading = (): boolean => {
  const now = performance.now();

  return [...MISSED].some((url) => (LOADS.get(url)?.since ?? 0) + LATE > now);
};

const decoded = async (url: string): Promise<HTMLImageElement | null> => {
  await copied(url);

  const img = DOC.createTag(document, "img");

  loadFrom(img, url);

  return await img
    .decode()
    .then(() => img)
    .catch(() =>
      attrOf(img, "src") === url && img.complete && img.naturalWidth === 0
        ? null
        : img
    );
};

const NO_ANSWERS: Answers = { all: new Set(), styled: new Set() };

const answersOf = (url: string): Answers => {
  keepFetched([
    ...(WATCH.observer?.takeRecords() ?? []),
    ...performance.getEntriesByName(url, "resource"),
  ]);

  return FETCHED.get(url) ?? NO_ANSWERS;
};

const servedOk = (url: string): boolean =>
  [...answersOf(url).all].some((status) => status >= 200 && status < 300);

const REFUSED = 400;

const everServed = (url: string): boolean =>
  [...answersOf(url).all].some((status) => status < REFUSED);

const neverServed = (url: string): boolean =>
  !WATCH.full && answersOf(url).styled.size > 0 && !everServed(url);

const PASSING_URL = /^(?:blob|filesystem):/iu;

const failsToLoad = async (url: string): Promise<boolean> =>
  !PASSING_URL.test(url) && !servedOk(url) && (await decoded(url)) === null;

const loadSize = async (url: string): Promise<boolean> => {
  const img = await decoded(url);

  if (img === null) {
    if (!(await failsToLoad(url))) {
      return false;
    }

    SIZES.set(url, [0, 0]);

    return true;
  }

  if (!img.complete) {
    return false;
  }

  const { naturalHeight: h, naturalWidth: w } = img;

  if (w <= 0 || h <= 0 || (w === DEFAULT_SIZE[0] && h === DEFAULT_SIZE[1])) {
    return false;
  }

  SIZES.set(url, [w, h]);

  return true;
};

const DENSITY = /url\("(?<url>[^"]+)"\)\s+(?<scale>[\d.]+)(?:dppx|x)/gu;

const NAMED_URL = /url\("(?<url>[^"]+)"\)/u;

const shownUrl = (content: string): string | undefined => {
  const options = [...content.matchAll(DENSITY)]
    .map(({ groups }) => ({ scale: Number(groups?.scale), url: groups?.url }))
    .toSorted((a, b) => a.scale - b.scale);

  return (
    options.find(({ scale }) => scale >= devicePixelRatio)?.url ??
    options.at(-1)?.url ??
    NAMED_URL.exec(content)?.groups?.url
  );
};

const ARRIVED = new Map<string, boolean>();

const arrive = async (url: string): Promise<void> => {
  const img = DOC.createTag(document, "img");

  loadFrom(img, url);
  await img.decode().catch(() => null);
  ARRIVED.set(url, true);
  rescanReaders(url);
};

const awaitsPicture = (content: string): boolean => {
  const url = shownUrl(content);

  if (url === undefined || ARRIVED.size >= MAX_TONES) {
    return false;
  }

  if (!ARRIVED.has(url)) {
    ARRIVED.set(url, false);
    void arrive(url);
  }

  return ARRIVED.get(url) === false;
};

const loadTone = async (url: string): Promise<void> => {
  await copiedFor(url, url);

  const [tone, sized] = await NATIVE_PROMISE.all([
    measure(url).catch(() => null),
    loadSize(url).catch(() => false),
  ]);

  settle(url, tone, sized);
};

const waitFor = async (loads: readonly Load[], ms: number): Promise<void> => {
  await NATIVE_PROMISE.race([
    NATIVE_PROMISE.all(
      loads.map(async (load) => {
        await load.done;
      })
    ),
    new NATIVE_PROMISE<void>((resolve) => {
      setTimeout(resolve, ms);
    }),
  ]);
};

const start = (url: string): void => {
  if (TONES.has(url) || LOADS.has(url) || TONES.size >= MAX_TONES) {
    return;
  }

  const done = loadTone(url);

  LOADS.set(url, { done, since: performance.now() });
};

const noteImages = (value: string): void => {
  for (const layer of argsOfList(value)) {
    const url = soleUrl(layer);

    if (url !== undefined) {
      start(url);
    }
  }
};

const readImages = function* readImages(
  ctx: RuleContext
): Generator<Promise<void> | undefined, void, undefined> {
  if (!KNOWN.has(ctx)) {
    KNOWN.add(ctx);
    READERS.add(new WeakRef(ctx));
  }

  const now = performance.now();
  const fresh = [...LOADS.values()].filter((load) => load.since + WAIT > now);

  if (fresh.length === 0) {
    return;
  }

  let last = 0;

  for (const load of fresh) {
    last = Math.max(last, load.since);
  }

  yield waitFor(fresh, last + WAIT - now);
};

const MARKS = new Map<string, Uint8Array | null>();

const drawnOf = async (
  bytes: Uint8Array<ArrayBuffer>,
  kind: "raster" | "svg"
): Promise<CanvasImageSource> => {
  if (kind === "raster") {
    return await createImageBitmap(new Blob([bytes]));
  }

  const img = DOC.createTag(document, "img");
  const url = URL.createObjectURL(new Blob([bytes], { type: "image/svg+xml" }));

  try {
    loadFrom(img, url);
    await img.decode();

    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
};

const loadMark = async (
  url: string,
  width: number,
  height: number
): Promise<Uint8Array | null> => {
  await copiedFor(url, `${width}x${height} ${url}`);

  const bytes = await bytesOf(url);
  const kind = bytes === null ? null : kindOf(bytes);

  if (
    bytes === null ||
    kind === null ||
    typeof OffscreenCanvas !== "function" ||
    width * height === 0 ||
    width * height > MAX_PIXELS
  ) {
    return null;
  }

  const picture = await drawnOf(bytes, kind);
  const paint = new OffscreenCanvas(width, height).getContext("2d", {
    willReadFrequently: true,
  });

  try {
    if (paint === null) {
      return null;
    }

    paint.drawImage(picture, 0, 0, width, height);
  } finally {
    if (picture instanceof ImageBitmap) {
      picture.close();
    }
  }

  const { data } = paint.getImageData(0, 0, width, height);
  const alphas = new Uint8Array(width * height);
  let drawn = false;

  for (let at = 0; at < alphas.length; at += 1) {
    alphas[at] = data[at * 4 + 3] ?? 0;
    drawn ||= alphas[at] !== 0;
  }

  return drawn ? alphas : null;
};

const settleMark = async (
  key: string,
  url: string,
  load: Promise<Uint8Array | null>
): Promise<void> => {
  const alphas = await load.catch(() => null);
  const since = LOADS.get(key)?.since ?? 0;

  LOADS.delete(key);
  MARKS.set(key, alphas);

  if (MISSED.delete(key) && since + LATE > performance.now()) {
    rescanReaders(url);
  }
};

const markAlpha = (
  layer: string,
  width: number,
  height: number
): Uint8Array | null | undefined => {
  const url = soleUrl(layer.trim());

  if (url === undefined) {
    return null;
  }

  const key = `${width}x${height} ${url}`;

  if (MARKS.has(key)) {
    return MARKS.get(key) ?? null;
  }

  if (!LOADS.has(key) && MARKS.size < MAX_TONES) {
    const since = performance.now();
    const done = settleMark(key, url, loadMark(url, width, height));

    MISSED.add(key);
    LOADS.set(key, { done, since });
  }

  return undefined;
};

const toneSamples = (layer: string): Rgba[] | null => {
  const url = soleUrl(layer);

  if (url === undefined) {
    return null;
  }

  const tone = TONES.get(url);

  if (tone === undefined) {
    start(url);
    MISSED.add(url);
    ASKED.add(url);
  }

  return tone === undefined || tone === null ? null : [...tone];
};

const gridOf = (layer: string): Grid | null => {
  const url = soleUrl(layer);
  const grid = url === undefined ? undefined : GRIDS.get(url);
  const size = url === undefined ? undefined : SIZES.get(url);

  return grid !== undefined &&
    size?.[0] === grid.width &&
    size[1] === grid.height
    ? grid
    : null;
};

const merge = (box: Box, cells: Uint8Array, from: number): void => {
  for (let channel = 0; channel < 3; channel += 1) {
    box.low[channel] = Math.min(
      box.low[channel] ?? BYTE,
      cells[from + channel] ?? 0
    );

    box.high[channel] = Math.max(
      box.high[channel] ?? 0,
      cells[from + 3 + channel] ?? 0
    );
  }
};

const windowTone = (grid: Grid, { x0, x1, y0, y1 }: Window): Rgba[] => {
  const solid = newBox();
  const soft = newBox();
  let clear = false;
  const left = Math.max(0, Math.floor(x0 / CELL));
  const right = Math.min(grid.cols - 1, Math.floor(x1 / CELL));
  const top = Math.max(0, Math.floor(y0 / CELL));
  const bottom = Math.min(
    Math.ceil(grid.height / CELL) - 1,
    Math.floor(y1 / CELL)
  );
  const { cells } = grid;

  for (let row = top; row <= bottom; row += 1) {
    for (let col = left; col <= right; col += 1) {
      const base = (row * grid.cols + col) * STRIDE;

      clear ||= cells[base + SEE_THROUGH] === 1;

      if (cells[base + SOLID] === 1) {
        merge(solid, cells, base);
        solid.alphas = [BYTE, BYTE];
      }

      if (cells[base + SOFT] === 1) {
        merge(soft, cells, base + 6);

        soft.alphas = [
          Math.min(soft.alphas[0] ?? BYTE, cells[base + 12] ?? 0),
          Math.max(soft.alphas[1] ?? 0, cells[base + 13] ?? 0),
        ];
      }
    }
  }

  return [...(clear ? [CLEAR] : []), ...cornersOf(solid), ...cornersOf(soft)];
};

const sizeOf = (layer: string): readonly [number, number] | null => {
  const url = soleUrl(layer);

  if (url === undefined) {
    return null;
  }

  if (!TONES.has(url)) {
    start(url);
    MISSED.add(url);
    ASKED.add(url);
  }

  return SIZES.get(url) ?? null;
};

const pathOf = (url: string): string => {
  try {
    return new URL(url, document.baseURI).pathname;
  } catch {
    return "";
  }
};

const naturalOf = (layer: string): Natural | null => {
  const size = sizeOf(layer);
  const url = soleUrl(layer) ?? "";

  if (
    size === null ||
    (size[0] !== DEFAULT_SIZE[0] && size[1] !== DEFAULT_SIZE[1])
  ) {
    return size === null ? null : { kind: "fixed", size };
  }

  const ratio = RATIOS.get(url);

  if (ratio === "loose") {
    return { kind: "loose", size };
  }

  if (ratio) {
    return { kind: "ratio", size: ratio };
  }

  return {
    kind: ratio === null || RASTER_FILE.test(pathOf(url)) ? "fixed" : "guessed",
    size,
  };
};

const STILLS = new Map<string, boolean>();

const DRAWINGS = new Map<string, Drawing | null>();

const schemedAs = (raw: string, scheme: string): string =>
  `data:image/svg+xml;base64,${btoa(
    raw.replace(SCHEMED, (_, asked: string) =>
      asked.toLowerCase() === scheme ? "@media all" : "@media not all"
    )
  )}`;

const ANY_SHADE: Drawing["tones"] = [
  [0, 0, 0],
  [BYTE, BYTE, BYTE],
];

const blurIn = (text: string): number => {
  const blur = Math.max(
    0,
    ...[...text.matchAll(DEVIATION)].flatMap((match) =>
      (match.groups?.amount ?? "")
        .trim()
        .split(/[\s,]+/u)
        .map(Number)
    )
  );

  return blur > 0 ? blur * filterGrowth(text) : blur;
};

const sizesIn = (text: string): Pick<Drawing, "sides" | "view"> => {
  const root = ROOT_TAG.exec(text)?.[0] ?? "";
  const box = VIEW_BOX.exec(root)?.groups?.box ?? "";
  const [wide = 0, tall = 0] = box
    .trim()
    .split(/[\s,]+/u)
    .slice(2)
    .map(Number);
  const own = SIDES_IN.exec(root)?.groups;
  const [across, down] = [Number(own?.wide), Number(own?.tall)];

  return {
    sides: across > 0 && down > 0 ? [across, down] : null,
    view: wide > 0 && tall > 0 ? [wide, tall] : null,
  };
};

const drawingOf = (bytes: Uint8Array): Drawing | null => {
  const text = new TextDecoder().decode(bytes);
  const plain = text.replace(SCHEMED, "");
  const raw = bytes.length > MAX_DRAWING ? "" : textOf(bytes, 0, bytes.length);
  const blur = blurIn(text);

  return bytes.length > MAX_DRAWING ||
    !text.includes("<svg") ||
    STIRRING_SVG.test(plain) ||
    Number.isNaN(blur)
    ? null
    : {
        blur,
        dark: plain === text ? null : schemedAs(raw, "dark"),
        data: schemedAs(raw, "light"),
        strength: 1,
        tones: ANY_SHADE,
        ...sizesIn(text),
      };
};

const UNMEASURED = { strength: 1, tones: ANY_SHADE };

const SHADE_SLACK = 13;

const FADED = 2;

const sparseTones = (data: Uint8ClampedArray): Drawing["tones"] => {
  const low = [BYTE, BYTE, BYTE];
  const high = [0, 0, 0];

  for (let at = 0; at < data.length; at += 4) {
    if ((data[at + 3] ?? 0) > FADED) {
      for (let channel = 0; channel < 3; channel += 1) {
        const level = data[at + channel] ?? 0;

        low[channel] = Math.min(low[channel] ?? 0, level);
        high[channel] = Math.max(high[channel] ?? 0, level);
      }
    }
  }

  return low.every((level, channel) => level <= (high[channel] ?? 0))
    ? [
        low.map((level) => Math.max(0, level - SHADE_SLACK)),
        high.map((level) => Math.min(BYTE, level + SHADE_SLACK)),
      ]
    : ANY_SHADE;
};

type Peak = { strength: number; tones: Drawing["tones"] | null };

const peakOf = async (
  bytes: Uint8Array<ArrayBuffer>,
  [wide, tall]: readonly [number, number]
): Promise<Peak> => {
  const side = Math.max(wide, tall);
  const scale = Math.min(STRENGTH_SIDE, Math.max(LEAST_SIDE, side)) / side;
  const width = Math.max(1, Math.round(wide * scale));
  const height = Math.max(1, Math.round(tall * scale));
  const picture = await drawnOf(bytes, "svg");
  const paint = new OffscreenCanvas(width, height).getContext("2d", {
    willReadFrequently: true,
  });

  if (paint === null) {
    return UNMEASURED;
  }

  paint.drawImage(picture, 0, 0, width, height);

  const { data } = paint.getImageData(0, 0, width, height);
  let most = 0;

  for (let at = 3; at < data.length; at += 4) {
    most = Math.max(most, data[at] ?? 0);
  }

  return {
    strength: Math.min(1, most / BYTE + STRENGTH_SLACK),
    tones: most > FADED ? sparseTones(data) : null,
  };
};

const AROUND = 2;

const widened = (
  text: string,
  [wide, tall]: readonly [number, number]
): Uint8Array<ArrayBuffer> => {
  const root = ROOT_TAG.exec(text)?.[0] ?? "";
  const [x = 0, y = 0] = (VIEW_BOX.exec(root)?.groups?.box ?? "")
    .trim()
    .split(/[\s,]+/u)
    .map(Number);
  const across = AROUND * 2 + 1;
  const box = [
    x - wide * AROUND,
    y - tall * AROUND,
    wide * across,
    tall * across,
  ].join(" ");

  return new TextEncoder().encode(
    text.replace(/<svg\b[^>]*>/iu, (tag) =>
      tag
        .replace(/\sviewBox\s*=\s*(?:"[^"]*"|'[^']*')/iu, "")
        .replace(/^<svg/iu, `<svg viewBox="${box}"`)
    )
  );
};

const spanOf = (one: Peak["tones"], other: Peak["tones"]): Drawing["tones"] =>
  one === null || other === null
    ? (one ?? other ?? ANY_SHADE)
    : [
        one[0].map((level, at) => Math.min(level, other[0][at] ?? level)),
        one[1].map((level, at) => Math.max(level, other[1][at] ?? level)),
      ];

const strengthOf = async (
  bytes: Uint8Array<ArrayBuffer>,
  text: string,
  sides: readonly [number, number]
): Promise<Pick<Drawing, "strength" | "tones">> => {
  const [own, around] = await NATIVE_PROMISE.all([
    peakOf(bytes, sides),
    peakOf(widened(text, sides), sides),
  ]);

  return {
    strength: Math.max(own.strength, around.strength),
    tones: spanOf(own.tones, around.tones),
  };
};

const sizedDrawing = async (
  bytes: Uint8Array<ArrayBuffer>
): Promise<Drawing | null> => {
  const drawing = drawingOf(bytes);

  if (
    drawing === null ||
    drawing.dark !== null ||
    typeof OffscreenCanvas !== "function"
  ) {
    return drawing;
  }

  const text = new TextDecoder().decode(bytes);
  const noisy = NOISE.test(text);
  const sides = drawing.view ?? (noisy ? drawing.sides : null);

  if (sides === null || !(noisy || drawing.blur > 0)) {
    return drawing;
  }

  const { strength, tones } = await strengthOf(bytes, text, sides).catch(
    () => UNMEASURED
  );

  return {
    ...drawing,
    strength: noisy ? Math.min(1, strength * NOISE_SLACK) : strength,
    tones,
  };
};

const nesting = (): string =>
  `<svg xmlns="${SVG_NS}" width="2" height="2"><foreignObject width="2" height="2"><div xmlns="${HTML_NS}" style="width:2px;height:2px;background:#000 url('data:image/svg+xml;base64,${btoa(`<svg xmlns="${SVG_NS}" width="2" height="2" data-at="${performance.now()}"><rect width="2" height="2" fill="#fff"/></svg>`)}') 0 0/100% 100%"></div></foreignObject></svg>`;

const NESTED: { drawn: Promise<boolean> | null } = { drawn: null };

const shadesOf = async (
  drawing: string,
  rows: readonly number[]
): Promise<number[]> => {
  const img = DOC.createTag(document, "img");
  const paint = DOC.createTag(document, "canvas").getContext("2d", {
    willReadFrequently: true,
  });

  loadFrom(
    img,
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawing)}`
  );

  await img.decode();

  if (paint === null) {
    return [];
  }

  paint.drawImage(img, 0, 0);

  return rows.map((row) => {
    const [r = -1, g, b, a] = paint.getImageData(1, row, 1, 1).data;

    return r === g && g === b && a === BYTE ? r : -1;
  });
};

const nestingDrawn = async (): Promise<boolean> => {
  const [shade] = await shadesOf(nesting(), [1]);

  return shade === BYTE;
};

const nested = async (): Promise<boolean> => {
  NESTED.drawn ??= nestingDrawn().catch(() => false);

  return await NESTED.drawn;
};

const SCHEMES: { asked: Promise<boolean> | null; followed: boolean } = {
  asked: null,
  followed: false,
};

const schemed = (): string => {
  const inner = `<svg xmlns="${SVG_NS}" width="2" height="2" data-at="${performance.now()}"><style>rect{fill:#000}@media (prefers-color-scheme:dark){rect{fill:#fff}}</style><rect width="2" height="2"/></svg>`;
  const boxes = ["light", "dark"]
    .map(
      (scheme) =>
        `<div style="color-scheme:${scheme};width:2px;height:2px;background:url('data:image/svg+xml;base64,${btoa(inner)}') 0 0/100% 100%"></div>`
    )
    .join("");

  return `<svg xmlns="${SVG_NS}" width="2" height="4"><foreignObject width="2" height="4"><div xmlns="${HTML_NS}">${boxes}</div></foreignObject></svg>`;
};

const schemeFollowed = async (): Promise<boolean> => {
  const [light, dark] = await shadesOf(schemed(), [1, 3]);

  return light === 0 && dark === BYTE;
};

const askScheme = async (): Promise<void> => {
  SCHEMES.asked ??= schemeFollowed().catch(() => false);
  SCHEMES.followed = await SCHEMES.asked;
};

const schemesFollowed = (): boolean => SCHEMES.followed;

const STILL_WAKES = new Map<string, Map<Element, () => void>>();

const whenStill = (url: string, el: Element, wake: () => void): void => {
  const wakes = STILL_WAKES.get(url) ?? new Map<Element, () => void>();

  wakes.set(el, wake);
  STILL_WAKES.set(url, wakes);
};

const wakeStill = (url: string): void => {
  const wakes = STILL_WAKES.get(url);

  STILL_WAKES.delete(url);

  for (const wake of wakes?.values() ?? []) {
    wake();
  }
};

const NOTHING_DRAWN: Drawing = {
  blur: 0,
  dark: null,
  data: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${SVG_NS}" width="1" height="1"></svg>`)}`,
  sides: [1, 1],
  strength: 0,
  tones: ANY_SHADE,
  view: null,
};

const loadStill = async (url: string, key: string): Promise<void> => {
  watchFetches();

  await copiedFor(url, key);

  const bytes = await bytesOf(url, AS_IMAGE).catch(() => null);
  const kind = bytes === null ? null : kindOf(bytes);
  const drawn =
    bytes === null || kind === "raster" || !(await nested())
      ? null
      : await sizedDrawing(bytes).catch(() => null);
  const drawing =
    kind === null &&
    drawn === null &&
    (await failsToLoad(url)) &&
    neverServed(url)
      ? NOTHING_DRAWN
      : drawn;

  if (drawing !== null && drawing.dark !== null) {
    await askScheme();
  }

  const since = LOADS.get(key)?.since ?? 0;

  LOADS.delete(key);
  STILLS.set(url, kind === "raster");
  DRAWINGS.set(url, drawing);
  wakeStill(url);

  if (MISSED.delete(key) && since + LATE > performance.now()) {
    rescanReaders(url);
  }
};

const stillAt = (url: string): boolean | undefined => {
  const key = `still ${url}`;

  if (!STILLS.has(url) && !LOADS.has(key) && STILLS.size < MAX_TONES) {
    const since = performance.now();

    MISSED.add(key);
    LOADS.set(key, { done: loadStill(url, key), since });
  }

  return STILLS.get(url);
};

const stillLoading = (url: string): boolean => LOADS.has(`still ${url}`);

const drawingAt = (url: string): Drawing | null | undefined => {
  if (stillAt(url) === undefined) {
    return undefined;
  }

  const drawing = DRAWINGS.get(url);

  return drawing === NOTHING_DRAWN && everServed(url) ? null : drawing;
};

const neverDrawn = (url: string): boolean => drawingAt(url) === NOTHING_DRAWN;

const vectorAt = (url: string): Drawing | null => {
  const drawing = drawingAt(url);

  return drawing === undefined || drawing === null || drawing.dark !== null
    ? null
    : drawing;
};

export type { Drawing, Grid, Natural };
export {
  askAnew,
  DATA_URL,
  drawingAt,
  neverDrawn,
  fetchedBytes,
  gridOf,
  imagesLoading,
  watchFetches,
  naturalOf,
  LATE,
  markAlpha,
  awaitsPicture,
  noteImages,
  pageCopy,
  pause,
  readImages,
  schemesFollowed,
  servedTwice,
  sizeOf,
  stillAt,
  stillLoading,
  whenRead,
  whenStill,
  soleUrl,
  toneSamples,
  vectorAt,
  windowTone,
};
