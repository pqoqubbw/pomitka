import { vi } from "vitest";

import type { Engine } from "../src/watch/engine";

const SETTLE_TIMEOUT_MS = 10_000;

const POLL_MS = 50;

const settle = async (engine: Engine): Promise<void> => {
  await vi.waitFor(
    async () => {
      await engine.flushNow();
      engine.drain();

      if (engine.loading() || !engine.idle()) {
        throw new Error("the engine is still checking");
      }
    },
    { interval: POLL_MS, timeout: SETTLE_TIMEOUT_MS }
  );
};

export { settle };
