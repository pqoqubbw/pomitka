import { MONO_STACK, SANS_STACK } from "../fonts";
import { drawGlyph } from "../glyph";
import { GROUP } from "../groups";
import type { GroupId } from "../groups";
import type { Glyph } from "../icon-data";
import { TILE } from "../kit/tile";
import type { ChipSpec } from "../overlay";
import { createStamps } from "../stamps";
import type { Paint2D, Stamp, Stamps } from "../stamps";
import { IGNORED } from "../tiers";
import type { Role } from "../token-data";
import { colorOf } from "../tokens";
import type { Theme } from "../tokens";
import { RING_OUT } from "./ring";

type Tile = {
  readonly group: GroupId;
  readonly hollow: boolean;
  readonly key: string | null;
  readonly ignored?: boolean;
};

type ChipLayout = {
  readonly tiles: readonly Tile[];
  readonly label: string | null;
  readonly font: string;
  readonly more: number;
  readonly w: number;
  readonly key: string;
};

type Look2D = {
  readonly theme: Theme;
  readonly wide: boolean;
  readonly forced: boolean;
  readonly ink: string;
  readonly paper: string;
};

type Measure = (font: string, text: string) => number;

type ChipStamps = {
  readonly get: (
    ctx: Look2D & { readonly dpr: number },
    layout: ChipLayout
  ) => Stamp | null;
  readonly clear: () => void;
};

const CHIP_H: number = TILE.size;
const CHIP_R: number = TILE.radius;
const CHIP_PAD = 2;
const CHIP_GAP = 6;
const CHIP_CLEAR = 4;
const CHIP_REACH: number = RING_OUT + CHIP_GAP + CHIP_H;
const CHIP_SLOP_X = 4;
const CHIP_SLOP_Y = 6;
const MAX_TILES = 4;
const LABEL_PAD = 7;
const LABEL_MAX = 288;
const LABEL_LINE = 12;
const MORE_SIZE = 10;
const MORE_TRACKING = "-0.2px";
const TRACKING = "0px";
const RENDERING = "geometricPrecision";
const SANS = `500 12px ${SANS_STACK}`;
const MONO = `500 12px ${MONO_STACK}`;
const MORE = `500 ${MORE_SIZE}px ${MONO_STACK}`;
const ELLIPSIS = "…";
const DIGIT = /\d/gu;
const LETTER = /\p{L}/gu;
const RATIOS = 3;
const LAYOUTS = new WeakMap<
  readonly ChipSpec[],
  { readonly epoch: number; readonly layout: ChipLayout | null }
>();
const BASELINES = new Map<string, number>();
let epoch = 0;

const isNumeric = (text: string): boolean => {
  const digits = text.match(DIGIT)?.length ?? 0;

  return digits > 0 && digits >= (text.match(LETTER)?.length ?? 0);
};

const fitText = (text: string, font: string, measure: Measure): string => {
  if (measure(font, text) <= LABEL_MAX) {
    return text;
  }

  let end = text.length;

  while (
    end > 1 &&
    measure(font, `${text.slice(0, end).trimEnd()}${ELLIPSIS}`) > LABEL_MAX
  ) {
    end -= 1;
  }

  return `${text.slice(0, end).trimEnd()}${ELLIPSIS}`;
};

const tileKey = (tile: Tile): string =>
  `${tile.ignored === true ? "i" : ""}${tile.hollow ? "o" : ""}${tile.group}`;

const tilesOf = (chips: readonly ChipSpec[]): Tile[] => {
  const tiles: Tile[] = [];

  for (const { group, hollow, key } of chips) {
    if (group !== null) {
      tiles.push({ group, hollow, key });
    }
  }

  return tiles;
};

const build = (
  chips: readonly ChipSpec[],
  measure: Measure
): ChipLayout | null => {
  const [first] = chips;

  if (first === undefined) {
    return null;
  }

  const found = tilesOf(chips);
  const [only] = found;
  const ignored = found.length === 1 && only?.hollow === true;
  const all = ignored ? [{ ...only, hollow: false, ignored: true }] : found;
  const tiles = all.slice(0, MAX_TILES);
  const more = all.length - tiles.length;
  const solo = all.length === 1;
  const own = all.length === 0 || solo ? first.text : null;
  const text = ignored ? IGNORED.label : own;
  const font = text !== null && isNumeric(text) ? MONO : SANS;
  const label = text === null ? null : fitText(text, font, measure);
  const textW = label === null ? 0 : measure(font, label) + LABEL_PAD * 2;

  return {
    font,
    key: `${tiles.map(tileKey).join(",")}\u0000${label ?? ""}\u0000${more}`,
    label,
    more,
    tiles,
    w: tiles.length * CHIP_H + textW + (more > 0 ? CHIP_H : 0),
  };
};

const layoutChip = (
  chips: readonly ChipSpec[],
  measure: Measure
): ChipLayout | null => {
  const hit = LAYOUTS.get(chips);

  if (hit !== undefined && hit.epoch === epoch) {
    return hit.layout;
  }

  const layout = build(chips, measure);

  LAYOUTS.set(chips, { epoch, layout });

  return layout;
};

const soloOf = (layout: ChipLayout): ChipLayout | null => {
  const [tile] = layout.tiles;

  return tile === undefined
    ? null
    : {
        font: SANS,
        key: tileKey(tile),
        label: null,
        more: 0,
        tiles: [tile],
        w: CHIP_H,
      };
};

const baselineOf = (ctx: Paint2D, font: string, line: number): number => {
  const known = BASELINES.get(font);

  if (known !== undefined) {
    return known;
  }

  ctx.font = font;

  const metrics = ctx.measureText("0");
  const ascent = metrics.fontBoundingBoxAscent;
  const value =
    (CHIP_H - line) / 2 +
    Math.floor((line - (ascent + metrics.fontBoundingBoxDescent)) / 2) +
    ascent;

  BASELINES.set(font, value);

  return value;
};

const segment = (
  ctx: Paint2D,
  x: number,
  w: number,
  first: boolean,
  last: boolean
): void => {
  const left = first ? CHIP_R : 0;
  const right = last ? CHIP_R : 0;

  ctx.beginPath();
  ctx.roundRect(x, 0, w, CHIP_H, [left, right, right, left]);
};

type Tone = {
  readonly fill: Role;
  readonly ink: Role;
  readonly icon: Glyph;
  readonly hollow: boolean;
};

const toneOf = (tile: Tile): Tone => {
  const group = GROUP[tile.group];

  if (tile.ignored === true) {
    return {
      fill: IGNORED.tile,
      hollow: false,
      icon: IGNORED.icon,
      ink: IGNORED.ink,
    };
  }

  if (tile.hollow) {
    return {
      fill: "--color-bg-subtle",
      hollow: true,
      icon: group.icon,
      ink: "--color-fg-muted",
    };
  }

  return { fill: group.tile, hollow: false, icon: group.icon, ink: group.ink };
};

const paintTile = (
  ctx: Paint2D,
  tile: Tile,
  x: number,
  edges: readonly [boolean, boolean],
  look: Look2D
): void => {
  const { forced, theme, wide } = look;
  const color = (role: Role) => colorOf(role, theme, wide);
  const [first, last] = edges;
  const tone = toneOf(tile);
  const [back, front] = tone.hollow
    ? [look.paper, look.ink]
    : [look.ink, look.paper];

  ctx.fillStyle = forced ? back : color(tone.fill);
  segment(ctx, x, CHIP_H, first, last);
  ctx.fill();

  if (tone.hollow) {
    const line = 1 / (ctx.getTransform().a || 1);
    const half = line / 2;
    const left = first ? CHIP_R - half : 0;
    const right = last ? CHIP_R - half : 0;

    ctx.lineWidth = line;
    ctx.strokeStyle = forced ? look.ink : color("--color-border-strong");
    ctx.beginPath();

    ctx.roundRect(x + half, half, CHIP_H - line, CHIP_H - line, [
      left,
      right,
      right,
      left,
    ]);

    ctx.stroke();
  }

  const inset = (CHIP_H - TILE.glyph) / 2;

  drawGlyph(
    ctx,
    tone.icon,
    x + inset,
    inset,
    TILE.glyph,
    forced ? front : color(tone.ink)
  );
};

const drawChip = (ctx: Paint2D, layout: ChipLayout, look: Look2D): void => {
  const { forced, theme, wide } = look;
  const fill = forced ? look.ink : colorOf("--color-fg", theme, wide);
  const text = forced ? look.paper : colorOf("--color-fg-inverse", theme, wide);
  const count =
    layout.tiles.length +
    (layout.label === null ? 0 : 1) +
    (layout.more > 0 ? 1 : 0);
  let x = 0;
  let index = 0;
  const unit = ctx.getTransform().a || 1;

  ctx.textRendering = RENDERING;

  if (!forced) {
    ctx.save();
    ctx.shadowColor = colorOf("--color-shade-4", theme, wide);
    ctx.shadowOffsetY = unit;
    ctx.shadowBlur = unit;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(0, 0, layout.w, CHIP_H, CHIP_R);
    ctx.fill();
    ctx.restore();
  }

  for (const tile of layout.tiles) {
    paintTile(ctx, tile, x, [index === 0, index === count - 1], look);
    x += CHIP_H;
    index += 1;
  }

  if (layout.label !== null) {
    const w = layout.w - x - (layout.more > 0 ? CHIP_H : 0);

    ctx.fillStyle = fill;
    segment(ctx, x, w, index === 0, index === count - 1);
    ctx.fill();
    ctx.font = layout.font;
    ctx.letterSpacing = TRACKING;
    ctx.fillStyle = text;

    ctx.fillText(
      layout.label,
      x + LABEL_PAD,
      baselineOf(ctx, layout.font, LABEL_LINE) + 0.5
    );

    x += w;
    index += 1;
  }

  if (layout.more > 0) {
    const label = `+${layout.more}`;

    ctx.fillStyle = fill;
    segment(ctx, x, CHIP_H, index === 0, true);
    ctx.fill();
    ctx.font = MORE;
    ctx.letterSpacing = MORE_TRACKING;
    ctx.fillStyle = text;

    ctx.fillText(
      label,
      x + (CHIP_H - ctx.measureText(label).width) / 2,
      baselineOf(ctx, MORE, MORE_SIZE)
    );
  }

  if (!forced) {
    const line = 1 / unit;
    const half = line / 2;

    ctx.lineWidth = line;
    ctx.strokeStyle = colorOf("--color-shade-6", theme, wide);
    ctx.beginPath();
    ctx.roundRect(half, half, layout.w - line, CHIP_H - line, CHIP_R - half);
    ctx.stroke();
  }
};

const createChipStamps = (): ChipStamps => {
  const byRatio = new Map<number, Stamps>();

  const get: ChipStamps["get"] = (look, layout) => {
    let stamps = byRatio.get(look.dpr);

    if (stamps === undefined) {
      if (byRatio.size >= RATIOS) {
        const [oldest] = byRatio.keys();

        if (oldest !== undefined) {
          byRatio.delete(oldest);
        }
      }

      stamps = createStamps();
    } else {
      byRatio.delete(look.dpr);
    }

    byRatio.set(look.dpr, stamps);

    return stamps.get(
      {
        dpr: look.dpr,
        space: look.wide ? "display-p3" : "srgb",
        theme: look.theme,
      },
      look.forced
        ? `${layout.key}\u0000${look.ink}\u0000${look.paper}`
        : layout.key,
      { h: CHIP_H, pad: CHIP_PAD, w: layout.w },
      (ctx) => {
        drawChip(ctx, layout, look);
      }
    );
  };

  const clear = () => {
    byRatio.clear();
    BASELINES.clear();
    epoch += 1;
  };

  return { clear, get };
};

export type { ChipLayout, ChipStamps };
export {
  CHIP_CLEAR,
  CHIP_GAP,
  CHIP_H,
  CHIP_REACH,
  CHIP_SLOP_X,
  CHIP_SLOP_Y,
  createChipStamps,
  isNumeric,
  layoutChip,
  soloOf,
};
