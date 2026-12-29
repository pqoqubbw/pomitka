import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { REPLAYS, audit, mismatches } from "./helpers";

type Look = {
  glow: string;
  ink: string;
  page?: string;
  tier?: string;
  under?: string;
};

const pill = ({ glow, ink, page = "", tier, under = "" }: Look): string => `
  <style>@keyframes morph { 50% { border-radius: 60% 40% 30% 70%; } } @keyframes drift { to { transform: translate(-60px, 30px) scale(1.1); } }</style>
  <div style="position: relative; width: 700px; height: 300px; ${page}">
    <div style="position: absolute; z-index: 0; inset: 0; overflow: hidden">
      <div style="position: absolute; left: 60px; top: 20px; width: 500px; height: 200px; ${glow}"></div>
      ${under}
    </div>
    <a style="position: absolute; left: 150px; top: 100px; padding: 8px 16px; border-radius: 99px; background: rgba(128, 128, 128, 0.06); color: ${ink}; font: 14px/20px Arial"${tier === undefined ? "" : ` data-expect="contrast:${tier}"`}>Get a quote</a>
  </div>`;

const DARK = "background: rgb(6, 6, 14)";

const FAINT =
  '<div style="position: absolute; left: 0; top: 0; width: 500px; height: 260px; border-radius: 50%; background: rgba(241, 74, 22, 0.05); filter: blur(80px)"></div>';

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
      "passes text over a faint glow beside an animated layer that paints nothing (poper.ai)",
      {
        glow: "filter: blur(120px); animation: morph 8s infinite, drift 1s infinite alternate",
        ink: "rgb(75, 85, 99)",
        page: LIGHT,
        under: FAINT,
      },
    ],
    [
      "passes text over a faint glow that changes its shape (poper.ai)",
      {
        glow: "background: rgba(241, 74, 22, 0.05); filter: blur(120px); animation: morph 8s infinite",
        ink: "rgb(75, 85, 99)",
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

  it.each<[string, string, string, string]>([
    [
      "the wave of a hero",
      "background: #222",
      "left: 0; right: 0; top: 100%; height: 60px; background: #222",
      "#fff",
    ],
    [
      "the wave of a hero in dark ink",
      "background: #222",
      "left: 0; right: 0; top: 100%; height: 60px; background: #222; clip-path: ellipse(60% 100% at 50% 0)",
      "#333",
    ],
    [
      "the own shadow of a card",
      "background: #fff; box-shadow: 0 0 20px 8px rgba(0, 0, 0, 0.9)",
      "display: none",
      "#555",
    ],
    [
      "the blurred halo of a button",
      "background: #fff",
      "inset: 0; z-index: -1; background: #000; filter: blur(20px)",
      "#555",
    ],
  ])(
    "reviews text on %s that also casts a drop-shadow",
    async (_, box, pseudo, ink) => {
      document.body.innerHTML = `
      <style>
        #box { position: relative; width: 500px; height: 80px; ${box}; filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1)); }
        #box::after { content: ""; position: absolute; ${pseudo}; }
      </style>
      <div style="padding-top: 30px; background: linear-gradient(90deg, #fff, #eee); font: 16px/24px Arial">
        <div id="box"></div>
        <p style="position: relative; margin: 6px 0 40px 20px; color: ${ink}" data-expect="contrast:review">Read more</p>
      </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    [
      "a darker shadow",
      "background: #fff; filter: drop-shadow(0 10px 12px rgba(0, 0, 0, 0.6))",
    ],
    ["a blurred box", "background: #000; filter: blur(20px)"],
  ])(
    "reviews text beside %s inside a card with a faint drop-shadow",
    async (_, inner) => {
      document.body.innerHTML = `
      <div style="padding-top: 30px; background: #fff; font: 16px/24px Arial">
        <div style="width: 500px; height: 80px; filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1))"><div style="height: 80px; ${inner}"></div></div>
        <p style="position: relative; margin: 6px 0 40px 20px; color: #555" data-expect="contrast:review">Read more</p>
      </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("reviews text in the glow of a heading made only of words", async () => {
    document.body.innerHTML = `
      <div style="padding: 20px 100px 40px; background: linear-gradient(90deg, #fff, #eee)">
        <p style="margin: 0; color: #646464; font: 16px/20px Arial" data-expect="contrast:review">Rated 5 of 5</p>
        <h1 style="margin: 0; font: 700 40px/40px Arial; filter: drop-shadow(0 0 8px #000) drop-shadow(0 0 16px #000)" data-expect="contrast:review">Self-host your apps</h1>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reviews text in a shadow that a web component casts inside a glowing box", async () => {
    document.body.innerHTML = `
      <div style="padding-top: 30px; background: #fff; font: 16px/24px Arial">
        <div style="width: 500px; height: 80px; filter: drop-shadow(0 4px 6px rgb(0 0 0 / 0.1))"><div id="card"></div></div>
        <p style="position: relative; margin: 0 0 40px 20px; color: #5f5f5f" data-expect="contrast:review">Read more</p>
      </div>`;

    const shadow = document
      .querySelector("#card")
      ?.attachShadow({ mode: "open" });

    if (shadow) {
      shadow.innerHTML =
        '<div style="height: 80px; background: #fff; box-shadow: 0 12px 24px rgb(0 0 0 / 0.8)"></div>';
    }

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});

describe("pseudo-elements that glow or fill the screen", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each<[string, { halo?: string; ink: string; page: string; want: string }]>(
    [
      [
        "asks about text that a halo fades",
        { ink: "#666", page: "#fff", want: 'data-expect="contrast:review"' },
      ],
      [
        "never fails light text that a dark halo helps",
        {
          halo: "z-index: -1; filter: blur(100px)",
          ink: "#fff",
          page: "#949494",
          want: 'data-expect="contrast:review"',
        },
      ],
      [
        "fails text that no halo reaches",
        {
          halo: "filter: blur(4px)",
          ink: "#fff",
          page: "#999",
          want: 'data-expect="contrast:certain"',
        },
      ],
    ]
  )("%s", async (_, { halo = "", ink, page, want }) => {
    document.body.innerHTML = `
      <style>
        #box { position: relative; width: 500px; height: 160px; }
        #box::before { content: ""; position: absolute; inset: 0 0 12px; background: #000; filter: blur(30px); ${halo}; }
      </style>
      <div style="position: relative; isolation: isolate; padding-bottom: 80px; background: ${page}; font: 16px/24px Arial">
        <div id="box"></div>
        <p style="margin: 2px 0 0 100px; color: ${ink}" ${want}>Read more</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["passes light text at its dark end", "#fff", ""],
    [
      "fails dim text at its dark end",
      "#444",
      'data-expect="contrast:certain"',
    ],
  ])("%s of a gradient behind the whole page", async (_, ink, want) => {
    document.body.innerHTML = `
      <style>
        #page::before { content: ""; position: fixed; inset: 0; z-index: -1; background: linear-gradient(#111, #eee); }
      </style>
      <div id="page"><p style="margin: 0; padding: 10px; color: ${ink}; font: 16px/24px Arial" ${want} data-expect-webkit="contrast:review">Text at the top</p></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails text in the strong part of a button's own glow and passes it at the faint edge (mui.com)", async () => {
    document.body.innerHTML = `
      <style>
        .glow { position: relative; z-index: 0; display: block; width: 120px; height: 32px; padding: 0; border: 0; background: #fff; color: #111; font: 14px/32px Arial; }
        .glow::before { content: ""; position: absolute; z-index: -1; left: -40px; bottom: -160px; width: 300px; height: 140px; background: #222; filter: blur(8px); }
        p { width: 100px; margin: 0; color: #333; font: 16px/24px Arial; }
      </style>
      <main style="padding: 60px; background: #fff">
        <button class="glow" type="button">Edit in Chat</button>
        <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: relative; margin-top: 70px">In the glow</p>
        <p style="position: relative; margin-top: 92px">Under the glow</p>
      </main>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
