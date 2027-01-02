import { afterEach, describe, expect, it } from "vitest";

import { VEIL_REASON } from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, HOME } from "./helpers";
import { settle } from "./settle";

const TEXT = "margin: 0; padding: 20px; font: 16px/24px sans-serif;";

const FULL = "position: absolute; inset: 0;";

const SHADE = `${FULL} z-index: 40; background: rgba(0, 0, 0, 0.5);`;

const shell = (inside: string, more = ""): string =>
  `<div style="${FULL} overflow: hidden; background: #fff"><main style="height: 100%; overflow: auto"><p id="near" style="${TEXT} color: #999">Orders</p>${more}</main>${inside}</div>`;

const line = (id: string, more = ""): string =>
  `<p id="${id}" style="${TEXT} color: #999; background: #fff; ${more}">Orders</p>`;

const slide = (id: string, color: string): string =>
  `<section style="${FULL} background: ${color}"><div style="${FULL} background: rgba(0, 0, 0, 0.5)"></div><p id="${id}" style="${TEXT} position: relative; color: #fff">Autumn sale</p></section>`;

const tile = (draw: (paint: CanvasRenderingContext2D) => void): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 8;
  canvas.height = 8;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    draw(paint);
  }

  return canvas.toDataURL("image/png");
};

const pictured = (picture: string, laid = ""): string =>
  `<p id="near" style="${TEXT} color: #999; background: #fff">Orders</p><div id="shade" style="position: fixed; inset: 0; z-index: 40; background: url(${picture}) ${laid}"></div>`;

const engines: Engine[] = [];

const told = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(({ el, reason, tier }) =>
      [el.id, tier, reason === VEIL_REASON ? "veil" : ""]
        .filter(Boolean)
        .join(":")
    )
    .toSorted();

const checked = async (html: string): Promise<Engine> => {
  document.body.innerHTML = html;

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);

  return engine;
};

describe("absolute layers over the whole page", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("gluestack.io gives the page behind the shade of an open dialog the verdicts it has after it", async () => {
    const engine = await checked(
      shell(
        `<div id="shade" style="${SHADE}"></div><div role="dialog" aria-label="Delete" style="position: absolute; z-index: 50; left: 300px; top: 200px; background: #fff"><p id="ask" style="${TEXT} color: #999">Delete this post?</p></div>`,
        `<div style="height: 3000px"></div><p id="far" style="${TEXT} color: #999">Archive</p>${HOME}`
      )
    );

    expect(told(engine)).toStrictEqual([
      "ask:certain",
      "far:certain",
      "near:certain",
    ]);

    document.querySelector("#shade")?.remove();

    await expect
      .poll(() => told(engine))
      .toStrictEqual(["ask:certain", "far:certain", "near:certain"]);
  });

  it("avisa-hordaland.no changes nothing behind a shade that starts below the page head", async () => {
    const engine = await checked(
      `<div style="position: relative">${line("head")}${line("bar", "position: sticky; top: 0")}<div style="height: 3000px"></div>${HOME}${line("far")}<div style="height: 100px; overflow: auto">${line("inner")}<div style="height: 400px"></div></div><div id="shade" style="${SHADE} top: 64px"></div></div>`
    );

    expect(told(engine)).toStrictEqual([
      "bar:certain",
      "far:certain",
      "head:certain",
      "inner:certain",
    ]);
  });

  it("topmidianews.com.br changes nothing behind a shade drawn with a see-through picture", async () => {
    const dim = tile((paint) => {
      paint.fillStyle = "rgba(20, 20, 20, 0.7)";
      paint.fillRect(0, 0, 8, 8);
    });
    const engine = await checked(HOME + pictured(dim));

    expect(told(engine)).toStrictEqual(["near:certain"]);
  });

  it("keeps checking the text when the picture over the page has holes", async () => {
    const dots = tile((paint) => {
      paint.fillStyle = "rgba(20, 20, 20, 0.7)";
      paint.fillRect(0, 0, 4, 4);
    });
    const engine = await checked(pictured(dots));

    expect(told(engine)).toStrictEqual(["near:certain"]);
  });

  it("keeps checking the text beside a small picture in the middle of the screen", async () => {
    const logo = tile((paint) => {
      paint.fillStyle = "rgba(20, 20, 20, 0.7)";
      paint.fillRect(0, 0, 8, 8);
    });
    const engine = await checked(pictured(logo, "no-repeat center"));

    expect(told(engine)).toStrictEqual(["near:certain"]);
  });

  it.each([
    {
      html: `<div style="position: relative"><p id="near" style="${TEXT} color: #999; background: #fff">Orders</p><div style="height: 3000px"></div><div id="shade" style="${SHADE} top: 80vh"></div></div>`,
      name: "leaves most of the first screen clear",
    },
    ...["overflow: hidden", "clip-path: inset(0)"].map((cut) => ({
      html: `<header style="height: 64px"></header><section style="position: relative; height: 300px; ${cut}"><div id="shade" style="${SHADE} bottom: auto; height: 9999px"></div></section>${line("near")}<div style="height: 3000px"></div>`,
      name: `is cut to its own section by ${cut}`,
    })),
    {
      html: shell(
        `<div id="shade" style="${SHADE} pointer-events: none"></div>`
      ),
      name: "lets clicks through",
    },
    {
      html: `<div id="shade" style="${SHADE}"></div><p id="near" style="${TEXT} color: #999; background: #fff">Orders</p><div style="height: 3000px"></div>`,
      name: "ends above the rest of the page",
    },
    {
      html: `<div style="${FULL} overflow: auto; background: #fff"><div id="shade" style="${SHADE}"></div><p id="near" style="${TEXT} color: #999">Orders</p><div style="height: 3000px"></div></div>`,
      name: "scrolls away with its scroller",
    },
  ])("keeps checking the text when the layer $name", async ({ html }) => {
    const engine = await checked(html);

    expect(told(engine)).toStrictEqual(["near:certain"]);
  });

  it.each([
    { head: "", name: "at the top of the page" },
    { head: '<header style="height: 64px"></header>', name: "below a header" },
  ])(
    "does not ask about the shade of a slide that covers the slide before it $name",
    async ({ head }) => {
      const engine = await checked(
        `${head}<div style="position: relative; height: 100vh; overflow: hidden">${slide("first", "#456")}${slide("second", "#654")}</div>`
      );

      expect(told(engine)).toStrictEqual([]);
    }
  );
});
