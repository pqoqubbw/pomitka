const ROW = 32;
const HEAD_H = 36;
const LIST_SHARE = 0.5;
const BAR_STACK = 76;
const PAGE_CHIP_H = 18;

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const LAYOUT = "cubic-bezier(0.32, 0.72, 0, 1)";
const FADE_OUT = "ease-out";
const FAST = 100;
const BASE = 150;
const SLOW = 200;
const HEIGHT_MIN = 160;
const HEIGHT_MAX = 240;
const HEIGHT_FROM = 140;
const HEIGHT_PER_PX = 0.25;
const GROW = 200;
const SHRINK = 180;
const SPIN = 800;
const BUSY_DELAY = 150;
const BUSY_HOLD = 300;
const COPIED = 1500;
const QUICK = 150;
const ENTER_SCALE = 0.97;
const EXIT_SCALE = 0.98;
const CHIP_SCALE = 0.95;
const PRESS_SCALE = 0.97;
const ROLL_EM = 0.3;
const ROLL_BLUR = 1;

const heightMs = (delta: number): number =>
  Math.min(
    HEIGHT_MAX,
    Math.max(HEIGHT_MIN, HEIGHT_FROM + Math.abs(delta) * HEIGHT_PER_PX)
  );

export {
  BAR_STACK,
  BASE,
  BUSY_DELAY,
  BUSY_HOLD,
  CHIP_SCALE,
  COPIED,
  EASE,
  ENTER_SCALE,
  EXIT_SCALE,
  FADE_OUT,
  FAST,
  GROW,
  HEAD_H,
  LAYOUT,
  LIST_SHARE,
  PAGE_CHIP_H,
  PRESS_SCALE,
  QUICK,
  ROLL_BLUR,
  ROLL_EM,
  ROW,
  SHRINK,
  SLOW,
  SPIN,
  heightMs,
};
