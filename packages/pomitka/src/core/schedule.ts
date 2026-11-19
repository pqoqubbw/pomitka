import { DOC } from "./doc";
import { NATIVE_PROMISE } from "./native";

type Slicer = {
  due: (weight?: number) => boolean;
  pause: () => Promise<void>;
  restart: () => void;
};

const SLICE_MS = 4;
const FRAME_MS = 1000 / 60;
const FRAME_OVERRUN_MS = 3;
const MIN_FRAME_MS = 6;
const MAX_FRAME_MS = 34;
const FRAME_TIMEOUT_MS = 100;
const HIDDEN_WORK_MS = 12;
const CLOCK_EVERY = 32;

const messageTask = async (): Promise<void> => {
  await new NATIVE_PROMISE<void>((resolve) => {
    const channel = new MessageChannel();

    channel.port1.addEventListener(
      "message",
      () => {
        channel.port1.close();
        resolve();
      },
      { once: true }
    );

    channel.port1.start();
    channel.port2.postMessage(null);
  });
};

const yieldTask = async (): Promise<void> => {
  const { scheduler } = globalThis as {
    scheduler?: { yield?: () => Promise<void> };
  };

  if (scheduler?.yield) {
    await scheduler.yield();

    return;
  }

  await messageTask();
};

const frameStamp = async (): Promise<number | null> =>
  await new NATIVE_PROMISE<number | null>((resolve) => {
    const state = { frame: 0, settled: false, timer: 0 };

    const finish = (stamp: number | null): void => {
      if (!state.settled) {
        state.settled = true;
        cancelAnimationFrame(state.frame);
        window.clearTimeout(state.timer);
        resolve(stamp);
      }
    };

    state.frame = requestAnimationFrame((stamp) => {
      finish(stamp);
    });

    state.timer = window.setTimeout(() => {
      finish(null);
    }, FRAME_TIMEOUT_MS);
  });

const nextFrame = async (): Promise<number | null> => {
  if (DOC.visibilityState(document) === "hidden") {
    await messageTask();

    return null;
  }

  const stamp = await frameStamp();

  await messageTask();

  return stamp;
};

const createSlicer = (): Slicer => {
  let count = 0;
  let done = 0;
  let every = CLOCK_EVERY;
  let sliceStart = performance.now();
  let deadline = sliceStart;
  let lastStamp = 0;
  let interval = FRAME_MS;

  const due = (weight = 1): boolean => {
    count += weight;

    if (count < every) {
      return false;
    }

    done += count;
    count = 0;

    const spent = performance.now() - sliceStart;
    const each = spent / done;

    every =
      each > 0
        ? Math.max(1, Math.min(CLOCK_EVERY, Math.floor(SLICE_MS / 4 / each)))
        : CLOCK_EVERY;

    return spent >= SLICE_MS;
  };

  const reset = (): void => {
    count = 0;
    done = 0;
    sliceStart = performance.now();
  };

  const restart = (): void => {
    reset();
    deadline = sliceStart + interval;
  };

  const waitFrame = async (): Promise<void> => {
    const stamp = await nextFrame();
    const now = performance.now();

    if (stamp === null) {
      deadline = now + HIDDEN_WORK_MS;

      return;
    }

    const gap = stamp - lastStamp;

    lastStamp = stamp;

    if (gap >= MIN_FRAME_MS && gap <= MAX_FRAME_MS) {
      interval = Math.min(interval, gap);
    }

    deadline = Math.max(
      stamp + interval + FRAME_OVERRUN_MS,
      now + SLICE_MS / 2
    );
  };

  const pause = async (): Promise<void> => {
    await (performance.now() + SLICE_MS > deadline ? waitFrame() : yieldTask());

    reset();
  };

  return { due, pause, restart };
};

export type { Slicer };
export { createSlicer, messageTask, nextFrame, yieldTask };
