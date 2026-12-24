import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const PHASES = [1, 20, 35, 65, 90];

const RIPPLE = "0 0 0 10px rgba(34, 197, 94, 0)";

const live = (
  id: string,
  color: string,
  phase: number,
  { dot = "", peak = "rgba(34, 197, 94, 0.7)", ripple = RIPPLE, row = "" } = {}
): string =>
  `<style>
    @keyframes ${id} { 0% { box-shadow: 0 0 0 0 ${peak}; } 70%, 100% { box-shadow: ${ripple}; } }
    #${id}::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #22c55e; animation: ${id} 1000s linear ${-phase * 10}s infinite; ${dot} }
  </style><div style="padding: 30px; background: #fff"><span id="${id}" style="display: inline-flex; gap: 6px; align-items: center; color: ${color}; font: 14px/18px Arial; ${row}">Live</span></div>`;

const VEIL = "rgba(240, 190, 60, 0.35)";

const SHEET = `<i style="position: absolute; inset: 0; background: ${VEIL}"></i>`;

const CARD =
  "position: relative; isolation: isolate; width: 300px; height: 80px; margin: 10px;";

const words = (id: string): string =>
  `<p id="${id}" style="position: relative; margin: 0; padding: 20px; color: #000; font: 700 30px Arial">Words</p>`;

const GRAIN = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>')}`;

const FAINT_GRAIN = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='100%' height='100%' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E`;

const DRAWN = `<svg width="300" height="80" style="position: absolute; inset: 0"><rect width="300" height="80" fill="${VEIL}"/></svg>`;

const MARK = "/packages/pomitka/design/icons/mark.svg";

const HAZE =
  "/packages/pomitka/test/gds/assets/test_images/bbc-blocks-dark.png";

const loaded = async (src: string): Promise<string> => {
  const img = new Image();

  img.src = src;
  await img.decode();

  return src;
};

const fromElsewhere = async (path = HAZE): Promise<string> =>
  await Promise.any(
    ["localhost", "127.0.0.1", "[::1]"]
      .filter((host) => host !== location.hostname)
      .map(
        async (host) =>
          await loaded(`${location.protocol}//${host}:${location.port}${path}`)
      )
  );

const inked = (id: string, color: string): string =>
  `<p id="${id}" style="margin: 0; padding: 20px; color: ${color}; font: 16px Arial">Words</p>`;

const lit = (id: string, color: string): string =>
  `<div style="${CARD} background: #808080"><i style="position: absolute; inset: 0; background: #fff; mix-blend-mode: soft-light"></i><p id="${id}" style="position: relative; margin: 0; padding: 20px; color: ${color}; font: 16px Arial">Words</p></div>`;

const engines: Engine[] = [];

const tiersIn = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(({ el, tier }) => `${el.id}:${tier}`)
    .toSorted();

const tiersOf = async (html: string): Promise<string[]> => {
  document.body.innerHTML = html;

  for (const canvas of document.querySelectorAll("canvas")) {
    const context = canvas.getContext("2d");

    if (context !== null) {
      context.fillStyle = canvas.dataset.tone ?? "";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);

  return tiersIn(engine);
};

const framed = (id: string, zoom: string, reach: string) =>
  `<div class="grainy" style="${CARD} zoom: ${zoom}; width: 300px; background: #0a0a0a"><i style="position: absolute; inset: 0; opacity: 0.15; background: #222"></i><p id="${id}" style="position: relative; margin: 0; padding: 20px; color: #a1a1aa; font: 400 12px Arial">Words</p><i style="position: absolute; z-index: 1; inset: 0; box-sizing: border-box; mask-image: linear-gradient(transparent, #000 4px); border: solid #a1a1aa; border-width: 0 1px 0 ${reach}"></i></div>`;

const pictured = (id: string, alpha: string, style = "") =>
  `<div style="${CARD} width: 300px; background: #777"><p id="${id}" style="margin: 0; padding: 20px; color: #fff; font: 700 30px Arial">Words</p><img alt="" style="position: absolute; inset: 0; width: 300px; height: 80px; ${style}" src="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="80"><rect width="300" height="80" fill="#777" fill-opacity="${alpha}"/></svg>`)}"></div>`;

describe("contrast under several layers", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("counts a pseudo-element, a wrapper's opacity and a sibling layer over the same text together", async () => {
    const found = await tiersOf(`
    <style>
      .stacked-veil::after { content: ""; position: absolute; inset: 0; background: ${VEIL}; }
      .stacked-fade::after { content: ""; position: absolute; inset: 0; background: #f0be3c; opacity: 0.35; }
    </style>
    <div style="${CARD} background: #888">${words("sheet")}${SHEET}</div>
    <div class="stacked-veil" style="${CARD} background: #888">${words("pseudo")}</div>
    <div class="stacked-veil" style="${CARD} background: #888">${words("both")}${SHEET}</div>
    <div class="stacked-fade" style="${CARD} background: #888">${words("faded-both")}${SHEET}</div>
    <div style="${CARD} background: #a0a4aa; opacity: 0.5">${words("group")}${SHEET}</div>
    <div style="${CARD} background: #fff"><div style="opacity: 0.45">${words("wrapper")}</div><i style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.4)"></i></div>
    <div style="${CARD} background: #fff"><div style="opacity: 0.8">${words("grain")}</div><i style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.04)"></i></div>
    <div class="stacked-veil" style="${CARD} background: #ddd"><i style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.1)"></i>${words("under")}</div>
  `);

    expect(found).toStrictEqual([
      "both:review",
      "faded-both:review",
      ...(REPLAYS ? ["group:certain"] : ["group:review", "sheet:review"]),
      "wrapper:review",
    ]);
  });

  it("sees a veil drawn by a canvas, a border, a border image or an svg", async () => {
    const found = await tiersOf(`
      <style>
        .drawn-veil::after { content: ""; position: absolute; inset: 0; background: ${VEIL}; }
        .drawn-over > :last-child { position: absolute; inset: 0; box-sizing: border-box; }
      </style>
      <div class="drawn-over" style="${CARD} background: #b4b1a5">${words("canvas")}<canvas width="300" height="80" data-tone="rgba(255, 255, 255, 0.6)"></canvas></div>
      <div class="drawn-over" style="${CARD} background: #b4b1a5">${words("blank")}<canvas width="300" height="80" data-tone="transparent"></canvas></div>
      <div class="drawn-over" style="${CARD} background: #777">${words("border")}<i style="border: 40px solid rgba(119, 119, 119, 0.6)"></i></div>
      <div class="drawn-over" style="${CARD} background: #777">${words("hairline")}<i style="border: 1px solid rgba(119, 119, 119, 0.6)"></i></div>
      <div class="drawn-over" style="${CARD} background: #777">${words("frame")}<i style="border: 1px solid; border-image: linear-gradient(rgba(119, 119, 119, 0.6), rgba(119, 119, 119, 0.6)) 1 fill"></i></div>
      <div style="${CARD} background: #888">${words("svg")}${DRAWN}</div>
      <div class="drawn-veil" style="${CARD} background: #888">${words("svg-both")}${DRAWN}</div>
    `);

    expect(found.filter((line) => !line.startsWith("svg:"))).toStrictEqual([
      "border:review",
      "canvas:review",
      "frame:review",
      "svg-both:review",
    ]);
  });

  it("lays a pseudo-element of the wrapper over text that fades inside it", async () => {
    const found = await tiersOf(`
      <style>.outer-veil::after { content: ""; position: absolute; inset: 0; background: rgba(217, 217, 217, 0.32); }</style>
      <div class="outer-veil" style="${CARD} background: rgb(0, 12, 0)"><p id="low" style="margin: 0; padding: 20px; color: rgba(197, 223, 201, 0.79); opacity: 0.66; font: 700 30px Arial">Words</p></div>
      <div class="outer-veil" style="${CARD} background: rgb(0, 12, 0)"><p id="high" style="margin: 0; padding: 20px; color: rgba(197, 223, 201, 0.79); opacity: 0.8; font: 700 30px Arial">Words</p></div>
      <div style="${CARD} background: #101010"><div style="position: relative; height: 80px; opacity: 0.6"><i style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.37)"></i><p id="sheet-under" style="position: relative; margin: 0; padding: 20px; color: #cfc4c7; font: 700 30px Arial">Words</p></div></div>
    `);

    expect(found).toStrictEqual([
      "low:certain",
      REPLAYS ? "sheet-under:certain" : "sheet-under:review",
    ]);
  });

  it("keeps the edges of a tall frame off the text inside it, also under zoom", async () => {
    const found = await tiersOf(
      `<style>.grainy::before { content: ""; position: absolute; z-index: 2; inset: 0; opacity: 0.03; background: url("${GRAIN}"); }</style>
      ${framed("plain", "1", "1px")}
      ${framed("zoomed", "0.9", "1px")}
      ${framed("larger", "1.5", "1px")}
      ${framed("crossed", "0.9", "30px")}
      ${framed("rimmed", "1.5", "24px")}`
    );

    expect(found).toStrictEqual(["crossed:review", "rimmed:review"]);
  });

  it("reads the pixels of an image that lies above the text", async () => {
    const found = await tiersOf(
      pictured("sheer", "0.5") +
        pictured("empty", "0") +
        pictured("solid", "1") +
        pictured("faded", "1", "opacity: 0.5") +
        pictured("gone", "0.5", "opacity: 0")
    );

    expect(found).toStrictEqual(["faded:review", "sheer:review"]);
  });

  it("ignores what an svg over the text draws elsewhere and bounds a blurred ray by its tones", async () => {
    const found = await tiersOf(`
      <div style="${CARD} background: #141415"><div style="opacity: 0.7">${words("faint").replace("#000", "#808087")}</div><svg width="300" height="80" style="position: absolute; z-index: 2; inset: 0"><path d="M200 5H290" stroke="#fff" stroke-dasharray="26 700"/></svg></div>
      <div style="${CARD} background: #fff"><i style="position: absolute; inset: 0; mix-blend-mode: screen; filter: blur(12px); opacity: 0.8; background: linear-gradient(rgba(96, 165, 250, 0.13), transparent)"></i>${words("ray")}</div>
    `);

    expect(found).toStrictEqual(["faint:certain"]);
  });

  it("bounds a shadow that breathes beside a text by all its keyframes", async () => {
    const found = await tiersOf(`
      <style>
        @keyframes breathe {
          0%, 100% { box-shadow: -10px 14px 30px 2px rgba(30, 40, 60, 0.1), -18px 24px 60px 8px rgba(30, 40, 60, 0.05); }
          50% { box-shadow: -12px 16px 35px 4px rgba(40, 60, 120, 0.14), -20px 26px 65px 10px rgba(40, 60, 120, 0.07); }
        }
      </style>
      <div style="${CARD} width: 500px; background: #fff"><span id="near" style="position: absolute; left: 20px; top: 20px; padding: 10px; background: #3b75fa; color: #fff; font: 700 14px/20px Arial">Words</span><i style="position: absolute; left: 150px; top: 0; width: 100px; height: 80px; background: #fff; animation: breathe 6s linear infinite"></i></div>
    `);

    expect(found).toStrictEqual(["near:certain"]);
  });

  it("reads a see-through image from another host that lies over a text", async () => {
    const mark = await fromElsewhere();
    const found = await tiersOf(
      `<div style="${CARD} background: #777"><p id="foreign" style="margin: 0; padding: 20px; color: #fff; font: 700 30px Arial">Words</p><img alt="" src="${mark}" style="position: absolute; inset: 0; width: 300px; height: 80px"></div>`
    );

    expect(found).toStrictEqual(["foreign:review"]);
  });

  it("reads see-through images over a text after an image from another host", async () => {
    const path = `/__pomitka/hold/${crypto.randomUUID()}-glass-png`;

    await fetch(path.replace("hold", "release"));

    const mark = await fromElsewhere(path);
    const found = await tiersOf(
      `<div style="${CARD} background: #777"><p id="foreign" style="margin: 0; padding: 20px; color: #fff; font: 700 30px Arial">Words</p><img alt="" src="${mark}" style="position: absolute; inset: 0; width: 300px; height: 80px"></div>${pictured("sheer", "0.6")}${pictured("clear", "0")}`
    );

    expect(found).toStrictEqual(["foreign:review", "sheer:review"]);
  });

  it("passes a text under a fully transparent image from another host", async () => {
    const path = `/__pomitka/hold/${crypto.randomUUID()}-clear-png`;

    await fetch(path.replace("hold", "release"));

    const mark = await fromElsewhere(path);
    const found = await tiersOf(
      `<div style="${CARD} background: #777"><p id="air" style="margin: 0; padding: 20px; color: #fff; font: 700 30px Arial">Words</p><img alt="" src="${mark}" style="position: absolute; inset: 0; width: 300px; height: 80px"></div>`
    );

    expect(found).toStrictEqual([]);
  });

  it("checks a text again once an image over it in a shadow root has loaded", async () => {
    const mark = `${MARK}?shadow`;

    document.body.innerHTML = `<div id="host"></div>`;

    const root = document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" });

    if (root === undefined) {
      throw new Error("no shadow root");
    }

    root.innerHTML = `<div style="${CARD} background: #777"><p style="margin: 0; padding: 20px; color: #fff; font: 700 30px Arial">Words</p><img alt="" style="position: absolute; inset: 0; width: 300px; height: 80px; opacity: 0.5"></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);
    expect(engine.issues.size).toBe(0);

    const img = root.querySelector("img");

    img?.setAttribute("src", mark);

    await expect
      .poll(() => [...engine.issues.values()].map(({ tier }) => tier), {
        timeout: 5000,
      })
      .toStrictEqual(["review"]);
  });

  it("gives one answer for a pulsing ring near a text at every moment", async () => {
    const verdicts: string[][] = [];

    for (const phase of [1, 20, 35, 65, 90]) {
      verdicts.push(
        await tiersOf(`
          <style>
            @keyframes ring {
              0% { box-shadow: 0 0 0 0 rgba(0, 0, 0, 0.6); }
              70%, 100% { box-shadow: 0 0 0 30px rgba(0, 0, 0, 0); }
            }
          </style>
          <div style="${CARD} background: #fff"><i style="position: absolute; left: 20px; top: 10px; width: 60px; height: 60px; border-radius: 50%; background: #06c; animation: ring 1000s linear ${-phase * 10}s infinite"></i><span id="label" style="position: absolute; left: 25px; top: 78px; color: #666; font: 14px/18px Arial">Record</span></div>
        `)
      );
    }

    expect(new Set(verdicts.map((found) => found.join(" ")))).toStrictEqual(
      new Set(["label:review"])
    );
  });

  it("reads the strength of a noise image whose data URL leaves a percent sign unescaped", async () => {
    const found = await tiersOf(`
      <div style="${CARD} height: 180px; background: #fff"><i style="position: absolute; inset: 0; background-image: url(&quot;${FAINT_GRAIN}&quot;)"></i><div style="position: relative">${inked("dark-on", "#444")}${inked("mid-on", "#757575")}${inked("pale-on", "#bbb")}</div></div>
      <div style="${CARD} height: 180px; background: #fff url(&quot;${FAINT_GRAIN}&quot;)">${inked("dark-in", "#444")}${inked("mid-in", "#757575")}${inked("pale-in", "#bbb")}</div>
    `);

    expect(found).toStrictEqual(
      server.browser === "chromium"
        ? [
            "mid-in:review",
            "mid-on:review",
            "pale-in:certain",
            "pale-on:certain",
          ]
        : ["dark", "mid", "pale"].flatMap((id) => [
            `${id}-in:review`,
            `${id}-on:review`,
          ])
    );
  });

  it("blends a soft-light layer under a text", async () => {
    const found = await tiersOf(
      [lit("black", "#000"), lit("white", "#fff")].join("")
    );

    expect(found).toStrictEqual(["white:certain"]);
  });

  it("judges a live dot drawn by ::before over its whole pulse, below the text in the flow and above it when positioned", async () => {
    const verdicts: string[][] = [];
    const lifted = {
      dot: "position: absolute; left: 0; top: 5px;",
      row: "position: relative; display: inline-block; padding-left: 14px;",
    };
    const wide = { peak: "rgba(0, 0, 0, 0.6)", ripple: "0 0 0 2rem #0000" };

    for (const phase of PHASES) {
      verdicts.push(
        await tiersOf(
          [
            live("flow", "#475569", phase),
            live("tight", "#6b7280", phase),
            live("pale", "#aaa", phase),
            live("wide", "#666", phase, wide),
            live("lifted", "#6b7280", phase, lifted),
            live("lifted-dark", "#1f2937", phase, lifted),
            live("lifted-wide", "#666", phase, { ...lifted, ...wide }),
          ].join("")
        )
      );
    }

    expect(new Set(verdicts.map((found) => found.join(" ")))).toStrictEqual(
      new Set([
        "lifted-wide:review lifted:review pale:certain tight:review wide:review",
      ])
    );
  });

  it("counts the still shadow of a ::before that reaches the text beside it", async () => {
    const found = await tiersOf(`
      <style>
        .status::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #22c55e; }
        #halo::before { box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.2); }
        #ring::before { box-shadow: 0 0 0 14px #000; }
        #glow::before { box-shadow: 0 0 8px #22c55e; }
      </style>
      ${["halo", "ring", "glow"].map((id) => `<div style="padding: 30px; background: #fff"><span id="${id}" class="status" style="display: inline-flex; gap: 8px; align-items: center; color: #666; font: 14px/18px Arial">Live</span></div>`).join("")}
    `);

    expect(found).toStrictEqual(["ring:review"]);
  });

  it("gives one answer for a pulsing ring in a shadow root at every moment", async () => {
    const verdicts: string[] = [];

    for (const phase of PHASES) {
      document.body.innerHTML = `<div id="host"></div>`;

      const root = document
        .querySelector("#host")
        ?.attachShadow({ mode: "open" });

      if (root === undefined) {
        throw new Error("no shadow root");
      }

      root.innerHTML = `<style>@keyframes ring { 0% { box-shadow: 0 0 0 0 rgba(0, 0, 0, 0.6); } 70%, 100% { box-shadow: 0 0 0 2rem rgba(0, 0, 0, 0); } }</style><div style="padding: 30px; background: #fff"><span style="display: inline-flex; gap: 8px; align-items: center; font: 14px/18px Arial"><i style="width: 8px; height: 8px; border-radius: 50%; background: #22c55e; animation: ring 1000s linear ${-phase * 10}s infinite"></i><b style="color: #666; font-weight: 400">Live</b></span></div>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      verdicts.push(
        [...engine.issues.values()].map(({ tier }) => tier).join(" ")
      );
    }

    expect(new Set(verdicts)).toStrictEqual(new Set(["review"]));
  });

  it("gives a failing text one answer at every scroll position over a layer that is still transparent", async () => {
    const seen: string[][] = [];

    for (const inner of ["", '<a href="/menu">Menu</a>']) {
      document.body.innerHTML = `<div id="layer" style="position: fixed; inset: 0; z-index: -1; background: #000">${inner}</div><p id="words" style="margin: 200px 40px 3000px; color: #bbb; font: 16px Arial">Words</p>`;

      document
        .querySelector<HTMLElement>("#layer")
        ?.style.setProperty("opacity", "0");

      const engine = await audit("aa", [contrast]);

      engines.push(engine);

      for (const top of [0, 1500, 0]) {
        scrollTo(0, top);
        document.querySelector("#words")?.toggleAttribute("data-again");
        await settle(engine);

        seen.push(tiersIn(engine));
      }
    }

    scrollTo(0, 0);

    expect(seen).toStrictEqual([
      ...Array.from({ length: 3 }, () => ["words:review"]),
      ...Array.from({ length: 3 }, () => ["words:certain"]),
    ]);
  });

  it("checks a text again once a lazy image over it has loaded", async () => {
    const mark = `${MARK}?lazy=${crypto.randomUUID()}`;

    scrollTo(0, 0);

    const found = await tiersOf(
      `<div style="height: 9000px"></div><div style="${CARD} background: #777"><p id="late" style="margin: 0; padding: 20px; color: #fff; font: 700 30px Arial">Words</p><img loading="lazy" alt="" src="${mark}" style="position: absolute; inset: 0; width: 300px; height: 80px; opacity: 0.5"></div>`
    );

    expect(found).toStrictEqual([]);

    document.querySelector("#late")?.scrollIntoView();

    await expect
      .poll(
        () =>
          engines.flatMap((engine) =>
            [...engine.issues.values()].map(({ tier }) => tier)
          ),
        { timeout: 5000 }
      )
      .toStrictEqual(["review"]);
  });
});
