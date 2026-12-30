import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const LOOP = 3000;

const CRAWL = 1e-6;

const POLL = { interval: 50, timeout: 5000 };

const PAGE = `<style>
  .spot { position: relative; height: 18px; overflow: hidden; margin-top: 60px; background: #fff; font: 500 13px Arial; }
  .note { position: absolute; left: 0; top: 0; color: #084793; animation: turn ${LOOP}ms infinite both; }
  @keyframes turn {
    0% { opacity: 0; transform: translateY(20px); }
    8%, 33% { opacity: 1; transform: none; }
    41%, 100% { opacity: 0; transform: translateY(-20px); }
  }
</style>
<div class="spot">
  <div style="position:relative"><div class="note" id="a">1 person likes it</div></div>
  <div class="note" id="b" style="animation-delay:1s">2 people added it</div>
  <div class="note" id="c" style="animation-delay:2s;color:#e20714;background:rgba(226,7,20,.08)">Last 5 items</div>
</div>
<div class="note" id="d" style="position:static;color:#999">Alone</div>`;

const holdAt = (time: number): void => {
  for (const animation of document.getAnimations()) {
    animation.playbackRate = CRAWL;
    animation.currentTime = LOOP + time;
  }
};

const shown = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(({ data, el, tier }) => `${el.id}:${tier}:${data?.ratio}`)
    .toSorted();

describe("texts that fade in turns on one spot", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([0, 600, 1200, 1800, 2400])(
    "gives one answer when the check starts %d ms into the loop (dr.com.tr)",
    async (time) => {
      document.body.innerHTML = PAGE;
      document.querySelector("#d")?.remove();
      holdAt(time);
      engine = await audit("aa", [contrast]);

      const live = engine;

      await expect
        .poll(() => shown(live), POLL)
        .toStrictEqual(["a:review:?", "b:review:?", "c:review:?"]);
    }
  );

  it("keeps the question when a recheck finds the text transparent", async () => {
    document.body.innerHTML = PAGE;
    document.querySelector("#d")?.remove();
    holdAt(600);
    engine = await audit("aa", [contrast]);

    const live = engine;
    const lines = ["a:review:?", "b:review:?", "c:review:?"];

    await expect.poll(() => shown(live), POLL).toStrictEqual(lines);

    holdAt(1800);
    document.querySelector(".spot")?.classList.add("stuck");

    document
      .querySelector(".spot")
      ?.insertAdjacentHTML("afterend", '<p id="e" style="color:#999">New</p>');

    await expect
      .poll(() => shown(live), POLL)
      .toStrictEqual([...lines, "e:certain:2.84"]);
  });

  it.each([
    ["off the page", "position:absolute;left:-9999px"],
    ["in a folded panel", "height:0"],
    ["in a clipped away box", "clip-path:inset(50%)"],
    ["with clear ink", "-webkit-text-fill-color:transparent"],
  ])("stays silent about texts %s", async (_name, style) => {
    document.body.innerHTML = PAGE;
    document.querySelector("#d")?.remove();
    document.querySelector(".spot")?.setAttribute("style", style);
    holdAt(600);
    engine = await audit("aa", [contrast]);

    expect(shown(engine)).toStrictEqual([]);
  });

  it.each([0, 100, 600, 1200, 1800, 2400])(
    "gives one answer %d ms into a loop that slides in at full strength",
    async (time) => {
      document.body.innerHTML = `${PAGE}<style>
        @keyframes turn {
          0% { opacity: 1; transform: translateY(100%); }
          8%, 33% { opacity: 1; transform: none; }
          41%, 100% { opacity: 0; transform: none; }
        }
      </style>`;

      document.querySelector("#d")?.remove();
      holdAt(time);
      engine = await audit("aa", [contrast]);

      const live = engine;

      await expect
        .poll(() => shown(live), POLL)
        .toStrictEqual(["a:review:?", "b:review:?", "c:review:?"]);
    }
  );

  it("fails texts in rows that a transform moves apart", async () => {
    document.body.innerHTML = `${PAGE}
      <div style="position:relative;height:160px">
        <div style="position:absolute;top:0;left:0"><div class="note" id="e" style="position:static;color:#999">Live</div></div>
        <div style="position:absolute;top:0;left:0;transform:translateY(60px)"><div class="note" id="f" style="position:static;color:#999">Live</div></div>
      </div>`;

    document.querySelector(".spot")?.remove();
    document.querySelector("#d")?.remove();
    holdAt(600);
    engine = await audit("aa", [contrast]);

    expect(shown(engine)).toStrictEqual(["e:certain:2.84", "f:certain:2.84"]);
  });

  it("fails a text over a ring that fades and shows no words", async () => {
    document.body.innerHTML = `${PAGE}<div style="position:relative">
      <span class="note" style="inset:0;color:#999"></span>
      <div class="note" id="e" style="position:static;color:#999">Live</div>
    </div>`;

    document.querySelector(".spot")?.remove();
    document.querySelector("#d")?.remove();
    holdAt(600);
    engine = await audit("aa", [contrast]);

    expect(shown(engine)).toStrictEqual(["e:certain:2.84"]);
  });

  it("still fails a text that fades on a spot of its own", async () => {
    document.body.innerHTML = PAGE;
    document.querySelector(".spot")?.remove();
    holdAt(LOOP / 5);
    engine = await audit("aa", [contrast]);

    expect(shown(engine)).toStrictEqual(["d:certain:2.84"]);
  });
});
