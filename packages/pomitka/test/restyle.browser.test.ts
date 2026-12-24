import { afterEach, describe, expect, it, vi } from "vitest";

import { restyledAt, watchRestyle } from "../src/core/restyle";
import type { RuleContext } from "../src/types";

describe("watching a scripted fade", () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("keeps watching a fading element through a check that takes ten seconds, then lets go", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    document.body.innerHTML = '<p style="opacity: 0.5">Fading</p>';

    const ctx = {} as RuleContext;
    const el = document.querySelector("p") as HTMLElement;

    watchRestyle(ctx, el, "0.5", el);
    vi.advanceTimersByTime(10_000);

    expect(restyledAt(ctx, el)).toBe(0);

    vi.advanceTimersByTime(60_000);

    expect(restyledAt(ctx, el)).toBeNull();
  });
});
