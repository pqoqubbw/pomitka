import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };

const TEXTS =
  '<h2 style="font-size:20px">Terms</h2><p>First line</p><p class="pale" style="color:#bbb">Second line</p>';

const shown = (engine: Engine): string[] =>
  [...engine.issues.values()].map(
    ({ el, tier }) => `${el.textContent ?? ""}:${tier}`
  );

const PLATE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40"/></svg>')}`;

const rowOf = (words: string, icon: string): string =>
  `<div style="display: flex; align-items: center; gap: 12px; margin: 80px 0"><img width="40" height="40" ${icon}><p style="margin: 0; color: #767676">${words}</p></div>`;

describe("text under a blur", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("asks once about each blurred block and answers when the blur goes", async () => {
    document.body.innerHTML = `<main style="filter:blur(16px);margin:80px 0">${TEXTS}</main><aside style="filter:blur(5px);margin:200px 0">${TEXTS}</aside>`;
    engine = await audit("aa", [contrast]);

    const live = engine;

    expect(shown(live)).toStrictEqual(["Terms:review", "Terms:review"]);

    document.querySelector("main")?.style.removeProperty("filter");

    await expect
      .poll(() => shown(live).toSorted(), POLL)
      .toStrictEqual(["Second line:certain", "Terms:review"]);
  });

  it("asks once about a page that a consent layer blurs by 2px (edupedu.ro)", async () => {
    document.body.innerHTML = `<main style="filter:blur(2px)">${TEXTS}</main>`;
    engine = await audit("aa", [contrast]);

    const live = engine;

    expect(shown(live)).toStrictEqual(["Terms:review"]);

    document.querySelector("main")?.style.removeProperty("filter");

    await expect
      .poll(() => shown(live), POLL)
      .toStrictEqual(["Second line:certain"]);
  });

  it("asks about text beside a blurred icon only once the icon has something to blur (autodielygafa.sk)", async () => {
    document.body.innerHTML = `<style>img { filter: blur(8px); } .framed { border: 1px solid #000; }</style>${rowOf("Bare", 'alt=""')}${rowOf("Named", 'alt="Oil"')}${rowOf("Filled", 'alt="" style="background: #000"')}${rowOf("Framed", 'alt="" class="framed"')}${rowOf("Shaded", 'alt="" style="box-shadow: 0 0 0 1px #000"')}${rowOf("Drawn", `alt="" style='content: url("${PLATE}")'`)}${rowOf("Edged", 'alt="" style="border: 0 solid; border-image: linear-gradient(#000, #000) 1 / 30px"')}${rowOf("Dropped", 'alt="" style="filter: drop-shadow(20px 0 0 #000)"')}`;
    engine = await audit("aa", [contrast]);

    const live = engine;

    expect(shown(live).toSorted()).toStrictEqual([
      "Drawn:review",
      "Dropped:review",
      "Edged:review",
      "Filled:review",
      "Framed:review",
      "Named:review",
      "Shaded:review",
    ]);

    document.querySelector("img")?.setAttribute("src", PLATE);

    await expect
      .poll(() => shown(live).filter((row) => row.startsWith("Bare")), POLL)
      .toHaveLength(1);
  });

  it("asks about every text when the blur leaves the letters readable", async () => {
    document.body.innerHTML = `<main style="filter:blur(1px)">${TEXTS}</main>`;
    engine = await audit("aa", [contrast]);

    expect(shown(engine)).toStrictEqual([
      "Terms:review",
      "First line:review",
      "Second line:review",
    ]);
  });
});
