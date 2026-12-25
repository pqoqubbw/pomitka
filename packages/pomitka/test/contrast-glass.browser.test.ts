import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const ASKS = 'data-expect="contrast:review"';

const TINT = "background: rgba(115, 128, 203, 0.38)";

const FONT = "padding: 20px; color: #fff; font: 13.6px/16px Arial";

const FILL = "background: rgba(245, 245, 251, 0.12)";

const OUTER = "backdrop-filter: blur(4px)";

const INNER = "backdrop-filter: blur(3px)";

const CARD = `${FONT}; ${FILL}; ${INNER}`;

const card = (expects: string, style = CARD): string =>
  `<div ${expects} style="${style}">Module mechanism</div>`;

const under = (style: string, html: string): string =>
  `<div style="${style}">${html}</div>`;

const WASH =
  "linear-gradient(135deg, rgba(115, 128, 203, 0.38), rgba(125, 138, 213, 0.38))";

const SHEET = `position: absolute; inset: 0`;

const cases: { name: string; html: string }[] = [
  {
    html: under(`${TINT}; ${OUTER}`, card(ASKS)),
    name: "asks about glass inside tinted glass (deckhouse.io)",
  },
  {
    html: under(OUTER, under(TINT, card(ASKS))),
    name: "asks when the tint sits between two glass layers",
  },
  {
    html: [
      "will-change: opacity",
      "clip-path: inset(0)",
      "mask-image: linear-gradient(#000, #000)",
      "filter: blur(0)",
    ]
      .map((root) => under(`${TINT}; ${root}`, card(ASKS)))
      .join(""),
    name: "asks when something else starts the group the glass reads",
  },
  {
    html: under(
      `${TINT}; ${OUTER}`,
      `<div ${ASKS} class="lens" style="${FONT}; position: relative; isolation: isolate">Module mechanism</div>`
    ),
    name: "asks when a pseudo-element is the inner glass",
  },
  {
    html: under(
      `${TINT}; ${OUTER}; position: relative`,
      `<div style="${SHEET}; ${FILL}; ${INNER}"></div>${card(ASKS, `${FONT}; position: relative`)}`
    ),
    name: "asks when a layer beside the text is the inner glass",
  },
  {
    html: under(
      `${OUTER}; position: relative`,
      `<div style="${SHEET}; ${TINT}"></div>${card(ASKS, `${CARD}; position: relative`)}`
    ),
    name: "asks when a layer beside the glass holds the tint",
  },
  {
    html: [
      TINT,
      `${TINT}; isolation: isolate`,
      `${TINT}; overflow: hidden; border-radius: 12px`,
      `${TINT}; transform: translateX(1px)`,
      OUTER,
    ]
      .map((style) => under(style, card("")))
      .join(""),
    name: "passes glass over a tint the browser paints once",
  },
  {
    html: under(`${TINT}; ${OUTER}`, card("", `${FONT}; ${FILL}`)),
    name: "passes a plain card inside glass",
  },
  {
    html: under(`background: rgb(50, 60, 90); ${OUTER}`, card("")),
    name: "passes glass inside a solid panel",
  },
  {
    html: under(
      `background: rgba(20, 24, 40, 0.5); ${OUTER}`,
      card("", `${FONT}; background: rgba(20, 24, 40, 0.3); ${INNER}`)
    ),
    name: "passes text that holds with the tint painted once or twice",
  },
  {
    html: [OUTER, "opacity: 0.99", "clip-path: inset(0)"]
      .map((root) => under(`background: ${WASH}; ${root}`, card(ASKS)))
      .join(""),
    name: "asks when a gradient holds the tint",
  },
  {
    html: under(
      `${OUTER}; box-shadow: inset 0 0 0 400px rgba(115, 128, 203, 0.38)`,
      card(ASKS)
    ),
    name: "asks when an inset shadow holds the tint",
  },
  {
    html: under(
      `${TINT}; ${OUTER}; height: 200px; position: relative`,
      `<div style="background: #fff; height: 30px; position: relative">${card(ASKS, `${CARD}; position: absolute; top: 60px; left: 0`)}</div>`
    ),
    name: "asks when the solid box around the glass is not under it",
  },
  {
    html: [
      "animation: shown 1ms both",
      "animation: held 1000s linear infinite",
      "view-transition-name: glass",
    ]
      .map((root) => under(`${TINT}; ${root}`, card(ASKS)))
      .join(""),
    name: "asks when an animation or a transition name starts the group",
  },
];

const SKY = "linear-gradient(135deg, #0f172a, #1e1b4b)";

const PALE = "background: rgba(255, 255, 255, 0.06)";

const badge = (page: string, box: string): string =>
  `<main style="background: ${page}; padding: 30px; height: 200px"><div style="${box}; padding: 20px"><span style="display: inline-block; background: rgba(255, 255, 255, 0.1); backdrop-filter: blur(4px); padding: 2px 8px; color: #fff; font: 14px/20px Arial">Badge</span></div></main>`;

const pills = (page: string): string =>
  `<main style="background: ${page}; padding: 30px; height: 200px"><div style="${PALE}; ${OUTER}; padding: 20px">${`<span style="display: inline-block; background: rgba(255, 255, 255, 0.1); backdrop-filter: blur(4px); padding: 2px 8px; color: #fff; font: 14px/20px Arial">Pill</span> `.repeat(3)}</div></main>`;

const tiles = `<main style="background: #0f172a; padding: 30px"><div style="${PALE}; ${OUTER}">${`<div style="${PALE}; ${OUTER}; display: inline-block; width: 60px; margin: 2px; padding: 4px; color: #fff; font: 14px/20px Arial">Tile</div>`.repeat(24)}</div></main>`;

const COMMON: [string, string][] = [
  ["a wall of glass tiles inside a glass panel", tiles],
  ["a row of pills on a flat page", pills("#0f172a")],
  ["a row of pills on a gradient page", pills(SKY)],
  ["a tinted card on a gradient page", badge(SKY, `${PALE}; ${OUTER}`)],
  [
    "a card that faded in on a gradient page",
    badge(SKY, `${PALE}; animation: shown 1ms both`),
  ],
  [
    "a solid gradient card that faded in",
    badge("#fff", `background: ${SKY}; animation: shown 1ms both`),
  ],
  [
    "a faint solid gradient card",
    badge("#fff", `background: ${SKY}; opacity: 0.99`),
  ],
  [
    "a card with a light edge",
    badge(
      "#0f172a",
      `${PALE}; ${OUTER}; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1)`
    ),
  ],
  [
    "a card with a see-through gradient",
    badge(
      "#0f172a",
      `background: linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04)); ${OUTER}`
    ),
  ],
];

const BLUE = "#2f5a9c";

const HAZE = "background: rgba(255, 255, 255, 0.12)";

const sheeted = (
  { box, color = "#fff", page }: { box: string; color?: string; page: string },
  count: number,
  want: string
): string =>
  `<section style="background: ${page}; padding: 20px"><div style="position: relative; ${box}; padding: 16px">${`<div style="${SHEET}; ${INNER}"></div>`.repeat(count)}<p ${want} style="position: relative; margin: 0; font: 14px/20px Arial; color: ${color}">Text on it</p></div></section>`;

const SHEETED: [string, string][] = [
  ["one sheet", sheeted({ box: `${HAZE}; ${OUTER}`, page: BLUE }, 1, ASKS)],
  ["four sheets", sheeted({ box: `${HAZE}; ${OUTER}`, page: BLUE }, 4, ASKS)],
  [
    "a sheet in a faint box",
    sheeted({ box: `${HAZE}; opacity: 0.99`, page: BLUE }, 1, ASKS),
  ],
  [
    "three sheets that darken a pale page",
    sheeted(
      {
        box: `background: rgba(15, 23, 42, 0.3); ${OUTER}`,
        color: "#d4d4d4",
        page: "#8fcbcd",
      },
      3,
      ASKS
    ),
  ],
  [
    "sheets over a tint that only helps",
    sheeted(
      { box: `background: rgba(0, 0, 0, 0.4); ${OUTER}`, page: "#101010" },
      4,
      ""
    ),
  ],
  [
    "sheets in a box without a group",
    sheeted({ box: HAZE, page: "#101010" }, 4, ""),
  ],
  [
    "a sheet over a tinted box that holds the text",
    `<section style="background: ${BLUE}; padding: 20px"><div style="position: relative; opacity: 0.99"><div style="${HAZE}; padding: 16px"><p ${ASKS} style="position: relative; z-index: 1; margin: 0; font: 14px/20px Arial; color: #fff">Text on it</p></div><div style="${SHEET}; ${INNER}"></div></div></section>`,
  ],
  [
    "a glass layer that a solid box holds only in the tree",
    `<section style="background: ${BLUE}; padding: 20px"><div style="position: relative; height: 120px; ${HAZE}; ${OUTER}"><div style="background: ${BLUE}; height: 30px"><div style="position: absolute; top: 60px; left: 0; right: 0; height: 40px; background: rgba(255, 255, 255, 0.01); ${INNER}"></div></div><p ${ASKS} style="position: absolute; top: 70px; left: 10px; margin: 0; font: 14px/20px Arial; color: #fff">Text on it</p></div></section>`,
  ],
  ["sheets with no tint", sheeted({ box: OUTER, page: BLUE }, 4, "")],
  [
    "a tint that sits beside the text under a sheet",
    `<section style="background: ${BLUE}; padding: 20px"><div style="position: relative; ${OUTER}; padding: 16px"><div style="${SHEET}; ${HAZE}"></div><div style="${SHEET}; ${INNER}"></div><p ${ASKS} style="position: relative; margin: 0; font: 14px/20px Arial; color: #fff">Text on it</p></div></section>`,
  ],
];

const SHOWN = "@keyframes shown { from { opacity: 0 } to { opacity: 1 } }";

const STACKED = [
  {
    page: "rgb(143, 203, 205)",
    text: "rgb(197, 197, 197)",
    tint: "rgba(23, 39, 15, 0.3)",
  },
  { page: "rgb(70, 95, 150)", text: "#fff", tint: "rgba(255, 255, 255, 0.05)" },
];

const tiersOf = (engine: Engine): string[] =>
  [...engine.issues.values()].map(({ el, tier }) => `${el.id}: ${tier}`);

describe("contrast on glass inside glass", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(cases)("$name", async ({ html }) => {
    document.body.innerHTML = `<style>.lens::before { content: ""; position: absolute; inset: 0; z-index: -1; ${FILL}; ${INNER} } ${SHOWN} @keyframes held { from { opacity: 1 } to { opacity: 1 } }</style><section style="background: rgb(38, 79, 139)">${html}</section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([...COMMON, ...SHEETED])("judges text on %s", async (_name, html) => {
    document.body.innerHTML = `<style>${SHOWN}</style>${html}`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(["opacity: 0.99", "animation: shown 1ms both"])(
    "asks about glass in a shadow root whose group comes from %s",
    async (group) => {
      const host = document.createElement("div");

      document.body.replaceChildren(host);

      host.attachShadow({
        mode: "open",
      }).innerHTML = `<style>${SHOWN}</style>${sheeted({ box: `${HAZE}; ${group}`, page: BLUE }, 1, "")}`;

      await Promise.all(
        (host.shadowRoot?.getAnimations() ?? []).map(
          async (run) => await run.finished
        )
      );

      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual(
        ["review"]
      );
    }
  );

  it("asks when two glass layers in one group repeat the tint", async () => {
    const panes = STACKED.flatMap(({ page, text, tint }) =>
      [`<div style="${SHEET}; ${INNER}"></div>`, ""].map(
        (sheet) =>
          `<section style="background: ${page}; padding: 20px"><div class="${sheet === "" ? "pane" : ""}" style="position: relative; background: ${tint}; ${OUTER}">${sheet}<div ${ASKS} style="position: relative; padding: 12px; font: 13.6px/16px Arial; color: ${text}; ${INNER}">Text on glass</div></div></section>`
      )
    );

    document.body.innerHTML = `<style>.pane::before { content: ""; position: absolute; inset: 0; ${INNER} }</style>${panes.join("")}`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about text over a sheet that sinks below a see-through gradient", async () => {
    document.body.innerHTML = `<section style="background: rgb(218, 42, 174); isolation: isolate; width: 300px">
      <div style="position: relative; padding: 2px; background: linear-gradient(90deg, rgba(239, 0, 71, 0.3), rgba(100, 95, 246, 0.8))">
        <div style="${SHEET}; z-index: -1; background: rgba(7, 143, 131, 0.6); ${INNER}"></div>
        <div id="over" style="position: relative; padding: 12px; font: 13.6px/16px Arial; color: rgb(228, 228, 228)">Text goes here for a while</div>
      </div>
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiersOf(engine)).toStrictEqual(["over: review"]);
  });

  it("keeps an inset shadow under the text when glass around it adds layers of its own", async () => {
    document.body.innerHTML = `<section style="background: rgb(145, 3, 91)">
      <div style="${TINT}; opacity: 0.99; padding: 8px"><div style="background: rgb(23, 228, 120); ${INNER}">
        <div id="shaded" style="padding: 8px; box-shadow: inset 0 0 0 400px rgba(56, 56, 58, 0.6); font: 16px/20px Arial; color: rgb(20, 20, 20)">Text on the glass</div>
      </div></div>
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiersOf(engine)).toStrictEqual(["shaded: review"]);
  });

  it("counts the opacity of a wrapper around glass", async () => {
    document.body.innerHTML = `<section style="background: #fff; position: relative">
      <div style="${SHEET}; background: #f8fafc"></div>
      <div style="position: relative; opacity: 0.6"><div style="background: rgba(255, 255, 255, 0.8); ${OUTER}"><div id="faded" style="padding: 12px; font: 13.6px/16px Arial; color: #666">Text</div></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiersOf(engine)).toStrictEqual(["faded: review"]);
  });
});
