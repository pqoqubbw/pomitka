import {
  BASE,
  DRAG_DECELERATION,
  DRAG_SAMPLE_MS,
  HEIGHT_MAX,
} from "../metrics";
import { nearest } from "../shell/corner";
import type { Corner } from "../shell/types";

type Point = { readonly x: number; readonly y: number };

type Sample = Point & { readonly t: number };

const ZERO: Point = { x: 0, y: 0 };
const EASE_SLOPE = 1 / 0.22;

const project = (velocity: number): number =>
  ((velocity / 1000) * DRAG_DECELERATION) / (1 - DRAG_DECELERATION);

const freshOf = (samples: readonly Sample[], now: number): Sample[] =>
  samples.filter((sample) => now - sample.t <= DRAG_SAMPLE_MS);

const velocityOf = (samples: readonly Sample[], now: number): Point => {
  const fresh = freshOf(samples, now);
  const [first] = fresh;
  const last = fresh.at(-1);

  if (first === undefined || last === undefined || last.t <= first.t) {
    return ZERO;
  }

  const span = (last.t - first.t) / 1000;

  return { x: (last.x - first.x) / span, y: (last.y - first.y) / span };
};

const aimOf = (
  centre: Point,
  velocity: Point,
  width: number,
  height: number
): Corner =>
  nearest(
    centre.x + project(velocity.x),
    centre.y + project(velocity.y),
    width,
    height
  );

const snapMs = (from: Point, velocity: Point): number => {
  const distance = Math.hypot(from.x, from.y);
  const toward =
    distance === 0
      ? 0
      : -(velocity.x * from.x + velocity.y * from.y) / distance / 1000;

  return toward <= 0
    ? HEIGHT_MAX
    : Math.min(HEIGHT_MAX, Math.max(BASE, (EASE_SLOPE * distance) / toward));
};

export type { Point, Sample };
export { ZERO, aimOf, freshOf, project, snapMs, velocityOf };
