import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FAILS = 'data-expect="contrast:certain"';

const field = (mark: string, ink: string, style = ""): string => `
  <div class="field"><input ${mark} aria-label="Name" value="Hello World" style="color: ${ink}; ${style}"></div>`;

const outlined = (
  mark: string,
  ink: string,
  { legend = "Read only", line = "rgba(0, 0, 0, 0.23)" } = {}
): string => `
  <div style="position: relative; width: 222px; margin: 24px">
    <label ${mark} style="position: absolute; left: 0; top: 0; z-index: 1; overflow: hidden; white-space: nowrap; transform: translate(14px, -9px) scale(0.75); transform-origin: top left; font: 16px/23px Arial; color: ${ink}">Read only</label>
    <div style="position: relative; height: 56px">
      <fieldset aria-hidden="true" style="position: absolute; inset: -5px 0 0; min-width: 0; margin: 0; padding: 0 8px; overflow: hidden; border: 1px solid ${line}; border-radius: 4px; pointer-events: none">
        ${legend === "" ? "" : `<legend style="width: auto; height: 11px; padding: 0; overflow: hidden; font: 12px/23px Arial; white-space: nowrap; visibility: hidden"><span style="display: inline-block; padding: 0 5px">${legend}</span></legend>`}
      </fieldset>
    </div>
  </div>`;

describe("contrast beside the lines of a form field", () => {
  let engine: Engine | null = null;

  const wrong = async (html: string): Promise<string[]> => {
    document.body.innerHTML = `
      <style>
        .field { position: relative; display: flex; width: 222px; height: 56px; margin: 24px; background: rgba(0, 0, 0, 0.06) }
        .field::before, .field::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; border-bottom: 1px solid rgba(0, 0, 0, 0.42); pointer-events: none }
        .field::after { border-bottom: 2px solid rgb(25, 118, 210); transform: scaleX(0) }
        .field input { box-sizing: content-box; width: 198px; height: 23px; margin: 0; border: 0; padding: 25px 12px 8px; background: none; font: 16px/23px Arial }
      </style>
      <div style="padding: 24px; background: rgb(255, 255, 255)">${html}</div>`;

    engine = await audit("aa", [contrast]);

    return mismatches(engine, "aa");
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("judges a filled field above the line at its bottom edge (mui.com)", async () => {
    await expect(
      wrong(
        field("", "rgba(0, 0, 0, 0.87)") + field(FAILS, "rgb(153, 153, 153)")
      )
    ).resolves.toStrictEqual([]);
  });

  it.each(["font-stretch: 150%", "font-variation-settings: 'wdth' 150"])(
    "asks about words of a width a canvas cannot measure (%s)",
    async (font) => {
      await expect(
        wrong(
          `<div style="position: relative; width: 120px"><input data-expect="contrast:review" aria-label="Search" value="Search the docs" style="box-sizing: border-box; width: 120px; height: 30px; margin: 0; padding: 0 4px; border: 0; background: rgb(255, 255, 255); color: rgb(102, 102, 102); font: 14px Arial; ${font}"><i style="position: absolute; right: 4px; top: 0; width: 6px; height: 30px; background: rgba(0, 0, 0, 0.5)"></i></div>`
        )
      ).resolves.toStrictEqual([]);
    }
  );

  it("asks only when the line runs through the value", async () => {
    await expect(
      wrong(
        field(
          'data-expect="contrast:review"',
          "rgb(100, 100, 100)",
          "padding: 40px 12px 0"
        ) +
          field("", "rgb(100, 100, 100)", "height: 32px; padding: 24px 12px 0")
      )
    ).resolves.toStrictEqual([]);
  });

  it("judges a label in the notch that the legend cuts into the outline (mui.com)", async () => {
    await expect(
      wrong(
        outlined("", "rgba(0, 0, 0, 0.6)") +
          outlined("", "rgb(102, 102, 102)", { line: "rgb(0, 0, 0)" }) +
          outlined(FAILS, "rgb(170, 170, 170)")
      )
    ).resolves.toStrictEqual([]);
  });

  it("asks when the outline has no notch, or one shorter than the label", async () => {
    const asks = 'data-expect="contrast:review"';
    const line = "rgb(0, 0, 0)";

    await expect(
      wrong(
        outlined(asks, "rgb(102, 102, 102)", { legend: "", line }) +
          outlined(asks, "rgb(102, 102, 102)", { legend: "Re", line })
      )
    ).resolves.toStrictEqual([]);
  });
});
