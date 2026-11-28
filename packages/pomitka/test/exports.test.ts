import { describe, expect, it } from "vitest";

const IMPORT_TIMEOUT_MS = 30_000;

describe("exports", () => {
  it(
    "keep the production entry in step with the main entry",
    async () => {
      const [main, production] = await Promise.all([
        import("../src/index"),
        import("../src/production"),
      ]);

      expect(Object.keys(production).toSorted()).toStrictEqual(
        Object.keys(main).toSorted()
      );
    },
    IMPORT_TIMEOUT_MS
  );

  it(
    "keep the react no-op in step with the react adapter",
    async () => {
      const [adapter, noop] = await Promise.all([
        import("../src/adapters/react/index"),
        import("../src/adapters/react/noop"),
      ]);

      expect(Object.keys(noop).toSorted()).toStrictEqual(
        Object.keys(adapter).toSorted()
      );
    },
    IMPORT_TIMEOUT_MS
  );
});
