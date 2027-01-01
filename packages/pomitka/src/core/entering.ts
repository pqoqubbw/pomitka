import type { RuleContext } from "../types";
import { playingOn } from "./animated";
import { reachStop } from "./cover";
import { DOC } from "./doc";
import { holdEpoch, releaseEpoch } from "./epoch";
import { guarded, recheckQuietly } from "./later";
import { longRun } from "./motion";
import { WIN } from "./win";

type Axis = "x" | "y";

type Doors = Record<Axis, WeakMap<Element, IntersectionObserver>> & {
  riders: Map<WeakRef<Element>, Rider>;
  seated: WeakMap<Element, WeakRef<Element>>;
  ticks: boolean;
  wakes: WeakMap<Element, Wake>;
};

type Rider = {
  axis: Axis;
  carrier: WeakRef<Element>;
  due: number;
  every: number;
  idle: number;
  left: number;
  port: WeakRef<Element>;
};

type Wake = { at: number | null; count: number; lag: number; lap: number };

type Lap = { period: number; runs: boolean; time: number };

const DOORS = new WeakMap<RuleContext, Doors>();

const MAX_WAKES = 8;

const MAX_LAG_MS = 5000;

const MIDDLE: Record<Axis, string> = { x: "0px -40%", y: "-40% 0px" };

const LAPS = 2;

const LOOKS = 40;

const MIN_LOOK_MS = 16;

const MAX_LOOK_MS = 250;

const PAUSED_LOOK_MS = 1000;

const MAX_IDLE_MS = 10_000;

const MAX_REST_MS = 30_000;

const INSET = 0.15;

const doorsOf = (ctx: RuleContext): Doors => {
  const doors = DOORS.get(ctx) ?? {
    riders: new Map(),
    seated: new WeakMap(),
    ticks: false,
    wakes: new WeakMap(),
    x: new WeakMap(),
    y: new WeakMap(),
  };

  DOORS.set(ctx, doors);

  return doors;
};

const wakeOf = (ctx: RuleContext, text: Element): Wake => {
  const { wakes } = doorsOf(ctx);
  const known = wakes.get(text) ?? { at: null, count: 0, lag: 0, lap: 0 };

  wakes.set(text, known);

  return known;
};

const wake = (ctx: RuleContext, text: Element): void => {
  const known = wakeOf(ctx, text);

  if (known.at !== null) {
    return;
  }

  const { lag, lap } = known;
  const ahead = lap > 0 ? (lap - (lag % lap)) % lap : 0;

  known.at = performance.now() + ahead;
  known.count += 1;
  recheckQuietly(ctx, ahead, text);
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
  let period = 0;
  let runs = false;
  let time = 0;

  for (const { effect, playbackRate, playState } of playingOn(carrier)) {
    const timing = effect?.getComputedTiming();

    if (timing && longRun(timing) && playbackRate !== 0) {
      const speed = Math.abs(playbackRate);
      const lap = Number(timing.duration) / speed;

      runs ||= playState === "running";
      period = Math.max(period, lap);
      time = Math.max(time, lap + Math.max(0, timing.delay ?? 0) / speed);
    }
  }

  return time > 0 ? { period, runs, time } : null;
};

const lookEvery = ({ runs, time }: Lap): number =>
  runs
    ? Math.min(MAX_LOOK_MS, Math.max(MIN_LOOK_MS, time / LOOKS))
    : PAUSED_LOOK_MS;

const inMiddle = (text: Element, port: Element, axis: Axis): boolean => {
  const { height, left, top, width } = text.getBoundingClientRect();
  const page = port === DOC.documentElement(document);
  const wide = page ? WIN.innerWidth : port.clientWidth;
  const tall = page ? WIN.innerHeight : port.clientHeight;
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

const rideOn = (
  ctx: RuleContext,
  rider: Rider,
  text: Element | undefined,
  laps: Map<Element, Lap | null>
): boolean => {
  const carrier = rider.carrier.deref();
  const port = rider.port.deref();

  if (
    carrier === undefined ||
    port?.isConnected !== true ||
    text?.isConnected !== true
  ) {
    return false;
  }

  const lap = laps.has(carrier) ? laps.get(carrier) : lapOf(carrier);

  laps.set(carrier, lap ?? null);

  if (!lap) {
    rider.idle += rider.every;
    rider.every = PAUSED_LOOK_MS;

    return rider.idle < MAX_IDLE_MS;
  }

  if (lap.runs) {
    rider.left -= rider.every;

    if (inMiddle(text, port, rider.axis)) {
      wake(ctx, text);

      return false;
    }
  }

  rider.idle = 0;
  rider.every = lookEvery(lap);

  return rider.left > 0;
};

const look = (ctx: RuleContext, waited: number): void => {
  const doors = doorsOf(ctx);
  const laps = new Map<Element, Lap | null>();
  let wait = PAUSED_LOOK_MS;

  doors.ticks = false;

  if (ctx.over?.() === true) {
    doors.riders.clear();

    return;
  }

  for (const [seat, rider] of doors.riders) {
    rider.due -= waited;

    if (rider.due < MIN_LOOK_MS) {
      const text = seat.deref();

      if (!rideOn(ctx, rider, text, laps)) {
        doors.riders.delete(seat);

        if (text) {
          doors.seated.delete(text);
        }

        continue;
      }

      rider.due = rider.every;
    }

    wait = Math.min(wait, rider.due);
  }

  if (doors.riders.size > 0) {
    lookAgain(ctx, wait);
  }
};

const lookAgain = (ctx: RuleContext, wait: number): void => {
  doorsOf(ctx).ticks = true;

  window.setTimeout(
    guarded(ctx, () => {
      holdEpoch();

      try {
        look(ctx, wait);
      } finally {
        releaseEpoch();
      }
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

  const known = wakeOf(ctx, text);
  const spare = known.count - MAX_WAKES;

  if (known.at !== null) {
    const lag = Math.max(0, performance.now() - known.at);

    known.lag = lag > MAX_LAG_MS ? known.lag : lag;
    known.at = null;
  }

  if (spare < 0) {
    doorOf(ctx, port, axis).observe(text);
  }

  const lap = doors.seated.has(text) ? null : lapOf(carrier);

  known.lap = lap?.period ?? known.lap;

  if (lap === null) {
    return;
  }

  const seat = new WeakRef(text);
  const every = lookEvery(lap);
  const due =
    spare < 0 ? every : Math.min(MAX_REST_MS, PAUSED_LOOK_MS * 2 ** spare);

  doors.seated.set(text, seat);

  doors.riders.set(seat, {
    axis,
    carrier: new WeakRef(carrier),
    due,
    every,
    idle: 0,
    left: lap.time * LAPS,
    port: new WeakRef(port),
  });

  if (!doors.ticks) {
    lookAgain(ctx, Math.min(due, PAUSED_LOOK_MS));
  }
};

export { wakeInMiddle };
