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

const REVIEW_WITHOUT_REPLAY = 'data-expect-webkit="contrast:review"';

const card = (text: string, attributes: string): string =>
  `<div style="position: relative; flex: none; width: 180px; height: 120px; background: rgb(255, 255, 255)">
    <i style="position: absolute; inset: 0; background: conic-gradient(from 90deg at 80% 0, rgb(20, 20, 20) 90deg, rgb(255, 255, 255) 90deg)"></i>
    <p ${attributes}; position: relative; width: 100px; margin: 0">${text}</p>
  </div>`;

const carousel = (mask: string, last: string): string => `
  <div style="${BOX}; ${masked(mask)}; display: flex; overflow-x: auto">
    ${card("First", `${REVIEW_WITHOUT_REPLAY} style="color: rgb(40, 40, 40)`)}
    ${card("Faint", `data-expect="contrast:certain" ${REVIEW_WITHOUT_REPLAY} style="color: rgb(170, 170, 170)`)}
    ${card("Last", `${last} style="color: rgb(40, 40, 40)`)}
  </div>`;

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
  {
    html: `
      ${carousel(RIGHT, REVIEW_WITHOUT_REPLAY)}
      ${carousel("linear-gradient(to right, rgb(0, 0, 0) 40px, rgba(0, 0, 0, 0.6) 60px)", 'data-expect="contrast:review"')}`,
    name: "cards over a decoration inside a carousel that fades at its own edge",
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

const side = (left: string, item: string): string =>
  `<div data-side style="${BOX}; --start: 0px; --end: 200px; overflow: hidden auto; scrollbar-width: none; mask-composite: intersect; mask-image: linear-gradient(to left, rgb(0, 0, 0) ${left}, rgba(0, 0, 0, 0) 100%), linear-gradient(to right, rgb(0, 0, 0) 100%, rgba(0, 0, 0, 0) 100%), linear-gradient(rgb(0, 0, 0) calc(100% - min(24px, var(--end))), rgba(0, 0, 0, 0) 100%), linear-gradient(to top, rgb(0, 0, 0) calc(100% - min(24px, var(--start))), rgba(0, 0, 0, 0) 100%), linear-gradient(rgb(255, 255, 255), rgb(255, 255, 255))">
    <div style="height: 376px"></div><p ${item} style="${TEXT}">Last page</p>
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

  it("base-ui.com demo tabs whose fade a script narrows to the scroll left on each side", async () => {
    document.body.innerHTML = `<section>
      <div data-strip style="${BOX}; height: 36px; display: flex; overflow-x: scroll; overflow-y: hidden; scrollbar-width: none; mask-image: linear-gradient(to right, transparent, rgb(0, 0, 0) min(24px, var(--overflow-start, 0px)), rgb(0, 0, 0) calc(100% - min(24px, var(--overflow-end, 0px))), transparent), linear-gradient(rgb(0, 0, 0), rgb(0, 0, 0)); mask-repeat: no-repeat; mask-position: 0 0, 0 100%; mask-size: 100% calc(100% - 1px), 100% 1px">
        ${["index", "button", "checkbox", "field", "form", "switch"]
          .map(
            (name) =>
              `<a href="#${name}" style="flex: none; padding: 6px 12px; color: rgb(100, 100, 100)">${name}.tsx</a>`
          )
          .join("")}
      </div>
    </section>`;

    const strip = document.querySelector<HTMLElement>("[data-strip]");

    if (strip === null) {
      throw new Error("the strip did not render");
    }

    const mirror = (): void => {
      const room = strip.scrollWidth - strip.clientWidth;

      strip.style.setProperty("--overflow-start", `${strip.scrollLeft}px`);
      strip.style.setProperty("--overflow-end", `${room - strip.scrollLeft}px`);
    };

    mirror();
    strip.addEventListener("scroll", mirror);

    const engine = await audit("aa", [contrast]);

    current = engine;

    await expect(settled(engine)).resolves.toStrictEqual([]);

    const { passes } = engine.stats;

    await new Promise((resolve) => {
      strip.addEventListener("scroll", resolve, { once: true });
      strip.scrollLeft = strip.scrollWidth;
    });

    engine.rescan();

    await vi.waitFor(
      async () => {
        await engine.flushNow();
        expect(engine.stats.passes).toBeGreaterThan(passes);
      },
      { interval: 100, timeout: 4000 }
    );

    await expect(settled(engine)).resolves.toStrictEqual([]);
  });

  it("shadcn.com sidebar whose edge fades follow its own scroll timeline", async () => {
    document.body.innerHTML = `<section>
      <style>
        @property --fade-t { syntax: "<length-percentage>"; inherits: false; initial-value: 0px }
        @property --fade-b { syntax: "<length-percentage>"; inherits: false; initial-value: 0px }
        @keyframes fade-t { from { --fade-t: 0px } }
        @keyframes fade-b { to { --fade-b: 0px } }
        .scroll-fade {
          --fade-t: min(12%, 40px);
          --fade-b: min(12%, 40px);
          mask-image: linear-gradient(transparent 0, #000 var(--fade-t), #000 calc(100% - var(--fade-b)), transparent 100%);
          animation: fade-t 1ms ease-in-out both, fade-b 1ms ease-in-out both;
          animation-timeline: scroll(self y), scroll(self y);
          animation-range: 0 96px, calc(100% - 96px) 100%;
        }
      </style>
      <div class="scroll-fade" data-menu style="${BOX}; height: 300px; overflow: hidden auto">
        ${Array.from({ length: 30 }, (_, index) => `<a href="#${index}" style="display: block; height: 32px; color: rgb(100, 100, 100)">Item ${index}</a>`).join("")}
      </div>
    </section>`;

    const menu = document.querySelector<HTMLElement>("[data-menu]");

    if (!CSS.supports("animation-timeline", "scroll()")) {
      for (const end of menu?.querySelectorAll<HTMLElement>(
        ":first-child, :last-child"
      ) ?? []) {
        end.dataset.expect = "contrast:review";
      }
    }

    const engine = await audit("aa", [contrast]);

    current = engine;

    await expect(settled(engine)).resolves.toStrictEqual([]);
  });

  it("coss.com sidebar whose four edge fades intersect", async () => {
    document.body.innerHTML = `<section>${side("100%", "")}${side("calc(100% - 60px)", 'data-expect="contrast:certain"')}</section>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    await expect(settled(engine)).resolves.toHaveLength(1);
  });

  it("a fixed edge fade still counts after a script mirrors the scroll into one unrelated property", async () => {
    document.body.innerHTML = `<section>
      <div data-strip style="${BOX}; height: 36px; display: flex; overflow-x: scroll; overflow-y: hidden; scrollbar-width: none; mask-image: linear-gradient(to right, rgb(0, 0, 0) 80%, transparent)">
        ${["index", "button", "checkbox", "field", "form", "switch"]
          .map(
            (name) =>
              `<a href="#${name}" style="flex: none; padding: 6px 12px; color: rgb(100, 100, 100)">${name}.tsx</a>`
          )
          .join("")}
      </div>
    </section>`;

    const strip = document.querySelector<HTMLElement>("[data-strip]");

    if (strip === null) {
      throw new Error("the strip did not render");
    }

    const mirror = (): void => {
      strip.style.setProperty("--scroll-x", `${strip.scrollLeft}px`);
    };

    mirror();
    strip.addEventListener("scroll", mirror);

    const engine = await audit("aa", [contrast]);

    current = engine;

    const quiet = async (): Promise<string[]> => {
      await vi.waitFor(async () => {
        expect(engine.loading()).toBe(false);
        await engine.flushNow();
      });

      return verdicts(engine).toSorted();
    };

    const atLoad = await quiet();

    expect(atLoad).not.toStrictEqual([]);

    const { passes } = engine.stats;

    await new Promise((resolve) => {
      strip.addEventListener("scroll", resolve, { once: true });
      strip.scrollLeft = 120;
    });

    engine.rescan();

    await vi.waitFor(
      async () => {
        await engine.flushNow();
        expect(engine.stats.passes).toBeGreaterThan(passes);
      },
      { interval: 100, timeout: 4000 }
    );

    await expect(quiet()).resolves.toStrictEqual(atLoad);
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
