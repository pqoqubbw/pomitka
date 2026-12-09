import { vi } from "vitest";

const POLL_MS = 20;

const NOT_YET = "the probe has not answered yet";

const stateOf = (win: Window, key: string): object => {
  const probe: unknown = Reflect.get(win, key);

  return typeof probe === "object" && probe !== null ? probe : {};
};

const probeResult = async (
  win: Window,
  key: string,
  timeout: number
): Promise<unknown> => {
  const state = await vi
    .waitFor(
      () => {
        const current = stateOf(win, key);

        if (!("error" in current) && !("result" in current)) {
          throw new Error(NOT_YET);
        }

        return current;
      },
      { interval: POLL_MS, timeout }
    )
    .catch((error: unknown) => {
      throw new Error(
        error instanceof Error && error.message === NOT_YET
          ? `probe timed out after ${timeout} ms`
          : String(error)
      );
    });

  if ("error" in state) {
    throw new Error(String(state.error));
  }

  return "result" in state ? state.result : null;
};

export { probeResult };
