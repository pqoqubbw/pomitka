import { replayBusy, replayIdle } from "../src/core/replay";
import type { Engine } from "../src/watch/engine";

const REPLAY_ROUNDS = 8;

const replayed = async (engine: Engine, round = 0): Promise<void> => {
  if (!replayBusy() && !engine.pending()) {
    return;
  }

  if (round >= REPLAY_ROUNDS) {
    if (replayBusy()) {
      throw new Error(
        `replay still had renders queued after ${REPLAY_ROUNDS} rounds`
      );
    }

    return;
  }

  await replayIdle();
  await engine.flushNow();
  await replayed(engine, round + 1);
};

export { replayed };
