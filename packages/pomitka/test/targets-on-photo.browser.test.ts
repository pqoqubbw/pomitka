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
      "asks at the rim of a round wrapper",
      `<div style="${AT}; padding: 4px 4px 20px 20px; border-radius: 50%">${heart("target:review", "display: block")}</div>`,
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
      "asks when one corner of the wide wrapper is round",
      `<div style="${AT}; padding: 20px 2px 2px 20px; border-radius: 0 0 24px 0">${heart("target:review", "display: block")}</div>`,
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
      "asks when the link lets the clicks through",
      `<style>section > a { pointer-events: none }</style>${badge("left: 0; top: 0; width: 60px; height: 20px")}${heart("target:review", AT)}`,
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
      "asks beside the empty corner of a round card",
      `<style>section { overflow: hidden; border-radius: 100px }</style>${heart("target:review", "position: absolute; left: 0; top: 180px")}`,
    ],
  ])("%s", async (_name, parts) => {
    document.body.innerHTML = card(parts);
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
