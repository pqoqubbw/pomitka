import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const page = (opacity: string, want: string): string => `
  <style>.dim { --still: 0.24; opacity: ${opacity}; color: rgb(255, 255, 255); font: 16px/20px Arial; }</style>
  <footer style="background: rgb(60, 66, 70)"><div class="dim"><p ${want}>Business lines</p></div></footer>`;

describe("an opacity that a script drives through a custom property", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    document.body.removeAttribute("style");
  });

  it.each([
    [
      "asks while a footer is still fading in (oklo.com)",
      "var(--shown)",
      'data-expect="contrast:review"',
      "0.24",
    ],
    ["passes once the footer is in full view", "var(--shown)", "", "1"],
    [
      "fails a dimmed text whose property comes from the stylesheet",
      "var(--still)",
      'data-expect="contrast:certain" ',
      "0.24",
    ],
  ])("%s", async (_, opacity, want, shown) => {
    document.body.innerHTML = page(opacity, want);
    document.body.style.setProperty("--shown", shown);

    const started = await audit("aa", [contrast]);

    engine = started;

    await expect.poll(() => mismatches(started, "aa")).toStrictEqual([]);
  });
});
