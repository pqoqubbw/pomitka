import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const FADE =
  "-webkit-mask-image: linear-gradient(#000 0, #000 calc(100% - 32px), transparent); mask-image: linear-gradient(#000 0, #000 calc(100% - 32px), transparent)";

const LINKS = Array.from(
  { length: 20 },
  (_row, at) =>
    `<li style="height: 30px"><a href="#s${at}" style="display: flex; will-change: transform; font: 14px/30px Arial; color: #333"><span style="width: 2px; height: 18px; background: #111"></span>Value</a></li>`
).join("");

const cell = (expects: string): string =>
  `<div style="overflow: auto; width: 120px"><div style="position: relative"><span style="will-change: scale; font: 14px/20px Arial; color: #555" data-expect="${expects}">14</span></div></div>`;

const shell = (text: string): string => `
  <main style="position: relative; display: grid; grid-template-columns: 240px 140px; width: 380px; height: 300px; overflow: auto; background: #fff">
    <aside style="grid-area: 1 / 2; position: sticky; top: 0; height: 300px">
      <div style="height: 260px; overflow: auto; ${FADE}"><div style="height: 600px"><ul style="margin: 0; padding: 0 0 40px; list-style: none">${LINKS}</ul></div></div>
    </aside>
    <article style="grid-area: 1 / 1; min-width: 0; height: 2400px"><div style="height: 1200px"></div>${text}</article>
  </main>`;

const wide = `<div style="box-sizing: border-box; width: 700px; padding-left: 420px">${cell("contrast:review")}</div>`;

describe("text beside a sticky column of a page that scrolls inside its shell", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    {
      html: shell(cell("")),
      name: "passes a calendar the column never reaches (react-aria.adobe.com)",
    },
    {
      html: shell(wide),
      name: "asks about a calendar that a sideways scroll brings under the column",
    },
  ])("$name", async ({ html }) => {
    document.body.innerHTML = html;
    document.querySelector("main")?.scrollTo(0, 1000.5);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const deep = mismatches(engine, "aa");

    engine.stop();
    document.querySelector("main")?.scrollTo(0, 0);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect([deep, mismatches(engine, "aa")]).toStrictEqual([[], []]);
  });
});
