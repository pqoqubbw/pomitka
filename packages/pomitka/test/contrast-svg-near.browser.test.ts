import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const REVIEW = 'data-expect="contrast:review"';

const FAILS =
  'data-expect="contrast:certain" data-expect-webkit="contrast:review"';

const PASSED = 'data-expect=""';

const PASSES = 'data-expect="" data-expect-webkit="contrast:review"';

const DOTS = Array.from(
  { length: 400 },
  (_, at) =>
    `<circle cx="${20 + (at % 40) * 9}" cy="${10 + Math.floor(at / 40) * 8}" r="3" fill="#111"/>`
).join("");

const text = (expects: string): string =>
  `<p style="position: absolute; left: 40px; top: 180px; margin: 0; white-space: nowrap; font: 16px Arial; color: #333" ${expects}>Some words here</p>`;

const scene = (parts: string, expects: string, wrap = ""): string => `
  <div style="position: relative; width: 400px; height: 240px; background: rgb(255, 255, 255)">
    <div style="position: absolute; inset: 0; ${wrap}">
      <svg aria-hidden="true" viewBox="0 0 400 240" style="position: absolute; left: 0; top: 0; width: 400px; height: 240px">${DOTS}${parts}</svg>
    </div>
    ${text(expects)}
  </div>`;

const FRAMES = `<style>
  @keyframes drop { 50% { transform: translateY(150px) } }
  @keyframes bob { 50% { transform: translateY(20px) } }
  @keyframes spin { to { transform: rotate(360deg) } }
  @keyframes fade { 50% { opacity: 0.4 } }
  @keyframes slide { 50% { transform: translateX(150px) } }
  @keyframes share { 50% { transform: translateY(50%) } }
  @keyframes rise { 50% { transform: translateY(80px) } }
  @keyframes lift { 50% { transform: translateY(-100px) } }
  @keyframes hop { 50% { transform: translateY(45px) } }
  @keyframes triple { from, to { scale: 3 } }
  @keyframes grow { from { transform: scale(0) } to { transform: scale(5) } }
  @keyframes widen { from { transform: scale(1) } to { transform: scale(5) } }
  @keyframes swell { to { r: 90px } }
  @keyframes ping { 75%, 100% { transform: scale(6); opacity: 0 } }
</style>`;

const MIDDLE = "transform-box: fill-box; transform-origin: center";

const mark = (css: string, shape = 'x="60" y="60" width="40" height="8"') =>
  `<rect ${shape} fill="#222" style="${css}"/>`;

const ring = (css: string, width: number, cy = 118) =>
  `<circle cx="100" cy="${cy}" r="10" fill="none" stroke="#222" stroke-width="${width}" style="${css}; ${MIDDLE}"/>`;

const animated = (parts: string, expects: string, wrap = ""): string =>
  `${FRAMES}${scene(parts, expects, wrap)}`;

const UNDER = '<rect x="30" y="170" width="200" height="50" fill="#222"/>';

describe("a drawing that changes during a check", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("is read again for the texts that follow", async () => {
    document.body.innerHTML = `
      <iframe title="keeps the check in slices" srcdoc="<p>x</p>" style="display: none"></iframe>
      <div style="position: relative; width: 400px; height: 200px; background: #1f2c42">
        <svg viewBox="0 0 400 200" style="position: absolute; left: 0; top: 0; width: 400px; height: 200px"><g id="moved" transform="translate(0 -900)"><rect width="400" height="200" fill="#bbb"/></g></svg>
        ${Array.from({ length: 240 }, (_, at) => `<p id="p${at}" style="position: absolute; left: ${(at % 30) * 12}px; top: ${Math.floor(at / 30) * 5}px; margin: 0; font: 10px Arial; color: #fff">w${at}</p>`).join("")}
      </div>`;

    const moving: Rule = {
      ...contrast,
      check: (el, ctx) => {
        if (el.id === "p0") {
          queueMicrotask(() => {
            document
              .querySelector("#moved")
              ?.setAttribute("transform", "translate(0 0)");
          });
        }

        return contrast.check?.(el, ctx) ?? null;
      },
    };

    engine = await audit("aa", [moving]);

    expect([...engine.issues.values()].map((issue) => issue.el.id)).toContain(
      "p239"
    );
  });
});

describe("a large drawing under a text", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    ["shapes that stay away from the text", scene("", 'data-expect=""')],
    ["one dark shape under the text", scene(UNDER, FAILS)],
    [
      "a dark shape inside nested groups",
      scene(
        `<g transform="translate(0 100)"><g transform="translate(0 -100)">${UNDER}</g></g>`,
        FAILS
      ),
    ],
    [
      "a line whose thick stroke reaches the text",
      scene(
        '<path d="M30 130H230" fill="none" stroke="#222" stroke-width="170"/>',
        FAILS
      ),
    ],
    [
      "a dotted line with a soft shadow that stays away, as on gmass.co",
      scene(
        '<path d="M30 20C80 20 200 60 230 90" fill="none" stroke="#222" stroke-width="3" stroke-dasharray="2 9" style="filter: drop-shadow(0 0 2px #222)"/>',
        'data-expect=""'
      ),
    ],
    [
      "a line that a loop carries over the text",
      `<style>@keyframes sail { to { transform: translateY(150px) } }</style>${scene(
        '<path d="M30 40H230" fill="none" stroke="#222" stroke-width="6" style="animation: sail 4s linear infinite"/>',
        REVIEW
      )}`,
    ],
    [
      "a mark that bobs away from the text",
      animated(mark("animation: bob 6s infinite"), 'data-expect=""'),
    ],
    [
      "a mark that bobs like a spring, away from the text",
      animated(
        mark("animation: bob 6s linear(0, 0.4 20%, 1.05 70%, 1) infinite"),
        'data-expect=""'
      ),
    ],
    [
      "a ring that grows from nothing until its stroke meets the text",
      animated(ring("animation: grow 60s linear infinite", 6), REVIEW),
    ],
    [
      "a ring at its widest that stays clear of the text",
      animated(
        ring("animation: widen 60s linear -57s infinite", 2, 110),
        PASSED
      ),
    ],
    [
      "a circle whose radius grows over the text",
      animated(
        '<circle cx="100" cy="100" r="5" fill="#222" style="animation: swell 60s infinite"/>',
        REVIEW
      ),
    ],
    [
      "a mark that hops while another loop scales it",
      animated(
        mark(`animation: hop 6s infinite, triple 6s infinite; ${MIDDLE}`),
        REVIEW
      ),
    ],
    ...["transform: scaleY(-1)", "scale: 1 -1", "rotate: 180deg"].map((css) => [
      `a drawing that rises inside a box with ${css}`,
      `${FRAMES}<div style="position: relative; width: 400px; height: 240px; background: rgb(255, 255, 255)">
        <div style="position: absolute; inset: 0; ${css}"><div style="animation: lift 6s infinite"><svg aria-hidden="true" viewBox="0 0 400 240" style="display: block; width: 400px; height: 240px">${mark("", 'x="180" y="120" width="40" height="20"')}</svg></div></div>
        ${text(REVIEW)}
      </div>`,
    ]),
    [
      "a mark that drops onto the text",
      animated(mark("animation: drop 6s infinite"), REVIEW),
    ],
    [
      "a mark that pulses in place, away from the text",
      animated(mark("animation: fade 2s infinite"), 'data-expect=""'),
    ],
    [
      "a mark that turns in place, away from the text",
      animated(
        mark(`animation: spin 9s infinite; ${MIDDLE}`),
        'data-expect=""'
      ),
    ],
    [
      "a long mark that turns onto the text",
      animated(
        mark(
          `animation: spin 9s infinite; ${MIDDLE}`,
          'x="10" y="95" width="260" height="8"'
        ),
        REVIEW
      ),
    ],
    [
      "a mark that turns around the corner of the drawing, too close to it to reach the text",
      animated(mark("animation: spin 9s infinite"), 'data-expect=""'),
    ],
    [
      "a mark that turns around the corner of the drawing onto the text",
      animated(
        mark(
          "animation: spin 9s infinite",
          'x="200" y="60" width="40" height="8"'
        ),
        REVIEW
      ),
    ],
    [
      "a small mark that grows and fades away from the text",
      animated(
        mark(
          `animation: ping 2s infinite; ${MIDDLE}`,
          'x="300" y="60" width="8" height="8"'
        ),
        'data-expect=""'
      ),
    ],
    [
      "a mark that grows onto the text",
      animated(
        mark(
          `animation: ping 2s infinite; ${MIDDLE}`,
          'x="60" y="90" width="40" height="40"'
        ),
        REVIEW
      ),
    ],
    [
      "a mark that slides down inside a turned group",
      animated(
        `<g transform="rotate(90 80 60)">${mark("animation: slide 6s infinite")}</g>`,
        REVIEW
      ),
    ],
    [
      "a mark that moves by half of the drawing",
      animated(mark("animation: share 6s infinite"), REVIEW),
    ],
    [
      "a mark that moves by half of itself",
      animated(
        mark("animation: share 6s infinite; transform-box: fill-box"),
        'data-expect=""'
      ),
    ],
    [
      "a mark that bobs while its own scale makes it reach the text",
      animated(mark(`scale: 8; animation: bob 6s infinite; ${MIDDLE}`), REVIEW),
    ],
    [
      "a mark that swings past its last frame onto the text",
      animated(
        mark("animation: rise 6s cubic-bezier(0.34, 1.56, 0.64, 1) infinite"),
        REVIEW
      ),
    ],
    [
      "a mark that stops short of the text",
      animated(mark("animation: rise 6s infinite"), 'data-expect=""'),
    ],
    [
      "a half-size mockup whose drawing drops less on screen",
      `${FRAMES}<div style="transform: scale(0.5); transform-origin: 0 0">${scene("", 'data-expect=""', "animation: rise 6s infinite").replace(DOTS, mark(""))}</div>`,
    ],
    [
      "a drawing whose box bobs, with shapes that stay clear",
      animated("", 'data-expect=""', "animation: bob 6s infinite"),
    ],
    [
      "a drawing whose box drops its shapes onto the text",
      animated("", REVIEW, "animation: drop 6s infinite"),
    ],
    [
      "a drawing and a text that one loop carries together",
      `${FRAMES}<div style="animation: drop 6s infinite">${scene("", 'data-expect=""')}</div>`,
    ],
    [
      "a line in a box that throws its shadow on the text",
      scene(
        '<path d="M30 40H230" fill="none" stroke="#222" stroke-width="40"/>',
        REVIEW,
        "filter: drop-shadow(0 150px 0 #222)"
      ),
    ],
    [
      "a line whose shadow falls on the text",
      scene(
        '<path d="M30 40H230" fill="none" stroke="#222" stroke-width="40" style="filter: drop-shadow(0 150px 0 #222)"/>',
        REVIEW
      ),
    ],
    [
      "a color filter around the drawing",
      scene("", PASSES, "filter: grayscale(1)"),
    ],
    [
      "a shadow of a shape that stays away",
      scene(
        '<defs><filter id="cast" x="-1" y="-1" width="4" height="8"><feDropShadow dx="0" dy="130" stdDeviation="0" flood-color="#222"/></filter></defs><g filter="url(#cast)"><rect x="30" y="30" width="200" height="60" fill="#222"/></g>',
        FAILS
      ),
    ],
    [
      "a shadow around the whole drawing",
      scene("", REVIEW, "filter: drop-shadow(0 130px 0 #222)"),
    ],
    [
      "a group turned around its own middle",
      scene(
        `<g style="transform-box: fill-box; transform-origin: 50% 50%; transform: rotate(180deg)"><rect x="30" y="0" width="200" height="50" fill="#222"/><rect x="0" y="170" width="1" height="50" fill="#fff"/></g>`,
        FAILS
      ),
    ],
    [
      "a mask sized by its group",
      scene(
        `<defs><mask id="fade" x="0" y="0" width="1" height="0.5"><rect width="400" height="240" fill="#fff"/></mask></defs><g mask="url(#fade)"><rect x="30" y="0" width="200" height="10" fill="#222"/>${UNDER}</g>`,
        PASSES
      ),
    ],
    [
      "a gradient whose stops change color",
      scene(
        `<defs><linearGradient id="blink"><stop stop-color="#222"><animate attributeName="stop-color" values="#222;#fff;#222" dur="30s" repeatCount="indefinite"/></stop><stop offset="1" stop-color="#222"/></linearGradient></defs><rect x="30" y="170" width="200" height="50" fill="url(#blink)"/>`,
        REVIEW
      ),
    ],
    [
      "asks about a gradient with a stop that CSS animates",
      scene(
        `<style>@keyframes pulse { 50% { stop-color: #fff } }</style><defs><linearGradient id="pulse"><stop stop-color="#222" style="animation: pulse 30s infinite"/><stop offset="1" stop-color="#222"/></linearGradient></defs><rect x="30" y="170" width="200" height="50" fill="url(#pulse)"/>`,
        REVIEW
      ),
    ],
    [
      "a dot that travels over the drawing",
      scene(
        '<circle r="4" fill="#111"><animateMotion dur="9s" repeatCount="indefinite" path="M0 0H400V200H0Z"/></circle>',
        REVIEW
      ),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
