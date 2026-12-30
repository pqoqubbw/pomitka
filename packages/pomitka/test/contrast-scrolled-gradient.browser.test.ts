import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const TABS = ["Monde", "Politique", "Conso", "Sports"]
  .map(
    (word) =>
      `<a href="#${word}" style="flex:none;width:120px;color:#00458c;font:700 19px/36px sans-serif;text-decoration:none">${word}</a>`
  )
  .join("");

const HEADER = `<header style="width:300px;padding-top:50px;background:linear-gradient(#00458c 50px, #fff 50px)"><nav class="moves" style="display:flex;overflow-x:auto;scrollbar-width:none">${TABS}</nav></header>`;

const panel = (fill: string): string =>
  `<aside class="moves" style="width:200px;height:200px;overflow:auto;background:linear-gradient(${fill})"><p style="margin:0;color:#666;font:16px/40px sans-serif">Alpha</p><div style="height:900px"></div></aside>`;

const TOPS = [0, 20, 90];

describe("text that scrolls over a gradient outside its scroller", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    ["passes a menu that scrolls sideways under two flat bands", HEADER, []],
    [
      "asks about text that scrolls from a light end to a dark one",
      panel("#fff,#333"),
      ["Alpha:review"],
    ],
    [
      "fails text that no part of the gradient can hold",
      panel("#777,#888"),
      ["Alpha:certain"],
    ],
    [
      "passes text that every part of the gradient holds",
      panel("#fff,#eee"),
      [],
    ],
  ])("%s", async (_name, html, expected) => {
    document.body.innerHTML = html;

    const seen: string[][] = [];

    for (const at of TOPS) {
      document.querySelector(".moves")?.scrollTo(at, at);
      engine?.stop();
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [contrast]);

      seen.push(
        [...engine.issues.values()].map(
          ({ el, tier }) => `${el.textContent ?? ""}:${tier}`
        )
      );
    }

    expect(seen).toStrictEqual(TOPS.map(() => expected));
  });
});
