const ROW = 32;
const ROW_RADIUS = 8;
const LIST_SHARE = 0.5;
const BADGE = 32;
const BADGE_EDGE = 16;
const BADGE_STACK: number = BADGE + BADGE_EDGE * 2;
const DRAG_SLOP = 5;
const DRAG_SLOP_TOUCH = 8;
const DRAG_SAMPLE_MS = 100;
const DRAG_DECELERATION = 0.999;
const ROLL_PX = 14;
const DIP_PX = 1;
const DIP_AT = 0.3;

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_SLOPE: number = 1 / 0.22;
const LAYOUT = "cubic-bezier(0.32, 0.72, 0, 1)";
const FADE_OUT = "ease-out";
const FAST = 100;
const BASE = 150;
const SLOW = 200;
const SNAP_MAX = 240;
const GROW = 200;
const SHRINK = 180;
const COPIED = 1500;
const FRAME = 16;
const QUICK = 150;
const DRAW = 240;
const SWAP_SCALE = 0.25;
const SWAP_BLUR = 2;
const ENTER_SCALE = 0.97;
const EXIT_SCALE = 0.98;
const CHIP_SCALE = 0.95;
const PRESS_SCALE = 0.97;

export {
  BADGE,
  BADGE_EDGE,
  BADGE_STACK,
  BASE,
  CHIP_SCALE,
  COPIED,
  DIP_AT,
  DIP_PX,
  DRAW,
  DRAG_DECELERATION,
  DRAG_SAMPLE_MS,
  DRAG_SLOP,
  DRAG_SLOP_TOUCH,
  EASE,
  EASE_SLOPE,
  ENTER_SCALE,
  EXIT_SCALE,
  FADE_OUT,
  FAST,
  FRAME,
  GROW,
  LAYOUT,
  LIST_SHARE,
  PRESS_SCALE,
  QUICK,
  ROLL_PX,
  ROW,
  ROW_RADIUS,
  SHRINK,
  SLOW,
  SNAP_MAX,
  SWAP_BLUR,
  SWAP_SCALE,
};
