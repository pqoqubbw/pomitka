import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const BOX =
  "width: 240px; height: 200px; background: rgb(255, 255, 255); font: 16px/24px sans-serif; white-space: nowrap";

const BOTTOM =
  "linear-gradient(rgb(0, 0, 0) calc(100% - 40px), rgba(0, 0, 0, 0) 100%)";

const TOP = "linear-gradient(rgba(0, 0, 0, 0), rgb(0, 0, 0) 40px)";

const RIGHT =
  "linear-gradient(to right, rgb(0, 0, 0) calc(100% - 40px), rgba(0, 0, 0, 0) 100%)";

const masked = (mask: string): string =>
  `mask-image: ${mask}; -webkit-mask-image: ${mask}`;

const TEXT = "margin: 0; height: 24px; color: rgb(100, 100, 100)";

const CASES: readonly { name: string; html: string }[] = [
  {
    html: `
      <div style="${BOX}; ${masked(BOTTOM)}">
        <div style="height: 100%; overflow: auto">
          <div style="height: 176px"></div>
          <p data-expect="contrast:certain" style="${TEXT}">Four pixels of travel</p>
          <div style="height: 4px"></div>
        </div>
      </div>
      <div style="${BOX}; ${masked(BOTTOM)}">
        <div style="height: 100%; overflow: auto">
          <div style="height: 176px"></div>
          <p style="${TEXT}">Scrolls into the opaque part</p>
          <div style="height: 100px"></div>
        </div>
      </div>`,
    name: "a bottom fade over a scroller that can barely move",
  },
  {
    html: `
      <div style="${BOX}; ${masked(TOP)}">
        <div style="height: 100%; overflow: auto">
          <p data-expect="contrast:certain" style="${TEXT}">First sidebar link</p>
          <p style="${TEXT}; margin-top: 36px">Below the fade</p>
          <div style="height: 600px"></div>
        </div>
      </div>
      <div style="${BOX}; ${masked(TOP)}">
        <div style="height: 100%; overflow: auto">
          <div style="height: 100px"></div>
          <p style="${TEXT}">Scrolls up through the fade</p>
          <div style="height: 600px"></div>
        </div>
      </div>`,
    name: "a top fade over a sidebar that rests at its first link",
  },
  {
    html: `
      <div style="${BOX}; ${masked(TOP)}">
        <div style="height: 100%; overflow: auto">
          <p data-expect="contrast:certain" style="${TEXT}; position: sticky; top: 0">Pinned group title</p>
          <div style="height: 600px"></div>
        </div>
      </div>
      <div style="${BOX}; ${masked(TOP)}">
        <div style="height: 100%; overflow: auto">
          <p style="${TEXT}; position: sticky; top: 60px">Pinned below the fade</p>
          <div style="height: 600px"></div>
        </div>
      </div>`,
    name: "a sticky title inside a faded scroller",
  },
  {
    html: `
      <div style="${BOX}; overflow-y: auto; ${masked(TOP)}">
        <p data-expect="contrast:certain" style="${TEXT}">First link of a self scroller</p>
        <div style="height: 600px"></div>
      </div>
      <div style="${BOX}; overflow-y: auto; ${masked(BOTTOM)}">
        <div style="height: 176px"></div>
        <p style="${TEXT}">Self scroller with room</p>
        <div style="height: 100px"></div>
      </div>`,
    name: "a faded box that scrolls itself",
  },
  {
    html: `
      <div style="${BOX}; overflow-y: auto; ${masked(BOTTOM)}">
        <div style="height: 400px"></div>
        <p data-expect="contrast:certain" style="${TEXT}; color: rgb(170, 170, 170)">Starts below the port</p>
        <div style="height: 4px"></div>
      </div>
      <div style="${BOX}; overflow-y: auto; ${masked(BOTTOM)}">
        <div style="height: 400px"></div>
        <p style="${TEXT}; color: rgb(51, 51, 51)">Scrolls up past the fade</p>
        <div style="height: 200px"></div>
      </div>`,
    name: "a faded self scroller whose text starts below its port",
  },
  {
    html: `
      <div style="${BOX}; height: 24px; overflow-x: auto; ${masked(RIGHT)}">
        <span style="display: inline-block; width: 204px"></span><span data-expect="contrast:review" style="color: rgb(100, 100, 100)">Tag</span><span style="display: inline-block; width: 4px"></span>
      </div>
      <div style="${BOX}; height: 24px; overflow-x: auto; ${masked(RIGHT)}">
        <span style="display: inline-block; width: 204px"></span><span style="color: rgb(100, 100, 100)">Tag</span><span style="display: inline-block; width: 200px"></span>
      </div>`,
    name: "a chip row faded on the right",
  },
];

describe("contrast under scroll fades", () => {
  let current: Engine | null = null;

  afterEach(() => {
    current?.stop();
    current = null;
    document.body.replaceChildren();
    scrollTo(0, 0);
  });

  it.each(CASES)("$name", async ({ html }) => {
    document.body.innerHTML = `<section>${html}</section>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    await vi.waitFor(
      async () => {
        await engine.flushNow();
        expect(mismatches(engine, "aa")).toStrictEqual([]);
      },
      { interval: 100, timeout: 4000 }
    );
  });
});
