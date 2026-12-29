import { afterEach, describe, expect, it } from "vitest";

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

const chart = (color: string, spot: string, verdict: string): string => `
  <div style="padding: 200px 0 0 200px; background: #fff">
    <p style="${TYPE}; color: ${color}" ${verdict}>Steven</p>
    <div style="position: relative; width: 62px"><svg width="62" height="22" stroke="#00b67a" style="display: inline-block; overflow: visible"><filter id="glow"><feGaussianBlur stdDeviation="2"></feGaussianBlur></filter><path d="M0 11L62 11"></path><circle ${spot} r="3" filter="url(#glow)"></circle></svg></div>
  </div>`;

const CASES: Record<string, string> = {
  "btit.nz: a share label clipped to one point is hidden": share(
    "polygon(0px 0px, 0px 0px, 0px 0px)",
    PASSES
  ),
  "btit.nz: a share label with a whole clip still fails": share(
    "polygon(0px 0px, 100% 0px, 100% 100%, 0px 100%)",
    FAILS
  ),
  "beliani.fr: a line below a folded section asks nothing": folded("", PASSES),
  "beliani.fr: a line over a track a script moves is a question": folded(
    "transform: translateY(0.5px)",
    UNSURE
  ),
  "driving-tests.org: a chart parks its cursor far away": chart(
    "#999",
    'cx="-180" cy="-180"',
    FAILS
  ),
  "driving-tests.org: text beside a chart passes": chart(
    "#000",
    'cx="-180" cy="-180"',
    PASSES
  ),
  "driving-tests.org: a cursor over the text counts": chart(
    "#000",
    'cx="20" cy="-12"',
    UNSURE
  ),
};

describe("contrast on real pages, part six", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(Object.entries(CASES))("%s", async (_, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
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
