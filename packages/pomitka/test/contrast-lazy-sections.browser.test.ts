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

const every = (id: string, tier: string): string[] =>
  Array.from({ length: 12 }, (_, index) => `${id}${index}:${tier}`);

const NAVY = "background: rgb(0, 16, 47)";
const WHITE = "rgb(255, 255, 255)";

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

  it.each<[string, string, string[]]>([
    [
      "passes light links on the footer's own fill (cynet.com)",
      `<footer style="${LAZY} ${NAVY}">${lines("a", WHITE)}</footer>`,
      [],
    ],
    [
      "fails dark links on the footer's own fill",
      `<footer style="${LAZY} ${NAVY}">${lines("a", "rgb(51, 68, 85)")}</footer>`,
      every("a", "certain"),
    ],
    [
      "passes light links on the fill of a wrapper",
      `<div style="${NAVY}"><footer style="${LAZY}">${lines("a", WHITE)}</footer></div>`,
      [],
    ],
    [
      "judges each of three sections that follow each other on its own fill",
      `<section style="${LAZY} ${NAVY}">${lines("a", WHITE)}</section>
       <section style="${LAZY} background: rgb(255, 255, 255)">${lines("b", "rgb(34, 34, 34)")}</section>
       <section style="${LAZY} ${NAVY}">${lines("c", WHITE)}</section>`,
      [],
    ],
    [
      "passes dark links above a dark footer",
      `<section style="${LAZY}">${lines("a", "rgb(34, 34, 34)")}</section>
       <footer style="${NAVY}; color: rgb(255, 255, 255)"><p id="end">All rights reserved</p></footer>`,
      [],
    ],
  ])("%s, before and after it scrolls into view", async (_, html, rows) => {
    document.body.innerHTML = `<div style="margin: 0 0 4000px"></div>${html}`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const before = tiers();

    scrollTo(0, document.documentElement.scrollHeight);
    await twoFrames();
    scrollTo(0, document.documentElement.scrollHeight);
    await twoFrames();
    await settle(engine);

    expect([before, tiers()]).toStrictEqual([rows, rows]);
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
});
