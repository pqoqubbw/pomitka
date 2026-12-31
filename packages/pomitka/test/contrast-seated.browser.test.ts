import { afterEach, describe, expect, it } from "vitest";

import { COVERED_REASON, MEDIA_REASON } from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { replayed } from "./replayed";
import { settle } from "./settle";

const PHOTO = ((): string => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 40;
  canvas.height = 40;

  if (pen !== null) {
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, 20, 40);
    pen.fillStyle = "#000";
    pen.fillRect(20, 0, 20, 40);
  }

  return `url(${canvas.toDataURL()})`;
})();

const MOVING =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7";

const engines: Engine[] = [];

const verdicts = async (
  css: string,
  html: string
): Promise<Record<string, string>> => {
  document.body.innerHTML = `<style>main { position: relative; background: #fff; color: #333; font: 16px/24px Arial; } main p { margin: 0; } ${css}</style><main>${html}</main>`;

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);
  await replayed(engine);

  const issues = [...engine.issues.values()];

  return Object.fromEntries(
    [...document.body.querySelectorAll("[id]")].map((el) => [
      el.id,
      issues.find((issue) => issue.el === el)?.tier ?? "pass",
    ])
  );
};

const trailingFade = (name: string, more: string): string =>
  `.${name} { position: relative; width: 300px; } .${name}::after { content: ""; position: relative; float: left; width: 100%; height: 60px; margin-top: -60px; background: linear-gradient(rgba(255, 255, 255, 0), #fff); z-index: 1; ${more} }`;

const courses = (name: string, kids = ""): string =>
  `<div class="${name}"><div style="padding-bottom: 20px"><p id="${name}-top" style="margin: 0 0 80px">Course one</p><p id="${name}-low" style="margin: 0">Course nine</p></div>${kids}</div>`;

describe("contrast near a pseudo-element placed in the flow of its host", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.removeAttribute("style");
    document.body.innerHTML = "";
  });

  it("a banner shifted off the top of its block touches only the lines under it", async () => {
    await expect(
      verdicts(
        `section { padding: 30px 0; }
        .block { width: 400px; }
        .block::before { content: ""; position: relative; display: block; top: 13px; left: -5px; width: 400px; height: 30px; margin-top: -20px; background: ${PHOTO}; }
        .late::before { top: 60px; }
        .padded { padding-top: 40px; }
        .padded::before { margin-top: 0; }`,
        `<section><div class="block"><p id="near">Right under the banner</p><p style="height: 60px"></p><p id="far">Far below the banner</p><p id="faint" style="color: #ccc">Far below the banner</p></div></section>
        <section><div class="block late"><p style="height: 24px"></p><p id="reached">Under the shifted banner</p><p style="height: 72px"></p><p id="past">Past the shifted banner</p></div></section>
        <div class="block padded"><p style="height: 30px"></p><p id="below">Below the banner in a padded block</p></div>`
      )
    ).resolves.toStrictEqual({
      below: "pass",
      faint: "certain",
      far: "pass",
      near: "review",
      past: "pass",
      reached: "review",
    });
  });

  it("a rounded cap pulled up into its box by a negative margin touches only the last line", async () => {
    await expect(
      verdicts(
        `.box { width: 300px; padding: 15px; }
        .box::before, .box::after { content: ""; display: block; height: 15px; margin: -15px -15px 0; background: ${PHOTO}; }
        .box::after { margin: -12px -15px -15px; }`,
        `<div class="box"><p id="first">The first line of the box</p><p id="faint" style="color: #ccc">A line in the middle</p><p id="last">The last line of the box</p></div>`
      )
    ).resolves.toStrictEqual({
      faint: "certain",
      first: "pass",
      last: "review",
    });
  });

  it("a marker floated at the start of a list item leaves its lines alone unless something moves them", async () => {
    await expect(
      verdicts(
        `ul { margin: 0; padding: 0; list-style: none; width: 220px; }
        li::before { content: ""; float: left; width: 12px; height: 12px; margin: 3px 10px 0 0; border: 1px solid #333; background: #000; }
        .pulled { text-indent: -20px; }`,
        `<ul>
          <li id="item">We move the whole site for you and check every page after</li>
          <li id="faint" style="color: #ccc">We move the whole site</li>
          <li class="pulled" id="pulled">We move the whole site</li>
        </ul>`
      )
    ).resolves.toStrictEqual({
      faint: "certain",
      item: REPLAYS ? "pass" : "review",
      pulled: "review",
    });
  });

  it("a dotted leader between reordered flex items stays in its own column", async () => {
    await expect(
      verdicts(
        `.leader { display: flex; gap: 12px; align-items: baseline; width: 300px; }
        .leader::after { content: ""; order: 2; flex: 1; min-width: 16px; height: 1px; border-bottom: 1px dotted #000; transform: translateY(-4.8px); }
        .leader > :first-child { order: 1; }
        .leader > :last-child { order: 3; }
        .wide::after { transform: translate(-30px, -4.8px); }`,
        `<div class="leader"><span id="label">Looks at</span><b id="value">Your accounts</b></div>
        <div class="leader"><span id="faint" style="color: #ccc">Looks at</span><b>Your accounts</b></div>
        <div class="leader wide"><span id="struck">Looks at</span><b>Your accounts</b></div>`
      )
    ).resolves.toStrictEqual({
      faint: "certain",
      label: "pass",
      struck: "review",
      value: "pass",
    });
  });

  it("a block pseudo-element moved by legacy centering, a column break or a float beside it is not taken for its usual place", async () => {
    const strip =
      "content: ''; display: block; width: 160px; height: 24px; background: linear-gradient(90deg, #000 50%, #222 50%);";

    await expect(
      verdicts(
        `.after::after { ${strip} margin-top: -24px; }
        .before::before { ${strip} margin-bottom: -24px; }
        .clipped::before { width: 100px; overflow: hidden; }
        .columns { columns: 2; width: 600px; column-gap: 20px; column-fill: auto; height: 168px; }
        .float { float: left; width: 100px; height: 90px; }`,
        `<div class="after" style="width: 400px" align="center"><p id="centered">Hello there</p></div>
        <table width="400"><tr><td align="center"><div class="after"><p id="cell">Hello there</p></div></td></tr></table>
        <div class="columns"><p style="height: 72px">x</p><div class="before"><p id="split">Hello there</p><p style="height: 140px">rest</p></div></div>
        <div style="width: 400px"><div class="float"></div><div class="before clipped"><p id="floated">Hello there</p></div></div>`
      )
    ).resolves.toStrictEqual({
      cell: "review",
      centered: "review",
      floated: "review",
      split: "review",
    });
  });

  it("text that can move inside the host, or a pseudo-element that is animated, is never cleared by where they stand now", async () => {
    const strip =
      "content: ''; display: block; position: relative; height: 24px; margin-bottom: -24px; background: linear-gradient(90deg, #000 50%, #222 50%);";

    await expect(
      verdicts(
        `.host { width: 300px; }
        .host::before { ${strip} top: 60px; width: 200px; }
        .inner { height: 120px; overflow: auto; }
        .stuck { position: sticky; top: 0; }
        .carried { animation: carry 30s linear infinite alternate; }
        .slider { width: 500px; }
        .slider::before { ${strip} width: 60px; animation: slide 30s linear infinite alternate; }
        @keyframes carry { to { transform: translateY(60px); } }
        @keyframes slide { from { left: 0; } to { left: 200px; } }`,
        `<div class="host"><div class="inner"><p style="height: 100px"></p><p id="scrolled">Hello there</p><p style="height: 400px"></p></div></div>
        <div class="host"><p id="stuck" class="stuck">Hello there</p><p style="height: 300px"></p></div>
        <div class="host"><p id="carried" class="carried">Hello there</p><p style="height: 100px"></p></div>
        <div class="host"><p id="still">Hello there</p><p style="height: 100px"></p></div>
        <div class="slider"><p style="padding-left: 200px"><span id="passed">Hello there</span></p></div>`
      )
    ).resolves.toStrictEqual({
      carried: "review",
      passed: "review",
      scrolled: "review",
      still: "pass",
      stuck: "review",
    });
  });

  it("an inline-block pseudo-element with words of its own hangs from their baseline, not from its bottom edge", async () => {
    await expect(
      verdicts(
        `div { width: 400px; }
        .words::before, .low::before { content: "x"; display: inline-block; position: relative; top: 10px; width: 80px; height: 40px; font-size: 10px; line-height: 10px; background: linear-gradient(90deg, #000 50%, #222 50%); }
        .low::before { content: ""; top: 8px; height: 24px; vertical-align: -80%; }`,
        `<div class="words">Hello<br><span id="under">there and here again</span></div>
        <div class="low">Hello<br><span id="lowered">there and here again</span></div>`
      )
    ).resolves.toStrictEqual({ lowered: "review", under: "review" });
  });

  it("a property that moves the pseudo-element in a way the checker does not work out leaves the text to a person", async () => {
    const strip =
      "content: ''; width: 80px; height: 24px; background: linear-gradient(90deg, #000 50%, #111 50%);";
    const above = `${strip} display: block; margin-bottom: -24px;`;
    const line = `${strip} display: inline-block; vertical-align: -6px; position: relative;`;

    await expect(
      verdicts(
        `span { color: #fff; }
        .spaced { width: 500px; }
        .spaced::after { ${line} left: -180px; }
        .spaced span { margin-right: 100px; }
        .low { width: 400px; }
        .low::after { ${line} left: -90px; width: 60px; height: 12px; vertical-align: baseline; }
        .low i { vertical-align: -14px; }
        .items { width: 300px; justify-items: center; text-align: center; }
        .items::before { ${above} }
        .zoomed::before { ${above} width: 160px; zoom: 2; }
        .side { float: left; width: 180px; height: 60px; }
        .beside::before { ${above} width: 160px; align-content: center; }
        .wrapped { width: 200px; height: 24px; }
        .wrapped::after { ${line} top: -24px; width: 20px; height: 20px; margin-right: 100px; }
        .floating { width: 300px; }
        .floating::before { ${above} float: right; zoom: 2; }`,
        `<div class="spaced"><span id="spaced">Hi there</span></div>
        <div class="low"><span id="low">Some words</span><i>2</i></div>
        <div class="items"><span id="items">there and</span></div>
        <div class="zoomed"><br><span id="zoomed">there and here again</span></div>
        <div><div class="side"></div><div class="beside"><span id="beside">there and here again</span></div></div>
        <div class="wrapped" style="clear: both"><span id="wrapped" style="color: #333">there and here</span></div>
        <div class="floating"><span id="floating" style="color: #333">there and here again</span></div>`
      )
    ).resolves.toStrictEqual({
      beside: "review",
      floating: "review",
      items: "review",
      low: "review",
      spaced: "review",
      wrapped: "review",
      zoomed: "review",
    });
  });

  it("judges the text a trailing fade cannot reach, and asks about the text under it (grancursosonline.com.br)", async () => {
    const more = '<div style="position: relative; top: -10px">More</div>';

    await expect(
      verdicts(
        `${trailingFade("moved", "")} ${trailingFade("pulled", "")} ${trailingFade("lifted", "top: -100px")} ${trailingFade("nested", "")}`,
        `${courses("moved", more)}${courses("pulled", `<div style="margin-bottom: -100px">${more}</div>`)}${courses("lifted", more)}${courses("nested", `<div>${more}<div style="margin-bottom: -100px">Less</div></div>`)}`
      )
    ).resolves.toMatchObject({
      "lifted-top": "review",
      "moved-low": "review",
      "moved-top": "pass",
      "nested-top": "review",
      "pulled-top": "review",
    });
  });

  it("a fixed gradient behind an isolated page is judged over the band the text can cross", async () => {
    const css = `body { position: relative; isolation: isolate; overflow-x: clip; }
      main { background: none; height: 1600px; }
      body::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; background: radial-gradient(circle at 20% 0, #fffaf5, transparent 40%), radial-gradient(circle at 90% 10%, #eef, transparent 30%); }
      html { background: #ded0c3; }`;
    const page =
      '<p style="height: 300px"></p><p id="ink">Fast and stable</p><p id="mid" style="color: #777">Fast and stable</p>';

    await expect(verdicts(css, page)).resolves.toStrictEqual({
      ink: REPLAYS ? "pass" : "review",
      mid: "review",
    });
  });

  it("a painted sign floated to the end of a row stays beside a short label, also when it is raised (dt.gob.cl)", async () => {
    await expect(
      verdicts(
        `.rows { display: table; width: 300px; }
        .rows a { display: block; padding: 10px 15px; background: #f2f2f2; color: #475156; font: 20px/22px Arial; }
        .rows a::before { content: "+"; float: right; width: 26px; height: 32px; margin-top: -7px; background: #333; color: #fff; }
        .rows .pulled::before { margin-left: -120px; }`,
        `<div class="rows">
          <h3><a href="#one">Arica</a></h3>
          <h3><a href="#two" id="label">Atacama</a></h3>
          <h3><a href="#three" id="faint" style="color: #bbb">Atacama</a></h3>
          <h3><a href="#four" id="long">Atacama and all the other regions of the country</a></h3>
          <h3><a href="#five" id="pulled" class="pulled">Atacama and the other regions</a></h3>
        </div>`
      )
    ).resolves.toStrictEqual({
      faint: REPLAYS ? "certain" : "review",
      label: REPLAYS ? "pass" : "review",
      long: REPLAYS ? "pass" : "review",
      pulled: "review",
    });
  });

  it("float does nothing to a pseudo-element that is a flex or grid item (dna.fr)", async () => {
    await expect(
      verdicts(
        `.row { display: flex; width: 600px; }
        .grid { display: grid; grid-template-columns: 180px 1fr; width: 600px; }
        .block { width: 600px; }
        .logo::before { content: ""; float: left; width: 180px; height: 100px; background: ${PHOTO}; }
        .block::before { margin-right: -180px; }
        .pulled::before { margin-right: -120px; }`,
        `<div class="row logo"><p id="row">Sport</p></div>
        <div class="row logo"><p id="faint" style="color: #ccc">Sport</p></div>
        <div class="grid logo"><p id="grid">Sport</p></div>
        <div class="row logo pulled"><p id="pulled">Sport</p></div>
        <div class="block logo"><p id="block">Sport</p></div>`
      )
    ).resolves.toStrictEqual({
      block: "review",
      faint: "certain",
      grid: "pass",
      pulled: "review",
      row: "pass",
    });
  });

  it("a pseudo-element that outgrows its grid track or is pulled back over the text asks", async () => {
    await expect(
      verdicts(
        `.logo { width: 400px; }
        .icon { width: 400px; }
        .icon::before { content: ""; width: 24px; height: 32px; background: ${PHOTO}; }
        .nudged::before { margin-top: -2px; margin-left: -4px; }
        .logo::before { content: ""; width: 180px; height: 60px; background: ${PHOTO}; }
        .grid { display: grid; }
        .back { display: flex; }`,
        `<div class="grid logo" style="grid-template-columns: 100px 1fr"><p id="column">Some news from town</p></div>
        <div class="grid logo" style="grid-template-columns: 120px 1fr; column-gap: 20px"><p id="gap">Some news from town</p></div>
        <div class="grid logo" style="grid-template-columns: 170px 1fr; column-gap: 20px"><p id="fits">Some news from town</p></div>
        <div class="grid logo" style="grid-template-rows: 20px auto"><p id="row">Some news from town</p></div>
        <style>.right::before { margin-left: -120px; } .up::before { margin-top: -20px; }</style>
        <div class="back logo right" style="flex-direction: row-reverse"><p id="right">Some news from town</p></div>
        <div class="back logo up" style="flex-direction: column-reverse"><p id="up">Some news from town</p></div>
        <div style="display: flex; flex-direction: column-reverse"><div class="logo up" style="display: contents"><p id="nested">Some news from town</p></div></div>
        <div class="grid icon" style="grid-template: 20px auto / 24px 1fr"><p id="beside">Some news</p><p style="grid-column: 2" id="under">Some news</p></div>
        <div class="back icon nudged" style="flex-direction: row-reverse; gap: 8px"><p id="nudged">Some news from town</p></div>
        <div class="back icon nudged" style="flex-direction: column-reverse; gap: 8px"><p id="lifted">Some news from town</p></div>`
      )
    ).resolves.toStrictEqual({
      beside: "pass",
      column: "review",
      fits: "pass",
      gap: "review",
      lifted: "pass",
      nested: "review",
      nudged: "pass",
      right: "review",
      row: "review",
      under: "pass",
      up: "review",
    });
  });

  it("a title over a photo that hides a placeholder logo says that it sits over an image (dna.fr)", async () => {
    document.body.innerHTML = `<style>
      article { position: relative; z-index: 0; width: 300px; height: 200px; background: linear-gradient(0deg, rgba(0, 0, 0, 0.6), transparent); }
      figure { position: absolute; inset: 0; z-index: -1; margin: 0; background: rgba(0, 0, 0, 0.04) ${PHOTO} no-repeat center / 60% auto; }
      img { display: block; width: 300px; height: 150px; }
      h3 { position: absolute; left: 16px; margin: 0; font: 16px/20px Arial; color: #fff; }
      </style><article><figure><img alt="" src="${MOVING}"></figure><h3 style="top: 40px">Local news</h3></article>
      <article><figure><img alt="" src="${MOVING}"></figure><h3 style="top: 140px">Local news</h3></article>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);
    await replayed(engine);

    expect(
      [...engine.issues.values()].map((issue) => issue.reason)
    ).toStrictEqual([MEDIA_REASON, COVERED_REASON]);
  });
});
