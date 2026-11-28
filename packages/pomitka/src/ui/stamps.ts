import { DOC } from "../core/doc";
import type { Theme } from "./tokens";

type Paint2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

type Surface2D = {
  readonly dpr: number;
  readonly space: PredefinedColorSpace;
  readonly theme: Theme;
  readonly fonts: boolean;
};

type Stamp = {
  readonly image: HTMLCanvasElement | OffscreenCanvas;
  readonly inset: number;
};

type Stamps = {
  readonly get: (
    surface: Surface2D,
    key: string,
    size: { readonly w: number; readonly h: number; readonly pad: number },
    paint: (ctx: Paint2D) => void
  ) => Stamp | null;
  readonly clear: () => void;
};

const STAMP_LIMIT = 256;

const canvasOf = (
  width: number,
  height: number
): HTMLCanvasElement | OffscreenCanvas => {
  if (typeof OffscreenCanvas === "function") {
    return new OffscreenCanvas(width, height);
  }

  const canvas = DOC.createElement(document, "canvas");

  canvas.width = width;
  canvas.height = height;

  return canvas;
};

const createStamps = (limit: number = STAMP_LIMIT): Stamps => {
  const cache = new Map<string, Stamp>();
  let epoch = "";

  const clear = () => {
    cache.clear();
  };

  const get: Stamps["get"] = (surface, key, size, paint) => {
    const next = `${surface.dpr} ${surface.space} ${surface.theme} ${surface.fonts}`;

    if (next !== epoch) {
      clear();
      epoch = next;
    }

    const hit = cache.get(key);

    if (hit !== undefined) {
      cache.delete(key);
      cache.set(key, hit);

      return hit;
    }

    const inset = Math.ceil(size.pad * surface.dpr);
    const width = Math.ceil(size.w * surface.dpr) + inset * 2;
    const height = Math.ceil(size.h * surface.dpr) + inset * 2;

    if (width <= 0 || height <= 0) {
      return null;
    }

    const image = canvasOf(width, height);
    const ctx = image.getContext("2d", { colorSpace: surface.space });

    if (ctx === null) {
      return null;
    }

    ctx.translate(inset, inset);
    ctx.scale(surface.dpr, surface.dpr);
    paint(ctx);

    if (cache.size >= limit) {
      const [oldest] = cache.keys();

      if (oldest !== undefined) {
        cache.delete(oldest);
      }
    }

    const stamp = { image, inset };

    cache.set(key, stamp);

    return stamp;
  };

  return { clear, get };
};

const blit = (
  ctx: CanvasRenderingContext2D,
  stamp: Stamp,
  x: number,
  y: number
): void => {
  const matrix = ctx.getTransform();
  const left = matrix.a * x + matrix.c * y + matrix.e;
  const top = matrix.b * x + matrix.d * y + matrix.f;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  ctx.drawImage(
    stamp.image,
    Math.round(left) - stamp.inset,
    Math.round(top) - stamp.inset
  );

  ctx.restore();
};

export type { Paint2D, Stamp, Stamps, Surface2D };
export { blit, createStamps };
