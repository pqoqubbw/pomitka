import { afterEach, describe, expect, it, vi } from "vitest";

import { replayBusy } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";

const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#222"/></svg>')}`;

const section = (layer: string, text: string, height = 300): string => `
  <section style="position: relative; width: 400px; height: 260px; background: rgb(255, 255, 255)">
    <div style="position: absolute; inset: 0; overflow: hidden">
      <div style="position: absolute; left: 0; top: 0; width: 100%; height: ${height}px; ${layer}"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 100%"></div>
    </div>
    <div style="position: relative; padding: 200px 20px 0; font: 16px/20px Arial">${text}</div>
  </section>`;

const words = (ink: string, want: string): string =>
  `<p style="margin: 0; color: ${ink}" ${want}>Learn more</p>`;

const WHITE = "rgb(255, 255, 255)";
const DARK = "rgb(17, 17, 17)";
const REVIEW = 'data-expect="contrast:review"';
const FAILS = 'data-expect="contrast:certain"';

const PAIR = `<img alt="" src="${PHOTO}" style="position: absolute; right: 0; width: 50%; height: 100%">`;

const half = (place: string, at: string, more = "", want = REVIEW): string =>
  section(
    "transform: translateY(-180px)",
    `<div style="${at}">${words(WHITE, want)}</div>`
  ).replace(
    /<img [^>]*>/u,
    `<img alt="" src="${PHOTO}" style="position: absolute; ${place}; height: 100%">${more}`
  );

const pinnedPhoto = (frame: string, layer: string, want: string): string => `
  <style>@keyframes ride { from { transform: translateY(100px) } to { transform: translateY(-100px) } }</style>
  <div style="position: relative; width: 400px; background: rgb(246, 244, 240)">
    <div style="position: relative; height: 200px">
      <div style="${frame}">
        <div style="height: 900px; margin-top: -300px; overflow: clip; animation: ride 9s linear infinite alternate; ${layer}">
          <div style="position: sticky; top: 0; height: 300px"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 100%"></div>
        </div>
      </div>
    </div>
    <p style="position: relative; margin: 0; padding: 60px 20px; color: rgb(117, 117, 117); font: 16px/20px Arial" ${want}>Advertisers</p>
  </div>`;

const halves = (): string => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 400;
  canvas.height = 600;

  if (pen) {
    pen.fillStyle = "#222";
    pen.fillRect(0, 0, 400, 340);
    pen.fillStyle = "#ddd";
    pen.fillRect(0, 340, 400, 260);
  }

  return canvas.toDataURL();
};

const HALVES = halves();

const slider = (
  shift: string,
  image: string,
  color: string,
  want: string
): string => `
  <div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: rgb(0, 0, 0)">
    <div style="position: absolute; left: 0; top: 0; width: 400px; height: 600px; ${shift}">${image}</div>
    <p style="position: absolute; left: 20px; top: 80px; margin: 0; color: ${color}; font: 16px/20px Arial" ${want}>Our platform</p>
  </div>`;

const IMG = `<img alt="" src="${HALVES}" style="display: block; width: 400px; height: 600px">`;

const FILL = `<div style="width: 400px; height: 600px; background: url('${HALVES}') 0 0 / 400px 600px no-repeat"></div>`;

const IF_READ = REPLAYS ? FAILS : REVIEW;

const FRAME = "position: absolute; inset: 0; overflow: clip";

describe("a photo that a script slides behind a section", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    [
      "asks about words the photo has not reached yet (gridware.io)",
      section("transform: translate3d(0, -180px, 0)", words(WHITE, REVIEW)),
    ],
    [
      "asks about words that are readable only until the photo comes",
      section("transform: translateY(-180px)", words(DARK, REVIEW)),
    ],
    [
      "asks when the photo is also scaled",
      section("transform: translateY(-230px) scale(1.1)", words(WHITE, REVIEW)),
    ],
    [
      "asks when the translate property moves the photo",
      section("translate: 0 -180px", words(WHITE, REVIEW)),
    ],
    [
      "asks about words in the way of a photo that fills half the frame",
      half("right: 0; width: 50%", "margin-left: 240px"),
    ],
    [
      "asks about words in the way of one of two photos",
      half("left: 0; width: 50%", "", PAIR),
    ],
    [
      "fails words beside the way of a photo that fills half the frame",
      half("right: 0; width: 40%", "width: 160px", "", FAILS),
    ],
    [
      "asks about words on a panel that a script moves as well",
      `<div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff"><div style="position: absolute; inset: 0; transform: translateY(100px)"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 100%"></div><div style="position: absolute; left: 0; top: 0; width: 300px; height: 60px; background: #fff; transform: translateY(5px)"></div><p style="position: absolute; left: 10px; top: 20px; margin: 0; color: ${DARK}" ${REVIEW}>Learn more</p></div>`,
    ],
    [
      "fails words that end before the way of a photo",
      half("right: 0; width: 40%", "", "", FAILS),
    ],
    [
      "passes words beside a slide that waits below its frame",
      `<div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff"><div style="position: absolute; inset: 0; transform: translateY(100%)"><img alt="" src="${PHOTO}" style="display: block; width: 160px; height: 100px"></div><p style="position: absolute; left: 10px; top: 20px; margin: 0; color: ${DARK}" data-expect="">Learn more</p></div>`,
    ],
    [
      "asks about words in the way of a small photo that a script moves by pixels",
      `<div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff"><div style="position: absolute; inset: 0; transform: translateY(200px)"><img alt="" src="${PHOTO}" style="display: block; width: 160px; height: 100px"></div><p style="position: absolute; left: 10px; top: 20px; margin: 0; color: ${DARK}" ${REVIEW}>Learn more</p></div>`,
    ],
    ...[
      "translateY(calc(var(--p) * 100%))",
      "translateY(calc(100% - 60px))",
      "translate(0%, 100%) translate3d(0px, -100px, 0px)",
      "translateY(100%); translate: 0px -100px",
    ].map((shift): [string, string] => [
      `asks about words in the way of a small photo at ${shift}`,
      `<div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff"><div style="position: absolute; inset: 0; --p: 0.3; transform: ${shift}"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 50%"></div><p style="position: absolute; left: 10px; top: 20px; margin: 0; color: ${DARK}" ${REVIEW}>Learn more</p></div>`,
    ]),
    [
      "passes words beside a slide parked with calc()",
      `<div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff"><div style="position: absolute; inset: 0; transform: translate3d(0px, calc(100% + 0px), 0px)"><img alt="" src="${PHOTO}" style="display: block; width: 160px; height: 100px"></div><p style="position: absolute; left: 10px; top: 20px; margin: 0; color: ${DARK}" data-expect="">Learn more</p></div>`,
    ],
    ...["translate3d(0px, 0px, 0px)", "translateX(5px)"].map(
      (shift): [string, string] => [
        `asks about words on a panel with ${shift} above the photo`,
        `<div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff"><div style="position: absolute; inset: 0; transform: translateY(100px)"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 100%"></div><div style="position: absolute; left: 0; top: 0; width: 300px; height: 60px; background: #fff; transform: ${shift}"></div><p style="position: absolute; left: 10px; top: 20px; margin: 0; color: ${DARK}" ${REVIEW}>Learn more</p></div>`,
      ]
    ),
    [
      "passes words on a still panel with a layer hint above the photo",
      `<div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: #fff"><div style="position: absolute; inset: 0; transform: translateY(100px)"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 100%"></div><div style="position: absolute; left: 0; top: 0; width: 300px; height: 60px; background: #fff; transform: translateZ(0)"></div><p style="position: absolute; left: 10px; top: 20px; margin: 0; color: ${DARK}" data-expect="">Learn more</p></div>`,
    ],
    [
      "fails words beside a small photo that a script placed",
      section("transform: translateY(20px)", words(WHITE, FAILS), 80),
    ],
    [
      "fails words below a section that cuts off its pinned photo (moneyearner.io)",
      pinnedPhoto(FRAME, "", FAILS),
    ],
    [
      "asks about words below a section that lets its pinned photo out",
      pinnedPhoto("position: absolute; inset: 0", "", REVIEW),
    ],
    [
      "asks about words below a frame that a pinned photo escapes",
      pinnedPhoto(
        "height: 200px; overflow: clip",
        "position: absolute; left: 0; top: 0; width: 100%",
        REVIEW
      ),
    ],
    [
      "asks about words below a frame that moves with its pinned photo",
      pinnedPhoto(`${FRAME}; animation: ride 9s linear infinite`, "", REVIEW),
    ],
    ...[
      ["an image", IMG],
      ["a background", FILL],
    ].flatMap(([kind = "", image = ""]): [string, string][] => [
      [
        `asks about words over the light part of ${kind} that a script slides (aimotive.com)`,
        slider("transform: matrix(1, 0, 0, 1, 0, -300)", image, WHITE, REVIEW),
      ],
      [
        `asks about words over ${kind} that a script holds at its first place`,
        slider("transform: translate3d(0px, 0px, 0px)", image, DARK, REVIEW),
      ],
      [
        `fails words over ${kind} that a stylesheet places`,
        slider("margin-top: -300px", image, WHITE, IF_READ),
      ],
    ]),
    [
      "fails words over an image that is centered with a transform",
      slider(
        "left: 50%; top: 50%; transform: translate(-50%, -50%)",
        IMG,
        DARK,
        IF_READ
      ),
    ],
    [
      "asks about words over a centered image that a script holds at its first place",
      slider(
        "left: 50%; top: 50%; transform: translate(-50%, -50%) translate3d(0px, 0px, 0px)",
        IMG,
        DARK,
        REVIEW
      ),
    ],
    [
      "passes a rounded button with its own fill beside a photo that moves (the-ozone-project.com)",
      section(
        "transform: translateY(-180px)",
        `<a href="#x" style="display: inline-block; padding: 4px 40px; border-radius: 14px; background: rgb(10, 50, 100); color: ${WHITE}">About</a>`
      ),
    ],
    [
      "asks about words over a photo centered across that a script holds at its first place",
      slider(
        "left: 50%; transform: translate3d(-50%, 0px, 0px)",
        IMG,
        DARK,
        REVIEW
      ),
    ],
    [
      "fails words over an image that two transforms center",
      slider(
        "left: 50%; top: 50%; transform: translateX(-50%) translateY(-50%)",
        IMG,
        DARK,
        IF_READ
      ),
    ],
    [
      "asks about words over a fixed photo that a script slides",
      `<div style="position: relative; height: 3000px">
        <div style="position: fixed; left: 0; top: 0; z-index: -1; width: 400px; height: 4200px; background: url('${HALVES}') 0 0 / 400px 4200px no-repeat; transform: translate3d(0, -100px, 0)"></div>
        <p style="margin: 0; padding: 80px 20px; color: ${DARK}; font: 16px/20px Arial" ${REVIEW}>Our platform</p>
      </div>`,
    ],
    [
      "fails words over an image that slides together with them",
      `<div style="transform: translate3d(-10px, 0, 0)">${slider("", IMG, DARK, IF_READ)}</div>`,
    ],
    [
      "fails words on a card above the photo",
      section(
        "transform: translateY(-180px)",
        `<div style="background: rgb(255, 255, 255)">${words("rgb(170, 170, 170)", FAILS)}</div>`
      ),
    ],
  ])("%s", async (_, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  const tiersNow = (): string[] =>
    [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);

  const slideTo = async (transform: string): Promise<void> => {
    const layer = document.querySelector<HTMLElement>("#layer");

    if (layer) {
      layer.style.transform = transform;
    }

    await engine?.flushNow();
  };

  it.skipIf(!REPLAYS).each([
    ["", "translateY(40px)"],
    [
      "translate(-50%, -50%)",
      "translate(-50%, -50%) translate3d(0px, 40px, 0px)",
    ],
  ])(
    "keeps asking once a script has slid the photo away from '%s' and back",
    async (rest, moved) => {
      document.body.innerHTML = slider(
        `${rest === "" ? "" : "left: 50%; top: 50%; "}transform: ${rest || "none"}`,
        IMG,
        DARK,
        ""
      ).replace(
        '<div style="position: absolute',
        '<div id="layer" style="position: absolute'
      );

      engine = await audit("aa", [contrast]);
      expect(tiersNow()).toStrictEqual(["certain"]);

      await slideTo(moved);

      await vi.waitFor(() => {
        expect(tiersNow()).toStrictEqual(["review"]);
      }, 3000);

      await slideTo(rest);
      await engine.flushNow();
      expect(tiersNow()).toStrictEqual(["review"]);
    }
  );

  it.skipIf(!REPLAYS)(
    "keeps asking once the photo has shown a part that hides the words (the-ozone-project.com)",
    async () => {
      document.body.innerHTML = slider(
        "transform: translateY(0px)",
        IMG,
        WHITE,
        ""
      ).replace(
        '<div style="position: absolute',
        '<div id="layer" style="position: absolute'
      );

      engine = await audit("aa", [contrast]);
      expect(tiersNow()).toStrictEqual([]);

      await slideTo("translateY(-300px)");

      await vi.waitFor(() => {
        expect(tiersNow()).toStrictEqual(["review"]);
      }, 3000);

      await slideTo("translateY(-20px)");
      await expect.poll(() => replayBusy(), { timeout: 3000 }).toBe(false);
      await engine.flushNow();
      expect(tiersNow()).toStrictEqual(["review"]);
    }
  );

  const settledTiers = async (): Promise<string[]> => {
    await engine?.flushNow();
    await expect.poll(() => replayBusy(), { timeout: 3000 }).toBe(false);
    await engine?.flushNow();

    return tiersNow();
  };

  it.skipIf(!REPLAYS).each([
    [
      "a dark layer covers the photo",
      "#veil",
      "background: rgba(0, 0, 0, 0.75)",
    ],
    ["the photo gets a dark filter", "#layer img", "filter: brightness(0.3)"],
  ])("passes words once %s", async (_, target, fix) => {
    document.body.innerHTML = slider(
      "transform: translateY(-300px)",
      IMG,
      WHITE,
      ""
    )
      .replace(
        '<div style="position: absolute',
        '<div id="layer" style="position: absolute'
      )
      .replace(
        "<p ",
        '<div id="veil" style="position: absolute; inset: 0"></div><p '
      );

    engine = await audit("aa", [contrast]);
    expect(tiersNow()).toStrictEqual(["review"]);

    const fixed = document.querySelector<HTMLElement>(target);

    if (fixed) {
      fixed.style.cssText += `; ${fix}`;
    }

    await vi.waitFor(async () => {
      await expect(settledTiers()).resolves.toStrictEqual([]);
    }, 3000);
  });

  it.skipIf(!REPLAYS)(
    "passes words once the photo has arrived under them",
    async () => {
      document.body.innerHTML = `
      <div style="position: relative; width: 400px; height: 200px; overflow: hidden; background: rgb(255, 255, 255)">
        <div id="layer" style="position: absolute; left: 10px; top: 10px; width: 300px; height: 180px; overflow: hidden; transform: translate(0px, 60px)">${IMG}</div>
        <p style="position: absolute; left: 20px; top: 30px; margin: 0; color: ${WHITE}; font: 16px/20px Arial">Our platform</p>
      </div>`;

      engine = await audit("aa", [contrast]);
      await slideTo("translate(0px, 30px)");
      await settledTiers();
      await slideTo("translate(0px, 0px)");

      await vi.waitFor(async () => {
        await expect(settledTiers()).resolves.toStrictEqual([]);
      }, 3000);
    }
  );

  it("keeps asking once a photo beside the words has slid under them", async () => {
    document.body.innerHTML = section(
      "transform: translateY(-180px)",
      words(WHITE, "")
    )
      .replace(PHOTO, HALVES)
      .replace(
        '<div style="position: absolute; left: 0',
        '<div id="layer" style="position: absolute; left: 0'
      );

    engine = await audit("aa", [contrast]);
    expect(tiersNow()).toStrictEqual(["review"]);

    await slideTo("translateY(60px)");
    await expect.poll(() => replayBusy(), { timeout: 3000 }).toBe(false);
    await engine.flushNow();
    expect(tiersNow()).toStrictEqual(["review"]);
  });

  it.skipIf(!REPLAYS)("fails words once the photo has slid in", async () => {
    document.body.innerHTML = slider(
      "transform: translateY(40px)",
      IMG,
      DARK,
      ""
    ).replace(
      '<div style="position: absolute',
      '<div id="layer" style="position: absolute'
    );

    engine = await audit("aa", [contrast]);
    expect(tiersNow()).toStrictEqual(["review"]);

    await slideTo("none");

    await vi.waitFor(() => {
      expect(tiersNow()).toStrictEqual(["certain"]);
    }, 3000);
  });

  it.skipIf(!REPLAYS)(
    "asks about words over a fixed canvas that a script slides",
    async () => {
      document.body.innerHTML = `
        <div style="position: relative; height: 3000px">
          <canvas width="400" height="900" style="position: fixed; left: 0; top: 0; z-index: -1; transform: translate3d(0, -40px, 0)"></canvas>
          <p style="margin: 0; padding: 80px 20px; color: ${DARK}; font: 16px/20px Arial" ${REVIEW}>Our platform</p>
        </div>`;

      const pen = document.querySelector("canvas")?.getContext("2d");

      if (pen) {
        pen.fillStyle = "#222";
        pen.fillRect(0, 0, 400, 900);
      }

      engine = await audit("aa", [contrast]);
      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );
});
