import type { RuleContext } from "../types";
import { recheckQuietly } from "./later";

type Axis = "x" | "y";

type Doors = Record<Axis, WeakMap<Element, IntersectionObserver>> & {
  wakes: WeakMap<Element, number>;
};

const DOORS = new WeakMap<RuleContext, Doors>();

const MAX_WAKES = 3;

const MIDDLE: Record<Axis, string> = { x: "0px -40%", y: "-40% 0px" };

const doorsOf = (ctx: RuleContext): Doors => {
  const doors = DOORS.get(ctx) ?? {
    wakes: new WeakMap(),
    x: new WeakMap(),
    y: new WeakMap(),
  };

  DOORS.set(ctx, doors);

  return doors;
};

const doorOf = (
  ctx: RuleContext,
  port: Element,
  axis: Axis
): IntersectionObserver => {
  const doors = doorsOf(ctx);
  const known = doors[axis].get(port);

  if (known !== undefined) {
    return known;
  }

  const home = new WeakRef(ctx);

  const door = new IntersectionObserver(
    (entries, self) => {
      const at = home.deref();

      if (at === undefined) {
        self.disconnect();

        return;
      }

      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) {
          const { wakes } = doorsOf(at);

          wakes.set(target, (wakes.get(target) ?? 0) + 1);
          self.unobserve(target);
          recheckQuietly(at, 0, target);
        }
      }
    },
    { root: port, rootMargin: MIDDLE[axis] }
  );

  doors[axis].set(port, door);

  return door;
};

const wakeInMiddle = (
  ctx: RuleContext,
  port: Element,
  text: Element,
  axis: Axis
): void => {
  if ((doorsOf(ctx).wakes.get(text) ?? 0) < MAX_WAKES) {
    doorOf(ctx, port, axis).observe(text);
  }
};

export { wakeInMiddle };
