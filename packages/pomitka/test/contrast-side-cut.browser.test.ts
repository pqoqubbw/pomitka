import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const photo = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 600;
  canvas.height = 320;

  const brush = canvas.getContext("2d");

  if (brush === null) {
    throw new Error("no 2d context");
  }

  brush.fillStyle = "#142018";
  brush.fillRect(0, 0, 600, 320);

  return canvas.toDataURL();
};

const page = (style: string, expects: string, color: string): string =>
  `<div style="position: relative; width: 390px; height: 400px; background: #0b0f0c">
    <div style="position: absolute; inset: 0; z-index: 0; overflow: hidden; display: flex; justify-content: center"><img alt="" src="${photo()}" style="flex: none; width: 900px"></div>
    <div style="${style}">
      <div style="width: 900px; height: 10px"></div>
      <p data-expect="${expects}" data-expect-webkit="contrast:review" style="position: relative; z-index: 1; margin: 0; color: ${color}; font: 16px/24px Arial">Features</p>
    </div>
  </div>`;

describe("a box that cuts wide content at its sides", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    {
      html: page("overflow-x: hidden", "", "#ccc"),
      name: "passes over a page photo, because nothing scrolls (reka-ui.com)",
    },
    {
      html: page("overflow-x: hidden", "contrast:certain", "#4a554d"),
      name: "fails low text over a page photo",
    },
    {
      html: page("overflow-x: hidden; height: 20px", "contrast:review", "#ccc"),
      name: "asks when the box does scroll down",
    },
  ])("$name", async ({ html }) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
