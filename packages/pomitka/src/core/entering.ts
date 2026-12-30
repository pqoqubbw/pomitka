import type { RuleContext } from "../types";
import { playingOn } from "./animated";
import { reachStop } from "./cover";
import { DOC } from "./doc";
import { guarded, recheckQuietly } from "./later";

type Axis = "x" | "y";

type Doors = Record<Axis, WeakMap<Element, IntersectionObserver>> & {
  gates: WeakMap<Element, Gate>;
  riders: WeakMap<Element, Rider>;
  wakes: WeakMap<Element, number>;
};

type Gate = { port: WeakRef<Element>; riders: Set<Rider>; ticks: boolean };

type Rider = {
  axis: Axis;
  carrier: WeakRef<Element>;
  left: number;
  text: WeakRef<Element>;
};

type Lap = { runs: boolean; time: number };

const DOORS = new WeakMap<RuleContext, Doors>();

const MAX_WAKES = 8;

const MIDDLE: Record<Axis, string> = { x: "0px -40%", y: "-40% 0px" };

const LAPS = 2;

const LOOKS = 40;

const MIN_LOOK_MS = 16;

const MAX_LOOK_MS = 250;

const PAUSED_LOOK_MS = 1000;

const INSET = 0.15;

const doorsOf = (ctx: RuleContext): Doors => {
  const doors = DOORS.get(ctx) ?? {
    gates: new WeakMap(),
    riders: new WeakMap(),
    wakes: new WeakMap(),
    x: new WeakMap(),
    y: new WeakMap(),
  };

  DOORS.set(ctx, doors);

  return doors;
};

const wake = (ctx: RuleContext, text: Element): void => {
  const { wakes } = doorsOf(ctx);

  wakes.set(text, (wakes.get(text) ?? 0) + 1);
  recheckQuietly(ctx, 0, text);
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
          self.unobserve(target);
          wake(at, target);
        }
      }
    },
    { root: port, rootMargin: MIDDLE[axis] }
  );

  doors[axis].set(port, door);

  return door;
};

const lapOf = (carrier: Element): Lap | null => {
  let time = 0;
  let runs = false;

  for (const { effect, playbackRate, playState } of playingOn(carrier)) {
    const timing = effect?.getComputedTiming();

    if (timing?.iterations === Number.POSITIVE_INFINITY && playbackRate !== 0) {
      runs ||= playState === "running";

      time = Math.max(
        time,
        (Number(timing.duration) + Math.max(0, timing.delay ?? 0)) /
          Math.abs(playbackRate)
      );
    }
  }

  return time > 0 ? { runs, time } : null;
};

const lookEvery = ({ runs, time }: Lap): number =>
  runs
    ? Math.min(MAX_LOOK_MS, Math.max(MIN_LOOK_MS, time / LOOKS))
    : PAUSED_LOOK_MS;

const inMiddle = (text: Element, port: Element, axis: Axis): boolean => {
  const { height, left, top, width } = text.getBoundingClientRect();
  const page = port === DOC.documentElement(document);
  const wide = page ? innerWidth : port.clientWidth;
  const tall = page ? innerHeight : port.clientHeight;
  const across = axis === "x" ? wide * INSET : 0;
  const down = axis === "y" ? tall * INSET : 0;

  return [-1, 1].every(
    (side) =>
      reachStop(
        text,
        new DOMRect(
          left + width / 2 + across * side,
          top + height / 2 + down * side,
          1,
          1
        )
      ) === null
  );
};

const look = (ctx: RuleContext, gate: Gate, waited: number): void => {
  const port = gate.port.deref();
  const laps = new Map<Element, Lap | null>();
  const { riders } = doorsOf(ctx);
  let wait = PAUSED_LOOK_MS;

  gate.ticks = false;

  if (port?.isConnected !== true || ctx.over?.() === true) {
    gate.riders.clear();

    return;
  }

  for (const rider of gate.riders) {
    const carrier = rider.carrier.deref();
    const text = rider.text.deref();
    const known = carrier && laps.get(carrier);
    const lap = carrier && known === undefined ? lapOf(carrier) : known;

    if (carrier) {
      laps.set(carrier, lap ?? null);
    }

    if (!lap || text?.isConnected !== true || rider.left <= 0) {
      gate.riders.delete(rider);

      if (text) {
        riders.delete(text);
      }

      continue;
    }

    if (lap.runs) {
      rider.left -= waited;
    }

    if (lap.runs && inMiddle(text, port, rider.axis)) {
      gate.riders.delete(rider);
      riders.delete(text);
      wake(ctx, text);
    } else {
      wait = Math.min(wait, lookEvery(lap));
    }
  }

  if (gate.riders.size > 0) {
    lookAgain(ctx, gate, wait);
  }
};

const lookAgain = (ctx: RuleContext, gate: Gate, wait: number): void => {
  gate.ticks = true;

  window.setTimeout(
    guarded(ctx, () => {
      look(ctx, gate, wait);
    }),
    wait
  );
};

const wakeInMiddle = (
  ctx: RuleContext,
  port: Element,
  text: Element,
  { axis, carrier }: { axis: Axis; carrier: Element }
): void => {
  const doors = doorsOf(ctx);

  if ((doors.wakes.get(text) ?? 0) >= MAX_WAKES) {
    return;
  }

  doorOf(ctx, port, axis).observe(text);

  const lap = doors.riders.has(text) ? null : lapOf(carrier);

  if (lap === null) {
    return;
  }

  const gate = doors.gates.get(port) ?? {
    port: new WeakRef(port),
    riders: new Set(),
    ticks: false,
  };
  const rider = {
    axis,
    carrier: new WeakRef(carrier),
    left: lap.time * LAPS,
    text: new WeakRef(text),
  };

  doors.gates.set(port, gate);
  doors.riders.set(text, rider);
  gate.riders.add(rider);

  if (!gate.ticks) {
    lookAgain(ctx, gate, lookEvery(lap));
  }
};

export { wakeInMiddle };
