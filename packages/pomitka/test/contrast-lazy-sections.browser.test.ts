import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const twoFrames = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
};

const LAZY =
  "content-visibility: auto; contain-intrinsic-size: auto 100px; font: 16px/24px Arial;";

const lines = (id: string, color: string): string =>
  Array.from(
    { length: 12 },
    (_, index) =>
      `<p id="${id}${index}" style="color: ${color}">Links in the footer ${index}</p>`
  ).join("");

const rows = (tier: string, from = 0, to = 12): string[] =>
  Array.from({ length: to - from }, (_, index) => `a${from + index}:${tier}`);

const BELOW = 100_000;
const NAVY = "background: rgb(0, 16, 47)";
const WHITE = "rgb(255, 255, 255)";
const DARK = "rgb(34, 34, 34)";
const DIM = "rgb(51, 68, 85)";

describe("contrast in a section the browser has not laid out yet", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    scrollTo(0, 0);
    document.body.innerHTML = "";
  });

  const tiers = (): string[] =>
    [...(engine?.issues.values() ?? [])]
      .toSorted((one, other) =>
        one.el.compareDocumentPosition(other.el) ===
        Node.DOCUMENT_POSITION_FOLLOWING
          ? -1
          : 1
      )
      .map(({ el, tier }) => `${el.id}:${tier}`);

  const scrolledTo = async (top: number): Promise<string[]> => {
    if (engine === null) {
      throw new Error("no engine");
    }

    for (let turn = 0; turn < 2; turn += 1) {
      scrollTo(0, top);
      // eslint-disable-next-line no-await-in-loop
      await twoFrames();
    }

    await settle(engine);

    return tiers();
  };

  it.each<[string, string, string[], string[]]>([
    [
      "passes light links on the footer's own fill (cynet.com)",
      `<footer style="${LAZY} ${NAVY}">${lines("a", WHITE)}</footer>`,
      [],
      [],
    ],
    [
      "passes light links on a fill inside the footer",
      `<footer style="${LAZY}"><div style="${NAVY}">${lines("a", WHITE)}</div></footer>`,
      [],
      [],
    ],
    [
      "asks about dark links on the footer's own fill, then fails them",
      `<footer style="${LAZY} ${NAVY}">${lines("a", DIM)}</footer>`,
      [...rows("certain", 0, 2), ...rows("review", 2, 3)],
      rows("certain"),
    ],
    [
      "asks about light links on the fill of a wrapper, then passes them",
      `<div style="${NAVY}"><footer style="${LAZY}">${lines("a", WHITE)}</footer></div>`,
      rows("review", 2, 3),
      [],
    ],
    [
      "asks about dim links on the fill of a wrapper, then fails them",
      `<div style="${NAVY}"><footer style="${LAZY}">${lines("a", DIM)}</footer></div>`,
      [...rows("certain", 0, 2), ...rows("review", 2, 3)],
      rows("certain"),
    ],
    [
      "passes light links centered in a footer that is taller than its placeholder",
      `<footer style="${LAZY} ${NAVY}; display: flex; align-items: center"><div>${lines("a", WHITE)}</div></footer>`,
      [],
      [],
    ],
    [
      "passes light links at the end of a footer that is taller than its placeholder",
      `<footer style="${LAZY} ${NAVY}; display: flex; align-items: flex-end"><div>${lines("a", WHITE)}</div></footer>`,
      [],
      [],
    ],
    [
      "passes light text on the fill of its own lazy box",
      `<p id="a0" style="content-visibility: auto; ${NAVY}; color: ${WHITE}">One line of text</p>`,
      [],
      [],
    ],
    [
      "passes light headings that have no box of their own (doughguy.co)",
      `<footer style="${LAZY} ${NAVY}">${lines("a", WHITE).replaceAll("<p", "<div><b").replaceAll("</p>", "</b></div>").replaceAll('style="', 'style="display: contents; ')}</footer>`,
      [],
      [],
    ],
    [
      "judges each of three sections that follow each other on its own fill",
      `<section style="${LAZY} ${NAVY}">${lines("a", WHITE)}</section>
       <section style="${LAZY} background: rgb(255, 255, 255)">${lines("b", DARK)}</section>
       <section style="${LAZY} ${NAVY}">${lines("c", WHITE)}</section>`,
      [],
      [],
    ],
    [
      "passes dark links above a dark footer",
      `<section style="${LAZY}">${lines("a", DARK)}</section>
       <footer style="${NAVY}; color: rgb(255, 255, 255)"><p id="end">All rights reserved</p></footer>`,
      [],
      [],
    ],
    [
      "passes dark links in cards that stretch with the section",
      `<section style="${LAZY} display: flex; ${NAVY}"><div style="background: rgb(255, 255, 255)">${lines("a", DARK)}</div></section>`,
      [],
      [],
    ],
    [
      "asks about dark links that leave a dark wrapper of fixed height, then passes them",
      `<div style="height: 60px; ${NAVY}"><section style="${LAZY} padding-top: 60px">${lines("a", DARK)}</section></div>`,
      rows("review", 2, 3),
      [],
    ],
    [
      "keeps no early verdict for text in a sticky box",
      `<section style="${LAZY} ${NAVY}"><div style="position: sticky; top: 0">${lines("a", DIM)}</div></section>`,
      [...rows("certain", 0, 2), ...rows("review", 2, 3)],
      rows("certain"),
    ],
    [
      "asks about dim links in three clear sections of a dark page, then fails them",
      `<main style="${NAVY}">${["a", "b", "c"].map((id) => `<section style="${LAZY}">${lines(id, DIM)}</section>`).join("")}</main>`,
      ["a", "b", "c"].flatMap((id) =>
        [...rows("certain", 0, 2), ...rows("review", 2, 3)].map((row) =>
          row.replace("a", id)
        )
      ),
      ["a", "b", "c"].flatMap((id) =>
        rows("certain").map((row) => row.replace("a", id))
      ),
    ],
    [
      "asks about dim links on the dark gradient of the section, then fails them",
      `<section style="${LAZY} background: linear-gradient(rgb(17, 17, 17), rgb(34, 34, 34))">${lines("a", DIM)}</section>`,
      rows("review", 0, 3),
      rows("certain"),
    ],
    [
      "asks about a gray heading over a dark layer beside the section, then fails it (doughguy.co)",
      `<div style="position: relative"><div style="position: absolute; inset: 0; ${NAVY}"></div><section style="${LAZY} position: relative"><p id="a0" style="color: rgb(119, 119, 119)">Site</p></section></div>`,
      rows("review", 0, 1),
      rows("certain", 0, 1),
    ],
    [
      "never fails light links on a gradient that still has to stretch",
      `<section style="${LAZY} contain-intrinsic-size: auto 500px; background: linear-gradient(rgb(17, 17, 17), rgb(255, 255, 255))">${lines("a", WHITE)}<div style="height: 900px"></div></section>`,
      rows("review", 5),
      [],
    ],
    [
      "never fails light text on a gradient that still has to shrink",
      `<section style="${LAZY} contain-intrinsic-size: auto 800px; padding: 48px; background: linear-gradient(rgb(224, 231, 255), rgb(30, 27, 75))"><div style="height: 200px"></div><p id="a0" style="color: ${WHITE}">No credit card needed</p></section>`,
      rows("review", 0, 1),
      [],
    ],
    [
      "fails a pale title that its own lazy row cuts off, once it is laid out",
      `<p id="a0" style="content-visibility: auto; width: 200px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font: 16px/24px Arial; color: rgb(170, 170, 170)">A very long conversation title that never fits</p>`,
      [],
      rows("certain", 0, 1),
    ],
    [
      "fails a pale heading with a tight line once it is laid out",
      `<h1 id="a0" style="content-visibility: auto; font: 700 56px/1.1 Arial; color: rgb(170, 170, 170)">Heading of a page</h1>`,
      rows("review", 0, 1),
      rows("certain", 0, 1),
    ],
  ])("%s", async (_, html, before, after) => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>${html}`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

    expect(seen).toStrictEqual([before, after, after]);
  });

  const LATE = "content-visibility: auto; width: 300px;";
  const BOX = `<div style="height: 300px; background: ${DARK}"></div>`;
  const BLACK = `<p id="a0" style="position: relative; margin: 0; font: 16px/24px Arial">Words</p>`;
  const UNDER = `<div style="content-visibility: auto"><div style="padding: 20px 0 300px">${BLACK}</div></div>`;
  const ASKS = rows("review", 0, 1);
  const FAILS = REPLAYS ? rows("certain", 0, 1) : ASKS;
  const CLEAR = REPLAYS ? [] : ASKS;

  it.each([
    [
      "positioned under the text",
      `<div style="position: relative; height: 400px"><div style="${LATE} position: absolute; top: 0; z-index: -1">${BOX}</div>${BLACK}</div>`,
    ],
    [
      "in the same grid cell",
      `<div style="display: grid; align-items: start"><div style="${LATE} grid-area: 1/1">${BOX}</div><div style="grid-area: 1/1">${BLACK}</div></div>`,
    ],
    [
      "in the same row",
      `<div style="display: flex; align-items: flex-start"><div style="${LATE} flex: none; margin-right: -300px">${BOX}</div>${BLACK}</div>`,
    ],
    [
      "floating beside the text",
      `<div style="height: 400px"><div style="${LATE} float: left; margin-right: -300px">${BOX}</div>${BLACK}</div>`,
    ],
    [
      "in a line of boxes",
      `<div style="white-space: nowrap"><div style="${LATE} display: inline-block; vertical-align: top; margin-right: -300px">${BOX}</div><div style="display: inline-block; vertical-align: top">${BLACK}</div></div>`,
    ],
    [
      "that fills the space left in a column",
      `<div style="display: flex; flex-direction: column; height: 200px"><div style="flex: 1; min-height: 0"><div style="${LATE}">${BOX}</div></div>${BLACK}</div>`,
    ],
    [
      "in a wrapper with a set shape",
      `<div style="aspect-ratio: 6 / 1; min-height: 0"><div style="${LATE}">${BOX}</div></div>${BLACK}`,
    ],
    [
      "in a wrapper with size containment",
      `<div style="contain: size"><div style="${LATE}">${BOX}</div></div>${BLACK}`,
    ],
    [
      "taller than its wrapper",
      `<div style="height: 200px"><div style="${LATE}">${BOX}</div></div>${BLACK}`,
    ],
  ])(
    "asks about dark words over a dark section %s, then fails them",
    async (_, html) => {
      document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>${html}`;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

      expect(seen).toStrictEqual([ASKS, FAILS, FAILS]);
    }
  );

  it.each([
    [
      "a pseudo-element",
      `<style>.edge { position: relative } .edge::after { content: ""; position: absolute; inset: 100% 0 -80px; background: ${DARK} }</style><div class="edge" style="height: 100px"></div>`,
    ],
    [
      "a pseudo-element of a word",
      `<style>.edge::after { content: ""; position: absolute; inset: 100% 0 -80px; background: ${DARK} }</style><div style="position: relative; height: 100px"><span class="edge">a</span></div>`,
    ],
    [
      "the shadow of a pseudo-element",
      `<style>.edge { position: relative } .edge::after { content: ""; position: absolute; inset: 20px 0 0; background: ${DARK}; box-shadow: 0 80px 0 ${DARK} }</style><div class="edge" style="height: 100px"></div>`,
    ],
    [
      "a shadow",
      `<div style="position: relative; height: 100px; background: rgb(238, 238, 238); box-shadow: 0 80px 0 ${DARK}"></div>`,
    ],
  ])(
    "asks about dark words under %s that hangs over their section, then fails them",
    async (_, html) => {
      document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>${html}${UNDER}`;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

      expect(seen).toStrictEqual([ASKS, FAILS, FAILS]);
    }
  );

  it("never fails pale words in a row with a dark section", async () => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div><div style="display: flex; align-items: flex-start"><div style="${LATE} flex: none; margin-right: -300px">${BOX}</div><p id="a0" style="position: relative; margin: 0; font: 16px/24px Arial; color: rgb(187, 187, 187)">Words</p></div>`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

    expect(seen).toStrictEqual([ASKS, CLEAR, CLEAR]);
  });

  it("asks about light text over a layer that grows with the section", async () => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
      <section style="${LAZY} position: relative">
        <div style="position: absolute; inset: 0; ${NAVY}"></div>
        <div style="position: relative">${lines("a", WHITE)}</div>
      </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers().filter((row) => row.endsWith("certain"))).toStrictEqual([]);
  });

  it.each<[string, string, string[], string[]]>([
    [
      "asks about light words that end up on the dark part, then passes them",
      "rgb(248, 250, 252) 60%, rgb(11, 16, 32) 85%",
      ["t:review"],
      [],
    ],
    [
      "fails light words when every tone of it is light",
      "rgb(255, 255, 255), rgb(240, 240, 240)",
      ["t:certain"],
      ["t:certain"],
    ],
  ])(
    "on a gradient shared with sections: %s",
    async (_, stops, first, last) => {
      const section = `<section style="${LAZY}"><div style="height: 598px"></div></section>`;

      document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
      <div style="background: linear-gradient(${stops})">${section.repeat(3)}
        <footer style="height: 260px"><p id="t" style="color: rgb(205, 205, 205)">Onboarding meeting</p></footer></div>`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

      expect(seen).toStrictEqual([first, last, last]);
    }
  );

  const FADE =
    "background: linear-gradient(rgb(248, 250, 252) 60%, rgb(11, 16, 32) 85%)";
  const WORDS = `<p id="t" style="position: relative; margin: 0; height: 200px; color: rgb(222, 222, 222)">Onboarding meeting</p>`;
  const TALL = `<section style="${LAZY}"><div style="height: 1800px"></div></section>`;

  it.each([
    [
      "with a sheer gradient of its own",
      `<div style="${FADE}">${TALL}<footer style="background: linear-gradient(rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0))">${WORDS}</footer></div>`,
    ],
    [
      "on a layer behind both",
      `<div style="position: relative"><div style="position: absolute; inset: 0; ${FADE}"></div>${TALL}${WORDS}</div>`,
    ],
    [
      "on a pseudo-element behind both",
      `<style>.w { position: relative } .w::before { content: ""; position: absolute; inset: 0; ${FADE} }</style><div class="w">${TALL}${WORDS}</div>`,
    ],
    [
      "in one box with content that hangs in an element without a box, as in Astro islands",
      `<div style="${FADE}"><section style="${LAZY}"><div style="display: contents"><div style="height: 1800px"></div></div></section>${WORDS}</div>`,
    ],
    [
      "in a sidebar as tall as the column of the section",
      `<div style="display: flex"><aside style="width: 300px; display: flex; align-items: flex-end; ${FADE}">${WORDS}</aside><main style="flex: 1">${TALL}</main></div>`,
    ],
    [
      "in a sidebar set in from the edges",
      `<div style="display: flex"><aside style="margin: 8px; width: 300px; display: flex; align-items: flex-end; ${FADE}">${WORDS}</aside><main style="flex: 1">${TALL}</main></div>`,
    ],
    [
      "in a sidebar one box deeper",
      `<div style="display: flex"><div style="display: flex"><aside style="width: 300px; display: flex; align-items: flex-end; ${FADE}">${WORDS}</aside></div><main style="flex: 1">${TALL}</main></div>`,
    ],
    [
      "in a sidebar as tall as its grid cell",
      `<div style="display: grid; grid-template-columns: 300px 1fr"><div><aside style="height: 100%; display: flex; align-items: flex-end; ${FADE}">${WORDS}</aside></div><main>${TALL}</main></div>`,
    ],
    [
      "in a panel pinned to both ends of the page",
      `<div style="position: relative"><aside style="position: absolute; top: 0; bottom: 0; width: 300px; display: flex; align-items: flex-end; ${FADE}">${WORDS}</aside><main style="margin-left: 300px">${TALL}<div style="height: 200px"></div></main></div>`,
    ],
    [
      "in a table cell beside it",
      `<table style="width: 100%; border-collapse: collapse"><tr><td style="width: 300px; padding: 0; vertical-align: bottom; ${FADE}">${WORDS}</td><td style="padding: 0">${TALL}</td></tr></table>`,
    ],
    [
      "on a layer in a sidebar",
      `<div style="display: flex"><aside style="width: 300px; position: relative; display: flex; align-items: flex-end"><div style="position: absolute; inset: 0; ${FADE}"></div>${WORDS}</aside><main style="flex: 1">${TALL}</main></div>`,
    ],
  ])(
    "asks about light words beside a section, then passes them: %s",
    async (name, page) => {
      document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>${page}`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      const known = name.startsWith("in ") || name.startsWith("on a pseudo");
      const after = REPLAYS || known ? [] : ["t:review"];
      const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

      expect(seen).toStrictEqual([["t:review"], after, after]);
    }
  );

  it.each([
    ["in a flex row", "display: flex", "", "200px 900px"],
    ["in a flex row, without a width yet", "display: flex", "", "0 900px"],
    ["in a float", "", "float: left", "200px 900px"],
    ["that fits its content", "", "", "200px 900px; width: fit-content"],
    [
      "in a column that lines up its items at the start",
      "display: flex; flex-direction: column; align-items: flex-start",
      "",
      "200px 900px",
    ],
  ])(
    "asks about light words past the side of a dark section that can widen, then passes them: %s",
    async (_, outer, inner, size) => {
      document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
        <div style="${outer}"><div style="${inner}"><section style="content-visibility: auto; contain-intrinsic-size: ${size}; ${NAVY}">
          <p id="t" style="margin: 0; padding-left: 250px; white-space: nowrap; color: ${WHITE}">Words that sit here</p>
          <div style="width: 700px; height: 600px"></div>
        </section></div></div>`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

      expect(seen).toStrictEqual([["t:review"], [], []]);
    }
  );

  it("fails light words past the side of a dark section that fills its column", async () => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
      <div style="display: flex; flex-direction: column; max-width: 240px"><section style="content-visibility: auto; contain-intrinsic-size: 200px 900px; ${NAVY}">
        <p id="t" style="margin: 0; padding-left: 250px; white-space: nowrap; color: rgb(222, 222, 222)">Words that sit here</p>
      </section></div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers()).toStrictEqual(["t:certain"]);
  });

  it("asks about light words beside a section in a shadow root, then passes them", async () => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
      <div style="${FADE}"><div></div>${WORDS}</div>`;

    document
      .querySelector("div > div:empty")
      ?.attachShadow({ mode: "open" })
      .append(document.createRange().createContextualFragment(TALL));

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

    expect(seen).toStrictEqual([["t:review"], [], []]);
  });

  it.each([
    [
      "a short bar over the section",
      `<style>.w { position: relative } .w::before { content: ""; position: absolute; top: 0; width: 60px; height: 3px; background: rgb(11, 16, 32) }</style><div class="w">${TALL}${WORDS}</div>`,
    ],
    [
      "a white layer behind both",
      `<div style="position: relative"><div style="position: absolute; inset: 0; background: rgb(250, 250, 250)"></div>${TALL}${WORDS}</div>`,
    ],
    [
      "a white layer fixed to the window",
      `<div style="position: fixed; inset: 0; background: rgb(250, 250, 250)"></div>${TALL}${WORDS}`,
    ],
  ])("fails light words at once with %s", async (_, page) => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>${page}`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

    expect(seen).toStrictEqual([["t:certain"], ["t:certain"], ["t:certain"]]);
  });

  const SKY =
    "background: linear-gradient(rgb(0, 196, 255) 10%, rgb(0, 79, 153) 92%)";
  const HEADING = `<h2 id="t" style="margin: 0; font: 32px/40px Arial; color: ${WHITE}">Your child's learning success</h2>`;
  const HERO = `<section style="padding: 60px 40px 200px; ${SKY}">PICTURE${HEADING}</section>`;
  const FULL_WIDTH = "display: block; width: 400px";

  const withImage = async (page: string, look: string): Promise<string[][]> => {
    const key = `photo-late-${crypto.randomUUID()}-png`;

    document.body.innerHTML = page.replace(
      "PICTURE",
      `<img alt="" src="/__pomitka/hold/${key}" style="${look}">`
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const before = tiers();

    await fetch(`/__pomitka/release/${key}`);
    await document.querySelector("img")?.decode();
    await twoFrames();
    await settle(engine);

    return [before, tiers()];
  };

  it.each<[string, string, string]>([
    ["on its own (abcmouse.com)", "PICTURE", FULL_WIDTH],
    [
      "in a row that scrolls sideways",
      '<div style="display: flex; overflow-x: auto">PICTURE</div>',
      FULL_WIDTH,
    ],
    [
      "with a border and padding",
      "PICTURE",
      `${FULL_WIDTH}; padding: 4px; border: 1px solid`,
    ],
    [
      "in a link whose height has no effect",
      '<a href="#x" style="height: 20px">PICTURE</a>',
      FULL_WIDTH,
    ],
    ["hidden until it loads", "PICTURE", `${FULL_WIDTH}; visibility: hidden`],
  ])(
    "asks about a white heading on a gradient while an image above it has no height yet, then passes it: %s",
    async (_, box, look) => {
      await expect(
        withImage(HERO.replace("PICTURE", box), look)
      ).resolves.toStrictEqual([["t:review"], []]);
    }
  );

  it.each<[string, (img: Element) => void]>([
    [
      "is removed",
      (img) => {
        img.remove();
      },
    ],
    [
      "goes with its wrapper",
      (img) => {
        img.parentElement?.replaceChildren();
      },
    ],
    [
      "moves out of the gradient",
      (img) => {
        document.body.append(img);
      },
    ],
    [
      "loses its address",
      (img) => {
        img.removeAttribute("src");
      },
    ],
    [
      "fails to load",
      (img) => {
        img.setAttribute("src", "data:image/png,broken");
      },
    ],
  ])(
    "asks about a white heading while an image above it loads, then fails it when the image %s",
    async (_, change) => {
      const key = `photo-gone-${crypto.randomUUID()}-png`;

      document.body.innerHTML = HERO.replace(
        "PICTURE",
        `<div><div><img alt="" src="/__pomitka/hold/${key}" style="${FULL_WIDTH}"></div></div>`
      );

      engine = await audit("aa", [contrast]);
      await settle(engine);

      const before = tiers();

      for (const img of document.querySelectorAll("img")) {
        change(img);
      }

      await twoFrames();

      await expect
        .poll(async () => {
          await engine?.flushNow();

          return [before, tiers()];
        })
        .toStrictEqual([["t:review"], [REPLAYS ? "t:certain" : "t:review"]]);

      await fetch(`/__pomitka/release/${key}`);
    }
  );

  const LAZY_IMAGE = `<img class="lazyload" alt="" data-src="/photo.png" style="${FULL_WIDTH}">`;

  it.each<[string, string]>([
    ["right above it", HERO.replace("PICTURE", LAZY_IMAGE)],
    [
      "that shows a pixel for now",
      HERO.replace(
        "PICTURE",
        LAZY_IMAGE.replace(
          "data-src",
          'src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" data-src'
        ).replace("width: 400px", "max-width: 100%")
      ),
    ],
    [
      "in a picture",
      HERO.replace(
        "PICTURE",
        `<picture><source data-srcset="/photo.webp">${LAZY_IMAGE.replace('data-src="/photo.png"', "")}</picture>`
      ),
    ],
    [
      "in one panel with it that fills a section of fixed height",
      `<section style="position: relative; height: 600px; ${SKY}"><div style="position: absolute; inset: 0; padding: 60px 40px">${LAZY_IMAGE}${HEADING}</div></section>`,
    ],
    [
      "below it in a section that centers both",
      `<section style="display: flex; flex-direction: column; justify-content: center; height: 600px; background: linear-gradient(rgb(0, 79, 153) 25%, rgb(0, 196, 255) 45%)">${HEADING}${LAZY_IMAGE}</section>`,
    ],
  ])(
    "asks about a white heading while a lazy script has not set the address of an image %s",
    async (_, page) => {
      document.body.innerHTML = page;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(tiers()).toStrictEqual(["t:review"]);
    }
  );

  it("fails a white heading once the image a lazy script loads above it is broken", async () => {
    document.body.innerHTML = HERO.replace("PICTURE", LAZY_IMAGE);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const before = tiers();

    document
      .querySelector("img")
      ?.setAttribute("src", "/__pomitka/none/photo.png");

    await expect
      .poll(async () => {
        await engine?.flushNow();

        return [before, tiers()];
      })
      .toStrictEqual([["t:review"], [REPLAYS ? "t:certain" : "t:review"]]);
  });

  it("wakes two engines that wait for the same image", async () => {
    document.body.innerHTML = HERO.replace("PICTURE", LAZY_IMAGE);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const second = await audit("aa", [contrast]);

    await settle(second);
    document.querySelector("img")?.remove();
    await twoFrames();
    await settle(engine);
    await settle(second);

    const seen = [engine, second].map((run) =>
      [...run.issues.values()].map(({ tier }) => tier)
    );

    second.stop();

    const last = REPLAYS ? "certain" : "review";

    expect(seen).toStrictEqual([[last], [last]]);
  });

  it.each<[string, string, string]>([
    [
      "an image that keeps its room",
      HERO,
      `${FULL_WIDTH}; aspect-ratio: 40 / 1`,
    ],
    [
      "an inline image with a height from a stylesheet",
      `<style>img { height: 3px } section { line-height: 0 }</style>${HERO}`,
      "width: 10px",
    ],
    [
      "an image that fills a box with a ratio",
      HERO.replace(
        "PICTURE",
        '<div style="aspect-ratio: 40 / 1; width: 400px">PICTURE</div>'
      ),
      "display: block; width: 100%; height: 100%; object-fit: cover",
    ],
    [
      "an image out of the flow",
      HERO,
      "position: absolute; width: 20px; right: 0; top: 0",
    ],
    [
      "an image outside the gradient",
      `${HERO.replace("PICTURE", "")}<div>PICTURE</div>`,
      FULL_WIDTH,
    ],
    [
      "an image in a box of fixed height away from the text",
      HERO.replace("PICTURE", '<div style="height: 2px">PICTURE</div>'),
      "display: block; width: 10px",
    ],
    [
      "gray words on a light layer",
      `<style>.c { position: relative } .c::before { content: ""; position: absolute; inset: 0; background: linear-gradient(white, rgb(244, 244, 244)) } .c > * { position: relative }</style><div class="c">PICTURE<p id="t" style="color: rgb(187, 187, 187)">Gray words</p></div>`,
      FULL_WIDTH,
    ],
    [
      "every tone too light",
      HERO.replace(
        SKY,
        "background: linear-gradient(white, rgb(240, 240, 240))"
      ),
      FULL_WIDTH,
    ],
    [
      "one plain color",
      HERO.replace(SKY, "background: rgb(0, 196, 255)"),
      FULL_WIDTH,
    ],
  ])(
    "fails a white heading at once while an image loads: %s",
    async (_, page, look) => {
      const styled = !page.includes(SKY);
      const tier = REPLAYS || styled ? "t:certain" : "t:review";

      await expect(withImage(page, look)).resolves.toStrictEqual([
        [tier],
        [tier],
      ]);
    }
  );

  it("fails light words above a section on screen that a decoration hangs out of", async () => {
    document.body.innerHTML = `<div style="position: relative; background: linear-gradient(rgb(255, 255, 255), rgb(241, 245, 249))">${WORDS}
      <section style="position: relative; content-visibility: auto; contain-intrinsic-size: auto 600px"><div style="height: 600px"></div><div style="position: absolute; bottom: -120px; width: 300px; height: 300px"></div></section></div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(tiers()).toStrictEqual(["t:certain"]);
  });

  it.each([
    [
      "that starts with a style element, as on pulsetto.tech",
      `<style></style><div style="position: relative; height: 700px; ${NAVY}"><div style="position: absolute; inset: 0"></div><p id="t" style="position: relative; margin: 0; color: ${DIM}">What changes for you</p></div>`,
    ],
    [
      "with a slide past its side, as on airbus.com",
      `<div style="position: relative; overflow-x: auto; height: 700px; background: ${WHITE}"><p id="t" style="position: absolute; left: 110%; margin: 0; width: 200px; color: rgb(170, 170, 170)">What changes for you</p></div>`,
    ],
    [
      "with a list that scrolls on past its end, as on lalsace.fr",
      `<div style="overflow-y: auto; height: 300px; background: ${WHITE}"><div style="height: 1200px"></div><p id="t" style="margin: 0; color: rgb(170, 170, 170)">What changes for you</p></div>`,
    ],
  ])(
    "keeps failing words in a section %s, once it scrolls away",
    async (_name, html) => {
      document.body.innerHTML = `<section style="content-visibility: auto; contain-intrinsic-size: auto 900px">${html}</section><div style="height: 9000px"></div>`;

      engine = await audit("aa", [contrast]);

      await expect(scrolledTo(1)).resolves.toStrictEqual(["t:certain"]);

      await scrolledTo(8000);
      document.querySelector("#t")?.append(" and more");

      await expect(scrolledTo(8000)).resolves.toStrictEqual(["t:certain"]);
      await expect(scrolledTo(0)).resolves.toStrictEqual(["t:certain"]);
    }
  );

  it("asks again when a section it has seen grows out of view", async () => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
      <div style="${FADE}"><section style="content-visibility: auto; contain-intrinsic-size: auto 40px"><div id="feed" style="min-height: 300px"></div></section>${WORDS}<div style="height: 60px"></div></div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);
    await scrolledTo(BELOW);
    await scrolledTo(0);

    document
      .querySelector("#feed")
      ?.insertAdjacentHTML("beforeend", '<div style="height: 1800px"></div>');

    await settle(engine);

    const seen = [tiers(), await scrolledTo(BELOW)];

    expect(seen).toStrictEqual([["t:review"], []]);
  });

  it("fails light words once a section turns out as tall as its placeholder", async () => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
      <div style="background: linear-gradient(rgb(255, 255, 255) 90%, rgb(0, 0, 0) 99%)">
        <section style="content-visibility: auto; contain-intrinsic-size: auto 1800px"><div style="height: 1800px"></div></section>${WORDS}<div style="height: 20px"></div></div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

    expect(seen).toStrictEqual([["t:review"], ["t:certain"], ["t:certain"]]);
  });
});
