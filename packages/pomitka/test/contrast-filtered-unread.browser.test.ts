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
