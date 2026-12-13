import { DOC } from "./doc";

type Paint = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const freshPaint = (): Paint | null => {
  if (typeof OffscreenCanvas === "function") {
    return new OffscreenCanvas(1, 1).getContext("2d", {
      willReadFrequently: true,
    });
  }

  return DOC.createTag(document, "canvas").getContext("2d", {
    willReadFrequently: true,
  });
};

export type { Paint };
export { freshPaint };
