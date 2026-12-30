import { afterEach, describe, expect, it } from "vitest";

import { nested } from "../src/rules/nested";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };

const tiers = (engine: Engine): string[] =>
  [...engine.issues.values()].map(({ tier }) => tier);

describe("controls inside links that change while the page runs", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("asks once an inner element gets a role and stops when it loses it", async () => {
    document.body.innerHTML =
      '<a href="#lamp">Lamp <span tabindex="-1">Save</span></a>';

    engine = await audit("aa", [nested]);

    const live = engine;
    const inner = document.querySelector("span");

    expect(tiers(live)).toStrictEqual([]);

    inner?.setAttribute("role", "button");

    await expect.poll(() => tiers(live), POLL).toStrictEqual(["review"]);

    inner?.removeAttribute("role");

    await expect.poll(() => tiers(live), POLL).toStrictEqual([]);
  });
});
