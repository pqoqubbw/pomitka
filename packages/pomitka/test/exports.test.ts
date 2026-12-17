import { describe, expect, it, vi } from "vitest";

import * as REACT from "../src/adapters/react/index";
import * as REACT_NOOP from "../src/adapters/react/noop";
import * as MAIN from "../src/index";
import * as PRODUCTION from "../src/production";

describe("exports", () => {
  it("keep the production entry in step with the main entry", () => {
    expect(Object.keys(PRODUCTION).toSorted()).toStrictEqual(
      Object.keys(MAIN).toSorted()
    );
  });

  it("keep the react no-op in step with the react adapter", () => {
    expect(Object.keys(REACT_NOOP).toSorted()).toStrictEqual(
      Object.keys(REACT).toSorted()
    );
  });

  it("loads the main entry where no bundler defines process", async () => {
    vi.resetModules();
    vi.stubGlobal("process", undefined);

    try {
      const entry = await import("../src/index");

      expect(Object.keys(entry).toSorted()).toStrictEqual(
        Object.keys(MAIN).toSorted()
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
