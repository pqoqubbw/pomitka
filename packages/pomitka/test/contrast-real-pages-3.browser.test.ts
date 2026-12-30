import { afterEach, describe, expect, it, vi } from "vitest";

import { createPomitka } from "../src";
import { contrast } from "../src/rules/contrast";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Rule } from "../src/types";
import { loadFonts } from "../src/ui/fonts";
import { createEngine } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { ICON_FONT } from "./icon-font";
import { replayed } from "./replayed";
import { settle } from "./settle";

const FAILS = 'data-expect="contrast:certain"';

const SVG_UNDRAWN = 'data-expect-firefox="contrast:review"';

const UNSURE = 'data-expect="contrast:review"';

const STYLED = 'data-expect-webkit="contrast:review"';

const drawn = (body: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="60" viewBox="0 0 320 60"><style>@media (prefers-color-scheme:dark){.a{fill:#fff}}</style>${body}</svg>`
  )}`;

const themed = (query: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="60" viewBox="0 0 320 60"><style>rect{fill:#fff}@media ${query}{rect{fill:#192c37}}</style><rect width="320" height="60"/></svg>`
  )}`;

const overThemed = (query: string): string =>
  `<div class="page"><img class="art" alt="" src="${themed(query)}"><p ${UNSURE}>One platform</p></div>`;

const DOT = drawn('<rect x="10" y="10" width="20" height="20"/>');

const APART = drawn(
  '<rect class="a" x="260" y="0" width="60" height="60" fill="#192c37"/>'
);

const BEHIND = drawn(
  '<rect class="a" x="0" y="0" width="320" height="60" fill="#192c37"/>'
);

const show = async (css: string, html: string): Promise<Engine> => {
  document.body.innerHTML = `<style>
    body { margin: 0; background: rgb(255, 255, 255); }
    p, button, a { margin: 0; color: rgb(25, 44, 55); font: 500 16px/24px sans-serif; }
    .page { position: relative; isolation: isolate; width: 480px; padding: 16px; }
    ${css}
  </style>${html}`;

  return await audit("aa", [contrast]);
};

const DRAWINGS = "/packages/pomitka/test/drawings/";

const planOf = (ref: string, words: string): string =>
  `<div class="plan"><svg width="320" height="80"><use href="${DRAWINGS}${ref}"/></svg>${words}</div>`;

const tiersOf = (engine: Engine): string[] =>
  [...engine.issues.values()].map((issue) => issue.tier);

const namesOf = (engine: Engine): string[] =>
  [...engine.issues.values()].map((issue) => issue.el.id).toSorted();

const runningLine = (back: string, mark = ""): string =>
  `<div style="background: ${back}"><ul>${`<li ${mark}>Free shipping from 35 euros</li>`.repeat(24)}</ul></div>`;

const RUNNING = `<style>
  html { overflow-x: hidden; }
  body { margin: 0; background: #fff; }
  section { position: relative; }
  ul { position: relative; display: flex; width: max-content; margin: 0; padding: 0; list-style: none; animation: run 40s linear infinite; }
  li { flex: none; width: 300px; padding: 10px 0; font: 16px/20px Arial; color: #fff; }
  i { position: absolute; }
  .behind::before { content: ""; position: absolute; inset: 0; background: rgb(86, 0, 77); }
  @keyframes run { to { transform: translateX(-50%); } }
</style>`;

const PALE = "rgb(240, 170, 170)";

const DARK_ENDS =
  "linear-gradient(90deg, #fff 0, rgb(86, 0, 77) 5%, rgb(60, 0, 60) 95%, #fff)";

type Row = { chip?: string; id: string; off: string; row: string };

const ROWS: readonly Row[] = [
  { id: "pale", off: "certain", row: `<section style="background: ${PALE}">` },
  {
    id: "pale-fade",
    off: "",
    row: `<section style="background: ${PALE}"><i style="z-index: 2; inset: 0 auto 0 0; width: 60px; background: linear-gradient(90deg, ${PALE}, transparent)"></i>`,
  },
  {
    id: "panel",
    off: "",
    row: '<section><i style="inset: 0; background: rgb(86, 0, 77)"></i>',
  },
  { id: "pseudo", off: "", row: '<section class="behind">' },
  {
    id: "gradient",
    off: "",
    row: '<section style="background: linear-gradient(90deg, rgb(86, 0, 77), #fff)">',
  },
  {
    chip: "linear-gradient(90deg, #f9a8d4, #7c3aed 30%)",
    id: "chips",
    off: "",
    row: "<section>",
  },
  {
    id: "beside",
    off: "",
    row: '<section><i style="inset: 0 auto 0 0; width: 200%; background: rgb(86, 0, 77); animation: run 40s linear infinite"></i>',
  },
  { chip: DARK_ENDS, id: "chips-ends", off: "", row: "<section>" },
];

describe("inth.com", () => {
  let engine: Engine | undefined;

  afterEach(() => {
    engine?.stop();
    engine = undefined;
    document.body.replaceChildren();
    document.body.removeAttribute("style");
    window.scrollTo(0, 0);
  });

  it("a sticky corner drawn by a pseudo-element counts only for the text it rests on", async () => {
    engine = await show(
      `.docs { display: grid; grid-template-columns: 240px 240px; grid-template-rows: 96px; position: relative; isolation: isolate; }
        .docs::before { content: ""; position: sticky; top: 0; z-index: 2; grid-column: 1; grid-row: 1; align-self: start; justify-self: start; width: 12px; height: 12px; background: rgb(25, 44, 55); }
        .docs p { grid-column: 1; grid-row: 1; padding: 40px 0 0 40px; }
        .over::before { width: 200px; height: 80px; }
        .under::before { width: 200px; height: 80px; z-index: -1; }`,
      `<div class="docs"><p>Install the kit</p></div>
        <div class="docs over"><p ${UNSURE}>Covered words</p></div>
        <div class="docs under"><p ${UNSURE}>Words on the corner</p></div>
        <div style="height: 200vh"></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    engine.stop();
    window.scrollTo(0, 60);
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a grid pseudo-element that spans to the last line is the background of the text it holds", async () => {
    engine = await show(
      `.card { display: grid; grid-template-columns: 20px 200px 20px; grid-template-rows: 24px; width: 240px; isolation: isolate; margin-bottom: 16px; }
        .card::before { content: ""; grid-column: 1 / -1; grid-row: 1 / -1; z-index: -1; background: rgb(25, 44, 55); }
        .card p { grid-column: 2; grid-row: 1; color: rgb(255, 255, 255); }
        .price { display: grid; grid-template-columns: 200px 30px 160px; grid-template-rows: 24px; isolation: isolate; }
        .price::before { content: ""; grid-column: 2 / -1; grid-row: 1 / -1; z-index: -1; background: rgb(25, 44, 55); }
        .price p { grid-column: 1; grid-row: 1; }
        .price .cost { grid-column: 3; color: rgb(255, 255, 255); }
        .card .dim { color: rgb(60, 80, 90); }`,
      `<div class="card"><p>Read the guide</p></div>
        <div class="card"><p class="dim" ${FAILS}>Read the note</p></div>
        <div class="price"><p>Your plan</p><p class="cost">From today</p></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a flex pseudo-element pulled in by its margin stays clear of the text until the margin is wider than the gap", async () => {
    engine = await show(
      `.link { display: inline-flex; align-items: center; column-gap: 8px; }
        .link::after { content: ""; width: 16px; height: 16px; background: rgb(25, 44, 55); margin-left: -8px; }
        .wide::after { margin-left: -24px; }`,
      `<div class="page"><a class="link">Contact sales</a></div>
        <div class="page"><a class="link wide" ${UNSURE}>Contact support</a></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a squircle button with oklch colors is judged on the fill its pseudo-element paints", async () => {
    engine = await show(
      `.btn { position: relative; isolation: isolate; display: inline-flex; align-items: center; height: 48px; padding: 0 20px; border: 0; background: none; }
        .btn::after { content: ""; position: absolute; inset: 0; z-index: -1; translate: 0px; border-radius: 24px; corner-shape: squircle; border: 1px solid oklch(0.71 0.145 86); background: linear-gradient(oklch(1 0 0 / 0.14), transparent 60%, oklch(0.35 0.08 85 / 0.06)) oklch(0.848 0.173 89.5); }
        .btn span { position: relative; z-index: 0; translate: 0px; }
        .faint { color: rgb(255, 255, 255); }`,
      `<div class="page"><button class="btn"><span ${STYLED}>Get started</span></button>
        <button class="btn faint"><span ${FAILS} ${STYLED}>Book a demo</span></button></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a button whose corners are scooped out is left to a person", async () => {
    engine = await show(
      `.btn { position: relative; isolation: isolate; display: inline-flex; align-items: center; height: 48px; padding: 0 4px; border: 0; background: none; }
        .btn::after { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: 24px; corner-shape: scoop; background: linear-gradient(oklch(1 0 0 / 0.14), transparent 60%, oklch(0.35 0.08 85 / 0.06)) oklch(0.848 0.173 89.5); }`,
      `<div class="page"><button class="btn"><span ${CSS.supports("corner-shape", "scoop") ? UNSURE : ""}>Get started</span></button></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a highlighter behind inline words is their background", async () => {
    engine = await show(
      `.mark { position: relative; isolation: isolate; }
        .mark::before { content: ""; position: absolute; inset: 0 -3px; z-index: -1; rotate: 0deg; border-radius: 4px; background: rgb(255, 230, 120); }
        .low { color: rgb(150, 140, 90); }`,
      `<div class="page"><p>Ship <span class="mark" ${STYLED}>the banner</span> today</p>
        <p>Ship <span class="mark low" ${FAILS} ${STYLED}>the notice</span> today</p></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a tilted underline counts only where it reaches the letters", async () => {
    await loadFonts();

    engine = await show(
      `.sum { position: relative; isolation: isolate; display: inline-block; color: rgb(130, 140, 140); font: 500 26px/32px pomitka-sans, sans-serif; }
        .sum::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; z-index: -1; rotate: -1deg; background: rgb(255, 200, 3); }
        .through::after { bottom: 14px; }`,
      `<div class="page"><p class="sum" ${STYLED}>40</p></div>
        <div class="page"><p class="sum through" ${UNSURE}>50</p></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a drop shadow the text shares with a drawing beside it stays under both", async () => {
    engine = await show(
      `.paper { position: relative; width: 300px; padding: 12px; margin-bottom: 40px; background: rgb(255, 255, 255); filter: drop-shadow(0 1px 2px rgba(20, 50, 50, 0.1)) drop-shadow(0 8px 12px rgba(20, 50, 50, 0.08)); }
        .tear { position: absolute; left: 0; top: 44px; width: 300px; height: 8px; }
        .heavy { width: 300px; margin-top: 160px; filter: drop-shadow(0 60px 0 rgb(25, 44, 55)); }
        .heavy div { height: 40px; background: rgb(255, 255, 255); }
        .heavy p { padding-top: 24px; }`,
      `<div class="paper"><p>Allowed on this page today</p><svg class="tear" viewBox="0 0 300 8" preserveAspectRatio="none"><path d="M0 0 150 8 300 0Z" fill="#fff"/></svg></div>
        <div class="heavy"><div></div><p ${UNSURE}>Allow marketing</p></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a tick drawn beside the text in a selected card does not hold the verdict", async () => {
    engine = await show(
      `.pick { position: relative; isolation: isolate; display: flex; align-items: center; width: 320px; height: 56px; padding: 0 16px; box-sizing: border-box; color: rgb(255, 255, 255); font: 500 18px/24px sans-serif; }
        .pick input { appearance: none; margin: 0; position: absolute; inset: 0; background: conic-gradient(from 90deg, rgb(20, 71, 84), rgb(25, 44, 55), rgb(20, 71, 84)); }
        .pick input::before { content: "\\2713"; position: absolute; left: 270px; top: 16px; color: rgb(255, 255, 255); }
        .meets input::before { left: 20px; }
        .pick span { position: relative; }`,
      `<label class="pick"><input type="radio"><span ${STYLED}>12,001</span></label>
        <label class="pick meets"><input type="radio"><span ${UNSURE}>13,001</span></label>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a drawing with a dark scheme counts only where it paints under the text", async () => {
    engine = await show(
      `.art { position: absolute; left: 0; top: 0; width: 320px; height: 60px; }
        .page p { position: relative; width: 200px; }`,
      `<div class="page"><img class="art" alt="" src="${APART}"><p ${STYLED} ${SVG_UNDRAWN}>One platform</p></div>
        <div class="page"><img class="art" alt="" src="${BEHIND}"><p ${FAILS} ${STYLED} ${SVG_UNDRAWN}>One banner</p></div>
        <div class="page"><img class="art" style="color-scheme:dark" alt="" src="${APART}"><p ${STYLED} ${SVG_UNDRAWN}>One registry</p></div>
        <div class="page"><img class="art" style="color-scheme:dark" alt="" src="${BEHIND}"><p ${STYLED} ${SVG_UNDRAWN}>One switch</p></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a drawing whose scheme query has a second condition, or whose page sets its scheme in a meta tag, is left to a person", async () => {
    const css = `.art { position: absolute; left: 0; top: 0; width: 320px; height: 60px; } .page p { position: relative; }`;
    const meta = document.createElement("meta");

    engine = await show(
      css,
      overThemed("(prefers-color-scheme:dark) and (min-width:600px)") +
        overThemed("(prefers-color-scheme:dark) or (min-width:100px)")
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    engine.stop();
    meta.name = "color-scheme";
    meta.content = "dark";
    document.head.append(meta);

    try {
      engine = await show(css, overThemed("(prefers-color-scheme:dark)"));

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      meta.remove();
    }
  });

  it("a grid pseudo-element whose tracks can't be placed for sure is left to a person", async () => {
    engine = await show(
      `.late { display: grid; width: 480px; grid-template-columns: 100px; grid-auto-columns: 100px; isolation: isolate; }
      .late::before { content: ""; grid-row: 1; grid-column: 3 / -1; z-index: -1; background: rgb(25, 44, 55); }
      .late p { grid-row: 1; }
      .cover { display: grid; width: 480px; grid-template-columns: 100px 100px; grid-template-rows: 40px; margin-top: 16px; }
      .cover::before { content: ""; position: sticky; top: 0; z-index: 2; grid-row: 1; grid-column: 2; background: rgba(0, 0, 0, 0.87); }
      .cover p { grid-row: 1; grid-column: 2; }
      .share { column-gap: 50%; }
      .big { zoom: 2; width: 240px; }`,
      `<div class="late"><p ${UNSURE}>First</p><p ${UNSURE}>Second</p><p ${UNSURE}>Third</p></div>
      <div class="cover share"><p ${UNSURE}>Shared</p></div>
      <div class="cover big"><p ${UNSURE}>Zoomed</p></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("text pulled over a flex pseudo-element by its own margin, and a capital that reaches above the lowercase letters, are left to a person", async () => {
    engine = await show(
      `.row { display: flex; column-gap: 20px; width: 400px; }
      .row::before { content: ""; width: 40px; height: 24px; margin-right: -20px; background: rgb(25, 44, 55); }
      .row p { margin-left: -20px; }
      .head { position: relative; isolation: isolate; width: 300px; height: 48px; margin-top: 16px; }
      .head p { font: 500 32px/48px sans-serif; color: rgb(255, 255, 255); }
      .head p::first-letter { text-transform: uppercase; }
      .head i { position: absolute; left: 0; top: 0; z-index: -2; width: 300px; height: 48px; background: rgb(0, 0, 0); }
      .head b { position: absolute; left: 0; top: 10px; z-index: -1; width: 300px; height: 5px; background: rgb(255, 255, 255); }`,
      `<div class="row"><p ${UNSURE}>Contact sales</p></div>
      <div class="head"><p ${UNSURE}>e</p><i></i><b></b></div>`
    );

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("a sprite from another file counts only where its strokes and words can reach the text", async () => {
    document.body.innerHTML = `<style>
      body { margin: 0; background: rgb(255, 255, 255); }
      .plan { position: relative; width: 320px; height: 80px; }
      .plan svg { position: absolute; inset: 0; }
      .plan p { position: absolute; left: 10px; top: 28px; margin: 0; color: rgb(25, 44, 55); font: 500 16px/24px sans-serif; }
      .plan .low { top: 52px; }
      .plan svg:has([href$="#sharp"]) { stroke-miterlimit: 40; }
    </style>
    ${planOf("plan.svg#thin", "<p>Thin</p>")}
    ${planOf("plan.svg#wide", `<p ${UNSURE}>Wide</p>`)}
    ${planOf("plan.svg#scaled", `<p ${UNSURE}>Scaled</p>`)}
    ${planOf("plan.svg#glowing", `<p ${UNSURE}>Glowing</p>`)}
    ${planOf("plan.svg#words", `<p ${UNSURE}>Close</p><p class="low">Far</p>`)}
    ${planOf("plan.svg#marked", `<p ${UNSURE}>Marked</p>`)}
    ${planOf("plan.svg#1-spanned", `<p ${UNSURE}>Spanned</p>`)}
    ${planOf("plan.svg#1-thin", "<p>Numbered</p>")}
    ${planOf("plan.svg#sharp", `<p ${UNSURE}>Sharp</p>`)}
    ${planOf("styled.svg#thin", `<p ${UNSURE}>Styled</p>`)}
    <div class="plan"><svg width="320" height="80"><text x="10" y="8" font-size="4" fill="#fff">A<tspan stroke="#192c37" stroke-width="60">B</tspan></text></svg><p ${UNSURE}>Stroked</p></div>`;

    await vi.waitFor(() => {
      expect(
        [...document.querySelectorAll("use")].filter(
          (use) => use.getBoundingClientRect().width === 0
        )
      ).toStrictEqual([]);
    });

    const instance = createPomitka({ rules: [contrast] });

    await instance.settled();

    const issues = new Map(
      instance.issues().map((issue, at) => [`${at}`, issue])
    );

    instance.destroy();

    expect(mismatches({ issues }, "aa")).toStrictEqual([]);
  });

  it("text that passed stays quiet while a drawing plays over it, and is judged again once the drawing ends", async () => {
    engine = await show(
      ".plan { position: relative; width: 320px; height: 80px; } .plan svg { position: absolute; inset: 0; } .plan p { position: absolute; left: 10px; top: 36px; }",
      '<div class="plan"><p>Count the sale</p></div>'
    );

    const plan = document.querySelector(".plan");
    const states = [tiersOf(engine)];

    plan?.insertAdjacentHTML(
      "beforeend",
      `<svg width="320" height="80"><defs><path id="wire" d="M0 48H320" stroke="#fff" stroke-width="20"/></defs><g><use href="#wire"/></g></svg>`
    );

    const play = plan
      ?.querySelector("svg g")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], 60_000);

    play?.pause();
    engine.rescan();
    await engine.flushNow();
    states.push(tiersOf(engine));

    play?.play();
    engine.rescan();
    await engine.flushNow();
    states.push(tiersOf(engine));

    play?.finish();

    const running = engine;

    await vi.waitFor(
      () => {
        expect(tiersOf(running)).toStrictEqual(["review"]);
      },
      { interval: 50, timeout: 6000 }
    );

    expect(states).toStrictEqual([[], [], []]);
  });

  it("text over a paused drawing is left to a person once the drawing has not played for a while", async () => {
    engine = await show(
      ".plan { position: relative; width: 320px; height: 80px; } .plan svg { position: absolute; inset: 0; } .plan p { position: absolute; left: 10px; top: 36px; }",
      '<div class="plan"><p>Count the sale</p></div>'
    );

    const stage = document.querySelector(".plan");

    stage?.insertAdjacentHTML(
      "beforeend",
      `<svg width="320" height="80"><defs><path id="wire" d="M0 48H320" stroke="#fff" stroke-width="20"/></defs><g><use href="#wire"/></g></svg>`
    );

    stage
      ?.querySelector("svg g")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], 900)
      .pause();

    engine.rescan();
    await engine.flushNow();

    const first = tiersOf(engine);
    const running = engine;

    await vi.waitFor(
      () => {
        expect(tiersOf(running)).toStrictEqual(["review"]);
      },
      { interval: 100, timeout: 10_000 }
    );

    expect(first).toStrictEqual([]);
  });

  it("a drawing that goes away early does not keep the check open", async () => {
    document.body.innerHTML = `<style>body { margin: 0; background: #fff; } .plan { position: relative; width: 320px; height: 80px; } .plan svg { position: absolute; inset: 0; } .plan p { position: absolute; left: 10px; top: 36px; margin: 0; color: rgb(25, 44, 55); font: 500 16px/24px sans-serif; }</style>
      <div class="plan"><p>Count the sale</p></div>`;

    const instance = createPomitka({ rules: [contrast] });

    await instance.settled();

    document
      .querySelector(".plan")
      ?.insertAdjacentHTML(
        "beforeend",
        `<svg width="320" height="80"><defs><path id="wire" d="M0 48H320" stroke="#fff" stroke-width="20"/></defs><g><use href="#wire"/></g></svg>`
      );

    const drawing = document.querySelector(".plan svg");

    drawing
      ?.querySelector("g")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], 7000);

    const during = await instance.settled(1500);

    drawing?.remove();

    const after = await instance.settled(3000);
    const found = instance.issues().length;

    instance.destroy();

    expect({ after, during, found }).toStrictEqual({
      after: true,
      during: false,
      found: 0,
    });
  });

  it("a failure does not outlive the backdrop it was measured on", async () => {
    engine = await show(
      ".plan { position: relative; width: 320px; height: 80px; } .plan svg { position: absolute; inset: 0; } .plan p { position: absolute; left: 10px; top: 36px; color: #fefefe; }",
      '<div class="plan"><p>Count the sale</p></div>'
    );

    const before = tiersOf(engine);

    document
      .querySelector(".plan")
      ?.insertAdjacentHTML(
        "afterbegin",
        `<svg width="320" height="80"><defs><path id="wire" d="M0 40H320" stroke="#000" stroke-width="80"/></defs><g><use href="#wire"/></g></svg>`
      );

    engine.rescan();
    await engine.flushNow();

    expect(before).toStrictEqual(["certain"]);

    await expect
      .poll(() => (engine === undefined ? [] : tiersOf(engine)), {
        interval: 50,
        timeout: 4000,
      })
      .toStrictEqual(["review"]);
  });

  it("text first seen under a short drawing waits for its end, and one under a paused or long drawing is left to a person at once", async () => {
    const css =
      ".plan { position: relative; width: 320px; height: 80px; } .plan svg { position: absolute; inset: 0; } .plan p { position: absolute; left: 10px; top: 36px; }";
    const drawing =
      '<svg width="320" height="80"><g><use href="#wire"/></g></svg>';

    document.body.innerHTML = `<style>body { margin: 0; background: #fff; } ${css} p { margin: 0; color: rgb(25, 44, 55); font: 500 16px/24px sans-serif; }</style>
      <svg width="0" height="0"><defs><path id="wire" d="M0 48H320" stroke="#fff" stroke-width="20"/></defs></svg>
      <div class="plan"><p id="short">Short</p>${drawing}</div>
      <div class="plan"><p id="long">Long</p>${drawing}</div>
      <div class="plan"><p id="paused">Paused</p>${drawing}</div>`;

    const plays = [...document.querySelectorAll(".plan svg g")].map(
      (group, at) =>
        group.animate([{ opacity: 0 }, { opacity: 0 }], at === 1 ? 60_000 : 900)
    );

    plays[2]?.pause();

    const running = createEngine({
      ignore: [],
      isOwn: () => false,
      root: document.body,
      rules: [contrast],
      target: "aa",
    });

    engine = running;
    running.start();
    await running.flushNow();

    const during = namesOf(running);

    await vi.waitFor(
      () => {
        expect(namesOf(running)).toStrictEqual(["long", "paused", "short"]);
      },
      { interval: 50, timeout: 4000 }
    );

    expect(during).toStrictEqual(["long", "paused"]);
  });

  it("waits with a card that came while the page was checked (ffr.fr)", async () => {
    document.body.innerHTML = `
      <main style="font: 16px/24px Arial; color: #111">
        <p>Before the card</p>
        <hr>
        ${"<i>filler </i>".repeat(3000)}
        <div class="slot"></div>
      </main>`;

    const slot = document.querySelector(".slot");
    const brings: Rule = {
      ...contrast,
      check: (el) => {
        if (el.localName === "hr" && slot?.childElementCount === 0) {
          slot.innerHTML = `
            <a style="position: relative; display: block; height: 200px; background: #fff">
              <b style="position: absolute; inset: 0; background: #013974"></b>
              <p style="position: absolute; left: 20px; bottom: 20px; margin: 0; color: #fff">Les plus beaux essais</p>
              <p style="position: absolute; left: 20px; top: 20px; margin: 0; color: #555">Too dark</p>
            </a>`;
        }

        return null;
      },
      meta: { ...contrast.meta, id: "brings" },
    };
    const running = createEngine({
      ignore: [],
      isOwn: () => false,
      root: document.body,
      rules: [brings, contrast],
      target: "aa",
    });
    const seen = new Set<string>();

    engine = running;

    running.subscribe(() => {
      for (const { el, tier } of running.issues.values()) {
        seen.add(`${tier} ${el.textContent}`);
      }
    });

    running.start();

    await vi.waitFor(
      () => {
        expect(slot?.childElementCount).toBe(1);
        expect(running.idle()).toBe(true);
      },
      { interval: 50, timeout: 8000 }
    );

    await replayed(running);

    expect([...seen]).not.toContain("certain Les plus beaux essais");
    expect([...seen]).toContain(`${REPLAYS ? "certain" : "review"} Too dark`);
  });

  it("reads a gradient in the first WebKit syntax (httpstatus.io)", async () => {
    document.body.innerHTML = `
      <section style="padding: 20px; background: rgb(249, 251, 252) -webkit-gradient(linear, left top, left bottom, from(rgba(0, 153, 255, 0.1)), to(rgba(0, 0, 0, 0))); font: 16px/24px Arial">
        <p style="color: #21252e" data-expect="" data-expect-webkit="contrast:review">Essential guide</p>
        <p style="color: #aaa" data-expect="contrast:certain" data-expect-webkit="contrast:review">Essential guide</p>
      </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("takes a word that an icon font draws as one glyph for an icon (spar.co.za)", async () => {
    const face = await new FontFace("shop-icons", `url("${ICON_FONT}")`).load();

    document.fonts.add(face);

    document.body.innerHTML = `
      <main style="background: #fff; padding: 20px; color: #999; font: 16px/24px 'shop-icons', Arial">
        <span data-expect="">cancel</span>
        <span style="text-transform: lowercase" data-expect="">cancel</span>
        <span style="letter-spacing: 1px; font-variant-ligatures: none; font-feature-settings: 'liga'" data-expect="">cancel</span>
        <p data-expect="contrast:certain">All</p>
        <p style="text-transform: capitalize" data-expect="contrast:certain">cancel</p>
        <p style="text-transform: uppercase" data-expect="contrast:certain">cancel</p>
        <p style="letter-spacing: 1px" data-expect="contrast:certain">cancel</p>
        <p style="font-variant-ligatures: none" data-expect="contrast:certain">cancel</p>
        <p style="font-feature-settings: 'liga' 0" data-expect="contrast:certain">cancel</p>
        <p style="writing-mode: vertical-rl" data-expect="contrast:certain">Feedback</p>
        <p data-expect="contrast:certain">cancel<br>products on sale</p>
        <button aria-label="Close" style="color: #999; font: inherit; border: 0; background: #fff" data-expect="non-text-contrast:certain">cancel</button>
        <button style="color: #eee; font: 0/0 'shop-icons'; border: 0; width: 40px; height: 40px; background: #fff url(&quot;${DOT}&quot;) center no-repeat" data-expect="">Close</button>
        <button style="color: #eee; font: 0/0 'Material Icons'; border: 0; width: 40px; height: 40px; background: #fff url(&quot;${DOT}&quot;) center no-repeat" data-expect="">Close</button>
      </main>`;

    try {
      engine = await audit("aa", [contrast, nonTextContrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      document.fonts.delete(face);
    }
  });

  it("checks words on a page that lists an icon font as a fallback", async () => {
    document.body.innerHTML = `
      <main style="background: #fff; padding: 20px; font: 16px/24px Arial, 'Material Symbols Rounded', 'Material Icons', sans-serif">
        <p style="color: #999" data-expect="contrast:certain">Opening hours</p>
        <p style="color: #111" data-expect="">Opening hours</p>
        <span style="color: #999; font-family: 'Material Icons', sans-serif" data-expect="">close</span>
      </main>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges solid text whose clipped background is empty (thestorygraph.com)", async () => {
    document.body.innerHTML = `
      <main style="background: rgb(20, 145, 155); padding: 20px">
        <h1 style="margin: 0; font: 700 60px Arial"><span style="display: block; -webkit-background-clip: text; background-clip: text; color: #fff" data-expect="">StoryGraph</span></h1>
        <p style="font: 16px/24px Arial"><span style="-webkit-background-clip: text; background-clip: text; color: #fff" data-expect="contrast:certain">Track your reading</span></p>
        <h2 style="font: 700 32px Arial; background-image: var(--brand); -webkit-background-clip: text; background-clip: text; color: transparent" data-expect="contrast:review">Invisible title</h2>
        <h2 style="font: 700 32px Arial; -webkit-background-clip: text; background-clip: text; color: #fff; -webkit-text-fill-color: transparent" data-expect="contrast:review">Invisible fill</h2>
      </main>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("copies an overlay whose content is a single space (kauz.ai)", async () => {
    const canvas = document.createElement("canvas");
    const pen = canvas.getContext("2d");

    canvas.width = 200;
    canvas.height = 40;

    if (pen !== null) {
      pen.fillStyle = "#fff";
      pen.fillRect(0, 34, 200, 6);
    }

    document.body.innerHTML = `
      <style>
        .night { position: relative; z-index: 5; width: 400px; height: 120px; background: rgb(4, 0, 52); }
        .night::before { content: " "; position: absolute; inset: 0; z-index: 1; background: linear-gradient(0deg, transparent, rgb(4, 0, 52)); }
      </style>
      <section class="night">
        <div style="position: absolute; z-index: 2; left: 0; right: 0; bottom: 0; height: 80px"><img src="${canvas.toDataURL()}" alt="" style="display: block; width: 400px; height: 80px"></div>
        <div style="position: relative; z-index: 3; padding: 50px 20px 0; font: 16px/20px Arial"><span style="color: #fff" ${STYLED}>Book a free call</span></div>
      </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("does not weigh a button that a wrapped link flows around (ledman.tech)", async () => {
    document.body.innerHTML = `
      <div style="width: 260px; padding: 10px; background: #eee; font: 14px/20px Arial; color: #333">This site uses cookies
        <button style="border: 1px solid #ccc; background: linear-gradient(#fff, #f4f4f4 30%, #eee 99%, #ccc 99%)">OK</button>
        <a href="#terms" style="color: rgb(43, 115, 183)" ${FAILS}>More information about cookies</a>
        <span><button style="border: 0; background: #fff">No</button></span>
        <a href="#terms"><i style="color: rgb(43, 115, 183)" ${FAILS}>Read the whole policy here</i></a>
      </div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("does not count a transparent outline as paint (gdevelop.io)", async () => {
    const canvas = document.createElement("canvas");
    const pen = canvas.getContext("2d");

    canvas.width = 40;
    canvas.height = 40;

    pen?.fillRect(0, 0, 40, 40);

    document.body.innerHTML = `
      <style>
        .watch { position: relative; margin: 0; padding: 0; border: 0; background: none; outline: 2px solid transparent; outline-offset: 2px; font: 16px/20px Arial; }
        .bar::after { content: ""; position: absolute; left: 0; right: 0; bottom: -2px; height: 2px; background: #fff; }
      </style>
      <section style="position: relative; padding: 20px; background: #fff">
        <img alt="" src="${canvas.toDataURL()}" style="position: absolute; left: 0; top: 0; width: 100%; height: 100%">
        <button class="watch bar" style="color: #fff" ${STYLED}>See how it works</button>
        <button class="watch" style="color: #555" ${FAILS} ${STYLED}>See the price</button>
      </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a form control in a running line while it is on the page", async () => {
    document.body.innerHTML = `${RUNNING}<section style="background: linear-gradient(90deg, #888, #fff)"><ul><li><input type="button" value="Go now" ${FAILS} style="border: 0; color: #fff; background: #eee"></li></ul></section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports running items past the edge of the page only when nothing else can lie under them", async () => {
    document.body.innerHTML =
      RUNNING +
      ROWS.map(
        ({ chip = "none", id, row }) =>
          `${row}<ul id="${id}">${`<li><b style="padding: 8px 48px; background: ${chip}">Free shipping</b></li>`.repeat(24)}</ul></section>`
      ).join("");

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const tierOf = (item: Element): string =>
      [...(engine?.issues.values() ?? [])].find(({ el }) => el === item)
        ?.tier ?? "";

    const seen = ROWS.map(({ id }) => {
      const tiers = [...document.querySelectorAll(`#${id} b`)]
        .filter((item) => item.getBoundingClientRect().left > innerWidth)
        .map(tierOf);

      return { id, off: [...new Set(tiers)].join(" ") };
    });

    expect(seen).toStrictEqual(ROWS.map(({ id, off }) => ({ id, off })));
  });

  it("judges a running line that waits past the edge of the page on its own bar (haarspullen.nl)", async () => {
    document.body.innerHTML = `
      <style>
        html { overflow-x: hidden; }
        body { margin: 0; background: #fff; }
        ul { display: flex; width: max-content; margin: 0; padding: 0; list-style: none; animation: run 40s linear infinite; }
        li { flex: none; width: 300px; padding: 10px 0; font: 16px/20px Arial; color: #fff; }
        @keyframes run { to { transform: translateX(-50%); } }
      </style>
      ${runningLine("rgb(86, 0, 77)")}
      ${runningLine("rgb(240, 170, 170)", FAILS)}
      <div style="margin-top: 10px; background: rgb(86, 0, 77)"><p style="width: max-content; margin: 0; font: 16px/20px Arial; color: #fff">${"Cut by the edge of the page. ".repeat(20)}</p></div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
