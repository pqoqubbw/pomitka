import { afterEach, describe, expect, it } from "vitest";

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
});
