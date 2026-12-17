import { afterEach, describe, expect, it } from "vitest";

import type { Instance } from "../src";

const SCOPE: typeof globalThis & {
  __POMITKA__?: { level?: string };
  pomitka?: Instance;
} = globalThis;

describe("script tag", () => {
  afterEach(() => {
    SCOPE.pomitka?.destroy();
    localStorage.removeItem("pomitka:level");
    Reflect.deleteProperty(globalThis, Symbol.for("pomitka.headless/1"));
  });

  it("pins AA over the level saved in settings", async () => {
    localStorage.setItem("pomitka:level", "aaa");
    Reflect.set(globalThis, Symbol.for("pomitka.headless/1"), true);
    SCOPE.__POMITKA__ = { level: "aa" };

    const entry = new URL("../src/hosts/global.ts", import.meta.url);

    entry.search = `run=${crypto.randomUUID()}`;
    await import(entry.href);

    expect(SCOPE.pomitka?.level()).toBe("aa");
  });
});
