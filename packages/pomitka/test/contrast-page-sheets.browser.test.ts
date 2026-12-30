import { afterEach, describe, expect, it } from "vitest";

import { VEIL_REASON } from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const TEXT = "margin: 0; padding: 20px; font: 16px/24px sans-serif;";

const FULL = "position: absolute; inset: 0;";

const SHADE = `${FULL} z-index: 40; background: rgba(0, 0, 0, 0.5);`;

const shell = (inside: string, more = ""): string =>
  `<div style="${FULL} overflow: hidden; background: #fff"><main style="height: 100%; overflow: auto"><p id="near" style="${TEXT} color: #999">Orders</p>${more}</main>${inside}</div>`;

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

  it("gluestack.io asks once about the shade of an open dialog and brings the page back after it", async () => {
    const engine = await checked(
      shell(
        `<div id="shade" style="${SHADE}"></div><div role="dialog" aria-label="Delete" style="position: absolute; z-index: 50; left: 300px; top: 200px; background: #fff"><p id="ask" style="${TEXT} color: #999">Delete this post?</p></div>`,
        `<div style="height: 3000px"></div><p id="far" style="${TEXT} color: #999">Archive</p>`
      )
    );

    expect(told(engine)).toStrictEqual(["ask:certain", "shade:review:veil"]);

    document.querySelector("#shade")?.remove();

    await expect
      .poll(() => told(engine))
      .toStrictEqual(["ask:certain", "far:certain", "near:certain"]);
  });

  it.each([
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

  it("does not ask about the shade of a slide that covers the slide before it", async () => {
    const slide = (id: string, color: string): string =>
      `<section style="${FULL} background: ${color}"><div style="${FULL} background: rgba(0, 0, 0, 0.5)"></div><p id="${id}" style="${TEXT} position: relative; color: #fff">Autumn sale</p></section>`;

    const engine = await checked(
      `<div style="${FULL} overflow: hidden">${slide("first", "#456")}${slide("second", "#654")}</div>`
    );

    expect(told(engine)).toStrictEqual([]);
  });
});
