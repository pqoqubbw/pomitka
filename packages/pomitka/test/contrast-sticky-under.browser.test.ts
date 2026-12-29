import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const REVIEW = 'data-expect="contrast:review"';

const scene = (
  layer: string,
  expects: string,
  { color = "#f8fafc", floor = "" } = {}
): string => `
  <section style="position: relative; height: 2000px; background: #1f2c42">
    <div style="position: sticky; top: 0; height: 500px; background: #1f2c42">${layer}</div>
    <div style="position: absolute; left: 0; right: 0; top: 0; height: 300px; ${floor}">
      <p style="margin: 200px 80px 0; font: 14px Arial; color: ${color}" ${expects}>Some words here</p>
    </div>
  </section>`;

const GRAY = '<div style="height: 100%; background: #999"></div>';

const DRAWN =
  '<svg viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice" style="display: block; width: 100%; height: 100%"><rect width="64" height="64" fill="#999"/></svg>';

const stage = (box: string): string =>
  `<div style="position: relative; height: 1600px; margin-top: -60px">
    <div style="position: sticky; top: 0; height: 500px; background: #fff">
      <div style="position: absolute; left: 0; right: 0; ${box}; background: #777"></div>
    </div>
  </div>
  <div style="height: 1500px"></div>`;

const bar = (style: string, expects: string): string =>
  `<header style="${style}; z-index: 5; height: 60px"><p style="margin: 0; padding: 20px; font: 14px/20px Arial; color: #333" ${expects}>Pricing</p></header>`;

describe("text over a sticky layer of its own section", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    ["asks about a layer with a lighter box", scene(GRAY, REVIEW)],
    ["asks about a layer with a drawing", scene(DRAWN, REVIEW)],
    [
      "asks when a fade starts over the layer",
      scene(GRAY, REVIEW, {
        floor:
          "background-image: linear-gradient(rgb(31, 44, 66), rgba(255, 255, 255, 0))",
      }),
    ],
    [
      "passes over a layer with the color of the section",
      scene("", 'data-expect=""'),
    ],
    [
      "passes on an opaque panel over the layer",
      scene(GRAY, 'data-expect=""', { floor: "background: #1f2c42" }),
    ],
    [
      "asks about a layer with a negative z-index inside an isolated section",
      `<section style="position: relative; z-index: 0; height: 1600px; background: #1f2c42">
        <div style="position: sticky; top: 0; z-index: -1; height: 400px">${GRAY}</div>
        <div style="margin-top: -300px; padding: 0 80px"><p style="font: 14px Arial; color: #f8fafc" ${REVIEW}>Some words here</p></div>
      </section>`,
    ],
    ...["position: sticky; z-index: -1", "position: sticky"].map(
      (pin): [string, string] => [
        `asks about text over a scroller inside a layer with ${pin}`,
        `<section style="position: relative; isolation: isolate; height: 1600px; background: #fff">
          <div style="${pin}; top: 0; height: 400px"><div style="display: flex; overflow-x: auto; width: 400px; height: 100%"><div style="flex: 0 0 100%; background: #222"></div><div style="flex: 0 0 100%; background: #222"></div></div></div>
          <div style="position: relative; margin-top: -380px; padding-top: 20px; font: 16px Arial">
            <p style="color: #333" ${REVIEW}>Some words here</p>
            <p style="color: #bbb" ${REVIEW}>Some words here</p>
          </div>
        </section>`,
      ]
    ),
    [
      "decides text beside the boxes of a layer with a negative z-index",
      `<section style="position: relative; isolation: isolate; height: 1600px; background: #fff">
        <div style="position: sticky; top: 0; z-index: -1; height: 400px"><div style="margin-left: 300px; width: 90px; height: 100%; background: #222"></div></div>
        <div style="position: relative; margin-top: -380px; width: 280px; font: 16px Arial">
          <p style="color: #333" data-expect="">Some words here</p>
          <p style="color: #bbb" data-expect="contrast:certain">Some words here</p>
        </div>
      </section>`,
    ],
    [
      "asks about text that runs past its own floor over a sticky layer",
      `<section style="position: relative; isolation: isolate; height: 1600px; background: #fff">
        <div style="position: sticky; top: 0; z-index: -1; height: 400px; background: #222"></div>
        <div style="position: relative; margin-top: -380px; width: 80px; background: #fff; font: 16px Arial; white-space: nowrap">
          <p style="color: #333" ${REVIEW}>Some words that run past the box</p>
        </div>
      </section>`,
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(["auto", "hidden"])(
    "keeps one answer for a long line while its overflow-x: %s box scrolls",
    async (overflow) => {
      document.body.innerHTML = `
        <div id="row" style="position: relative; overflow-x: ${overflow}; width: 200px; height: 60px; background: #fff">
          <div style="position: absolute; left: 300px; top: 0; width: 200px; height: 40px; background: #222"></div>
          <p style="position: relative; margin: 0; font: 16px Arial; white-space: nowrap; color: #333">Some words here that run far beyond the box of this one</p>
        </div>`;

      const row = document.querySelector("#row");
      const answers = [];

      for (const left of [0, 100, 250]) {
        row?.scrollTo(left, 0);
        engine = await audit("aa", [contrast]);
        answers.push([...engine.issues.values()].map(({ tier }) => tier));
        engine.stop();
      }

      expect(answers).toStrictEqual(
        answers.map(() => (overflow === "auto" ? ["review"] : []))
      );
    }
  );

  it("keeps one answer for a line longer than a box of a fractional width that a script scrolls", async () => {
    document.body.innerHTML = `
      <div id="row" style="position: relative; overflow-x: hidden; width: 333.67px; height: 60px; background: #fff">
        <div style="position: absolute; left: 333.67px; top: 0; width: 334px; height: 40px; background: #222"></div>
        <p style="position: relative; margin: 0; font: 16px Arial; white-space: nowrap; color: #333">${"Some words here that run far beyond the box. ".repeat(20)}</p>
      </div>`;

    const row = document.querySelector("#row");
    const answers = [];

    for (const left of [0, 1001, 2002]) {
      row?.scrollTo(left, 0);
      engine = await audit("aa", [contrast]);
      answers.push(engine.issues.size);
      engine.stop();
    }

    expect(answers).toStrictEqual([0, 0, 0]);
  });

  it("ignores the sticky strip a section starts with once the text sits below it (palette.dev)", async () => {
    document.body.innerHTML = `
      <style>
        .strip { padding: 40px 24px; background: #000; font: 16px/24px Arial }
        .strip::before { content: ""; display: block; position: sticky; top: 0; z-index: 45; width: 100vw; height: 80px; margin-left: -24px; background: #000 }
        .strip p { margin: 0 }
      </style>
      <div style="height: 80px"></div>
      <section class="strip">
        <div style="position: relative; height: 1200px">
          <div style="position: absolute; top: 40px"><p style="color: #fafafa" data-expect="">Lifted out of the flow</p><p style="color: #555" data-expect="contrast:certain">Too dark</p></div>
          <div style="position: absolute; top: -60px"><p style="color: #fafafa" ${REVIEW}>Under the strip</p></div>
        </div>
      </section>
      <div style="height: 1500px"></div>`;

    for (const top of [0, 240.5, 0]) {
      scrollTo(0, top);
      engine?.stop();
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa"), `scroll ${top}`).toStrictEqual([]);
    }

    scrollTo(0, 0);
  });

  it.each([
    [
      "asks about a header that scrolls away over a box",
      `${bar("position: relative", REVIEW)}${stage("top: 0; height: 50px")}`,
    ],
    [
      "asks about a sticky header over a box",
      `${bar("position: sticky; top: 0", REVIEW)}${stage("top: 0; height: 50px")}`,
    ],
    [
      "asks about a fixed label that a box in a padded section reaches",
      `${bar("position: fixed; top: 250px; left: 40px", REVIEW)}<section style="padding: 96px 0; height: 1800px; background: #fff"><div style="position: sticky; top: 0; height: 500px; background: #fff"><div style="position: absolute; top: 24px; left: 24px; width: 320px; height: 200px; background: #777"></div></div></section><div style="height: 2500px"></div>`,
    ],
    [
      "asks about text that scrolls up over a sticky strip drawn below it",
      `<style>.under::before { content: ""; display: block; position: sticky; top: 0; height: 80px; background: #777 }</style>
      <section class="under" style="height: 2000px; background: #fff"><div style="position: relative; height: 1000px"><p style="position: absolute; top: 200px; margin: 0; font: 16px/24px Arial; color: #333" ${REVIEW}>Pricing</p></div></section>
      <div style="height: 1500px"></div>`,
    ],
    [
      "asks about text raised above a sticky strip with a z-index",
      `<style>.raised::before { content: ""; display: block; position: sticky; top: 0; z-index: 2; height: 80px; background: #777 }</style>
      <section class="raised" style="height: 2000px; background: #fff"><div style="position: relative; z-index: 3; height: 1000px"><p style="position: absolute; top: 200px; margin: 0; font: 16px/24px Arial; color: #333" ${REVIEW}>Pricing</p></div></section>
      <div style="height: 1500px"></div>`,
    ],
  ])("%s at every scroll position", async (_, html) => {
    document.body.innerHTML = html;

    for (const top of [0, 220.5, 900, 0]) {
      scrollTo(0, top);
      engine?.stop();
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa"), `scroll ${top}`).toStrictEqual([]);
    }

    scrollTo(0, 0);
  });
});

const SIDE =
  "position: sticky; top: 0; height: 300px; width: 300px; overflow-y: auto; background: #fff; font: 14px/24px Arial; color: #666";

const HEAD =
  "position: sticky; top: 0; z-index: 1; height: 40px; background: #fff";

const LINKS = Array.from(
  { length: 30 },
  (_, at) => `<a style="display: block">Page ${at}</a>`
).join("");

const FADE =
  '.h::after { content: ""; position: absolute; left: 0; right: 0; top: 100%; height: 32px; background: linear-gradient(#fff, rgba(255, 255, 255, 0)) }';

const MENU =
  '<div style="position: absolute; top: 100%; left: 0; width: 200px; height: 60px; background: rgba(24, 24, 27, 0.6)"></div>';

const TALL =
  '<div style="height: 80px; background: rgba(24, 24, 27, 0.6)"></div>';

const GLASS = "background: rgba(24, 24, 27, 0.6)";

const asksFirst = async (html: string): Promise<string | undefined> => {
  document.body.innerHTML = `<main style="height: 2000px">${html}</main>`;

  const engine = await audit("aa", [contrast]);

  await engine.flushNow();

  const first = [...engine.issues.values()].find(({ el }) =>
    (el.textContent ?? "").startsWith("Page 0")
  );

  engine.stop();
  document.body.innerHTML = "";

  return first?.tier;
};

describe("the first row under a sticky bar of its list", () => {
  it.each([
    ["a fade hangs from the bar", `<style>${FADE}</style>`, "", "", ""],
    ["a menu opens below the bar", "", MENU, "", ""],
    ["the bar holds a taller block", "", TALL, "", ""],
    ["the bar is blurred", "", "", "", "background: #111; filter: blur(4px)"],
    [
      "an offset lifts the rows",
      "",
      "",
      "position: relative; top: -10px",
      GLASS,
    ],
    [
      "a transform lifts the rows",
      "",
      "",
      "transform: translateY(-10px)",
      GLASS,
    ],
  ])("asks when %s", async (_name, style, inner, lift, fill) => {
    await expect(
      asksFirst(
        `${style}<aside style="${SIDE}"><div class="h" style="${HEAD}; ${fill}">${inner}</div><div style="${lift}">${LINKS}</div></aside>`
      )
    ).resolves.toBe("review");
  });

  it("passes when the bar only paints in its own box", async () => {
    await expect(
      asksFirst(
        `<aside style="${SIDE}"><div style="${HEAD}">Docs</div><div>${LINKS}</div></aside>`
      )
    ).resolves.toBeUndefined();
  });
});
