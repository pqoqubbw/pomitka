import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const READS = server.browser === "chromium";

const LOGO = "brightness(0) invert(1)";

const FRAME = `<iframe title="Logo" srcdoc="<html></html>" style="border: 0; width: 260px; height: 50px"></iframe>`;

const text = (color: string): string =>
  `<p style="position: relative; margin: 0; padding: 8px; font: 16px/20px Arial; color: ${color}">Text on it</p>`;

const page = (color: string, html: string): string =>
  `<main style="position: relative; background: ${color}; padding: 12px; width: 300px">${html}</main>`;

const over = (
  filter: string,
  inner: string,
  [back, ink]: readonly [string, string]
): string =>
  page(
    back,
    `<div class="logo" style="position: absolute; left: 12px; top: 12px; width: 260px; height: 50px; filter: ${filter}">${inner}</div>${text(ink)}`
  );

const FADING =
  '<style>@keyframes gone { 50% { opacity: 0 } } .logo::after { content: ""; position: absolute; inset: -20px; background: rgb(230, 252, 5); animation: gone 60s infinite -30s }</style>';

const framed = (style: string): string =>
  `<iframe title="Logo" srcdoc="<html></html>" style="border: 0; ${style}"></iframe>`;

const shadowed = (shadow: string): string =>
  `${framed(`display: block; width: 276px; height: 60px; filter: brightness(0.9); box-shadow: 0 40px 0 0 ${shadow}`)}${text("#fff")}`;

const COVERING = framed(
  "position: absolute; inset: 0; width: 276px; height: 80px"
);

const dimmed = (floor: string, level = 0.2): string =>
  `<div style="position: relative; width: 390px; height: 290px; filter: brightness(${level})">${framed("position: absolute; left: 0; top: 0; width: 390px; height: 290px")}${floor}</div>`;

const small = (left: number, top: number): string =>
  `<p style="position: absolute; left: ${left}px; top: ${top}px; margin: 0; font-size: 12px; line-height: 14px; color: #fff">3</p>`;

const FLOORS: [name: string, floor: string][] = [
  [
    "a circle",
    `<div style="position: relative; margin: 20px; width: 96px; height: 96px; border-radius: 50%; background: #111">${small(2, 2)}</div>`,
  ],
  [
    "a fill that stops at the padding",
    `<div style="position: relative; width: 200px; height: 40px; border: 30px solid transparent; background: #111 padding-box">${small(-28, -28)}</div>`,
  ],
  [
    "a fill that stops at the content",
    `<div style="position: relative; padding: 40px; width: 100px; height: 20px; background: #111 content-box">${small(4, 4)}</div>`,
  ],
  [
    "a fill its wrapper cuts off",
    `<div style="overflow: clip; height: 4px"><div style="width: 200px; height: 80px; background: #111">${small(4, 30)}</div></div>`,
  ],
  [
    "a box with one very large corner",
    `<div style="position: relative; width: 200px; height: 200px; border-radius: 200px 0 0 0; background: #111">${small(34, 34)}</div>`,
  ],
  [
    "table rows with a gap between them",
    `<table style="position: relative; width: 200px; border-spacing: 0 40px"><tbody style="background: #111"><tr><td style="height: 20px"></td></tr><tr><td>${small(4, 64)}</td></tr></tbody></table>`,
  ],
  [
    "a table under its caption",
    `<table style="position: relative; width: 200px; background: #111"><caption style="color: #fff">Plans</caption><tbody><tr><td style="height: 40px"></td></tr></tbody></table>`,
  ],
];

const CASES: [name: string, html: string, painted: string[]][] = [
  [
    "white text on a dark page over a logo turned white",
    over(LOGO, FRAME, ["#111", "#fff"]),
    ["review"],
  ],
  [
    "pale text on a white page over a darkened frame",
    over("brightness(0.2)", FRAME, ["#fff", "#eee"]),
    ["review"],
  ],
  [
    "pale text on a white page over a dull frame",
    over("contrast(0.2) brightness(0.3)", FRAME, ["#fff", "#eee"]),
    ["review"],
  ],
  [
    "white text on a dark page over a darkened frame",
    over("brightness(0.2)", FRAME, ["#111", "#fff"]),
    [],
  ],
  [
    "pale text on a white page over a logo turned white",
    over(LOGO, FRAME, ["#fff", "#eee"]),
    ["certain"],
  ],
  [
    "pale text over a darkened box whose pseudo-element comes and goes",
    `${FADING}${over("brightness(0.3)", "", ["#fff", "#eee"])}`,
    ["review"],
  ],
  [
    "text in a darkened wrapper that has no fill of its own",
    page(
      "#fff",
      `<div style="position: relative; filter: brightness(0.2)"><div style="position: absolute; inset: 0">${FRAME}</div>${text("#fff")}</div>`
    ),
    ["review"],
  ],
  ...["isolation: isolate", "will-change: opacity"].map(
    (group): [string, string, string[]] => [
      `dark text over a darkened frame in a wrapper with ${group}`,
      page(
        "#94a3b8",
        `<div style="position: relative; padding: 8px; ${group}">${framed("position: absolute; inset: 0; width: 100%; height: 100%; filter: brightness(0.4)")}${text("#141414")}</div>`
      ),
      ["review"],
    ]
  ),
  [
    "white text on the dark shadow of a darkened frame",
    page("#fff", shadowed("#111")),
    ["review"],
  ],
  [
    "white text on the white shadow of a darkened frame",
    page("#111", shadowed("#fff")),
    ["review"],
  ],
  [
    "dark text on a solid card over a dimmed frame",
    page(
      "#fff",
      `<div style="position: relative; filter: brightness(0.95)">${COVERING}<div style="position: relative; padding: 20px; background: #fff">${text("#222")}</div></div>`
    ),
    [],
  ],
  [
    "white text below the fill of a darkened wrapper",
    page(
      "#fff",
      `<div style="position: relative; height: 10px; background: #fff; filter: brightness(0.2)">${COVERING}<div style="position: absolute; top: 30px">${text("#fff")}</div></div>`
    ),
    ["review"],
  ],
  ...FLOORS.map(([name, floor]): [string, string, string[]] => [
    `white text beside the paint of ${name}`,
    page("#fff", dimmed(floor)),
    ["review"],
  ]),
  [
    "white text on a small dark pill over a dimmed frame",
    page(
      "#fff",
      dimmed(
        '<span style="position: relative; display: inline-block; margin: 20px; padding: 2px 10px; border-radius: 999px; background: #111; font: 12px/16px Arial, sans-serif; color: #fff">New</span>',
        0.9
      )
    ),
    [],
  ],
  [
    "white text left of a dark card in a scaled frame",
    page(
      "#fff",
      `<div style="transform: scale(1.25); transform-origin: 0 0">${dimmed(`<div style="position: relative; margin: 100px 0 0 150px; width: 200px; height: 120px; background: #111">${small(-30, 20)}</div>`)}</div>`
    ),
    ["review"],
  ],
  [
    "dark text on a white card at the end of a scaled frame",
    page(
      "#fff",
      `<div style="scale: 1.25; transform-origin: 0 0"><div style="position: relative; width: 300px; height: 160px; background: #fff; filter: brightness(0.95)">${framed("position: absolute; inset: 0; width: 300px; height: 160px; background: #fff")}<div style="position: absolute; left: 180px; bottom: 6px; padding: 6px; background: #fff">${text("#222")}</div></div></div>`
    ),
    [],
  ],
];

describe("contrast over filtered content nobody can read", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES)("reads %s", async (_name, html, painted) => {
    document.body.innerHTML = html;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual(
      READS ? painted : ["review"]
    );
  });
});
