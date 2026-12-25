import { afterEach, describe, expect, it } from "vitest";

import { replayIdle } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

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
];

describe("contrast on glass inside glass", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(cases)("$name", async ({ html }) => {
    document.body.innerHTML = `<style>.lens::before { content: ""; position: absolute; inset: 0; z-index: -1; ${FILL}; ${INNER} }</style><section style="background: rgb(38, 79, 139)">${html}</section>`;

    engine = await audit("aa", [contrast]);
    await engine.flushNow();
    await replayIdle();
    await engine.flushNow();

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
