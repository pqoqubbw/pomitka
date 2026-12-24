import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const REVIEW = 'data-expect="contrast:review"';

const CLEAR = 'data-expect-webkit="contrast:review"';

const DARK = "#333";

const LIGHT = "#fff";

const VIEW = "0 0 400 240";

const LARGE = "0 0 4000 2400";

const TEXTURE =
  '<defs><pattern id="fill" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#111"/></pattern></defs>';

const line = (attrs: string): string =>
  `<defs><path id="part" fill="none" ${attrs}/></defs>`;

const words = (
  left: number,
  top: number,
  color: string,
  expects = REVIEW
): string =>
  `<p style="position: absolute; left: ${left}px; top: ${top}px; margin: 0; white-space: nowrap; font: 16px Arial; color: ${color}" ${expects}>Some words here</p>`;

const scene = (parts: string, text: string, view = VIEW): string => `
  <div style="position: relative; width: 400px; height: 240px; background: rgb(255, 255, 255)">
    <svg aria-hidden="true" ${view === "" ? "" : `viewBox="${view}"`} style="position: absolute; left: 0; top: 0; width: 400px; height: 240px">${parts}</svg>
    ${text}
  </div>`;

const NESTED =
  '<svg x="200" y="100" width="200" height="120" viewBox="0 0 20 12"><rect width="20" height="12" fill="#111"/></svg>';

const SYMBOL =
  '<defs><symbol id="part" viewBox="0 0 20 12"><rect width="20" height="12" fill="#111"/></symbol></defs><use href="#part" x="200" y="100" width="200" height="120"/>';

describe("svg parts that a copy cannot draw", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    [
      "a nested drawing with its own scale",
      scene(NESTED, words(230, 150, DARK) + words(20, 20, DARK, "")),
    ],
    [
      "a nested drawing that starts away from the corner",
      scene(
        '<svg x="60" y="20"><rect width="320" height="200" fill="#1e293b"/></svg>',
        words(240, 195, LIGHT),
        ""
      ),
    ],
    [
      "a nested drawing placed in percent",
      scene(
        '<svg x="50%" y="50%"><rect width="200" height="120" fill="#111"/></svg>',
        words(230, 150, DARK)
      ),
    ],
    [
      "a nested drawing that shows what leaves it",
      scene(
        '<svg x="50%" y="50%" width="10" height="10" style="overflow: visible"><rect width="200" height="120" fill="#111"/></svg>',
        words(230, 150, DARK)
      ),
    ],
    [
      "a symbol with its own scale",
      scene(SYMBOL, words(230, 150, DARK) + words(20, 20, DARK, CLEAR)),
    ],
    [
      "a copy that sets the width of the stroke",
      scene(
        `${line('d="M0 60H400" stroke="#111"')}<use href="#part" stroke-width="80"/>`,
        words(20, 75, LIGHT) + words(20, 75, DARK)
      ),
    ],
    [
      "a copy that sets the paint of the stroke",
      scene(
        `${line('d="M0 60H400" stroke-width="80"')}<use href="#part" stroke="#111"/>`,
        words(20, 75, DARK)
      ),
    ],
    [
      "a stroke whose width comes from a variable on the copy",
      `<style>.wire { stroke-width: var(--wire, 2); }</style>${scene(
        `${line('class="wire" d="M0 60H400" stroke="#111"')}<use href="#part" style="--wire: 80"/>`,
        words(20, 75, DARK)
      )}`,
    ],
    [
      "a stroke whose attribute reads a variable of the copy",
      scene(
        `${line('d="M0 60H400" stroke="#111" stroke-width="var(--wire, 2)"')}<use href="#part" style="--wire: 80"/>`,
        words(20, 75, DARK)
      ),
    ],
    [
      "a stroke whose paint comes from a variable on the copy",
      `<style>.wire { stroke: var(--ink); }</style>${scene(
        `${line('class="wire" d="M0 60H400" stroke-width="80"')}<use href="#part" style="--ink: #111"/>`,
        words(20, 75, DARK)
      )}`,
    ],
    [
      "a stroke as wide as a share of the drawing",
      scene(
        `${line('d="M0 600H4000" stroke="#111" stroke-width="20%"')}<use href="#part"/>`,
        words(20, 75, LIGHT),
        LARGE
      ),
    ],
    [
      "a stroke that keeps its width at any scale",
      scene(
        `${line('d="M0 600H4000" stroke="#111" stroke-width="60" vector-effect="non-scaling-stroke" stroke-linejoin="round"')}<use href="#part"/>`,
        words(20, 75, LIGHT),
        LARGE
      ),
    ],
    [
      "a dot drawn as a line without length",
      scene(
        `${line('d="M100 80h0" stroke="#111" stroke-width="150" stroke-linecap="round"')}<use href="#part"/>`,
        words(60, 75, LIGHT)
      ),
    ],
    [
      "a shape that grows from its own corner",
      scene(
        `${TEXTURE}<rect x="150" y="60" width="40" height="40" fill="url(#fill)" style="transform-box: fill-box; transform-origin: 0 0; transform: scale(4)"/>`,
        words(170, 120, DARK)
      ),
    ],
  ])("leaves text over %s to a person", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
