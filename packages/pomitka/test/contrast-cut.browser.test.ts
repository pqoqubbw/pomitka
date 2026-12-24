import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const REVIEW = 'data-expect="contrast:review"';

const FAILS =
  'data-expect="contrast:certain" data-expect-webkit="contrast:review"';

const PASSES = 'data-expect="" data-expect-webkit="contrast:review"';

const LONG =
  "Runner files define the compute and the tools that each of your agents can use";

const LINE = "overflow: hidden; white-space: nowrap; text-overflow: ellipsis";

const CLAMP =
  "display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 1; overflow: hidden";

const scene = (
  text: string,
  color: string,
  expects: string,
  inner = "",
  beside = ""
): string => `
  <div style="position: relative; width: 700px; height: 120px; background: rgb(255, 255, 255)">
    <div style="position: absolute; left: 0; top: 0; width: 90px; height: 120px; background: linear-gradient(90deg, rgb(90, 90, 90), rgb(255, 255, 255) 12px); filter: grayscale(1)"></div>
    ${beside}
    <div style="position: absolute; left: 20px; top: 20px; width: 200px; font: 16px/20px Arial; color: ${color}; ${text}">
      <span style="${inner}" ${expects}>${LONG}</span>
    </div>
  </div>`;

const DARK =
  '<div style="position: absolute; left: 240px; top: 0; width: 460px; height: 120px; background: rgb(20, 20, 20)"></div>';

describe("text cut by its box over an uneven background", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    ["one line with an ellipsis", scene(LINE, "rgb(51, 51, 51)", PASSES)],
    ["a faint line with an ellipsis", scene(LINE, "rgb(170, 170, 170)", FAILS)],
    ["a line clamp", scene(CLAMP, "rgb(51, 51, 51)", PASSES)],
    ["a faint line clamp", scene(CLAMP, "rgb(170, 170, 170)", FAILS)],
    [
      "a dark box past the end of the shown part",
      scene(LINE, "rgb(51, 51, 51)", PASSES, "", DARK),
    ],
    [
      "a line that a person can scroll over a dark box",
      scene(
        "overflow: auto; white-space: nowrap",
        "rgb(51, 51, 51)",
        REVIEW,
        "",
        DARK
      ),
    ],
    [
      "a track that a script slides inside its box",
      scene(
        LINE,
        "rgb(51, 51, 51)",
        REVIEW,
        "display: inline-block; transform: translateX(-10px)"
      ),
    ],
    [
      "a box that hides the rest of a line without a mark",
      scene("overflow: hidden; white-space: nowrap", "rgb(51, 51, 51)", REVIEW),
    ],
    [
      "a closed box that shows no line",
      scene("overflow: hidden; height: 0", "rgb(51, 51, 51)", REVIEW),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
