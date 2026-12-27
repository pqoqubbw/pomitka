import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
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
    [...(engine?.issues.values() ?? [])].map(
      ({ el, tier }) => `${el.id}:${tier}`
    );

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
      [...rows("certain", 0, 2), ...rows("review", 2)],
      rows("certain"),
    ],
    [
      "asks about light links on the fill of a wrapper, then passes them",
      `<div style="${NAVY}"><footer style="${LAZY}">${lines("a", WHITE)}</footer></div>`,
      rows("review", 2),
      [],
    ],
    [
      "asks about dim links on the fill of a wrapper, then fails them",
      `<div style="${NAVY}"><footer style="${LAZY}">${lines("a", DIM)}</footer></div>`,
      [...rows("certain", 0, 2), ...rows("review", 2)],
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
      rows("review", 2),
      [],
    ],
    [
      "keeps no early verdict for text in a sticky box",
      `<section style="${LAZY} ${NAVY}"><div style="position: sticky; top: 0">${lines("a", DIM)}</div></section>`,
      [...rows("certain", 0, 2), ...rows("review", 2)],
      rows("certain"),
    ],
    [
      "asks about dim links in three clear sections of a dark page, then fails them",
      `<main style="${NAVY}">${["a", "b", "c"].map((id) => `<section style="${LAZY}">${lines(id, DIM)}</section>`).join("")}</main>`,
      ["a", "b", "c"].flatMap((id) =>
        [...rows("certain", 0, 2), ...rows("review", 2)].map((row) =>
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
      rows("review"),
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

  it("fails words after a section that spills over them (thenetworktools.com)", async () => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
      <section style="${LAZY}">${lines("a", DARK)}<div style="height: 900px; border: 1px solid ${DARK}; background: rgba(0, 0, 0, 0.02)"></div></section>
      <footer style="background: rgb(245, 246, 248)">${lines("b", "rgb(115, 115, 115)")}</footer>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const failed = rows("certain").map((row) => row.replace("a", "b"));
    const seen = [tiers(), await scrolledTo(BELOW), await scrolledTo(0)];

    expect(seen).toStrictEqual([failed, failed, failed]);
  });

  it.each<[string, string, string]>([
    [
      "out of the flow",
      "position: relative; height: 500px",
      `<section style="${LAZY} position: absolute; inset: 0 0 auto"><div style="height: 500px; ${NAVY}"></div></section>`,
    ],
    [
      "in a wrapper with a height of its own",
      "",
      `<div style="height: 160px"><section style="${LAZY}"><div style="height: 500px; ${NAVY}"></div></section></div>`,
    ],
    [
      "in the same cell of a grid",
      "display: grid; height: 500px",
      `<section style="${LAZY} grid-area: 1 / 1; align-self: start"><div style="height: 500px; ${NAVY}"></div></section>`,
    ],
  ])(
    "asks about light words a section grows under: one %s",
    async (_, wrapper, section) => {
      document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>
        <div style="${wrapper}">${section}<p id="t" style="position: relative; grid-area: 1 / 1; align-self: end; margin: 200px 0 0; color: ${WHITE}">Onboarding meeting</p></div>`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(tiers()).toStrictEqual(["t:review"]);
    }
  );
});
