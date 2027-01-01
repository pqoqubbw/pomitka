import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { settle } from "./settle";

const GLOW =
  "radial-gradient(62% 55% at 4% 104%, rgb(146 188 98 / 28%), transparent 62%), radial-gradient(50% 46% at 98% 10%, rgb(237 189 69 / 24%), transparent 66%), radial-gradient(66% 44% at 50% -8%, rgb(142 191 215 / 16%), transparent 60%), radial-gradient(54% 50% at 88% 96%, rgb(109 176 143 / 16%), transparent 64%), linear-gradient(168deg, rgb(247 237 215), rgb(240 225 196) 55%, rgb(236 220 185))";

const SHADE =
  "linear-gradient(90deg, #000 40%, transparent 55%), linear-gradient(#fff, #fefefe)";

const words = (expected: string, style: string): string =>
  `<p style="position: relative; margin: 0; width: 120px; font: 16px/24px sans-serif; ${style}" ${expected}>Pick a plan</p>`;

const CHIP =
  "padding: 6px 14px; font: 12px/18px sans-serif; background: rgb(255 253 250 / 60%); backdrop-filter: blur(12px)";

const SOFT = "box-shadow: 0 6px 16px -8px rgb(22 48 79 / 28%)";

const chips = (gap: number, shadow: string): string =>
  `<div style="display: flex; gap: ${gap}px"><span style="padding: 6px 14px; font: 12px/18px sans-serif; background: rgb(255 253 250 / 60%); backdrop-filter: blur(12px) saturate(1.3)">Text</span><span style="padding: 6px 14px; font: 12px/18px sans-serif; background: rgb(255 253 250 / 60%); backdrop-filter: blur(12px) saturate(1.3); box-shadow: ${shadow}">Image</span></div>`;

const tile = (width: number, height: number, fill: string): string => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = width;
  canvas.height = height;

  if (context !== null) {
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
  }

  return `url(&quot;${canvas.toDataURL("image/png")}&quot;)`;
};

const label = (icon: string, content: string, style = ""): string =>
  `<p style="margin: 0 0 12px; width: 300px; font: 11px/16px Arial, sans-serif"><span style="padding-left: 25px; background: ${icon} no-repeat left top; ${style}">${content}</span></p>`;

const link = (text: string, expected = "", style = ""): string =>
  `<a href="/tag" style="color: #333; ${style}" ${expected}>${text}</a>`;

const paint = (image: string, color: string): void => {
  document.body.style.cssText = `margin: 0; color: ${color}; background-image: ${image}; background-attachment: fixed`;
};

describe("text over a page background fixed to the viewport", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.body.removeAttribute("style");
    scrollTo(0, 0);
  });

  it("passes dark text on every tone of layered glows with no color under them (native.no)", async () => {
    paint(GLOW, "rgb(22 48 79)");
    document.body.innerHTML = `${words("", "")}<div style="height: 200vh"></div>${words("", "")}`;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.runIf(REPLAYS)(
    "judges text by the part of the background it can cross, at every scroll position",
    async () => {
      paint(SHADE, "rgb(100 100 100)");
      document.body.innerHTML = `${words("", "left: 60vw")}${words('data-expect="contrast:certain"', "left: 60vw; color: rgb(170 170 170)")}${words('data-expect="contrast:certain"', "left: 0; color: rgb(60 60 60)")}<div style="height: 200vh"></div>${words("", "left: 60vw")}`;

      const seen: string[][] = [];

      for (const top of [0, innerHeight, innerHeight * 2]) {
        scrollTo(0, top);
        engine?.stop();
        engine = await audit("aa", [contrast]);
        await settle(engine);
        seen.push(mismatches(engine, "aa"));
      }

      expect(seen).toStrictEqual([[], [], []]);
    }
  );

  it.runIf(REPLAYS)(
    "judges a glass chip beside another one whose shadow stays clear of the words (native.no)",
    async () => {
      paint(GLOW, "rgb(55 75 96)");
      document.body.innerHTML = chips(8, "0 6px 16px -8px rgb(22 48 79 / 28%)");
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS).each([
    ["rgb(79 6 249 / 10%), rgb(0 212 255 / 8%)", "rgb(226 232 240)"],
    ["rgb(255 255 255 / 10%), rgb(255 255 255 / 14%)", "rgb(255 255 255)"],
  ])(
    "lays the see-through tones of %s over the page color under a glass bar (emitlo.com)",
    async (tones, color) => {
      document.body.style.cssText = `margin: 0; background: linear-gradient(${tones}) fixed, rgb(8 8 15); background-attachment: fixed`;
      document.body.innerHTML = `<style>@keyframes turn { to { transform: rotate(360deg) } }</style><header style="position: fixed; z-index: 5; inset: 0 0 auto; padding: 10px; backdrop-filter: blur(8px)"><a href="/x" style="color: ${color}">Pricing</a></header><section style="position: relative; height: 200vh; overflow: hidden"><div style="position: absolute; inset: 0 auto auto 0; width: 300px; height: 300px; opacity: 0.2; background: rgb(135 86 251); animation: turn 60s linear infinite"></div></section>`;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS)(
    "asks about a glass chip whose words the shadow of the next chip reaches",
    async () => {
      paint(GLOW, "rgb(55 75 96)");
      document.body.innerHTML = chips(2, "0 0 30px 20px rgb(22 48 79)");

      const [first] = document.querySelectorAll("span");

      if (first !== undefined) {
        first.dataset.expect = "contrast:review";
      }

      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS).each(["::first-line", "::first-letter"])(
    "asks about a glass chip whose words the %s shadow of the next chip reaches",
    async (part) => {
      paint(GLOW, "rgb(55 75 96)");
      document.body.innerHTML = `<style>.n${part} { text-shadow: -62px 0 0 }</style><div style="display: flex; gap: 8px; padding: 30px"><span style="${CHIP}" data-expect="contrast:review">Text</span><p class="n" style="margin: 0; ${CHIP}; ${SOFT}">Image</p></div>`;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(
        mismatches(engine, "aa").filter((line) => line.includes("Text"))
      ).toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS).each([
    ["its parent slides", "", "animation: slide 1s linear infinite alternate"],
    ["it casts a text shadow", "text-shadow: -62px 0 0", ""],
    ["it has a wide outline of letters", "-webkit-text-stroke: 110px", ""],
    [
      "its border image reaches out",
      "border: 1px solid; border-image: linear-gradient(#37506b, #37506b) 1 / 1px / 60px",
      "",
    ],
  ])(
    "asks about a glass chip when the next one can cover it because %s",
    async (_name, chip, parent) => {
      paint(GLOW, "rgb(55 75 96)");
      document.body.innerHTML = `<style>@keyframes slide { to { transform: translateX(-60px) } }</style><div style="display: flex; gap: 8px; padding: 30px"><span style="${CHIP}" data-expect="contrast:review">Text</span><div style="${parent}"><span style="${CHIP}; ${SOFT}; background: rgb(55 75 96); color: #fff; ${chip}">Image</span></div></div>`;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(
        mismatches(engine, "aa").filter((line) => line.includes("Text"))
      ).toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS)(
    "asks about text over a fixed background that a script moves",
    async () => {
      paint(SHADE, "rgb(100 100 100)");
      document.body.innerHTML = `${words("", "left: 60vw")}<div style="height: 200vh"></div>`;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      const [text] = document.querySelectorAll("p");

      if (text !== undefined) {
        text.dataset.expect = "contrast:review";
      }

      document.body.style.backgroundPosition = "10vw 0px";

      await expect
        .poll(() => (engine === null ? null : mismatches(engine, "aa")))
        .toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS)(
    "keeps the exact verdict over a picture that scrolls above a fixed one",
    async () => {
      document.body.style.cssText =
        "margin: 0; background-image: linear-gradient(90deg, #000 50%, transparent 50%), linear-gradient(#fff, #fff); background-attachment: scroll, fixed";

      document.body.innerHTML = `${words('data-expect="contrast:certain"', "left: 10vw; color: rgb(60 60 60)")}${words("", "left: 10vw; color: rgb(220 220 220)")}`;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("places the icon of an inline label over a fixed page picture (argolikeseidhseis.gr)", async () => {
    const icon = tile(16, 16, "#333");
    const review = 'data-expect="contrast:review"';
    const far = `<br>${link("Harbor news", "", "margin-left: 30px")}`;

    document.body.setAttribute(
      "style",
      `margin: 0; background: #fff ${tile(1200, 400, "#fafafa").replaceAll("&quot;", "'")} repeat-x fixed top center`
    );

    document.body.innerHTML = [
      label(icon, link("Harbor")),
      label(icon, `${link("Harbor")}<br>${link("Town hall")}`),
      label(icon, `Harbor${far}`, "color: #333"),
      label(icon, link("Harbor", review), "padding-left: 0"),
      label(
        icon,
        `${link("Harbor", review)}<br>${link("Town hall", review)}`,
        "-webkit-box-decoration-break: clone; box-decoration-break: clone; padding-left: 14px"
      ),
      label(
        icon,
        `${link("Harbor", review)}<br>${link("Town hall", review)}`,
        "background-position: 100% 0"
      ),
      label(
        icon,
        `${link("Harbor", review)}<br>${link("Town hall", review)}`,
        "background-size: 50% 100%"
      ),
      `<div style="transform: scale(0.8)">${label(icon, link("Harbor", review))}</div>`,
    ].join("");

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(["scroll", "fixed"])(
    "does not pass a fixed header by the wrong part of a long %s background",
    async (attachment) => {
      document.body.style.cssText = `margin: 0; background: linear-gradient(#000 50%, #fff 50%) ${attachment}`;
      document.body.innerHTML = `<header style="position: fixed; top: 10px; left: 20px"><p data-expect="contrast:review" style="margin: 0; color: rgb(60 60 60)">Prices</p><p style="margin: 0; color: rgb(220 220 220)">Stories</p></header><div style="height: 300vh"></div>`;
      scrollTo(0, innerHeight * 1.2);
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );
});
