import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { replayed } from "./replayed";
import { settle } from "./settle";

const engines: Engine[] = [];

const verdictOf = async (
  css: string,
  html: string,
  before?: () => void
): Promise<string> => {
  document.body.innerHTML = `<style>
    .bar { font: 16px/24px Arial; background: #fff; }
    .bar > div { height: 40px; }
    .bar nav { height: 40px; }
    .bar p { margin: 0; padding: 0 20px; }
    ${css}</style><div class="bar">${html}</div>`;

  before?.();

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);
  await replayed(engine);

  return (
    [...engine.issues.values()].find(({ el }) => el.id === "text")?.tier ??
    "pass"
  );
};

const UNDER = '<div><nav></nav><p id="text">Traffic and weather</p></div>';

const INSIDE = '<div><p id="text">Traffic and weather</p></div>';

describe("text over the border of its container", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("passes light words on a dark border of a light header (abccolumbia.com)", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #000; background: linear-gradient(to right, #fff 28%, #1e6eeb); } #text { color: #fafafa; }",
        UNDER
      )
    ).resolves.toBe(REPLAYS ? "pass" : "review");
  });

  it("fails light words on a light border of a dark box", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #fff; background: #000; } #text { color: #fefefe; }",
        UNDER
      )
    ).resolves.toBe(REPLAYS ? "certain" : "review");
  });

  it("keeps a failure when the border does not reach the words", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #000; } #text { color: #aaa; }",
        INSIDE
      )
    ).resolves.toBe("certain");
  });

  it("keeps a pass when the words hold on the border and on the fill", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #ddd; } #text { color: #111; }",
        UNDER
      )
    ).resolves.toBe("pass");
  });

  it("ignores a border the box clips its words away from", async () => {
    await expect(
      verdictOf(
        ".bar { border-bottom: 30px solid #000; overflow: hidden; } .bar > div { height: 52px; } #text { color: #aaa; }",
        UNDER
      )
    ).resolves.toBe("certain");
  });

  it("fails dark words on a dark border of a light card", async () => {
    await expect(
      verdictOf(
        ".card { border-bottom: 30px solid #000; height: 24px; } #text { color: #222; }",
        '<section class="card"><p>Today</p><p id="text">Traffic and weather</p></section>'
      )
    ).resolves.toBe(REPLAYS ? "certain" : "review");
  });

  it("counts a border of the body under lifted words", async () => {
    await expect(
      verdictOf(
        "body { border-top: 40px solid #222; margin: 0; } #text { color: #fff; left: 10px; position: absolute; top: 8px; }",
        INSIDE
      )
    ).resolves.toBe(REPLAYS ? "pass" : "review");
  });

  it.each([
    ["button", "font: 15px/1 Arial; padding: 0 12px;", "1px"],
    ["badge", "font: 12px/1 Arial; padding: 0 6px;", "1px"],
    ["tab", "font: 15px/1 Arial; border-width: 0 0 2px !important;", "2px"],
  ])(
    "passes a tight %s whose light border only touches the line box",
    async (_name, css, width) => {
      await expect(
        verdictOf(
          `#text { background: #036; border: ${width} solid #fff; color: #fff; display: inline-block; ${css} }`,
          '<div><span id="text">there and here gypsy</span></div>'
        )
      ).resolves.toBe("pass");
    }
  );

  it("counts half of a collapsed table border", async () => {
    await expect(
      verdictOf(
        "table { background: #036; border-collapse: collapse; color: #fff; } td { border: 4px solid #fff; font: 15px/1 Arial; padding: 0; }",
        '<table><tr><td id="text">there and here gypsy</td><td>b</td></tr></table>'
      )
    ).resolves.toBe("pass");
  });

  it("gives one verdict at every offset of a scroller", async () => {
    const css =
      ".port { border-bottom: 30px solid #000; height: 60px; overflow: auto; } .port div { height: 300px; } #text { color: #222; }";
    const html =
      '<section class="port"><div></div><p id="text">Traffic and weather</p><div></div></section>';
    const first = await verdictOf(css, html);
    const engine = engines.at(-1);

    document.querySelector(".port")?.scrollTo(0, 280);
    await engine?.flushNow();

    expect(first).toBe("pass");
    expect(engine?.issues.size).toBe(0);
  });

  it("never places a pseudo-element beside an earlier float for certain", async () => {
    await expect(
      verdictOf(
        '.head { color: #fff; } .head::before { background: #000; content: ""; display: inline-block; height: 24px; margin-right: -100px; width: 100px; } .side { float: left; height: 60px; width: 160px; }',
        '<div class="side"></div><div class="head"><span id="text">Weather</span></div>'
      )
    ).resolves.toBe("review");
  });

  it("asks when a pseudo-element moves along a path", async () => {
    await expect(
      verdictOf(
        '.head { color: #fff; width: 300px; } .head::after { background: #fff; content: ""; display: inline-block; height: 24px; offset-path: path("M 0 0 L 10 0"); offset-distance: 0; width: 60px; } .bar { background: #036; }',
        '<div class="head"><span id="text">Weather</span></div>'
      )
    ).resolves.toBe("review");
  });

  it.each([
    "writing-mode: vertical-rl",
    "transform: rotate(180deg); writing-mode: vertical-rl",
  ])(
    "never fails a long upright label on the thick border it sits on (%s)",
    async (css) => {
      await expect(
        verdictOf(
          `.card { border-left: 32px solid #b00; min-height: 240px; position: relative; } #text { color: #fff; left: -28px; position: absolute; top: 10px; ${css}; }`,
          '<section class="card"><span id="text">Featured article of the week</span></section>'
        )
      ).resolves.not.toBe("certain");
    }
  );

  it("never fails fixed words over a border in a fixed layer on a scrolled page", async () => {
    await expect(
      verdictOf(
        ".layer { background: #fff; inset: 0; position: fixed; } .layer div { border-top: 40px solid #222; height: 200px; margin: 0 20px; } #text { color: #fff; left: 40px; position: fixed; top: 8px; } .bar .tall { height: 4000px; }",
        '<div class="tall"></div><div class="layer"><div><span id="text">Close</span></div></div>',
        () => {
          scrollTo(0, 500);
        }
      )
    ).resolves.toBe("review");

    expect(scrollY).toBe(500);

    scrollTo(0, 0);
  });

  it.each([0, 60])(
    "asks about words that a scroller carries over a border below it (offset %s)",
    async (offset) => {
      await expect(
        verdictOf(
          ".card { border-bottom: 40px solid #000; height: 60px; } .port { height: 100px; overflow: auto; } .port div { height: 72px; } .port i { display: block; height: 300px; } #text { color: #333; }",
          '<section class="card"><div class="port"><div></div><p id="text">Traffic and weather</p><i></i></div></section>',
          () => {
            document.querySelector(".port")?.scrollTo(0, offset);
          }
        )
      ).resolves.toBe("review");
    }
  );

  it("ignores the border of a table row that the browser does not paint", async () => {
    await expect(
      verdictOf(
        "table { background: #fff; border-spacing: 0; } tr { border-bottom: 12px solid #333; } td { color: #333; padding: 0; }",
        '<table><tr><td id="text">Traffic and weather</td></tr><tr><td>b</td></tr></table>'
      )
    ).resolves.toBe("pass");
  });

  it.each([
    [
      "a see-through border over a dark page",
      "border-top: 40px solid rgb(255 255 255 / 10%); background-clip: padding-box;",
    ],
    [
      "a border drawn by an image",
      "border-top: 40px solid transparent; border-image: linear-gradient(#000, #111) 40;",
    ],
  ])("never fails light words on %s", async (_name, css) => {
    await expect(
      verdictOf(
        `.bar { background: #222; } .card { background: #fff; ${css} height: 80px; } #text { color: #fff; margin-top: -32px; }`,
        '<section class="card"><p id="text">Traffic and weather</p></section>'
      )
    ).resolves.not.toBe("certain");
  });

  it.each([
    [
      "a dark panel",
      ".dark { background: #000; height: 30px; left: 0; position: absolute; right: 0; top: 24px; }",
    ],
    ["the border of its card", ".card { border-bottom: 30px solid #000; }"],
  ])(
    "never fails a tooltip that leaves the scroller it is written in and lies on %s",
    async (_name, css) => {
      await expect(
        verdictOf(
          `.card { background: #fff; height: 24px; position: relative; } .port { height: 24px; overflow: auto; } .port i { display: block; height: 90px; } #text { color: #fff; left: 4px; position: absolute; top: 26px; } ${css}`,
          '<section class="card"><b class="dark"></b><div class="port"><span id="text">Copy the link</span><i></i></div></section>'
        )
      ).resolves.toBe("review");
    }
  );
});
