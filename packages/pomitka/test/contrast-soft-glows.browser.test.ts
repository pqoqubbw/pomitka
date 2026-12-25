import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { REPLAYS, audit, mismatches } from "./helpers";

type Look = { glow: string; ink: string; page?: string; tier?: string };

const pill = ({ glow, ink, page = "", tier }: Look): string => `
  <style>@keyframes drift { to { transform: translate(-60px, 30px) scale(1.1); } }</style>
  <div style="position: relative; width: 700px; height: 300px; ${page}">
    <div style="position: absolute; z-index: 0; inset: 0; overflow: hidden">
      <div style="position: absolute; left: 60px; top: 20px; width: 500px; height: 200px; ${glow}"></div>
    </div>
    <a style="position: absolute; left: 150px; top: 100px; padding: 8px 16px; border-radius: 99px; background: rgba(128, 128, 128, 0.06); color: ${ink}; font: 14px/20px Arial"${tier === undefined ? "" : ` data-expect="contrast:${tier}"`}>Get a quote</a>
  </div>`;

const DARK = "background: rgb(6, 6, 14)";

const LIGHT = "background: rgb(255, 255, 255)";

describe.runIf(REPLAYS)("wide glows under see-through buttons", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each<[string, Look]>([
    [
      "passes light text over a dark glow (atomic.industries)",
      {
        glow: "background: radial-gradient(circle, rgba(0, 118, 190, 0.3), transparent 65%); filter: blur(80px)",
        ink: "rgb(248, 245, 242)",
        page: DARK,
      },
    ],
    [
      "passes dark text over a faint glow (polleverywhere.com)",
      {
        glow: "opacity: 0.09; background: rgb(124, 107, 217); filter: blur(80px)",
        ink: "rgb(80, 95, 115)",
        page: LIGHT,
      },
    ],
    [
      "passes text over a glow that floats without end (algouniversity.com)",
      {
        glow: "background: rgba(220, 90, 60, 0.06); filter: blur(100px); animation: drift 6s ease-in-out infinite alternate",
        ink: "rgb(80, 95, 115)",
        page: LIGHT,
      },
    ],
    [
      "passes text on a page that paints no background",
      {
        glow: "opacity: 0.1; background: rgb(0, 0, 0); filter: blur(80px)",
        ink: "rgb(70, 70, 70)",
      },
    ],
    [
      "fails text that is too faint with and without the glow",
      {
        glow: "opacity: 0.09; background: rgb(124, 107, 217); filter: blur(80px)",
        ink: "rgb(170, 175, 180)",
        page: LIGHT,
        tier: "certain",
      },
    ],
    [
      "reviews text that the glow could make too faint",
      {
        glow: "opacity: 0.6; background: rgb(60, 60, 90); filter: blur(200px)",
        ink: "rgb(80, 95, 115)",
        page: LIGHT,
        tier: "review",
      },
    ],
    [
      "reviews text over a bullet that a dim layer draws",
      {
        glow: "display: list-item; list-style: square inside; font-size: 400px; line-height: 200px; color: rgb(255, 255, 255); background: rgba(255, 255, 255, 0.05); filter: blur(1px)",
        ink: "rgb(248, 245, 242)",
        page: DARK,
        tier: "review",
      },
    ],
    [
      "reviews text over a layer with a border image",
      {
        glow: "border: 100px solid rgb(6, 6, 14); border-image: linear-gradient(rgb(255, 255, 255), rgb(255, 255, 255)) 1; background: rgba(255, 255, 255, 0.05); filter: blur(1px); box-sizing: border-box",
        ink: "rgb(248, 245, 242)",
        page: DARK,
        tier: "review",
      },
    ],
    [
      "reviews faint text that the glow could save on a page without a background",
      {
        glow: "opacity: 0.8; background: rgb(0, 0, 0); filter: blur(200px)",
        ink: "rgb(200, 200, 200)",
        tier: "review",
      },
    ],
  ])("%s", async (_, look) => {
    document.body.innerHTML = pill(look);
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("bounds photos that drift in a faded layer by its opacity (dmodel.ai)", async () => {
    const photo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="40" height="40" fill="#16324f"/><rect x="40" width="40" height="40" fill="#f2d492"/></svg>')}`;

    document.body.innerHTML = `
      <style>@keyframes pan { to { transform: translateX(-50%); } }</style>
      <div style="position: relative; z-index: 0; width: 400px; height: 200px; background: rgb(255, 255, 255); font: 16px/24px Arial">
        <div style="position: absolute; z-index: -1; inset: 0; overflow: hidden; opacity: 0.3">
          <div style="display: flex; width: 800px; height: 100%; animation: pan 60s linear infinite">
            <img alt="" src="${photo}" style="width: 400px; height: 200px"><img alt="" src="${photo}" style="width: 400px; height: 200px; transform: scaleX(-1)">
          </div>
        </div>
        <p style="color: rgb(17, 17, 17)">Open roles</p>
        <p data-expect="contrast:certain" style="color: rgb(221, 221, 221)">Our blog</p>
        <p data-expect="contrast:review" style="color: rgb(102, 102, 102)">Contact us</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["passes", "0.22", "rgb(68, 68, 68)", undefined],
    ["fails", "0.22", "rgb(160, 160, 160)", "certain"],
    ["reviews", "0.95", "rgb(68, 68, 68)", "review"],
  ])(
    "%s text over a pseudo-element glow of %s that drifts beside a soft one (layercall.com)",
    async (_, alpha, ink, tier) => {
      document.body.innerHTML = `
      <style>
        @keyframes drift { to { transform: scale(1.1) translate(20px, 10px); } }
        #aura { position: absolute; inset: 0; overflow: hidden; }
        #aura::before { content: ""; position: absolute; inset: -60px; background: radial-gradient(40% 44% at 50% 16%, rgba(79, 140, 255, ${alpha}), transparent 70%); animation: drift 14s ease-in-out infinite alternate; }
      </style>
      <div style="position: relative; width: 700px; height: 300px; background: rgb(255, 255, 255)">
        <div id="aura"></div>
        <div style="position: absolute; left: 100px; top: -90px; width: 500px; height: 192px; border-radius: 50%; background: rgba(16, 185, 129, 0.06); filter: blur(80px)"></div>
        <a style="position: absolute; z-index: 1; left: 200px; top: 60px; padding: 8px 16px; border-radius: 99px; background: rgba(128, 128, 128, 0.06); color: ${ink}; font: 16px/24px Arial"${tier === undefined ? "" : ` data-expect="contrast:${tier}"`}>Never miss a call</a>
      </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["passes", "0 0 12px rgba(0, 229, 153, 0.35)", "rgb(161, 161, 170)"],
    ["fails", "0 0 12px rgba(0, 229, 153, 0.35)", "rgb(70, 70, 78)", "certain"],
    ["reviews", "0 0 30px rgb(255, 255, 255)", "rgb(161, 161, 170)", "review"],
  ])(
    "%s text below a logo with a drop-shadow of %s (backforms.com)",
    async (_, shadow, ink, tier?: string) => {
      const logo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#47f"/></svg>')}`;

      document.body.innerHTML = `
      <footer style="position: relative; width: 700px; height: 300px; background: linear-gradient(rgb(9, 9, 11), rgb(3, 3, 4))">
        <div style="position: absolute; left: 100px; top: -90px; width: 500px; height: 192px; border-radius: 50%; background: oklab(0.696 -0.162114 0.0511766 / 0.06); filter: blur(80px)"></div>
        <div style="padding: 80px 0 0 80px">
          <img alt="" src="${logo}" style="display: block; width: 32px; height: 32px; filter: drop-shadow(${shadow})">
          <p style="margin: 16px 0 0; width: 384px; color: ${ink}; font: 14px/23px Arial"${tier === undefined ? "" : ` data-expect="contrast:${tier}"`}>High-throughput form backend for developers</p>
        </div>
      </footer>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each<
    [string, { card?: string; ink: string; shadow: string; tier?: string }]
  >([
    [
      "passes",
      {
        ink: "rgb(38, 38, 43)",
        shadow: "0 4px 14px rgba(153, 153, 153, 0.25)",
      },
    ],
    [
      "reviews faint ink for",
      {
        ink: "rgb(170, 170, 170)",
        shadow: "0 4px 14px rgba(153, 153, 153, 0.25)",
        tier: "review",
      },
    ],
    [
      "reviews",
      {
        ink: "rgb(82, 82, 91)",
        shadow: "0 0 30px rgb(0, 0, 0)",
        tier: "review",
      },
    ],
    [
      "reviews a word pulled out of the card",
      {
        card: "margin-top: -36px",
        ink: "rgb(82, 82, 91)",
        shadow: "0 4px 14px rgba(153, 153, 153, 0.25)",
        tier: "review",
      },
    ],
  ])(
    "%s a heading over a photo beside a card of words with a drop-shadow (premio.io)",
    async (_, { card = "", ink, shadow, tier }) => {
      const photo =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR42mP4+/c/VsQwtCQAVZ6+QQD5sAcAAAAASUVORK5CYII=";

      document.body.innerHTML = `
      <div style="position: relative; width: 700px; height: 300px; background: rgb(255, 255, 255); font: 16px/24px Arial">
        <img alt="" src="${photo}" style="position: absolute; left: 0; top: 0; width: 700px; height: 120px">
        <section style="position: relative; padding: 20px">
          <h2 style="margin: 0; color: ${ink}; font: 16px/24px Arial"${tier === undefined ? "" : ` data-expect="contrast:${tier}"`}>Our plugins</h2>
          <div style="width: 200px; padding: 8px; background: rgb(255, 255, 255); filter: drop-shadow(${shadow})"><p style="margin: 0; background: rgb(255, 255, 255); ${card}">Forms and popups</p></div>
        </section>
      </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );
});
