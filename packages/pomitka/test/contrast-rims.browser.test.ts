import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { replayed } from "./replayed";
import { settle } from "./settle";

const engines: Engine[] = [];

const verdictOf = async (css: string, html: string): Promise<string> => {
  document.body.innerHTML = `<style>
    .bar { font: 16px/24px Arial; background: #fff; }
    .bar > div { height: 40px; }
    .bar nav { height: 40px; }
    .bar p { margin: 0; padding: 0 20px; }
    ${css}</style><div class="bar">${html}</div>`;

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);
  await replayed(engine);

  return (
    [...engine.issues.values()].find(({ el }) => el.id === "text")?.tier ??
    "pass"
  );
};

const UNDER = '<div><nav></nav><p id="text">Traffic and weather</p></div>';

const INSIDE = '<div><p id="text">Traffic and weather</p></div>';

describe("text over the border of its container", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("passes light words on a dark border of a light header (abccolumbia.com)", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #000; background: linear-gradient(to right, #fff 28%, #1e6eeb); } #text { color: #fafafa; }",
        UNDER
      )
    ).resolves.toBe(REPLAYS ? "pass" : "review");
  });

  it("fails light words on a light border of a dark box", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #fff; background: #000; } #text { color: #fff; }",
        UNDER
      )
    ).resolves.toBe(REPLAYS ? "certain" : "review");
  });

  it("keeps a failure when the border does not reach the words", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #000; } #text { color: #aaa; }",
        INSIDE
      )
    ).resolves.toBe("certain");
  });

  it("keeps a pass when the words hold on the border and on the fill", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #ddd; } #text { color: #111; }",
        UNDER
      )
    ).resolves.toBe("pass");
  });

  it("ignores a border the box clips its words away from", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #000; overflow: hidden; } .bar > div { height: 52px; } #text { color: #aaa; }",
        UNDER
      )
    ).resolves.toBe("certain");
  });
});
