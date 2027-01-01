import { afterEach, describe, expect, it, vi } from "vitest";

import { WIN } from "../src/core/win";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const FAILS = 'data-expect="contrast:certain"';

const PASSES = 'data-expect=""';

const UNSURE = 'data-expect="contrast:review"';

const TYPE = "margin: 0; font: 14px/20px Arial";

const share = (clip: string, verdict: string): string => `
  <div style="position: relative; padding: 10px; background: #fff">
    <a style="display: inline-block; width: 40px; height: 32px"><i style="display: block; width: 32px; height: 32px; background: #007bb5"></i></a>
    <span style="${TYPE}; position: absolute; left: 10px; top: 10px; color: #999; clip-path: ${clip}" ${verdict}>Share</span>
  </div>`;

const row = (inside: string): string => `
  <div class="row" style="position: relative; overflow: hidden; height: 40px">
    <div style="height: 39px; border-top: 1px solid #ddd"></div>${inside}
  </div>`;

const folded = (slide: string, verdict: string): string => `
  <div style="background: #fff">
    ${row(`<div style="${slide}"><p style="${TYPE}; padding: 30px 10px; color: #000" ${verdict}>Seat width</p></div>`)}
    ${row("")}
    ${row("")}
  </div>`;

const chart = (
  color: string,
  verdict: string,
  spot: string,
  defs = "",
  look = ""
): string => `
  <div style="padding: 200px 0 0 200px; background: #fff">
    <p style="${TYPE}; color: ${color}" ${verdict}>Steven</p>
    <div style="position: relative; width: 62px">
      <svg width="62" height="22" stroke="#00b67a" style="display: inline-block; overflow: visible; ${look}">${defs}
        <path d="M0 11L62 11"></path>${spot}
      </svg>
    </div>
  </div>`;

const cursor = (at: string, move = ""): string =>
  `<circle ${at} r="3" style="mix-blend-mode: multiply; filter: drop-shadow(#007bff 0 0 4px); ${move}"></circle>`;

const FAR = cursor('cx="-180" cy="-180"');

const SWING =
  "<style>@keyframes swing { from { transform: translateY(-140px); } to { transform: translateY(40px); } }</style>";

const SHIFT =
  '<filter id="shift" x="-200%" y="-200%" width="500%" height="500%"><feOffset dy="60"></feOffset></filter>';

const TIP =
  '<marker id="tip" markerWidth="1" markerHeight="1" overflow="visible" markerUnits="userSpaceOnUse"><rect width="200" height="60"></rect></marker>';

const dotted = (gap: number, verdict: string, extra = "", own = ""): string => `
  <style>#tab { position: relative; } #tab::before { content: ""; position: absolute; left: 0; top: 10px; width: 8px; height: 8px; translate: calc(-100% - 16px) -50%; background: #ccc;${extra} }</style>
  <div style="display: flex; gap: ${gap}px; padding: 20px; background: #000">
    <p style="${TYPE}; position: relative; z-index: 1; color: #fff" ${verdict}>Consulting</p>
    <span id="tab" style="${TYPE}; color: #fff" ${own}>Tab</span>
  </div>`;

const compare = (
  nudge: string,
  verdict: string,
  host = "white-space: nowrap",
  mark = "width: 20px; height: 20px",
  color = "#000"
): string => `
  <style>#compare::before { content: "\uE91D"; display: inline-block; box-sizing: border-box; border: 1px solid #000; border-radius: 6px; background: #ccc; vertical-align: middle; ${mark} }</style>
  <div style="padding: 20px; background: #fff">
    <a id="compare" style="${TYPE}; display: inline-block; color: ${color}; ${host}"><span style="position: relative; ${nudge}" ${verdict}>Dodaj u usporedbu</span></a>
  </div>`;

const boxed = (css: string, nudge: string, color = "#000"): string => `
  <style>${css}</style>
  <div style="padding: 40px 20px; background: #fff">
    <a id="boxed" style="${TYPE}; display: inline-block; white-space: nowrap; color: ${color}"><span id="line" style="position: relative; ${nudge}" ${UNSURE}>Dodaj u usporedbu</span></a>
  </div>`;

const DARK_BOX = "background: #111";

const CASES: Record<string, string> = {
  "a dark label over a dark box on the line above": boxed(
    `#boxed::before { content: ""; display: block; width: 140px; height: 20px; ${DARK_BOX} }`,
    "top: -20px"
  ),
  "a pale label over a dark box on the line above": boxed(
    `#boxed::before { content: ""; display: block; width: 140px; height: 20px; ${DARK_BOX} }`,
    "top: -20px",
    "#ccc"
  ),
  "a label over a dark box on the line below": boxed(
    `#boxed::after { content: ""; display: block; width: 140px; height: 20px; ${DARK_BOX} }`,
    "top: 20px"
  ),
  "a label that breaks its own line and climbs over the box": boxed(
    `#boxed::before { content: ""; display: inline-block; width: 140px; height: 20px; ${DARK_BOX} } #line::before { content: ""; display: block; }`,
    "top: -20px"
  ),
  "a label after a mark that breaks the line": boxed(
    `#boxed::before { content: "\\a"; white-space: pre; padding: 0 70px; ${DARK_BOX} }`,
    "top: -20px"
  ),
  "a right-to-left label with a box pulled over its start": boxed(
    `#boxed { direction: rtl } #boxed::before { content: ""; display: inline-block; width: 40px; height: 20px; margin-left: -30px; ${DARK_BOX} }`,
    "top: 1px"
  ),
  "harveynorman.hr: a label pushed down a little beside its drawn box": compare(
    "top: 1.4px",
    PASSES
  ),
  "a pale label pushed down beside its drawn box fails": compare(
    "top: 1.4px",
    FAILS,
    "white-space: nowrap",
    "width: 20px; height: 20px",
    "#bbb"
  ),
  "a label pulled over its drawn box": compare("left: -12px", UNSURE),
  "a label in a narrow box, lifted from its second line": compare(
    "top: -18px",
    UNSURE,
    "width: 60px"
  ),
  "a label over a box drawn on a line of its own": compare(
    "top: 24px",
    UNSURE,
    "white-space: nowrap",
    "display: block; width: 90px; height: 20px; margin-bottom: -40px"
  ),
  "btit.nz: a share label clipped to one point is hidden": share(
    "polygon(0px 0px, 0px 0px, 0px 0px)",
    PASSES
  ),
  "btit.nz: a share label with a whole clip still fails": share(
    "polygon(0px 0px, 100% 0px, 100% 100%, 0px 100%)",
    FAILS
  ),
  "beliani.fr: a line below a folded section asks nothing": folded("", PASSES),
  "beliani.fr: a line in a folded section a script moves asks nothing": folded(
    "transform: translateY(0.5px)",
    PASSES
  ),
  "driving-tests.org: a chart parks its cursor far away": chart(
    "#999",
    FAILS,
    FAR
  ),
  "driving-tests.org: text beside a chart passes": chart("#000", PASSES, FAR),
  "driving-tests.org: a cursor over the text counts": chart(
    "#000",
    UNSURE,
    cursor('cx="20" cy="-12"')
  ),
  "a far part whose filter paints over the text counts": chart(
    "#fff",
    UNSURE,
    '<g filter="url(#shift)"><rect x="-20" y="-100" width="160" height="50"></rect></g>',
    SHIFT
  ),
  "a far part whose marker paints over the text counts": chart(
    "#fff",
    UNSURE,
    '<path d="M-10 -40L-9 -40" stroke="#000" marker-start="url(#tip)"></path>',
    TIP
  ),
  "a far reference whose target paints over the text counts": chart(
    "#fff",
    UNSURE,
    '<use href="#band"></use>',
    `${SHIFT}<defs><g id="band" filter="url(#shift)"><rect x="-20" y="-100" width="160" height="50"></rect></g></defs>`
  ),
  "a far cursor that swings over the text counts": chart(
    "#000",
    UNSURE,
    cursor('cx="20" cy="-20"', "animation: swing 60s linear"),
    SWING
  ),
  "a far cursor that pulses in place does not count": chart(
    "#000",
    PASSES,
    cursor('cx="-180" cy="-180"', "animation: pulse 2s infinite"),
    "<style>@keyframes pulse { to { filter: drop-shadow(#007bff 0 0 10px); } }</style>"
  ),
  "a far part of a chart that sinks over the text counts": chart(
    "#000",
    UNSURE,
    cursor('cx="20" cy="-60"'),
    "<style>@keyframes sink { to { transform: translateY(60px); } }</style>",
    "animation: sink 60s linear"
  ),
  "a far cursor moved by an animate element elsewhere counts": chart(
    "#000",
    UNSURE,
    `${cursor('cx="20" cy="-180" id="dot"')}<animate href="#dot" attributeName="cy" from="-180" to="0" dur="60s"></animate>`
  ),
  "accenture.com: a dot beside its tab stays clear of other text": dotted(
    60,
    PASSES
  ),
  "accenture.com: a dot moved under other text counts": dotted(0, UNSURE),
  "a scaled dot beside its tab stays clear of other text": dotted(
    60,
    PASSES,
    " scale: 0.8;",
    'data-expect-webkit="contrast:review"'
  ),
  "a filter on the chart itself that moves a far part counts": chart(
    "#fff",
    UNSURE,
    '<rect x="-20" y="-100" width="160" height="50"></rect>',
    SHIFT,
    "filter: url(#shift)"
  ),
};

describe("contrast on real pages, part six", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it.each(Object.entries(CASES))("%s", async (_, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a fixed bar as wide as the page when a phone zooms out to fit it (vevor.nl)", async () => {
    const bar = `<div style="position: fixed; left: 0; bottom: 0; width: 1280px; background: #fff"><a style="${TYPE}; position: relative; left: 1100px; display: inline-block; padding: 8px 20px; background: #ff5023; color: #fff">Accepteer alles</a></div>`;
    const counts: number[] = [];

    for (const width of [document.documentElement.clientWidth, 1280]) {
      vi.spyOn(WIN, "innerWidth", "get").mockReturnValue(width);
      document.body.innerHTML = bar;
      engine = await audit("aa", [contrast]);
      await settle(engine);
      counts.push(engine.issues.size);
      engine.stop();
    }

    expect(counts).toStrictEqual([0, 1]);
  });

  it("asks once the section opens over the line", async () => {
    document.body.innerHTML = folded("", UNSURE);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const shut = engine.issues.size;

    document
      .querySelector<HTMLElement>(".row")
      ?.style.setProperty("overflow", "visible");

    await settle(engine);

    expect([shut, mismatches(engine, "aa")]).toStrictEqual([0, []]);
  });
});
