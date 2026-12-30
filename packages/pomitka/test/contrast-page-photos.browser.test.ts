import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const TEXT = "margin: 0; font: 16px/24px sans-serif; color: #888;";

const PINK = "color: color(display-p3 0.95 0.45 0.7);";

const words = (id: string, ink: string): string =>
  `<p id="${id}" style="${TEXT} color: ${ink}; position: relative">Klantenservice</p>`;

const picture = (paint: (brush: CanvasRenderingContext2D) => void): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 400;
  canvas.height = 600;

  const brush = canvas.getContext("2d");

  if (brush === null) {
    throw new Error("no 2d context");
  }

  brush.fillStyle = "#000";
  brush.fillRect(0, 0, 400, 600);
  paint(brush);

  return canvas.toDataURL();
};

const photo = (): string =>
  picture((brush) => {
    brush.fillStyle = "#fff";
    brush.fillRect(0, 40, 90, 400);
    brush.fillStyle = "#1a0a28";
    brush.fillRect(110, 40, 290, 400);
  });

const beam = (): string =>
  picture((brush) => {
    brush.fillStyle = "#fff";
    brush.fillRect(0, 300, 400, 300);
  });

const rail = (width: string): string =>
  `<div style="${width}; border: solid rgba(255, 255, 255, 0.08); border-width: 0 1px"></div>`;

const page = (main: string, sticky = photo(), screened = beam()): string =>
  `<div style="position: relative; z-index: 0; width: 400px; height: 2400px; background: #000"><div style="position: sticky; top: 0; z-index: -1; height: 0"><div style="position: absolute; left: 0; top: 0; width: 400px; height: 600px; background: url(${sticky}) no-repeat"></div></div><div style="position: absolute; inset: 0; z-index: -1; background: url(${screened}) bottom no-repeat; mix-blend-mode: screen"></div><div style="position: absolute; inset: 0; z-index: 1; display: flex; pointer-events: none">${rail("width: 110px")}${rail("flex: 1")}</div><main style="height: 100%; background: rgba(0, 0, 0, 0.8)">${main}</main></div>`;

const GRAY = "color: #949494;";

const code = (id: string, top: number, left = 140, ink = PINK): string =>
  `<pre style="position: absolute; left: ${left}px; top: ${top}px; width: 240px; margin: 0; padding: 12px; box-sizing: border-box; overflow-x: auto; background: rgba(255, 255, 255, 0.05); ${TEXT}"><code id="${id}" style="${ink}">'@headlessui/react' ${"import ".repeat(40)}</code></pre>`;

const line = (id: string, left: number, top: number): string =>
  `<p id="${id}" style="${TEXT} position: absolute; left: ${left}px; top: ${top}px">Listbox</p>`;

const row = (id: string, more = ""): string =>
  `<tr style="${more}"><td id="${id}" style="padding: 8px 16px 8px 0">Command</td></tr>`;

const engines: Engine[] = [];

const told = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(({ el, tier }) => `${el.id || el.tagName}:${tier}`)
    .toSorted();

const checked = async (html: string): Promise<Engine> => {
  document.body.innerHTML = html;

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);

  return engine;
};

describe.runIf(REPLAYS)("photos behind a whole page", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
    window.scrollTo(0, 0);
  });

  it("headlessui.com judges a text by the part of a sticky photo that can pass behind it", async () => {
    const engine = await checked(
      page(
        line("dark", 140, 900) + line("bright", 20, 900) + line("top", 140, 60)
      )
    );

    expect(told(engine)).toStrictEqual(["bright:review"]);

    window.scrollTo(0, 700.5);
    await settle(engine);

    expect(told(engine)).toStrictEqual(["bright:review"]);
  });

  it("headlessui.com judges scrolling code by the photos behind its box", async () => {
    const engine = await checked(
      page(code("clear", 900) + code("beside", 1300, 10) + code("lit", 2200))
    );

    expect(told(engine)).toStrictEqual(["beside:review", "lit:review"]);
  });

  it("headlessui.com adds up a photo and the picture screened over it", async () => {
    const gray = picture((brush) => {
      brush.fillStyle = "#828282";
      brush.fillRect(0, 0, 400, 600);
    });
    const dark = picture(() => {});

    for (const [screened, wants] of [
      [gray, ["both:review"]],
      [dark, []],
    ] as const) {
      // eslint-disable-next-line no-await-in-loop
      const engine = await checked(
        page(code("both", 1900, 140, GRAY), gray, screened)
      );

      expect(told(engine)).toStrictEqual(wants);
    }
  });

  it.each([
    ["multiply", "#0b1020", "#fff", "#334155"],
    ["multiply", "#0b1020", "#fff", "#cbd5e1"],
    ["screen", "#fff", "#0b1020", "#334155"],
  ])(
    "asks about code over a photo that a layer of its own keeps from a %s blend",
    async (mode, floor, tone, ink) => {
      const layer = picture((brush) => {
        brush.fillStyle = tone;
        brush.fillRect(0, 0, 400, 600);
      });
      const engine = await checked(
        `<div style="position: relative; z-index: 0; width: 400px; height: 600px; background: ${floor}"><div style="position: absolute; inset: 0; z-index: -1; overflow: hidden"><div style="position: absolute; inset: 0; background: url(${layer}) no-repeat; mix-blend-mode: ${mode}"></div></div>${code("code", 200, 140, `color: ${ink}`).replace("background: rgba(255, 255, 255, 0.05); ", "")}</div>`
      );

      expect(told(engine)).toStrictEqual(["code:review"]);
    }
  );

  it.each([
    ["multiply", "isolation: isolate", "#0b1020", "#e8c9a0", "#334155"],
    ["multiply", "isolation: isolate", "#0b1020", "#fff", "#cbd5e1"],
    ["screen", "z-index: 0", "#fff", "#111", "#334155"],
  ])(
    "asks about code that shares a layer with a photo in %s mode and %s",
    async (mode, group, floor, tone, ink) => {
      const layer = picture((brush) => {
        brush.fillStyle = tone;
        brush.fillRect(0, 0, 400, 600);
      });
      const engine = await checked(
        `<div style="width: 400px; height: 600px; background: ${floor}"><div style="position: relative; height: 600px; ${group}"><div style="position: absolute; inset: 0; background: url(${layer}) no-repeat; mix-blend-mode: ${mode}"></div>${code("code", 200, 140, `color: ${ink}`).replace("background: rgba(255, 255, 255, 0.05); ", "")}</div></div>`
      );

      expect(told(engine)).toStrictEqual(["code:review"]);
    }
  );

  it("headlessui.com judges the first row of a table whose rows share their lines", async () => {
    const engine = await checked(
      page(
        `<table style="${TEXT} position: absolute; left: 140px; top: 900px; border-collapse: collapse; border-bottom: 1px solid #222">${row("head", "border-bottom: 1px solid #222")}${row("last")}</table>`
      )
    );

    expect(told(engine)).toStrictEqual([]);
  });

  it("123inkt.nl judges text in a panel to the right of the page, whose photo is not read there", async () => {
    document.body.style.background = `url(${photo()}) fixed`;

    const found = told(
      await checked(
        `<div style="position: absolute; left: ${document.documentElement.clientWidth + 200}px; top: 0; width: 300px"><div style="position: relative; background: #fff"><div style="position: absolute; inset: 0; background: linear-gradient(90deg, #fff 200px, #000 260px)"></div>${words("dark", "#444")}${words("light", "#bbb")}</div>${words("bare", "#bbb")}</div>`
      )
    );

    document.body.style.background = "";

    expect(found).toStrictEqual(["bare:review", "light:certain"]);
  });
});
