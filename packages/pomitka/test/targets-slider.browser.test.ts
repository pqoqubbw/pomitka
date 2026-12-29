import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const slider = (box: string, expected: string, more = ""): string =>
  `<div style="position: relative; margin: 40px; ${box}"><div role="slider" tabindex="0" aria-label="Color" aria-valuenow="0" ${expected} style="position: absolute; top: 0; left: 0; width: 4px; height: 4px; background: #000"></div>${more}</div>`;

const ASKS = 'data-expect="target:review"';

const NEAR =
  '<button aria-label="Reset" style="position: absolute; top: 0; left: 8px; width: 30px; height: 30px; border: 0; padding: 0"></button>';

describe("target size of sliders", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    [
      "takes the panel around the handle as the slider (element-plus.org)",
      `<div style="position: relative">${slider("width: 280px; height: 180px", "")}<button aria-label="Reset" style="position: absolute; top: 0; left: 0; width: 38px; height: 30px; border: 0; padding: 0"></button></div>`,
    ],
    [
      "asks about a handle on a track thinner than 24px",
      `<div style="position: relative">${slider("width: 12px; height: 180px", ASKS)}<button aria-label="Reset" style="position: absolute; top: 0; left: 0; width: 38px; height: 30px; border: 0; padding: 0"></button></div>`,
    ],
    [
      "asks when the box around the handle holds another control",
      slider("width: 280px; height: 180px", ASKS, NEAR),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails a small button beside a large one", async () => {
    document.body.innerHTML = `<div style="margin: 40px; display: flex; gap: 4px"><button data-expect="target:certain" aria-label="Mute" style="width: 12px; height: 12px; border: 0; padding: 0"></button><button aria-label="Play" style="width: 30px; height: 30px; border: 0; padding: 0"></button></div>`;
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
