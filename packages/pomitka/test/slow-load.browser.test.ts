import { afterEach, describe, expect, it, vi } from "vitest";

import { DOC } from "../src/core/doc";
import { zoom } from "../src/rules/zoom";
import type { Engine } from "../src/watch/engine";
import { LOAD_WAIT_MS } from "../src/watch/engine";
import { audit } from "./helpers";

const issuesOf = (engine: Engine): string[] =>
  [...engine.issues.values()].map(({ rule, tier }) => `${rule}:${tier}`);

const waits = (calls: readonly unknown[][]): (() => void)[] =>
  calls
    .filter(([, wait]) => wait === LOAD_WAIT_MS)
    .map(([run]) => run as () => void);

describe("a page whose load event is late", () => {
  let engine: Engine | null = null;
  const meta = document.createElement("meta");

  meta.name = "viewport";
  meta.content = "width=device-width, user-scalable=no";

  afterEach(() => {
    engine?.stop();
    engine = null;
    meta.remove();
    vi.restoreAllMocks();
  });

  it.each<{ after: string[]; state: DocumentReadyState }>([
    { after: ["zoom:certain"], state: "interactive" },
    { after: [], state: "loading" },
  ])(
    "reports $after on a page that stays $state past the wait (championat.com)",
    async ({ after, state }) => {
      document.head.append(meta);
      vi.spyOn(DOC, "readyState").mockReturnValue(state);

      const timers = vi.spyOn(window, "setTimeout");

      engine = await audit("aa", [zoom]);

      expect(issuesOf(engine)).toStrictEqual([]);

      const runs = waits(timers.mock.calls);

      expect(runs).toHaveLength(1);
      runs[0]?.();
      await engine.flushNow();

      expect(issuesOf(engine)).toStrictEqual(after);

      expect(waits(timers.mock.calls)).toHaveLength(
        state === "loading" ? 2 : 1
      );
    }
  );
});
