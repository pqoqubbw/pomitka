import { describe, expect, it } from "vitest";

import { filterGrowth } from "../src/core/svg-growth";

const svg = (body: string, attrs = ""): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${attrs}><defs><filter id="b"><feGaussianBlur stdDeviation="2"/></filter></defs>${body}</svg>`;

const STALL_MS = 500;

const BLURRED = '<rect width="10" height="10" filter="url(#b)"/>';

describe("how much an SVG file enlarges its filtered shapes", () => {
  it.each([
    ["a filtered shape", BLURRED, 1],
    ["a shape filtered in its style", '<rect style="filter:url(#b)"/>', 1],
    ["a scaled group", `<g transform="scale(3)">${BLURRED}</g>`, 3],
    [
      "nested groups",
      `<g transform="scale(2)"><g transform="translate(5) scale(4 1)">${BLURRED}</g></g>`,
      8,
    ],
    ["compact numbers", `<g transform="translate(10-10)">${BLURRED}</g>`, 1],
    ["a flip", `<g transform="matrix(1 0 0-1 0 20)">${BLURRED}</g>`, 1],
    ["a skew", `<g transform="skewX(45)">${BLURRED}</g>`, 1.618],
    [
      "a scale on another shape",
      `<path transform="scale(40)" d="M0 0"/>${BLURRED}`,
      1,
    ],
    [
      "a pattern and a use beside the shape",
      `<pattern id="p"><use href="#i"/></pattern><image id="i"/>${BLURRED}`,
      1,
    ],
    [
      "a use of the shape",
      `<defs><g id="g">${BLURRED}</g></defs><use href="#g" transform="scale(5)"/>`,
      5,
    ],
    [
      "a use of a use",
      `<defs><g id="g">${BLURRED}</g><g id="h" transform="scale(2)"><use xlink:href="#g"/></g></defs><use href="#h" transform="scale(5)"/>`,
      10,
    ],
    [
      "a nested drawing",
      `<svg viewBox="0 0 10 10" width="70" height="40">${BLURRED}</svg>`,
      7,
    ],
    [
      "text without a transform",
      `<text style="text-transform:none">a</text>${BLURRED}`,
      1,
    ],
    [
      "a style without a transform, written with a space",
      `<style>.a { transform: none; }</style>${BLURRED}`,
      1,
    ],
    [
      "a prefixed filter in the style sheet",
      '<style>.a{-webkit-filter:url(#b)}</style><g transform="scale(9)"><rect class="a"/></g>',
      9,
    ],
    ["a remark", `<!-- <g transform="scale(9)"> -->${BLURRED}`, 1],
  ])("measures %s", (_, body, wants) => {
    expect(filterGrowth(svg(body))).toBeCloseTo(wants, 2);
  });

  it.each([
    [
      "a filter measured in shape sizes",
      `<filter id="c" primitiveUnits="objectBoundingBox"/>${BLURRED}`,
    ],
    ["a filtered shape in a pattern", `<pattern>${BLURRED}</pattern>`],
    [
      "a used shape in a pattern",
      `<defs><g id="g">${BLURRED}</g></defs><pattern><use href="#g"/></pattern>`,
    ],
    [
      "a filtered shape in a symbol with its own view",
      `<symbol viewBox="0 0 1 1">${BLURRED}</symbol>`,
    ],
    [
      "a transform in the style sheet",
      `<style>.a{transform:scale(9)}</style>${BLURRED}`,
    ],
    [
      "a transform in a style attribute",
      `<g style="transform:scale(9)">${BLURRED}</g>`,
    ],
    [
      "a nested drawing that a use enlarges",
      `<defs><svg id="v" viewBox="0 0 10 10" width="10" height="10">${BLURRED}</svg></defs><use href="#v" width="500" height="500"/>`,
    ],
    [
      "a filtered shape in a mask measured in box sizes",
      `<mask maskContentUnits="objectBoundingBox">${BLURRED}</mask>`,
    ],
    ["a use of itself", `<g id="g">${BLURRED}<use href="#g"/></g>`],
  ])("gives up on %s", (_, body) => {
    expect(filterGrowth(svg(body))).toBe(Number.POSITIVE_INFINITY);
  });

  it.each([
    ["letters", "a".repeat(130_000)],
    ["open tags", "<a ".repeat(40_000)],
    ["open remarks", "<!--".repeat(32_000)],
    ["quotes", '<a "'.repeat(32_000)],
    ["spaces", `<g transform="scale${" ".repeat(130_000)}">`],
  ])("reads a long run of %s without a stall", (_, body) => {
    const from = performance.now();

    filterGrowth(svg(`<g transform="${body.replaceAll('"', "")}"/>${body}`));

    expect(performance.now() - from).toBeLessThan(STALL_MS);
  });
});
