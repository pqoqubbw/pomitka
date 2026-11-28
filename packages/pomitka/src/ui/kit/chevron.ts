import { glyphOf } from "../glyph";
import {
  ICON_CHEVRON_DOWN,
  ICON_CHEVRON_LEFT,
  ICON_CHEVRON_RIGHT,
  ICON_CHEVRON_UP,
} from "../icon-data";
import type { Glyph } from "../icon-data";

type Direction = "up" | "down" | "left" | "right";

const CHEVRONS: Readonly<Record<Direction, Glyph>> = {
  down: ICON_CHEVRON_DOWN,
  left: ICON_CHEVRON_LEFT,
  right: ICON_CHEVRON_RIGHT,
  up: ICON_CHEVRON_UP,
};

const SIZE = 10;

const chevronOf = (direction: Direction): SVGSVGElement => {
  const glyph = CHEVRONS[direction];

  if (direction === "left" || direction === "right") {
    return glyphOf(glyph, SIZE, "glyph k-chev");
  }

  const svg = glyphOf(
    glyph,
    Math.round((SIZE * glyph.box[3] * 1000) / glyph.box[2]) / 1000,
    "glyph k-chev"
  );

  svg.setAttribute("width", String(SIZE));

  return svg;
};

export type { Direction };
export { chevronOf };
