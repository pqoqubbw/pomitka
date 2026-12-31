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
  ])("%s", async (_name, parts) => {
    document.body.innerHTML = card(parts);
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
