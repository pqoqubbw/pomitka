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

const ROWS = '<div style="height:900px"></div>';

const TEXT = "margin:0;font:16px/40px sans-serif";

const shell = (fill: string): string =>
  `<style>html{height:100%;overflow:hidden;background:${fill}}body{height:100%;margin:0;overflow:auto}</style><div style="height:300px"></div><p style="${TEXT};color:#666">Alpha</p><div style="height:2000px"></div>`;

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
    [
      "passes a heading that only moves up to the darker end",
      `<aside class="moves" style="width:200px;height:400px;overflow:auto;background:linear-gradient(#1e3a8a,#60a5fa)"><p style="${TEXT};color:#fff">Alpha</p>${ROWS}</aside>`,
      [],
    ],
    [
      "passes the same heading in a right-to-left panel",
      `<aside class="moves" dir="rtl" style="width:200px;height:400px;overflow:auto;background:linear-gradient(#1e3a8a,#60a5fa)"><p style="${TEXT};color:#fff">Alpha</p>${ROWS}</aside>`,
      [],
    ],
    [
      "asks about a right-to-left row that scrolls over a sideways gradient",
      `<div class="back" dir="rtl" style="display:flex;width:300px;overflow-x:auto;background:linear-gradient(90deg,#333,#fff)"><p style="${TEXT};flex:none;width:80px;color:#666">Alpha</p><div style="flex:none;width:900px"></div></div>`,
      ["Alpha:review"],
    ],
    [
      "asks about vertical text that scrolls over a sideways gradient",
      `<div class="back" style="writing-mode:vertical-rl;width:300px;height:200px;overflow-x:auto;background:linear-gradient(90deg,#fff,#333)"><p style="margin:0;width:240px"></p><p style="${TEXT};color:#444">Alpha</p><div style="width:900px"></div></div>`,
      ["Alpha:review"],
    ],
    [
      "asks about text in a page whose body scrolls over the gradient of the root",
      shell("linear-gradient(#fff,#333)"),
      ["Alpha:review"],
    ],
    [
      "asks about text in a body that scrolls over its own gradient",
      `${shell("none")}<style>body{background:linear-gradient(#fff,#333)}</style>`,
      ["Alpha:review"],
    ],
    [
      "passes text in a body that lends its overflow to the window",
      `${shell("#fff")}<style>html{overflow:visible}body{background:linear-gradient(#333,#fff 100px)}</style>`,
      [],
    ],
  ])("%s", async (_name, html, expected) => {
    document.body.innerHTML = html;

    const seen: string[][] = [];

    for (const at of TOPS) {
      (document.querySelector(".moves") ?? document.body).scrollTo(at, at);
      document.querySelector(".back")?.scrollTo(-at, 0);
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
