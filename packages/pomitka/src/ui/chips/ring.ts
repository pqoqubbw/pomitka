import { IGNORED_RING, TIER } from "../tiers";
import type { TierId } from "../tiers";
import type { Role } from "../token-data";
import { colorOf } from "../tokens";
import type { Theme } from "../tokens";

type Tone = TierId | "ignored";

const RING_W = 1.5;
const RING_OFF = 4.75;
const RING_OUT: number = RING_OFF + RING_W / 2;
const HALO_W = 3.5;
const HALO_OFF: number = RING_OUT + HALO_W / 2;
const HALO_OUT: number = RING_OUT + HALO_W;
const HALO_ALPHA: Readonly<Record<Theme, number>> = { dark: 0.32, light: 0.16 };
const TONES: readonly Tone[] = ["ignored", "improve", "review", "certain"];

const roleOf = (tone: Tone): Role =>
  tone === "ignored" ? IGNORED_RING : TIER[tone].color;

const ringColor = (
  tone: Tone,
  theme: Theme,
  wide: boolean,
  forced: boolean,
  lit: boolean
): string => {
  if (forced) {
    return lit ? "Highlight" : "CanvasText";
  }

  return colorOf(roleOf(tone), theme, wide);
};

const haloColor = (tone: Tone, theme: Theme, wide: boolean): string =>
  colorOf(roleOf(tone), theme, wide, HALO_ALPHA[theme]);

export type { Tone };
export {
  HALO_OFF,
  HALO_OUT,
  HALO_W,
  RING_OFF,
  RING_OUT,
  RING_W,
  TONES,
  haloColor,
  ringColor,
};
