import { DOC } from "./doc";
import { holdRechecks } from "./later";
import type { Box, Size } from "./picture";
import { createSlicer } from "./schedule";

type Shades = {
  alpha: number;
  tones: readonly [readonly number[], readonly number[]];
};

type Reading = { shades: Shades | null | undefined; wakes: Set<() => void> };

const BYTE = 255;

const BAND = 65_536;

const MAX_READ = 12_000_000;

const MAX_READINGS = 256;

const CLOCK = 32;

const FADED = 2;

const OVERSHOOT = 0.2;

const ROUNDING = 2;

const READINGS = new Map<string, Reading>();

const slackOf = (alpha: number): number =>
  Math.ceil((ROUNDING * BYTE) / Math.max(1, alpha));

const read = async (
  source: CanvasImageSource,
  { height: tall, left, top: above, width: wide }: Box
): Promise<Shades | null> => {
  const rows = Math.max(1, Math.floor(BAND / wide));
  const canvas = DOC.createTag(document, "canvas");
  const slicer = createSlicer();
  const low = [BYTE, BYTE, BYTE];
  const high = [0, 0, 0];
  let least = BYTE;
  let most = 0;

  canvas.width = wide;
  canvas.height = rows;

  const paint = canvas.getContext("2d", { willReadFrequently: true });

  if (paint === null) {
    return null;
  }

  for (let top = 0; top < tall; top += rows) {
    const count = Math.min(rows, tall - top);

    paint.clearRect(0, 0, wide, rows);
    paint.drawImage(source, left, above + top, wide, count, 0, 0, wide, count);

    const { data } = paint.getImageData(0, 0, wide, count);

    for (let at = 0; at < data.length; at += 4) {
      const alpha = data[at + 3] ?? 0;

      most = Math.max(most, alpha);

      if (alpha > FADED) {
        least = Math.min(least, alpha);

        for (let channel = 0; channel < 3; channel += 1) {
          const level = data[at + channel] ?? 0;

          low[channel] = Math.min(low[channel] ?? 0, level);
          high[channel] = Math.max(high[channel] ?? 0, level);
        }
      }
    }

    if (slicer.due(CLOCK)) {
      // eslint-disable-next-line no-await-in-loop
      await slicer.pause();
    }
  }

  const slack = slackOf(least);
  const pads = low.map(
    (level, channel) =>
      slack + Math.max(0, (high[channel] ?? 0) - level) * OVERSHOOT
  );

  return {
    alpha: Math.min(1, (most * (1 + OVERSHOOT) + ROUNDING) / BYTE),
    tones: [
      low.map((level, channel) => Math.max(0, level - (pads[channel] ?? 0))),
      high.map((level, channel) =>
        Math.min(BYTE, level + (pads[channel] ?? 0))
      ),
    ],
  };
};

const readInto = async (
  reading: Reading,
  source: CanvasImageSource,
  crop: Box,
  release: () => void
): Promise<void> => {
  reading.shades = await read(source, crop).catch(() => null);
  release();

  const { wakes } = reading;

  reading.wakes = new Set();

  for (const wake of wakes) {
    wake();
  }
};

const shadesOf = (
  url: string,
  source: CanvasImageSource,
  size: Size,
  wake: (() => void) | undefined,
  part?: Box
): Shades | null | undefined => {
  const crop = part ?? { height: size[1], left: 0, top: 0, width: size[0] };

  if (crop.width * crop.height > MAX_READ || crop.width > BAND) {
    return null;
  }

  const key = `${url}|${crop.left}|${crop.top}|${crop.width}|${crop.height}`;
  const known = READINGS.get(key);

  if (known !== undefined) {
    if (known.shades === undefined && wake !== undefined) {
      known.wakes.add(wake);
    }

    return known.shades;
  }

  if (READINGS.size >= MAX_READINGS) {
    READINGS.clear();
  }

  const reading: Reading = {
    shades: undefined,
    wakes: new Set(wake === undefined ? [] : [wake]),
  };

  READINGS.set(key, reading);
  void readInto(reading, source, crop, holdRechecks());

  return undefined;
};

export type { Shades };
export { shadesOf };
