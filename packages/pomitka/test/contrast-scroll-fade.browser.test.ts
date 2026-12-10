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
          <p data-expect="contrast:review" style="${TEXT}">Four pixels of travel</p>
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
          <p data-expect="contrast:review" style="${TEXT}">First sidebar link</p>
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
        <p data-expect="contrast:review" style="${TEXT}">First link of a self scroller</p>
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
      <div style="${BOX}; overflow-y: auto; ${masked(BOTTOM)}">
        <div style="height: 400px"></div>
        <p data-expect="contrast:review" style="${TEXT}; color: rgb(170, 170, 170); text-shadow: 0 0 2px rgb(0, 0, 0)">Shadowed below the port</p>
        <div style="height: 4px"></div>
      </div>`,
    name: "a faded self scroller whose text has a shadow",
  },
  {
    html: `
      <div style="${BOX}; overflow-y: auto; ${masked(BOTTOM)}">
        <div style="height: 400px"></div>
        <p data-expect="contrast:certain" style="${TEXT}; color: rgb(170, 170, 170)">Fails even without the fade</p>
        <div style="height: 4px"></div>
      </div>
      <div style="${BOX}; overflow-y: auto; ${masked(BOTTOM)}">
        <div style="height: 400px"></div>
        <p data-expect="contrast:review" style="${TEXT}">Fails only under the fade</p>
        <div style="height: 4px"></div>
      </div>`,
    name: "text that stays in a fade at the end of its scroll",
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

const EDGE =
  "linear-gradient(rgb(0, 0, 0) calc(100% - 32px), rgba(0, 0, 0, 0) 100%)";

const RISE = "linear-gradient(rgba(0, 0, 0, 0), rgb(0, 0, 0) 32px)";

const CLEAR = "linear-gradient(rgb(0, 0, 0), rgb(0, 0, 0))";

const ITEM = "margin: 0; height: 24px; color: rgb(0, 0, 0)";

const LANGUAGES = Array.from(
  { length: 15 },
  (_, index) => `<p style="${ITEM}">Language ${index}</p>`
).join("");

const PICKER = `
  <div popover="auto" style="position: fixed; inset: auto auto 8px 8px; margin: 0; padding: 0; border: 0; width: 240px; background: transparent; font: 16px/24px sans-serif; white-space: nowrap">
    <div style="position: relative; z-index: 1; overflow: clip; background: rgb(255, 255, 255); border-radius: 12px">
      <div style="height: 40px"></div>
      <div data-scroller style="height: 200px; overflow-y: auto; ${masked(EDGE)}">
        <div style="padding: 4px 12px 12px">
          ${LANGUAGES}
          <p data-last style="${ITEM}">Last language</p>
        </div>
      </div>
    </div>
  </div>`;

const verdicts = (engine: Engine): string[] =>
  [...engine.issues.values()].map(
    (issue) => `${issue.el.textContent}: ${issue.tier} ${issue.reason ?? ""}`
  );

const openPicker = (): { last: HTMLElement; scroller: HTMLElement } => {
  document.body.innerHTML = `<section>${PICKER}</section>`;
  document.querySelector<HTMLElement>("[popover]")?.showPopover();

  const scroller = document.querySelector<HTMLElement>("[data-scroller]");
  const last = document.querySelector<HTMLElement>("[data-last]");

  if (scroller === null || last === null) {
    throw new Error("the picker did not render");
  }

  return { last, scroller };
};

const settled = async (engine: Engine): Promise<string[]> => {
  await vi.waitFor(
    async () => {
      await engine.flushNow();
      expect(mismatches(engine, "aa")).toStrictEqual([]);
    },
    { interval: 100, timeout: 4000 }
  );

  return verdicts(engine);
};

const scrolledTo = async (
  engine: Engine,
  scroller: HTMLElement,
  top: number
): Promise<string[]> => {
  const { passes } = engine.stats;

  await new Promise((resolve) => {
    scroller.addEventListener("scroll", resolve, { once: true });
    scroller.scrollTop = top;
  });

  engine.rescan();

  await vi.waitFor(
    async () => {
      await engine.flushNow();
      expect(engine.stats.passes).toBeGreaterThan(passes);
    },
    { interval: 100, timeout: 4000 }
  );

  return await settled(engine);
};

describe("contrast under scroll fades", () => {
  let current: Engine | null = null;

  afterEach(() => {
    current?.stop();
    current = null;
    document.body.replaceChildren();
    scrollTo(0, 0);
  });

  it("keeps the verdict on the last item of a faded popover list while it scrolls", async () => {
    const { last, scroller } = openPicker();

    last.dataset.expect = "contrast:review";

    const engine = await audit("aa", [contrast]);

    current = engine;

    const rest = await settled(engine);

    expect(rest).toHaveLength(1);

    await expect(
      scrolledTo(engine, scroller, scroller.scrollHeight)
    ).resolves.toStrictEqual(rest);

    await expect(scrolledTo(engine, scroller, 0)).resolves.toStrictEqual(rest);
  });

  it("follows a fade the page moves between the ends of the list", async () => {
    const { last, scroller } = openPicker();

    last.dataset.expect = "contrast:review";

    const engine = await audit("aa", [contrast]);

    current = engine;

    await settled(engine);

    scroller.scrollTop = scroller.scrollHeight;

    scroller.setAttribute(
      "style",
      `height: 200px; overflow-y: auto; ${masked(CLEAR)}`
    );

    delete last.dataset.expect;

    await expect(settled(engine)).resolves.toStrictEqual([]);

    const first = scroller.querySelector<HTMLElement>("p");

    if (first === null) {
      throw new Error("the picker has no items");
    }

    first.dataset.expect = "contrast:review";

    scroller.setAttribute(
      "style",
      `height: 200px; overflow-y: auto; ${masked(RISE)}`
    );

    await expect(settled(engine)).resolves.toHaveLength(1);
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
