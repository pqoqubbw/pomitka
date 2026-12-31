import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const AT = "position: absolute; right: 20px; bottom: 20px";

const heart = (expected: string, style: string): string =>
  `<button data-expect="${expected}" aria-label="Add to wishlist" style="width: 20px; height: 20px; border: 0; padding: 0; background: #fff; ${style}"></button>`;

const card = (parts: string): string =>
  `<section style="position: relative; width: 200px; height: 200px"><a href="/chair" aria-label="Chair" style="position: relative; display: block; height: 200px; background: #ddd"></a>${parts}</section>`;

const badge = (style: string): string =>
  `<span style="position: absolute; background: #c00; color: #fff; ${style}">New</span>`;

const onRim = (turn: number): string => {
  const [x, y] = [Math.cos(turn), Math.sin(turn)].map(
    (side) => 120 + side * 108 - 10
  );

  return `position: absolute; left: ${x}px; top: ${y}px`;
};

describe("a small button on top of a photo link", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    [
      "fails when a badge covers another corner of the photo (zenzeroshop.it)",
      `${badge("left: 0; top: 0; width: 60px; height: 20px")}${heart("target:certain", AT)}`,
    ],
    [
      "fails when a transparent wrapper hugs it",
      `${badge("left: 0; top: 0; width: 60px; height: 20px")}<div style="${AT}">${heart("target:certain", "display: block")}</div>`,
    ],
    [
      "asks when a panel lies between it and the photo",
      `${badge("right: 0; bottom: 0; width: 60px; height: 60px")}${heart("target:review", AT)}`,
    ],
    [
      "passes when a wide transparent wrapper takes the clicks around it",
      `<div style="${AT}; padding: 12px">${heart("", "display: block")}</div>`,
    ],
    [
      "passes in the middle of a round wrapper",
      `<div style="${AT}; padding: 6px; border-radius: 50%">${heart("", "display: block")}</div>`,
    ],
    [
      "fails at the rim of a round wrapper",
      `<div style="${AT}; padding: 4px 4px 20px 20px; border-radius: 50%">${heart("target:certain", "display: block")}</div>`,
    ],
    [
      "fails when the wide wrapper lets the clicks through",
      `<div style="${AT}; padding: 12px; pointer-events: none">${heart("target:certain", "display: block; pointer-events: auto")}</div>`,
    ],
    [
      "fails when the wide wrapper lies under the photo",
      `<div style="margin: -60px 0 0 100px; padding: 20px">${heart("target:certain", "position: relative; display: block")}</div>`,
    ],
    [
      "fails when the wide wrapper is hidden and only the button shows",
      `<div style="${AT}; padding: 12px; visibility: hidden">${heart("target:certain", "display: block; visibility: visible")}</div>`,
    ],
    [
      "asks when a tight box cuts the wide wrapper",
      `<div style="${AT}; width: 20px; height: 20px; overflow: hidden"><div style="padding: 12px; margin: -12px">${heart("target:review", "display: block")}</div></div>`,
    ],
    [
      "asks when a clip path cuts the wide wrapper",
      `<div style="${AT}; clip-path: inset(12px)"><div style="padding: 12px">${heart("target:review", "display: block")}</div></div>`,
    ],
    [
      "fails when one corner of the wide wrapper is round",
      `<div style="${AT}; padding: 20px 2px 2px 20px; border-radius: 0 0 24px 0">${heart("target:certain", "display: block")}</div>`,
    ],
    [
      "asks when the wide wrapper scrolls",
      `<div style="${AT}; width: 44px; height: 44px; overflow: auto; scrollbar-width: none"><div style="padding: 12px; height: 100px">${heart("target:review", "display: block")}</div></div>`,
    ],
    [
      "asks when a pseudo-element of the wrapper takes the clicks",
      `<style>.hood::before { content: ""; position: absolute; inset: -8px }</style>${badge("left: 0; top: 0; width: 60px; height: 20px")}<div class="hood" style="${AT}">${heart("target:review", "display: block; position: relative")}</div>`,
    ],
    [
      "passes when the link lets the clicks through (retext.ai)",
      `<style>section > a { pointer-events: none }</style>${badge("left: 0; top: 0; width: 60px; height: 20px")}${heart("", AT)}`,
    ],
    [
      "asks when only a pseudo-element of the link takes the clicks",
      `<style>section > a { pointer-events: none } section > a::after { content: ""; position: absolute; inset: 0; pointer-events: auto }</style>${heart("target:review", AT)}`,
    ],
    [
      "asks when a raised pseudo-element of the link may lie over the wrapper",
      `<style>section > a::after { content: ""; display: block; position: relative; z-index: 3; height: 200px } section > a { position: static !important }</style><div style="${AT}; padding: 12px">${heart("target:review", "display: block")}</div>`,
    ],
    [
      "asks beside the empty corner of a round link",
      `<style>section > a { width: 100px; height: 100px !important; border-radius: 50% }</style>${heart("target:review", "position: absolute; left: -10px; top: 90px")}`,
    ],
    [
      "fails on the curve of a round link",
      `<style>section > a { width: 100px; height: 100px !important; border-radius: 50% }</style>${heart("target:certain", "position: absolute; left: 0; top: 75px")}`,
    ],
    [
      "fails when a wrapper leaves half a pixel of the circle on each side",
      `<div style="${AT}; padding: 2px">${heart("target:certain", "display: block; width: 19px; height: 19px")}</div>`,
    ],
    [
      "passes when the button itself covers the only corner it reaches",
      `<style>section > a { width: 100px; height: 100px !important }</style>${heart("", "position: absolute; left: 97px; top: 97px")}`,
    ],
    [
      "fails when the wrapper only has an underline moved into place",
      `<style>.line::after { content: ""; position: absolute; left: 50%; bottom: -2px; width: 10px; height: 2px; transform: translateX(-50%) }</style><div class="line" style="${AT}">${heart("target:certain", "display: block")}</div>`,
    ],
    [
      "fails when the wrapper only has a background behind its content",
      `<style>.back::before { content: ""; position: absolute; inset: 0; z-index: -1 }</style><div class="back" style="${AT}; z-index: 1">${heart("target:certain", "display: block")}</div>`,
    ],
    [
      "passes when a gradient that lets clicks through lies on the photo",
      `<style>section > a::after { content: ""; position: absolute; inset: 0; pointer-events: none }</style><div style="${AT}; padding: 12px">${heart("", "display: block")}</div>`,
    ],
  ])("%s", async (_name, parts) => {
    document.body.innerHTML = card(parts);
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails beside a wide round link", async () => {
    document.body.innerHTML = [7, 22, 37, 52, 67, 82]
      .map(
        (degrees) =>
          `<section style="position: relative; width: 240px; height: 240px"><a href="/${degrees}" aria-label="Chair ${degrees}" style="position: absolute; inset: 20px; border-radius: 50%"></a>${heart("target:certain", onRim((degrees * Math.PI) / 180)).replace("wishlist", String(degrees))}</section>`
      )
      .join("");

    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([0, 30])(
    "asks beside a photo in a panel that is scrolled by %i pixels",
    async (top) => {
      document.body.innerHTML = `<section style="position: relative; width: 200px; height: 200px"><div style="height: 200px; overflow: auto"><div style="height: 600px; padding-top: 20px"><a href="/chair" aria-label="Chair" style="display: block; height: 60px"></a></div></div><div style="position: absolute; right: 20px; top: 36px; padding: 12px 12px 0">${heart("target:review", "display: block")}</div></section>`;
      document.querySelector("section > div")?.scrollTo({ top });
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([0, 45, 60])(
    "fails in a round panel that is scrolled by %i pixels",
    async (top) => {
      document.body.innerHTML = `<section style="height: 120px; overflow: auto; border-radius: 24px"><div style="height: 400px; padding-top: 30px"><div style="display: flex">${heart("target:certain", "")}<a href="/chair" aria-label="Chair" style="width: 100px; height: 32px"></a></div></div></section>`;
      document.querySelector("section")?.scrollTo({ top });
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );
});
