import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const REVIEW = 'data-expect="contrast:review"';

const scene = (
  layer: string,
  expects: string,
  { color = "#f8fafc", floor = "" } = {}
): string => `
  <section style="position: relative; height: 2000px; background: #1f2c42">
    <div style="position: sticky; top: 0; height: 500px; background: #1f2c42">${layer}</div>
    <div style="position: absolute; left: 0; right: 0; top: 0; height: 300px; ${floor}">
      <p style="margin: 200px 80px 0; font: 14px Arial; color: ${color}" ${expects}>Some words here</p>
    </div>
  </section>`;

const GRAY = '<div style="height: 100%; background: #999"></div>';

const DRAWN =
  '<svg viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice" style="display: block; width: 100%; height: 100%"><rect width="64" height="64" fill="#999"/></svg>';

describe("text over a sticky layer of its own section", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    ["asks about a layer with a lighter box", scene(GRAY, REVIEW)],
    ["asks about a layer with a drawing", scene(DRAWN, REVIEW)],
    [
      "asks when a fade starts over the layer",
      scene(GRAY, REVIEW, {
        floor:
          "background-image: linear-gradient(rgb(31, 44, 66), rgba(255, 255, 255, 0))",
      }),
    ],
    [
      "passes over a layer with the color of the section",
      scene("", 'data-expect=""'),
    ],
    [
      "passes on an opaque panel over the layer",
      scene(GRAY, 'data-expect=""', { floor: "background: #1f2c42" }),
    ],
    [
      "asks about a layer with a negative z-index inside an isolated section",
      `<section style="position: relative; z-index: 0; height: 1600px; background: #1f2c42">
        <div style="position: sticky; top: 0; z-index: -1; height: 400px">${GRAY}</div>
        <div style="margin-top: -300px; padding: 0 80px"><p style="font: 14px Arial; color: #f8fafc" ${REVIEW}>Some words here</p></div>
      </section>`,
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
