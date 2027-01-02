import { afterEach, describe, expect, it } from "vitest";

import { typeOf } from "../src/core/glyphs";
import { COVERED_REASON, SPOT_REASON } from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import { loadFonts } from "../src/ui/fonts";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";

const card = (inner: string, css = ""): string =>
  `<div style="position: relative; width: 420px; height: 80px; background: rgb(255, 255, 255); ${css}">${inner}</div>`;

const line = (want: string, text: string, css = ""): string =>
  `<p data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: 20px; top: 20px; margin: 0; font: 20px/30px sans-serif; white-space: nowrap; color: rgb(20, 20, 20); ${css}">${text}</p>`;

const dot = (left: number, top: number): string =>
  `<i style="position: absolute; left: ${left}px; top: ${top}px; width: 5px; height: 5px; border-radius: 50%; background: rgb(20, 20, 20)"></i>`;

const WIDE_SVG = `<svg width="400" height="80" viewBox="0 0 200 40" style="position: absolute; left: 0; top: 0"><path d="M 2 11.5 H 198" fill="none" stroke="rgb(0, 0, 0)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;

const picture = (fill: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 60;
  canvas.height = 60;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = fill;
    paint.fillRect(0, 0, 60, 60);
  }

  return canvas.toDataURL("image/png");
};

const page = (
  bar: string,
  over = ""
): string => `<div style="position: relative; background: rgb(255, 255, 255)">
      <img alt="" src="${picture("rgb(240, 240, 240)")}" style="position: absolute; left: 0; top: 0; width: 100%; height: 60px">
      <header style="position: sticky; top: 0; z-index: 5; height: 40px; padding-left: 60px; font: 16px/40px sans-serif">${bar}</header>${over}
      <div style="height: 300px; margin-top: 60px; background: rgb(20, 20, 20)"></div><div style="height: 900px"></div></div>`;

const underlined = (link: string, fore: string, want: string): string => `
  <style>
    #drawn { position: relative; color: #111; font: 16px/24px Arial, sans-serif; text-decoration: none; ${link} }
    ${fore === "" ? "" : `#drawn::after { content: ""; position: absolute; left: 0; width: 100%; ${fore} }`}
  </style>
  <section style="padding: 20px; background: #fff"><a id="drawn" href="#x" data-expect="${want}" data-expect-webkit="contrast:review">Shipping policy page</a></section>`;

describe("contrast right beside the letters", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("passes a dark dot that shares the line box but stays clear of every letter, and asks about one that touches a letter", async () => {
    document.body.innerHTML = `<section>
      ${card(`${dot(31, 24)}${line("", "lone ease")}`)}
      ${card(`${dot(32, 36)}${line("contrast:review", "lone ease")}`)}
      ${card(`${dot(31, 24)}${line("contrast:review", "lone ease", "font-feature-settings: 'ss01'")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("passes text over a faint dot pattern under a card shadow when every pixel beside the letters clears the threshold", async () => {
    document.body.innerHTML = `<section style="background: rgb(241, 245, 243)">
      ${card(
        `<div style="position: absolute; inset: 0; opacity: 0.18; background: radial-gradient(rgb(113, 137, 138) 0.85px, transparent 1px) 0 0 / 10px 10px"></div>
        <div style="position: absolute; left: 0; top: -60px; width: 420px; height: 60px; box-shadow: rgba(18, 53, 49, 0.55) 0 12px 54px -11px; background: rgb(255, 255, 255)"></div>
        ${line("", "These choices only affect this example", "color: rgb(69, 94, 97); font-size: 14px")}`,
        "background: rgb(241, 245, 243); overflow: hidden"
      )}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports the weakest painted spot when only a part of the text falls short", async () => {
    document.body.innerHTML = `<section>${card(
      `<div style="position: absolute; left: 0; top: 0; width: 25px; height: 80px; background: rgb(150, 150, 150)"></div>
      ${line("contrast:review", "Turn on analytics", "color: rgb(90, 90, 90)")}`
    )}</section>`;

    engine = await audit("aa", [contrast]);

    const [found] = [...engine.issues.values()];

    expect(found?.tier).toBe("review");

    expect([found?.reason, found?.data?.bg, found?.data?.ratio]).toStrictEqual(
      REPLAYS
        ? [SPOT_REASON, "rgb(150 150 150)", 2.33]
        : [found?.reason, undefined, "?"]
    );
  });

  it("billo.app: names the cover, not rounding, for a heading over a soft shape at 3.54:1 where 3:1 is enough", async () => {
    document.body.innerHTML = `<section style="background: rgb(255, 255, 255)"><div style="position: relative; width: 300px; height: 80px; overflow: hidden">
      <div style="position: absolute; left: 63px; top: 0; width: 60px; height: 40px; filter: blur(10px); background: rgb(130, 40, 160)"></div>
      <h2 style="position: relative; margin: 0; padding: 16px; color: rgb(0, 0, 0); font: 400 32px/40px sans-serif">Why smart brands</h2>
    </div></section>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map(({ reason, tier }) => [tier, reason])
    ).toStrictEqual([["review", COVERED_REASON]]);
  });

  it.each([
    ["a pseudo-element", "", "bottom: 0; height: 1px; background: #111"],
    [
      "a thicker one that touches the baseline",
      "",
      "bottom: 2px; height: 2px; background: currentColor",
    ],
    ["a gray one", "", "bottom: 2px; height: 1px; background: #999"],
    [
      "a background, as on nachhaltigwirtschaften.at",
      "background: linear-gradient(#111, #111) no-repeat 0 100% / 100% 1px",
      "",
    ],
    [
      "a gradient stop",
      "background: linear-gradient(to top, #111 1px, transparent 1px)",
      "",
    ],
  ])(
    "reads an underline drawn by %s like a real underline",
    async (_name, link, fore) => {
      document.body.innerHTML = underlined(link, fore, "");

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["in the middle of the letters", "0 50% / 100% 1px"],
    ["as thick as a marker", "0 100% / 100% 6px"],
  ])("asks about a line %s", async (_name, place) => {
    document.body.innerHTML = underlined(
      `background: linear-gradient(#111, #111) no-repeat ${place}`,
      "",
      "contrast:review"
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about a dark block that starts under the baseline and hides the tails of the letters", async () => {
    document.body.innerHTML = `<section style="padding: 20px; background: #fff"><h2 data-expect="contrast:review" style="margin: 0; color: #111; font: 700 48px/58px Arial, sans-serif; background: linear-gradient(#fff 49px, #111 49px)">Shipping gypsy page</h2></section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about a line that crosses the capitals of the next line", async () => {
    document.body.innerHTML = `<section style="padding: 20px; background: #111"><h2 data-expect="contrast:review" style="margin: 0; width: 260px; color: #fff; font: 700 40px/1 Arial, sans-serif; background: linear-gradient(#c6ff00, #c6ff00) no-repeat 0 45px / 100% 5px">HHHH HHH BBBB BBB</h2></section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("copies a drawing whose strokes keep their width", async () => {
    document.body.innerHTML = `<section>
      ${card(`${WIDE_SVG}${line("", "Hold the line")}`)}
      ${card(`${WIDE_SVG.replace("M 2 11.5 H 198", "M 2 17 H 198")}${line("contrast:review", "Hold the line")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a picture that leaves bars in its box, both beside the picture and on it", async () => {
    const image = `<img alt="" src="${picture("rgb(20, 20, 20)")}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain">`;

    document.body.innerHTML = `<section>
      ${card(`${image}${line("", "Bars")}`)}
      ${card(`${image}${line("contrast:certain", "On it", "left: 184px")}`)}
      ${card(`${image}${line("contrast:certain", "Half on the picture", "left: 130px")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a see-through sticky bar where it rests, not over what scrolls under it, and asks when a layer lies on top", async () => {
    document.body.innerHTML = page(
      `<a data-expect-webkit="contrast:review" style="color: rgb(60, 60, 60)">Docs</a>
      <a data-expect="contrast:certain" data-expect-webkit="contrast:review" style="color: rgb(170, 170, 170)">Pricing</a>`
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    scrollTo(0, 80.5);
    await engine.flushNow();
    expect(mismatches(engine, "aa")).toStrictEqual([]);
    scrollTo(0, 0);
    engine.stop();

    document.body.innerHTML = page(
      `<a data-expect="contrast:review" style="color: rgb(60, 60, 60)">Docs</a>`,
      `<div style="position: relative; z-index: 9; height: 40px; margin-top: -40px; background: rgba(20, 20, 20, 0.5)"></div>`
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("draws a system font with the letter shapes and spacing of its real size", async () => {
    const words = ["Documentation", "Internationalization", "Communication"];

    document.body.innerHTML = `<section>${words
      .map((word) =>
        card(
          `<i style="position: absolute; top: 21px; width: 2px; height: 3px; background: rgb(20, 20, 20)"></i><p data-expect="contrast:review" style="position: absolute; left: 10px; top: 10px; margin: 0; font: 14px/26px system-ui; white-space: nowrap; color: rgb(20, 20, 20)">${word}</p>`
        )
      )
      .join("")}</section>`;

    for (const text of document.querySelectorAll("p")) {
      const range = document.createRange();
      const node = text.firstChild ?? text;
      const end = node.textContent?.length ?? 0;

      range.setStart(node, end - 1);
      range.setEnd(node, end);

      const stem = range.getBoundingClientRect().left + 1;
      const edge = text.parentElement?.getBoundingClientRect().left ?? 0;

      text.parentElement
        ?.querySelector("i")
        ?.style.setProperty("left", `${Math.round(stem - edge)}px`);
    }

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.skipIf(!REPLAYS)(
    "draws words that a font sets closer to the space after them",
    () => {
      document.body.innerHTML = `<p style="font: 32px/40px Arial, 'Liberation Sans', sans-serif">A label with a T here</p>`;

      const text = document.querySelector("p");

      expect(text === null ? null : typeOf(text)).not.toBeNull();
    }
  );

  it("draws no letters of its own when the page switches off the slant a canvas would add", () => {
    document.body.innerHTML = [
      "font-style: italic",
      "font-style: italic; font-synthesis: none",
      "font-synthesis: none",
    ]
      .map((css) => line("", "Hold", css))
      .join("");

    expect(
      [...document.querySelectorAll("p")].map((el) => typeOf(el) !== null)
    ).toStrictEqual([true, false, true]);
  });

  it("reads letters under settings that change none of them (browserscan.net, edreams.net)", async () => {
    document.body.innerHTML = `<section>
      ${card(`${dot(31, 24)}${line("", "lone ease", "font-variant-numeric: tabular-nums")}`)}
      ${card(`${dot(31, 24)}${line("", "lone ease", "font-feature-settings: 'tnum'")}`)}
      ${card(`${dot(31, 24)}${line("", "lone ease", "font-feature-settings: 'rlig' 1, 'calt' 1")}`)}
      ${card(`${dot(31, 24)}${line("", "lone ease", "width: 300px; overflow: hidden; text-overflow: ellipsis")}`)}
      ${card(`${dot(31, 24)}${line("contrast:review", "lone ease", "width: 60px; overflow: hidden; text-overflow: ellipsis")}`)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("draws no letters of its own when a font feature may change them", async () => {
    await loadFonts();

    const inter = ["font-family: pomitka-sans", "font-weight: 500"].join(";");

    document.body.innerHTML = [
      line("", "Hold", "font-feature-settings: 'liga'"),
      line("", "Hold", "font-feature-settings: 'liga'; letter-spacing: 1px"),
      line("", "Hold", "font-feature-settings: 'kern'; letter-spacing: 1px"),
      line("", "Hold", "font-feature-settings: 'liga' 0"),
      line("", "Hold", `font-feature-settings: 'tnum'; ${inter}`),
      line("", "1917", inter),
      line("", "1917", `font-feature-settings: 'tnum'; ${inter}`),
      line("", "1917", `font-variant-numeric: tabular-nums; ${inter}`),
    ].join("");

    expect(
      [...document.querySelectorAll("p")].map((el) => typeOf(el) !== null)
    ).toStrictEqual([true, false, true, false, true, true, false, false]);
  });

  it("draws no letters of its own where an ellipsis may stand over them", () => {
    const cut = "width: 88px; overflow: hidden; text-overflow: ellipsis";
    const badge =
      '<i style="display: inline-block; width: 60px; height: 9px"></i>';

    document.body.innerHTML = [
      line("", "Hold", cut),
      line("", `Hold${badge}`, cut),
      line("", "Hold the line", cut),
    ].join("");

    expect(
      [...document.querySelectorAll("p")].map((el) => typeOf(el) !== null)
    ).toStrictEqual([true, false, false]);
  });

  it("asks when a layer pinned to the screen can end up under a see-through sticky bar", async () => {
    document.body.innerHTML = `<div style="position: relative; background: rgb(255, 255, 255)">
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 40px; background: rgb(20, 20, 20)"></div>
      <div style="height: 100px"></div>
      <header style="position: sticky; top: 0; z-index: 5; height: 40px; font: 16px/40px sans-serif"><a data-expect="contrast:review" style="color: rgb(60, 60, 60)">Docs</a></header>
      <div style="height: 2900px"></div></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
