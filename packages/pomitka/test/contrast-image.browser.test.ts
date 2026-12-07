import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const blobUrl = (parts: BlobPart[], type: string): string =>
  URL.createObjectURL(new Blob(parts, { type }));

const svgUrl = (body: string): string =>
  blobUrl(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">${body}</svg>`,
    ],
    "image/svg+xml"
  );

const WHITE_RECT = '<rect width="10" height="10" fill="#fff"/>';

const pngBytes = async (
  fill: string,
  size = 4
): Promise<Uint8Array<ArrayBuffer>> => {
  const canvas = new OffscreenCanvas(size, size);
  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = fill;
    paint.fillRect(0, 0, size, size);
  }

  const blob = await canvas.convertToBlob({ type: "image/png" });

  return new Uint8Array(await blob.arrayBuffer());
};

const apngUrl = async (): Promise<string> => {
  const png = await pngBytes("#fff");
  const header = png.subarray(0, 33);
  const actl = Uint8Array.of(
    0,
    0,
    0,
    8,
    97,
    99,
    84,
    76,
    0,
    0,
    0,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
  );

  return blobUrl([header, actl, png.subarray(33)], "image/png");
};

const animatedWebpUrl = (): string => {
  const bytes = new Uint8Array(30);

  const ascii = (text: string, at: number): void => {
    bytes.set(new TextEncoder().encode(text), at);
  };

  ascii("RIFF", 0);
  ascii("WEBP", 8);
  ascii("VP8X", 12);
  bytes[20] = 2;

  return blobUrl([bytes], "image/webp");
};

const gifUrl = (): string =>
  blobUrl(
    [
      Uint8Array.of(
        71,
        73,
        70,
        56,
        57,
        97,
        1,
        0,
        1,
        0,
        128,
        0,
        0,
        255,
        255,
        255,
        0,
        0,
        0,
        44,
        0,
        0,
        0,
        0,
        1,
        0,
        1,
        0,
        0,
        2,
        2,
        68,
        1,
        0,
        59
      ),
    ],
    "image/gif"
  );

const verdict = (engine: Engine): string => {
  const el = document.querySelector("[data-probe]");
  const issue = [...engine.issues.values()].find(
    (item) => item.el === el && item.rule === "contrast"
  );

  return issue?.tier ?? "pass";
};

const onBody = (url: string, size = ""): string =>
  `<style>body { background: rgb(255, 255, 255) url("${url}") ${size}; }</style>
   <p data-probe style="margin: 20px; color: rgb(0, 0, 0); font: 16px sans-serif">Text on an image</p>`;

describe("contrast on background images", () => {
  let engines: Engine[] = [];

  afterEach(() => {
    for (const engine of engines) {
      engine.stop();
    }

    engines = [];
    document.body.replaceChildren();
  });

  const check = async (html: string): Promise<Engine> => {
    document.body.innerHTML = html;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    return engine;
  };

  it("reads a still svg and a still png", async () => {
    expect(verdict(await check(onBody(svgUrl(WHITE_RECT))))).toBe("pass");

    const png = blobUrl([await pngBytes("#fff")], "image/png");

    expect(verdict(await check(onBody(png)))).toBe("pass");
  });

  it.each([
    [
      "an svg with a SMIL animation",
      () =>
        svgUrl(
          '<rect width="10" height="10" fill="#fff"><animate attributeName="fill" values="#fff;#000" dur="2s" repeatCount="indefinite"/></rect>'
        ),
      "",
    ],
    [
      "an svg with a CSS animation",
      () =>
        svgUrl(
          `<style>@keyframes dark { to { fill: #000; } } rect { animation: dark 2s infinite; }</style>${WHITE_RECT}`
        ),
      "",
    ],
    [
      "an svg whose media query depends on its drawn size",
      () =>
        svgUrl(
          `<style>@media (min-width: 300px) { rect { fill: #000; } }</style>${WHITE_RECT}`
        ),
      "0 0 / 100% 100%",
    ],
    ["a gif", gifUrl, ""],
    ["an animated png", apngUrl, ""],
    ["an animated webp", animatedWebpUrl, ""],
  ])("does not read %s", async (_, url, size) => {
    expect(verdict(await check(onBody(await url(), size)))).toBe("review");
  });
});
