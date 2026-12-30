import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };

const TEXTS =
  '<h2 style="font-size:20px">Terms</h2><p>First line</p><p class="pale" style="color:#bbb">Second line</p>';

const shown = (engine: Engine): string[] =>
  [...engine.issues.values()].map(
    ({ el, tier }) => `${el.textContent ?? ""}:${tier}`
  );

describe("text under a blur", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("asks once about each blurred block and answers when the blur goes", async () => {
    document.body.innerHTML = `<main style="filter:blur(16px);margin:80px 0">${TEXTS}</main><aside style="filter:blur(5px);margin:200px 0">${TEXTS}</aside>`;
    engine = await audit("aa", [contrast]);

    const live = engine;

    expect(shown(live)).toStrictEqual(["Terms:review", "Terms:review"]);

    document.querySelector("main")?.style.removeProperty("filter");

    await expect
      .poll(() => shown(live).toSorted(), POLL)
      .toStrictEqual(["Second line:certain", "Terms:review"]);
  });

  it("asks once about a page that a consent layer blurs by 2px (edupedu.ro)", async () => {
    document.body.innerHTML = `<main style="filter:blur(2px)">${TEXTS}</main>`;
    engine = await audit("aa", [contrast]);

    const live = engine;

    expect(shown(live)).toStrictEqual(["Terms:review"]);

    document.querySelector("main")?.style.removeProperty("filter");

    await expect
      .poll(() => shown(live), POLL)
      .toStrictEqual(["Second line:certain"]);
  });

  it("asks about every text when the blur leaves the letters readable", async () => {
    document.body.innerHTML = `<main style="filter:blur(1px)">${TEXTS}</main>`;
    engine = await audit("aa", [contrast]);

    expect(shown(engine)).toStrictEqual([
      "Terms:review",
      "First line:review",
      "Second line:review",
    ]);
  });
});
