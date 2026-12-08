import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const CASES: readonly { name: string; html: string }[] = [
  {
    html: `
      <div style="background: rgb(17, 17, 17); color: rgb(255, 255, 255); padding: 20px; font: 15px sans-serif">
        <div class="blog-overview_pagination-btns">
          <a href="?page=2" data-expect="contrast:certain" style="color: hsl(none 0% 100% / 0.4)">2</a>
          <a href="?page=3" style="color: hwb(none 100% 0% / 0.9)">3</a>
          <a href="?page=4" data-expect="contrast:certain" style="color: hwb(none 30% 70%)">4</a>
        </div>
      </div>`,
    name: "aikido.dev pagination links with a none hue in hsl() and hwb()",
  },
];

describe("contrast on weak spots", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES)("$name", async ({ html }) => {
    document.body.innerHTML = `<section>${html}</section>`;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
