import { afterEach, describe, expect, it } from "vitest";

import { labelInName } from "../src/rules/label-in-name";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const link = (css: string): string =>
  `<a href="/p" aria-label="Learn about our offer" style="font: 16px/20px Arial; ${css}">Compare pricing plans</a>`;

const panel = (content: string, css = ""): string =>
  `<div id="panel" style="height: 300px; overflow-y: auto; ${css}">${content}<main style="height: 3000px">Text</main></div>`;

describe("content before the start of the page", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    window.scrollTo(0, 0);
    document.body.removeAttribute("style");
    document.body.innerHTML = "";
  });

  it.each([
    ["scrolls with its panel", panel(link("")), ["certain"]],
    [
      "is placed in its positioned panel",
      panel(link("position: absolute; top: 0; left: 0"), "position: relative"),
      ["certain"],
    ],
    [
      "waits above a panel that does not hold it",
      panel(link("position: absolute; top: -40px; left: 0")),
      [],
    ],
    [
      "is fixed above the screen",
      panel(link("position: fixed; top: -200px; left: 0")),
      [],
    ],
    [
      "is fixed and moved above the screen",
      panel(link("position: fixed; top: 0; transform: translateY(-100%)")),
      [],
    ],
    [
      "waits above a panel with a boxless wrapper in it",
      panel(
        `<div style="display: contents; position: relative">${link("position: absolute; top: -200px; left: 0")}</div>`
      ),
      [],
    ],
    [
      "waits far to the left inside its panel",
      panel(link("position: absolute; left: -9999px")),
      [],
    ],
  ])(
    "judges a link that %s the same with the panel scrolled",
    async (_name, html, want) => {
      document.body.innerHTML = html;

      const tiers: string[][] = [];

      for (const top of [0, 100, 500]) {
        document.querySelector("#panel")?.scrollTo(0, top);

        const running = await audit("aa", [labelInName]);

        tiers.push([...running.issues.values()].map(({ tier }) => tier));
        running.stop();
      }

      expect(tiers).toStrictEqual([want, want, want]);
    }
  );

  it.each([
    ["placed on the page", link("position: absolute; top: 100px; left: 0")],
    [
      "in a header placed on the page",
      `<header style="position: absolute; top: 0">${link("")}</header>`,
    ],
  ])(
    "judges a link %s the same with the window scrolled",
    async (_name, html) => {
      document.body.innerHTML = `${html}<main style="height: 3000px">Text</main>`;

      const tiers: string[][] = [];

      for (const top of [0, 500]) {
        window.scrollTo(0, top);

        const running = await audit("aa", [labelInName]);

        tiers.push([...running.issues.values()].map(({ tier }) => tier));
        running.stop();
      }

      expect(tiers).toStrictEqual([["certain"], ["certain"]]);
    }
  );

  it("keeps a skip link fixed above the screen out while the page is scrolled", async () => {
    document.body.innerHTML = `${link("position: fixed; top: -200px; left: 0")}<main style="height: 3000px">Text</main>`;
    window.scrollTo(0, 500);
    engine = await audit("aa", [labelInName]);

    expect([...engine.issues.values()]).toStrictEqual([]);
  });
});
