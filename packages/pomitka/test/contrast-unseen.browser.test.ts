import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="#123"/></svg>')}`;

const card = (id: string, attrs = ""): string =>
  `<div ${attrs} style="position: relative; width: 300px; height: 150px"><h2 id="${id}" style="position: relative; margin: 0; padding: 20px; color: #fefefe; font: 20px/24px Arial">Top 10 beaches</h2></div>`;

const words = (css: string, want: string): string =>
  `<p style="margin: 0; ${css}" ${want}>Plans for every team</p>`;

describe("words in the color of the page that nobody has scrolled to yet", () => {
  let engine: Engine | null = null;
  let door: IntersectionObserver | null = null;

  afterEach(() => {
    door?.disconnect();
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    scrollTo(0, 0);
  });

  const tiers = (): string[] =>
    [...(engine?.issues.values() ?? [])]
      .map(({ el, tier }) => `${el.id}:${tier}`)
      .toSorted();

  it("asks until they show, fails them once nothing came under them, and keeps that after scrolling back", async () => {
    document.body.innerHTML = `<main style="background: #fff">${card("top")}<div style="height: 3000px"></div>${card("deep")}</main>`;

    engine = await audit("aa", [contrast]);

    const before = tiers();

    scrollTo(0, document.documentElement.scrollHeight);

    await vi.waitFor(() => {
      expect(tiers()).toStrictEqual(["deep:certain", "top:certain"]);
    }, 8000);

    scrollTo(0, 0);
    await settle(engine);

    expect([before, tiers()]).toStrictEqual([
      ["deep:review", "top:certain"],
      ["deep:certain", "top:certain"],
    ]);
  });

  it("never fails them when a script adds the photo as the card scrolls into view (vuetifyjs.com)", async () => {
    document.body.innerHTML = `<main style="background: #fff"><div style="height: 3000px"></div>${card("deep", 'class="lazy"')}</main>`;

    const box = document.querySelector(".lazy");

    door = new IntersectionObserver((entries) => {
      if (entries.some(({ isIntersecting }) => isIntersecting)) {
        door?.disconnect();

        const photo = new Image();

        photo.alt = "";
        photo.src = PHOTO;

        photo.style.cssText =
          "position: absolute; inset: 0; width: 100%; height: 100%";

        box?.prepend(photo);
      }
    });

    if (box !== null) {
      door.observe(box);
    }

    engine = await audit("aa", [contrast]);

    const seen = new Set(tiers());

    engine.subscribe(() => {
      for (const row of tiers()) {
        seen.add(row);
      }
    });

    scrollTo(0, document.documentElement.scrollHeight);

    await vi.waitFor(() => {
      expect(box?.childElementCount).toBe(2);
      expect(tiers()).not.toContain("deep:certain");
    }, 8000);

    await settle(engine);

    expect([...seen]).toStrictEqual(["deep:review"]);
  });

  it("fails words in a box that display contents leaves without one", async () => {
    document.body.innerHTML =
      '<button style="border: 0; background: #fff; color: #fefefe"><span id="label" style="display: contents">Save it</span></button>';

    engine = await audit("aa", [contrast]);

    expect(tiers()).toStrictEqual(["label:certain"]);
  });

  it("asks about hidden words only when nothing of them shows", async () => {
    const fails = 'data-expect="contrast:certain"';
    const asks = 'data-expect="contrast:review"';

    document.body.innerHTML = `<div style="width: 300px; color: #fff; font: 16px/24px Arial">
      ${words("background: linear-gradient(90deg, #1d4ed8 0 60px, #fff 60px)", `${fails} data-expect-webkit="contrast:review"`)}
      ${words("background: #fff; text-shadow: 0 0 4px #888", fails)}
      ${words("background: #fff", asks)}
      <div style="background: #123">${words("background: #fff; opacity: 0.9", asks)}</div>
      <div style="background: rgba(255, 255, 255, 0.5)">${words("", asks)}</div>
      <style>.badge { position: relative; padding: 0 0 20px; background: #fff; } .badge::before { content: ""; position: absolute; right: 0; bottom: 0; width: 8px; height: 8px; background: #d00; }</style>
      <div class="badge">${words("", asks)}</div>
      <div style="width: 60px; background: #fff; white-space: nowrap">${words("", asks)}</div>
    </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
