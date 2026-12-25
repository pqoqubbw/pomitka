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
  '<defs><pattern id="fill" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#111"/><switch/></pattern></defs>';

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
  '<svg x="200" y="100" width="200" height="120" viewBox="0 0 20 12"><rect width="20" height="12" fill="#111" style="scale: 1"/></svg>';

const SYMBOL =
  '<defs><symbol id="part" viewBox="0 0 20 12"><rect width="20" height="12" fill="#111"/></symbol></defs><use href="#part" x="200" y="100" width="200" height="120"/>';

const tipped = (marker: string, inside: string, defs = ""): string =>
  `<defs${defs}><marker id="tip" viewBox="0 0 10 10" refX="0" refY="5" markerWidth="20" markerHeight="20" ${marker}>${inside}</marker></defs><path d="M40 110H200" stroke="#e2e8f0" stroke-width="8" marker-end="url(#tip)"/>`;

const TIP = '<path d="M0 0H10V10H0z" fill="#111"/>';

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
        '<svg x="60" y="20"><rect width="320" height="200" fill="#1e293b"/><switch/></svg>',
        words(240, 195, LIGHT),
        ""
      ),
    ],
    [
      "a nested drawing placed in percent",
      scene(
        '<svg x="50%" y="50%"><rect width="200" height="120" fill="#111"/><switch/></svg>',
        words(230, 150, DARK)
      ),
    ],
    [
      "a nested drawing that shows what leaves it",
      scene(
        '<svg x="50%" y="50%" width="10" height="10" style="overflow: visible"><rect width="200" height="120" fill="#111"/><switch/></svg>',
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
    [
      "an arrow head in the color of its line",
      scene(
        tipped("", TIP.replace("#111", "context-stroke")),
        words(230, 100, DARK)
      ),
    ],
    [
      "a faint arrow head",
      scene(tipped('opacity=".1"', TIP), words(230, 100, DARK)),
    ],
    [
      "an arrow head inside hidden definitions",
      scene(tipped("", TIP, ' style="display: none"'), words(230, 100, DARK)),
    ],
    [
      "an arrow head that uses another shape",
      scene(
        `${tipped("", '<use href="#dot"/>')}<defs><circle id="dot" cx="5" cy="5" r="5" fill="#111"/></defs>`,
        words(230, 100, DARK)
      ),
    ],
    [
      "an arrow head that a custom property sets",
      scene(
        `<defs><path id="part" d="M40 110H200" stroke="#e2e8f0" stroke-width="8" style="marker: var(--tip)"/><marker id="tip" viewBox="0 0 10 10" refX="0" refY="5" markerWidth="20" markerHeight="20">${TIP}</marker></defs><use href="#part" style="--tip: url(#tip)"/>`,
        words(230, 100, DARK)
      ),
    ],
  ])("leaves text over %s to a person", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});

const FAILS =
  'data-expect="contrast:certain" data-expect-webkit="contrast:review"';

const CLEARS = 'data-expect="" data-expect-webkit="contrast:review"';

const BLOCK = '<rect width="200" height="120" fill="#111"/>';

const tile = (attrs: string, inside: string): string =>
  `<defs><pattern id="tile" ${attrs}>${inside}</pattern></defs><rect width="100%" height="100%" fill="url(#tile)"/>`;

const TILE = 'width="400" height="240" patternUnits="userSpaceOnUse"';

const INSIDE = words(230, 150, DARK, FAILS);

const NESTS = INSIDE + words(20, 20, DARK, "");

const TILES = INSIDE + words(20, 20, DARK, CLEARS);

const INKY = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4" fill="#111"/></svg>')}`;

describe("svg parts that a copy draws", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    [
      "a nested drawing placed in percent",
      `<svg x="50%" y="50%">${BLOCK}</svg>`,
    ],
    [
      "a nested drawing that shows what leaves it",
      `<svg x="50%" y="50%" width="10" height="10" style="overflow: visible">${BLOCK}</svg>`,
    ],
    [
      "a nested drawing with its own scale",
      '<svg x="200" y="100" width="200" height="120" viewBox="0 0 20 12"><rect width="20" height="12" fill="#111"/></svg>',
    ],
    [
      "a nested drawing inside a nested drawing",
      `<svg x="100"><svg x="100" y="100">${BLOCK}</svg></svg>`,
    ],
    [
      "a pattern with a dark corner",
      tile(TILE, `<path d="M200 100H400V240H200Z" fill="#111"/>`),
    ],
    [
      "a pattern that starts elsewhere",
      tile(
        `x="50%" y="100" ${TILE}`,
        `<path d="M0 0H200V140H0Z" fill="#111"/>`
      ),
    ],
    [
      "a pattern with a transform",
      tile(`${TILE} patternTransform="translate(200 100)"`, BLOCK),
    ],
    [
      "a pattern with its own scale",
      tile(
        `${TILE} viewBox="0 0 40 24"`,
        `<path d="M20 10H40V24H20Z" fill="#111"/>`
      ),
    ],
    [
      "a pattern sized by its shape",
      tile(
        'width="1" height="1"',
        `<path d="M200 100H400V240H200Z" fill="#111"/>`
      ),
    ],
  ])("judges text over %s where it paints", async (_name, parts) => {
    document.body.innerHTML = scene(
      parts,
      parts.includes("<pattern") ? TILES : NESTS,
      ""
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "a pattern that takes its shapes from another",
      `${tile('href="#other"', "")}<defs><pattern id="other" ${TILE}>${BLOCK}</pattern></defs>`,
    ],
    [
      "a pattern filled with itself",
      tile(TILE, '<rect width="400" height="240" fill="url(#tile)"/>'),
    ],
    [
      "a pattern with a photo",
      tile(TILE, `<image width="400" height="240" href="${INKY}"/>`),
    ],
  ])("leaves text over %s to a person", async (_name, parts) => {
    document.body.innerHTML = scene(parts, words(230, 150, DARK), "");
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps text clear of an open drawing whose hidden parts have no box (mallory.ai)", async () => {
    document.body.innerHTML = `
      <div style="background: #fff">
        <h2 style="margin: 0; padding: 40px; font: 24px/32px Arial; color: #333" data-expect="">Threat management</h2>
        <div style="height: 900px"></div>
        <svg viewBox="0 0 400 240" style="display: block; width: 400px; overflow: visible">
          <defs><filter id="lift"><feDropShadow dy="4" stdDeviation="4"/></filter></defs>
          <g style="display: none"><path d="M20 20V200" stroke="#5c97ff" stroke-width="2"/></g>
          <rect x="100" y="60" width="138" height="80" rx="9" fill="#111" filter="url(#lift)"/>
        </svg>
        <div style="height: 1500px"></div>
      </div>`;

    for (const top of [0, 640.5, 1400, 0]) {
      scrollTo(0, top);
      engine?.stop();
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa"), `scroll ${top}`).toStrictEqual([]);
    }

    scrollTo(0, 0);
  });
});
