import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const SHEET = "position: absolute; inset: 0; backdrop-filter: blur(8px)";

const GLASS = "backdrop-filter: blur(8px)";

const FADED = "animation: shown 1ms both";

const BLUE = "#2f5a9c";

const NAVY = "#1e3a8a";

const PALE = "#cbd5e1";

const HAZE = "background: rgba(255, 255, 255, 0.12)";

const THIN = "background: rgba(0, 0, 0, 0.12)";

const DARK = "background: rgba(15, 23, 42, 0.3)";

const FAINT = "background: rgba(15, 23, 42, 0.2)";

const SHADED =
  "background: linear-gradient(90deg, rgba(15, 23, 42, 0.2), rgba(14, 22, 41, 0.2))";

const text = (color: string): string =>
  `<p style="position: relative; margin: 0; font: 14px/20px Arial; color: ${color}">Text on it</p>`;

const page = (color: string, html: string): string =>
  `<main style="background: ${color}; padding: 20px">${html}</main>`;

const group = (style: string, html: string): string =>
  `<div style="position: relative; padding: 16px; ${style}">${html}</div>`;

const sheets = (...tints: string[]): string =>
  tints.map((tint) => `<div style="${SHEET}; ${tint}"></div>`).join("");

const nested = (color: string, inner: string): string =>
  page(
    color,
    group(
      GLASS,
      `<div class="veil"><div class="veil">${text(inner)}</div></div>`
    )
  );

const slotted = (shadow: string, light: string, host = ""): string =>
  page(
    BLUE,
    `<div is-host style="${host}"><template shadowrootmode="open">${shadow}</template>${light}</div>`
  );

const overlay = (tint: string, color: string): string =>
  group(
    FADED,
    `<div style="position: absolute; inset: 0; background: ${tint}"></div>${group(`background: rgba(255, 255, 255, 0.05); ${GLASS}`, text(color))}`
  );

const shaded = (shadow: string, color: string): string =>
  group(
    FADED,
    `<div style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.08); box-shadow: inset 0 0 40px 40px ${shadow}"></div>${sheets("")}${text(color)}`
  );

const SAMPLE = `<div style="padding: 8px; background: rgba(255, 255, 255, 0.02); backdrop-filter: blur(12px)">${text("#cbd5e1")}</div>`;

const beside = (card: string, css = ""): string =>
  `<style>.card { position: relative; box-sizing: border-box; height: 60px; margin-bottom: 8px; background: #64748b } @keyframes glow { 50% { box-shadow: 0 20px 40px 30px rgba(0, 0, 0, 0.6) } } @keyframes dim { 50% { background: #000 } } ${css}</style>${page("#64748b", `<section><div class="card" style="${card}"></div>${SAMPLE}</section>`)}`;

const LIFT = "box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05)";

const OVER = `${LIFT}; margin-bottom: -40px`;

const generated = (rules: string): string => `.card::after { ${rules} }`;

const LAID = 'content: ""; position: absolute; inset: 0';

const ASKED: [name: string, html: string, css?: string][] = [
  [
    "a tint that a glass card above it paints twice",
    page(NAVY, overlay("rgba(255, 255, 255, 0.18)", "#fff")),
  ],
  [
    "a wrapper with opacity that fades text on glass into the page",
    page(
      "#fff",
      group(
        "opacity: 0.3",
        `<div style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.05)"></div>${group(`background: rgba(17, 24, 39, 0.9); ${GLASS}`, text("#fff"))}`
      )
    ),
  ],
  [
    "an inset shadow that a sheet repeats until the text passes",
    page("#475569", shaded("rgba(255, 255, 255, 0.15)", "#262626")),
  ],
  [
    "an inset shadow that a sheet repeats until the text fails",
    page(NAVY, shaded("rgba(255, 255, 255, 0.12)", "#fff")),
  ],
  [
    "two dark sheets in a group that faded in",
    page(PALE, group(FADED, `${sheets(DARK, DARK)}${text("#dcdcdc")}`)),
  ],
  [
    "two dark sheets in a glass group",
    page(PALE, group(GLASS, `${sheets(DARK, DARK)}${text("#dcdcdc")}`)),
  ],
  [
    "a dark sheet under an empty one",
    page(
      PALE,
      group(
        FADED,
        `${sheets("background: rgba(15, 23, 42, 0.45)", "")}${text("#dcdcdc")}`
      )
    ),
  ],
  [
    "two light sheets in a group that faded in",
    page(
      NAVY,
      group(
        FADED,
        `${sheets("background: rgba(255, 255, 255, 0.2)", "background: rgba(255, 255, 255, 0.2)")}${text("#fff")}`
      )
    ),
  ],
  [
    "three dark sheets that only add up together",
    page(
      PALE,
      group(FADED, `${sheets(FAINT, FAINT, FAINT)}${text("#c4c4c4")}`)
    ),
  ],
  [
    "three gradient sheets that only add up together",
    page(
      PALE,
      group(FADED, `${sheets(SHADED, SHADED, SHADED)}${text("#c4c4c4")}`)
    ),
  ],
  [
    "a box beside the text whose pseudo-element is glass",
    page(
      BLUE,
      group(
        `${HAZE}; ${GLASS}`,
        `<div class="veil" style="position: absolute; inset: 0"></div>${text("#fff")}`
      )
    ),
  ],
  [
    "a gradient sheet and dark text that holds on the page",
    page(
      "rgb(175, 189, 61)",
      group(
        FADED,
        `${sheets("background: linear-gradient(90deg, rgba(23, 222, 3, 0.3), rgba(9, 117, 49, 0.6))", "", "background: rgba(179, 108, 2, 0.45)", "")}${text("rgb(20, 20, 20)")}`
      )
    ),
  ],
  [
    "light pseudo-element glass in glass",
    nested(NAVY, "#fff"),
    "background: rgba(255, 255, 255, 0.15)",
  ],
  [
    "dark pseudo-element glass in glass",
    nested(PALE, "#dcdcdc"),
    "background: rgba(15, 23, 42, 0.35)",
  ],
  [
    "a sheet in the slot of a glass box",
    slotted(
      group(`${HAZE}; ${GLASS}`, "<slot></slot>"),
      `${sheets("")}${text("#fff")}`
    ),
  ],
  [
    "a sheet in a named slot",
    slotted(
      group(`${HAZE}; ${GLASS}`, '<slot name="back"></slot><slot></slot>'),
      `<div slot="back" style="${SHEET}"></div>${text("#fff")}`
    ),
  ],
  [
    "a sheet in the shadow root of a glass host",
    slotted(
      `<div style="${SHEET}"></div><slot></slot>`,
      text("#fff"),
      `position: relative; padding: 16px; ${HAZE}; ${GLASS}`
    ),
  ],
  [
    "a sheet inside the link that holds the text",
    page(
      BLUE,
      `<div style="padding: 24px; ${HAZE}; backdrop-filter: blur(12px)"><a href="/start" style="position: relative; z-index: 0; display: inline-flex; padding: 10px 20px; color: #fff; font: 14px/20px Arial"><span style="${SHEET}; z-index: -1"></span>Get started</a></div>`
    ),
  ],
  [
    "two light sheets in an untinted glass group",
    page(NAVY, group(GLASS, `${sheets(HAZE, HAZE)}${text("#fff")}`)),
  ],
  [
    "two hazy sheets in a group that faded in",
    page(NAVY, group(FADED, `${sheets(HAZE, HAZE)}${text("#fff")}`)),
  ],
  [
    "two thin dark sheets in a glass group",
    page("#94a3b8", group(GLASS, `${sheets(THIN, THIN)}${text("#111")}`)),
  ],
  [
    "a dark sheet and an inset shadow that only save the text together",
    page(
      "#fff",
      group(
        `${GLASS}; background: rgba(0, 0, 0, 0.2); box-shadow: inset 0 0 40px 40px rgba(0, 0, 0, 0.2)`,
        `${sheets("background: rgba(0, 0, 0, 0.25)")}${text("#fff")}`
      )
    ),
  ],
  [
    "a dark sheet in a group that has only an inset shadow",
    page(
      "#fff",
      group(
        "will-change: opacity; box-shadow: inset 0 0 0 99px rgba(0, 0, 0, 0.25)",
        `${sheets("background: rgba(0, 0, 0, 0.25)")}${text("#fff")}`
      )
    ),
  ],
  [
    "a plain tint in a glass link in a glass bar",
    page(
      NAVY,
      `<nav style="padding: 12px; ${HAZE}; ${GLASS}"><a style="position: relative; display: inline-block; padding: 8px; background: rgba(255, 255, 255, 0.06); ${GLASS}"><span style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.08)"></span>${text("#fff")}</a></nav>`
    ),
  ],
  [
    "a card whose pseudo-element casts a shadow under the glass",
    beside(
      LIFT,
      generated(`${LAID}; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.6)`)
    ),
  ],
  [
    "a card whose pseudo-element drops a shadow under the glass",
    beside(
      LIFT,
      generated(
        `${LAID}; background: #64748b; filter: drop-shadow(0 40px 8px #000)`
      )
    ),
  ],
  [
    "a card whose shadow pulses under the glass",
    beside(`${LIFT}; animation: glow 60s infinite`),
  ],
  [
    "a card whose fill pulses under the glass",
    beside(`${OVER}; animation: dim 60s infinite`),
  ],
  [
    "a card whose pseudo-element pulses under the glass",
    beside(
      OVER,
      generated(`${LAID}; background: #64748b; animation: dim 60s infinite`)
    ),
  ],
  [
    "a card with a block of generated content under the glass",
    beside(
      OVER,
      generated('content: ""; display: block; height: 60px; background: #000')
    ),
  ],
  [
    "a card with generated words under the glass",
    beside(
      OVER,
      generated(
        'content: "\\2588\\2588\\2588\\2588"; position: absolute; inset: 0; font: 60px/60px Arial; color: #000'
      )
    ),
  ],
  [
    "a fading pseudo-element in a neighbor with opacity",
    `<style>@keyframes gone { 50% { opacity: 0 } } .card::after { ${LAID}; background: rgba(255, 255, 255, 0.9); animation: gone 60s infinite -30s }</style>${page(NAVY, `<div style="position: relative"><div class="card" style="position: absolute; inset: 0; opacity: 0.9"></div>${text("#fff")}</div>`)}`,
  ],
];

const cards = (): string => {
  const card = `<div style="margin-bottom: 16px; padding: 24px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.18); box-shadow: 0 8px 32px rgba(0, 0, 0, 0.37); ${GLASS}">${text("#fff")}</div>`;

  return page("#0f172a", group(FADED, card + card));
};

const chips = (blur: number): string =>
  page(
    "#312e81",
    `<div style="display: flex; flex-wrap: wrap; width: 260px; gap: 8px; padding: 24px; background: rgba(255, 255, 255, 0.05); ${GLASS}">${`<span style="background: rgba(255, 255, 255, 0.1); backdrop-filter: blur(${blur}px); padding: 4px 12px; color: #fff; font: 14px/20px Arial">React</span>`.repeat(6)}</div>`
  );

const HIDDEN = group(
  `background: rgba(255, 255, 255, 0.06); ${GLASS}`,
  `${sheets("opacity: 0; background: rgba(255, 255, 255, 0.3)", "visibility: hidden; background: rgba(255, 255, 255, 0.3)")}${text("#94a3b8")}`
);

const QUIET: [name: string, html: string][] = [
  [
    "a tinted sheet in a tinted glass panel",
    page(
      "#0f172a",
      `<div style="padding: 20px; background: rgba(255, 255, 255, 0.04); ${GLASS}">${group("", `${sheets("background: rgba(255, 255, 255, 0.06)")}${text("#fff")}`)}</div>`
    ),
  ],
  ["a row of chips with a small blur", chips(4)],
  ["a row of chips with a wide blur", chips(12)],
  [
    "one light sheet in an untinted glass group",
    page(NAVY, group(GLASS, `${sheets(HAZE)}${text("#fff")}`)),
  ],
  [
    "glass chips next to each other in a tinted glass panel",
    page(
      "#172554",
      group(
        `background: rgba(255, 255, 255, 0.1); ${GLASS}`,
        `<span style="display: inline-block; margin-right: 8px; padding: 4px 10px; background: rgba(255, 255, 255, 0.1); ${GLASS}; color: #fff; font: 13px/20px Arial">Chip</span>`.repeat(
          3
        )
      )
    ),
  ],
  [
    "a faint tint under a glass card in one group",
    page(NAVY, overlay("rgba(255, 255, 255, 0.08)", "#fff")),
  ],
  [
    "a gradient under a glass card in one group",
    page(
      "#0b1020",
      overlay(
        "linear-gradient(90deg, rgba(99, 102, 241, 0.2), rgba(236, 72, 153, 0.2))",
        "#fff"
      )
    ),
  ],
  [
    "a layer with borders under a glass card in one group",
    page(
      "#0f172a",
      overlay(
        "rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1)",
        "#fff"
      )
    ),
  ],
  [
    "a blurred shape under a glass card in one group",
    page(
      "#0b1020",
      overlay("rgba(99, 102, 241, 0.2); filter: blur(64px)", "#fff")
    ),
  ],
  [
    "a tint under a blur sheet without a tint",
    page(
      "#0f172a",
      group(
        FADED,
        `<div style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.06)"></div>${sheets("")}${text("#fff")}`
      )
    ),
  ],
  ["glass cards with shadows in a section that faded in", cards()],
  [
    "a glass card over a tint in a wrapper with opacity",
    page(
      "#0b1020",
      group(
        "opacity: 0.95",
        `<div style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.05)"></div>${group(`background: rgba(17, 24, 39, 0.6); ${GLASS}`, text("#fff"))}`
      )
    ),
  ],
  ["sheets nobody sees", page("#0f172a", HIDDEN)],
];

const show = (html: string, css = ""): void => {
  document.body.setHTMLUnsafe(
    `<style>@keyframes shown { from { opacity: 0 } to { opacity: 1 } } .veil { position: relative; isolation: isolate; padding: 24px } .veil::before { content: ""; ${SHEET}; z-index: -1; ${css} }</style>${html}`
  );
};

const tiers = (engine: Engine): string[] =>
  [...engine.issues.values()].map(({ tier }) => tier);

describe("contrast on sheets of glass in one group", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(ASKED)("asks about %s", async (_name, html, css) => {
    show(html, css);

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers(engine)).toStrictEqual(["review"]);
  });

  it.each(QUIET)("passes text on %s", async (_name, html) => {
    show(html);

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers(engine)).toStrictEqual([]);
  });

  it("lets one dark sheet decide alone where the paint can be replayed", async () => {
    show(
      page(
        "#f1f5f9",
        group(
          FADED,
          `${sheets("background: rgba(15, 23, 42, 0.8)")}${text("#fff")}`
        )
      )
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers(engine)).toStrictEqual(REPLAYS ? [] : ["review"]);
  });

  it("fails text that no number of layers of the tint can save", async () => {
    show(page("#fff", overlay("rgba(255, 255, 255, 0.08)", "#ccc")));

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers(engine)).toStrictEqual(["certain"]);
  });

  it("adds up glass sheets that lie outside any group", async () => {
    show(
      page(PALE, group("", `${sheets(DARK, DARK, DARK)}${text("#dcdcdc")}`))
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers(engine)).toStrictEqual(["review"]);
  });

  it("lays an inset shadow around the text over a sheet below it", async () => {
    show(
      page(
        "rgb(169, 199, 8)",
        group(
          "",
          `<div style="${SHEET}; background: rgba(190, 9, 133, 0.45)"></div><p style="position: relative; margin: 0; font: 16px/20px Arial; color: rgb(20, 20, 20)"><span style="position: relative; box-shadow: inset 0 0 0 400px rgba(176, 63, 249, 0.3)">Text on it</span></p>`
        )
      )
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers(engine)).not.toStrictEqual([]);
  });

  it("adds the inset shadow of the box to the tint beside the text", async () => {
    show(
      `<div style="position: relative; padding: 8px; box-shadow: inset 0 0 0 999px rgba(0, 0, 0, 0.06)"><div style="position: absolute; inset: 0; background: rgba(59, 130, 246, 0.12)"></div>${text("#6b6b6b")}</div>`
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers(engine)).toStrictEqual([REPLAYS ? "certain" : "review"]);
  });
});
