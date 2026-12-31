import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { createPomitka } from "../src";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, tallWindow } from "./helpers";
import { settle } from "./settle";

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

const WHITE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">${WHITE_RECT}</svg>`;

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

const MOVING_GIF =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7";

const verdict = (engine: Engine): string => {
  const el = document.querySelector("[data-probe]");
  const issue = [...engine.issues.values()].find(
    (item) => item.el === el && item.rule === "contrast"
  );

  return issue?.tier ?? "pass";
};

const onBody = (url: string, size = "", color = "rgb(0, 0, 0)"): string =>
  `<style>body { background: rgb(255, 255, 255) url("${url}") ${size}; }</style>
   <p data-probe style="margin: 20px; color: ${color}; font: 16px sans-serif">Text on an image</p>`;

const RECHECK = { interval: 100, timeout: 4000 };

const RELEASE_AFTER_MS = 1200;

const until = async (engine: Engine, want: string): Promise<string> => {
  await vi
    .waitFor(async () => {
      await engine.flushNow();

      if (verdict(engine) !== want) {
        throw new Error(`still ${verdict(engine)}`);
      }
    }, RECHECK)
    .catch(() => null);

  return verdict(engine);
};

describe("contrast on background images", () => {
  let engines: Engine[] = [];

  beforeAll(() => {
    performance.clearResourceTimings();
  });

  afterEach(async () => {
    for (const engine of engines) {
      engine.stop();
    }

    engines = [];
    document.body.replaceChildren();
    await fetch("/__pomitka/reset/image-");
  });

  const check = async (html: string): Promise<Engine> => {
    document.body.innerHTML = html;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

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
      "an svg that moves a shape with animateTransform",
      () =>
        svgUrl(
          '<rect width="10" height="10" fill="#fff"/><rect width="10" height="10" fill="#000" transform="translate(10 0)"><animateTransform attributeName="transform" type="translate" values="10 0;0 0" dur="2s" repeatCount="indefinite"/></rect>'
        ),
      "",
    ],
    [
      "an svg that moves a shape with animateMotion",
      () =>
        svgUrl(
          '<rect width="10" height="10" fill="#fff"/><rect x="10" width="10" height="10" fill="#000"><animateMotion path="M 0 0 H -10 Z" dur="2s" repeatCount="indefinite"/></rect>'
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
    [
      "an svg that embeds another image",
      () =>
        svgUrl(
          `${WHITE_RECT}<image href="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=" width="10" height="10"/>`
        ),
      "",
    ],
    ["a gif with two frames", () => MOVING_GIF, ""],
    ["an animated png", apngUrl, ""],
    ["an animated webp", animatedWebpUrl, ""],
  ])("does not read %s", async (_, url, size) => {
    expect(verdict(await check(onBody(await url(), size)))).toBe("review");
  });

  it("never fails dark text on the light grain of an svg", async () => {
    const grain = svgUrl(
      `<filter id="n"><feTurbulence baseFrequency="0.9"/></filter>${WHITE_RECT}<rect width="10" height="10" filter="url(#n)" opacity="0.1"/>`
    );

    expect(verdict(await check(onBody(grain)))).not.toBe("certain");
  });

  it("says nothing while an image loads and judges the text once it arrives", async () => {
    const key = `image-slow-${crypto.randomUUID()}`;

    document.body.innerHTML = onBody(
      `/__pomitka/hold/${key}`,
      "",
      "rgb(255, 255, 255)"
    );

    const engine = await audit("aa", [contrast]);
    const seen = new Set<string>();
    const stop = engine.subscribe(() => {
      seen.add(verdict(engine));
    });

    engines.push(engine);

    expect(verdict(engine)).toBe("pass");

    await fetch(`/__pomitka/release/${key}`);

    await expect(until(engine, "certain")).resolves.toBe("certain");

    stop();

    expect([...seen]).not.toContain("review");
  });

  it("asks about text over an image that never arrives", async () => {
    const key = `image-lost-${crypto.randomUUID()}`;

    document.body.innerHTML = onBody(`/__pomitka/hold/${key}`);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    try {
      await expect(until(engine, "review")).resolves.toBe("review");
    } finally {
      await fetch(`/__pomitka/release/${key}`);
    }
  });

  it("asks about a caption that hangs out of a box its picture has not opened yet (untuckit.com)", async () => {
    await tallWindow(2500);

    const key = `image-caption-${crypto.randomUUID()}`;
    const words =
      'style="position: absolute; bottom: 0; margin: 0; color: #fff';

    document.body.innerHTML = `<style>figure { position: relative; margin: 100px 0; font: 700 20px/30px Arial }</style>
      <main style="background: #fbfbfb; padding: 1px 0">
        <figure><img alt="" style="display: block; width: 300px" src="/__pomitka/hold/${key}"><div style="position: absolute; inset: 0"><p id="caption" ${words}">Spring sale</p></div></figure>
        <figure><img alt="" style="display: block; width: 300px" src="data:image/svg+xml,${encodeURIComponent(WHITE_SVG)}"><p id="loaded" ${words}; bottom: -40px">Spring sale</p></figure>
        <figure><img alt="" style="display: block; width: 300px" src="/__pomitka/hold/${key}-2"><p id="below" style="margin: 0; color: #fff">Spring sale</p></figure>
        <figure><img alt="" style="display: block; width: 300px" data-src="/photo.jpg"><div style="position: absolute; inset: 0"><p id="lazy" ${words}">Spring sale</p></div></figure>
        <figure style="display: grid"><img alt="" style="grid-area: 1 / 1; width: 300px" src="/__pomitka/hold/${key}-3"><p id="stacked" style="grid-area: 1 / 1; margin: 0; color: #fff">Spring sale</p></figure>
        <figure style="display: grid"><img alt="" style="grid-area: 1 / 1; width: 300px" src="/__pomitka/hold/${key}-4"><p id="next" style="grid-area: 2 / 1; margin: 0; color: #fff">Spring sale</p></figure>
        <div style="position: relative"><p id="apart" ${words}">Spring sale</p></div>
      </main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    try {
      const tiers = [...engine.issues.values()].map(
        ({ el, tier }) => `${el.id}:${tier}`
      );

      expect(tiers.toSorted()).toStrictEqual([
        "apart:certain",
        "below:certain",
        "caption:review",
        "lazy:review",
        "loaded:certain",
        "next:certain",
        "stacked:review",
      ]);
    } finally {
      await Promise.all(
        ["", "-2", "-3", "-4"].map(async (end) => {
          await fetch(`/__pomitka/release/${key}${end}`);
        })
      );
    }
  });

  it("fails a price in a product grid whose cards share a span, not a cell (sneak.fi)", async () => {
    const card = "grid-area: span 2; background: #fff";
    const picture = `<img alt="" data-src="/photo.jpg" style="display: block; width: 100%">`;

    document.body.innerHTML = `<style>main { display: grid; grid-template-columns: 200px 200px; font: 16px/24px Arial } p { margin: 0 }</style>
      <main>
        <div style="${card}"><p id="price" style="color: #f00">99 €</p></div>
        <div style="${card}">${picture}<p id="other" style="color: #f00">89 €</p></div>
      </main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    expect(
      [...engine.issues.values()]
        .map(({ el, tier }) => `${el.id}:${tier}`)
        .toSorted()
    ).toStrictEqual(["other:certain", "price:certain"]);
  });

  it("settles once a slow image the check waits for has arrived", async () => {
    const key = `image-settle-${crypto.randomUUID()}`;

    document.body.innerHTML = onBody(`/__pomitka/hold/${key}`);

    const instance = createPomitka({ rules: [contrast] });
    const release = setTimeout(() => {
      void fetch(`/__pomitka/release/${key}`);
    }, RELEASE_AFTER_MS);

    try {
      await instance.settled();

      const el = document.querySelector("[data-probe]");
      const issue = instance
        .issues()
        .find((item) => item.el === el && item.rule === "contrast");

      expect(issue?.tier ?? "pass").toBe("pass");
    } finally {
      clearTimeout(release);
      instance.destroy();
    }
  });

  it("reads an image first seen in content added after the first pass", async () => {
    const engine = await check(
      `<p style="color: rgb(0, 0, 0); background: rgb(255, 255, 255)">Hello</p>`
    );
    const late = svgUrl(WHITE_RECT);

    document.body.insertAdjacentHTML(
      "beforeend",
      `<div style="background: rgb(255, 255, 255) url('${late}')"><p data-probe style="margin: 0; padding: 20px; color: rgb(0, 0, 0)">Inserted later</p></div>`
    );

    const loaded = new Image();

    loaded.src = late;
    await loaded.decode();
    await engine.flushNow();

    await vi.waitFor(
      async () => {
        await engine.flushNow();
        expect(verdict(engine)).toBe("pass");
      },
      { interval: 100, timeout: 4000 }
    );
  });

  it("reads an image after a page that used many others", async () => {
    const many = Array.from(
      { length: 70 },
      (_, index) =>
        `<div style="height: 2px; background: url('${svgUrl(`<rect width="10" height="10" fill="rgb(${index}, ${index}, ${index})"/>`)}')"></div>`
    ).join("");

    const first = await check(many);

    first.stop();

    expect(verdict(await check(onBody(svgUrl(WHITE_RECT))))).toBe("pass");
  });

  it.each([
    [
      "fetch",
      () => {
        const own = Object.getOwnPropertyDescriptor(window, "fetch");

        Object.defineProperty(window, "fetch", {
          configurable: true,
          value: async () =>
            await Promise.resolve(
              new Response(WHITE_SVG, {
                headers: { "content-type": "image/svg+xml" },
              })
            ),
          writable: true,
        });

        return () => {
          if (own) {
            Object.defineProperty(window, "fetch", own);
          }
        };
      },
    ],
    [
      "Response.prototype.arrayBuffer",
      () => {
        const own = Object.getOwnPropertyDescriptor(
          Response.prototype,
          "arrayBuffer"
        );

        Object.defineProperty(Response.prototype, "arrayBuffer", {
          configurable: true,
          value: async () =>
            await Promise.resolve(new TextEncoder().encode(WHITE_SVG).buffer),
          writable: true,
        });

        return () => {
          if (own) {
            Object.defineProperty(Response.prototype, "arrayBuffer", own);
          }
        };
      },
    ],
  ])("reads the real image when the page replaces %s", async (_, replace) => {
    const dark = svgUrl('<rect width="10" height="10" fill="#000"/>');
    const restore = replace();

    try {
      const engine = await check(onBody(dark));

      await expect(until(engine, "certain")).resolves.toBe("certain");
    } finally {
      restore();
    }
  });

  it("reads an image in each of two engines on one page", async () => {
    document.body.innerHTML = onBody(svgUrl(WHITE_RECT));

    const [first, second] = await Promise.all([
      audit("aa", [contrast]),
      audit("aa", [contrast]),
    ]);

    engines.push(first, second);

    expect([verdict(first), verdict(second)]).toStrictEqual(["pass", "pass"]);
  });
});
