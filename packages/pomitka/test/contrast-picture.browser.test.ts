import { afterEach, describe, expect, it } from "vitest";

import { LATE } from "../src/core/pixels";
import { contrast } from "../src/rules/contrast";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS, tallWindow } from "./helpers";
import { settle } from "./settle";

const SEAM = 1;

const TIMINGS = 250;

const LISTED_WAIT = { interval: 50, timeout: LATE * 3 };

const ROWS = 8;

const stripe = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 1;
  canvas.height = ROWS;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgb(0, 0, 0)";
    paint.fillRect(0, 0, 1, ROWS);
    paint.fillStyle = "rgb(255, 255, 255)";
    paint.fillRect(0, 0, 1, SEAM);
  }

  return canvas.toDataURL("image/png");
};

const clear = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 200;
  canvas.height = 80;

  return canvas.toDataURL("image/png");
};

const split = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 400;
  canvas.height = 100;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgb(34, 34, 34)";
    paint.fillRect(0, 0, 400, 100);
    paint.fillStyle = "rgb(255, 255, 255)";
    paint.fillRect(0, 0, 200, 100);
  }

  return canvas.toDataURL("image/png");
};

const PRINTED =
  "/+EAdEV4aWYAAE1NACoAAAAIAAQBGgAFAAAAAQAAAD4BGwAFAAAAAQAAAEYBKAADAAAAAQACAACHaQAEAAAAAQAAAE4AAAAAAAAAkAAAAAEAAACQAAAAAQACoAIABAAAAAEAAADIoAMABAAAAAEAAAAyAAAAAA==";

const printed = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 400;
  canvas.height = 100;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgb(20, 20, 32)";
    paint.fillRect(0, 0, 400, 100);
  }

  const [head = "", file = ""] = canvas.toDataURL("image/jpeg").split(",");
  const bytes = atob(file);

  return `${head},${btoa(bytes.slice(0, 2) + atob(PRINTED) + bytes.slice(2))}`;
};

const heightOf = (style: string, height: string): void => {
  const sheet = document.querySelector<HTMLStyleElement>(style)?.sheet;
  const [rule] = sheet?.cssRules ?? [];

  if (rule instanceof CSSStyleRule) {
    rule.style.height = height;
  }
};

const FILLERS = 600;

const GROWTHS = 12;

const CHECKED_IN_SLICES = "<iframe hidden></iframe>";

const onDark = (id: string): string =>
  `<div style="position: relative; height: 80px; background: #fff"><div style="position: absolute; inset: 0; background: #222"></div><p id="${id}" data-expect-webkit="contrast:review" style="position: absolute; left: 12px; top: 20px; margin: 0; font: 16px/24px sans-serif; color: #fff">White words on a dark card</p></div>`;

const dense = (id: string, left: number, want: string): string =>
  `<div style="position: relative; width: 200px; height: 50px; margin-bottom: 8px"><img alt="" srcset="${split()} 2x" style="position: absolute; left: 0; top: 0"><p id="${id}" data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: ${left}px; top: 13px; margin: 0; font: 16px/24px sans-serif; white-space: nowrap; color: rgb(254, 254, 254)">Snow</p></div>`;

const over = (inside: string): string =>
  `<div style="position: relative; width: 400px; height: 100px; margin-bottom: 8px"><img alt="" src="${split()}" style="position: absolute; inset: 0; width: 100%; height: 100%">${inside}</div>`;

const placed = (
  id: string,
  left: number,
  words: string,
  want: string
): string =>
  `<p id="${id}" data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: ${left}px; top: 38px; margin: 0; font: 16px/24px sans-serif; white-space: nowrap; color: rgb(254, 254, 254)">${words}</p>`;

const EMPTY_GIF =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const MOVING_GIF =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7";

const CUT_GIF = EMPTY_GIF.replace(/7$/u, "=");

const waiting = (src: string, color: string, want: string): string =>
  `<div style="position: relative; width: 400px; height: 60px; background: #fff"><img alt="" src="${src}" style="position: absolute; inset: 0; width: 100%; height: 100%"><p data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: 12px; top: 18px; margin: 0; font: 16px/24px sans-serif; color: ${color}">Text over a placeholder</p></div>`;

const line = (id: string, top: number, color: string, want: string): string =>
  `<p id="${id}" data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: 12px; top: ${top}px; margin: 0; font: 16px/24px sans-serif; white-space: nowrap; color: ${color}">Text over a stretched picture</p>`;

const LATE_BOX = '<div class="late"></div>';

const GROW = '<i class="grow">.</i>';

const WORDS = "<p>Plain words between the cards</p>".repeat(FILLERS);

const PINNED = `<div style="position: relative; height: 1000px; background: #fff"><div style="position: sticky; top: 0; height: 100px; background: #222"></div><p data-expect="contrast:review" style="position: absolute; left: 12px; top: 20px; margin: 0; font: 16px/24px sans-serif; color: #fff">White words on a sticky bar</p></div><div style="height: 2000px"></div>`;

const UNDER_BAR = `<div style="position: relative; background: #fff"><div style="position: absolute; inset: 0; height: 90px; background: #222"></div><nav style="position: sticky; top: 0; font: 16px/24px sans-serif"><i class="grow"></i><a href="#pricing" data-expect-webkit="contrast:review" style="color: #fff">Pricing for teams</a></nav><div style="height: 600px"></div></div>`;

const GROWING: readonly (readonly [string, string, number])[] = [
  [
    "the page grows",
    `${LATE_BOX}${onDark("first")}${GROW}${WORDS}${onDark("last")}`,
    100,
  ],
  [
    "a scroller around the page grows",
    `<main style="height: 100vh; overflow: auto">${LATE_BOX}${onDark("first")}${GROW}${WORDS}${onDark("last")}</main>`,
    100,
  ],
  [
    "the page grows twelve times",
    `${LATE_BOX}${onDark("first")}${`${GROW}${WORDS}${onDark("next")}`.repeat(GROWTHS)}`,
    GROWTHS * 100,
  ],
  [
    "the page grows above a sticky bar",
    `${LATE_BOX}${onDark("first")}${GROW}${WORDS}${PINNED}`,
    100,
  ],
  [
    "the page grows above a bar that sticks",
    `${LATE_BOX}${onDark("first")}${UNDER_BAR}`,
    100,
  ],
];

const blobOf = async (url: string): Promise<string> => {
  const response = await fetch(url);

  return URL.createObjectURL(await response.blob());
};

const escaped = (url: string): string =>
  `${url.slice(0, -1)}%${(url.codePointAt(url.length - 1) ?? 0).toString(16)}`;

const promised = (src: string, attrs: string, want: string): string =>
  `<div style="position: relative; width: 400px; height: 100px; background: #fff"><picture><source data-srcset="/watch.jpg 1x"><img alt="" src="${src}" ${attrs} style="position: absolute; inset: 0; width: 100%; height: 100%"></picture><p data-expect="${want}" data-expect-webkit="contrast:review" style="position: relative; margin: 0; width: 90px; font: 16px/24px sans-serif; color: #eee">New watch</p></div>`;

describe("contrast over a picture the browser stretches", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("bounds every pixel the smoothing can blend in, so text near a seam that shows a mid tone is never judged by the nearest source pixel", async () => {
    await tallWindow(1700);

    document.body.innerHTML = `<section style="position: relative; width: 320px; height: 1600px">
      <img alt="" src="${stripe()}" style="position: absolute; inset: 0; width: 100%; height: 100%">
      ${line("dark-near", 206, "rgb(0, 0, 0)", "contrast:review")}
      ${line("light-near", 236, "rgb(255, 255, 255)", "contrast:review")}
      ${line("dark-deep", 1000, "rgb(1, 1, 1)", "contrast:certain")}
      ${line("light-deep", 1040, "rgb(255, 255, 255)", "")}
    </section>`;

    await document.querySelector("img")?.decode();

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails a line when one of its letters fails at its best, as the ACT rule judges each character, and keeps a line review when only punctuation sits on the light part", async () => {
    document.body.innerHTML = `<section>
      ${over(placed("split", 120, "Snow fell on the dark hills tonight", "contrast:certain"))}
      ${over(placed("dots", 184, "... dark hills tonight", "contrast:review"))}
      ${over(placed("dark", 220, "Dark hills tonight", ""))}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("maps a picture drawn from a 2x srcset candidate by its pixels, not by its size on the page", async () => {
    document.body.innerHTML = `<section>
      ${dense("on-light", 30, "contrast:certain")}
      ${dense("on-dark", 130, "")}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("never fails text over a dark photo whose file asks for a print density", async () => {
    document.body.innerHTML = `<section style="position: relative; width: 200px; height: 50px"><img alt="" src="${printed()}" style="position: absolute; left: 0; top: 0"><p id="t" style="position: absolute; left: 130px; top: 26px; margin: 0; font: 14px/20px sans-serif; color: #fff">Sale</p></section>`;

    const photo = document.querySelector("img");

    await photo?.decode();

    expect(photo?.naturalWidth).toBe(200);

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].filter(({ tier }) => tier === "certain")
    ).toStrictEqual([]);
  });

  it("passes text over the empty GIF that holds the place of a lazy picture, never fails it for certain, and leaves a moving or cut GIF for review (backtrace.io)", async () => {
    document.body.innerHTML = [
      waiting(EMPTY_GIF, "#222", ""),
      waiting(EMPTY_GIF, "#aaa", "contrast:review"),
      waiting(MOVING_GIF, "#222", "contrast:review"),
      waiting(CUT_GIF, "#222", "contrast:review"),
    ].join("");

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("waits for the picture that a blank placeholder file stands in for, and trusts a picture that is there under another name (honor.com, ifomo.es)", async () => {
    await tallWindow(1700);

    const blank = await blobOf(clear());
    const photo = await blobOf(split());

    document.body.innerHTML = [
      promised(blank, 'data-src="/watch.jpg"', "contrast:review"),
      promised(blank, `data-src="${blank}"`, "contrast:certain"),
      promised(
        blank,
        `data-src="/slide-${blank.split("/").at(-1)}"`,
        "contrast:review"
      ),
      promised(blank, "", "contrast:review"),
      promised(photo, 'data-src="/watch_{width}x.jpg"', "contrast:certain"),
      promised(
        photo,
        'class="photo lazyload" data-src="/watch.jpg"',
        "contrast:review"
      ),
      promised(
        photo,
        `class="photo lazyload" data-src="${photo}"`,
        "contrast:certain"
      ),
      promised(
        photo,
        'class="photo lazyloaded" data-src="/watch.jpg"',
        "contrast:certain"
      ),
      promised(
        photo,
        'class="photo lazy" data-src="/watch.jpg" data-was-processed="true"',
        "contrast:certain"
      ),
      promised(
        photo,
        `class="lazy" data-src="${escaped(photo)}"`,
        "contrast:certain"
      ),
    ].join("");

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a picture the page loads with crossorigin once the browser no longer lists its request", async () => {
    const key = `photo-listed-${crypto.randomUUID()}-png`;

    await fetch(`/__pomitka/release/${key}`);
    performance.setResourceTimingBufferSize(0);
    performance.clearResourceTimings();

    try {
      document.body.innerHTML = `<div style="position: relative; width: 300px; height: 100px"><img alt="" crossorigin="anonymous" src="/__pomitka/hold/${key}" style="position: absolute; inset: 0; width: 100%; height: 100%"><p id="listed" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: absolute; left: 160px; top: 38px; margin: 0; font: 16px/24px sans-serif; color: rgb(90, 90, 90)">Product</p></div>`;

      await document.querySelector("img")?.decode();
    } finally {
      performance.setResourceTimingBufferSize(TIMINGS);
    }

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return [run.loading(), mismatches(run, "aa")];
      }, LISTED_WAIT)
      .toStrictEqual([false, []]);
  });

  it("never calls text certain by a video box that has not taken its size yet (synthesia.io)", async () => {
    document.body.innerHTML = `
      <div style="position: relative; width: 400px; height: 600px; background: #fff">
        <style id="size">video { height: 150px }</style>
        <video muted playsinline style="display: block; width: 400px"></video>
        <p id="badge" style="position: absolute; left: 12px; top: 300px; margin: 0; font: 16px/24px sans-serif; color: #aaa">Made with a camera</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])].map((issue) => issue.tier);

    expect(tiers()).toStrictEqual(["certain"]);

    heightOf("#size", "600px");

    await expect
      .poll(async () => {
        await engine?.flushNow();

        return tiers();
      }, LISTED_WAIT)
      .toStrictEqual(["review"]);
  });

  it.each(GROWING)(
    "looks at the layers again when %s in the middle of a check (synthesia.io)",
    async (_name, page, height) => {
      document.body.innerHTML = `
        <style id="late">.late { height: 0 }</style>
        ${page}
        ${CHECKED_IN_SLICES}`;

      let grown = 0;

      const grower: Rule = {
        check: (el) => {
          if (el.className === "grow") {
            grown += 100;
            heightOf("#late", `${grown}px`);
          }

          return null;
        },
        meta: {
          family: "text",
          help: "grows the page",
          id: "test-grower",
          label: "Grower",
          level: "aa",
          source: "WCAG 2.2",
          tier: "certain",
          title: "Grower",
          wcag: "1.1.1",
        },
        scope: "element",
      };

      engine = await audit("aa", [contrast, grower]);

      expect(document.querySelector<HTMLElement>(".late")?.offsetHeight).toBe(
        height
      );

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS).each([
    ["drops", "readable", "rgb(15, 15, 16)", 1, []],
    ["keeps", "faint", "rgb(225, 225, 225)", 1, ["certain"]],
    ["keeps", "faded", "rgb(0, 0, 0)", 0.35, ["certain"]],
  ])(
    "%s a failure over a picture while the text in its new %s color is being drawn (rho.co)",
    async (_, _kind, color, opacity, after) => {
      document.body.innerHTML = `
        <div style="position: relative; width: 390px; height: 90px; overflow: hidden">
          <img src="${split()}" alt="" style="position: absolute; left: 0; top: 0; width: 800px; height: 100%">
          <div style="opacity: ${opacity}"><p id="title" style="position: relative; margin: 0; padding: 24px; font: 28px/1.2 sans-serif; color: rgb(245, 245, 244)">Open an account</p></div>
        </div>`;

      const title = document.querySelector<HTMLElement>("#title");
      const image = document.querySelector("img");

      await image?.decode();
      engine = await audit("aa", [contrast]);
      await settle(engine);

      const tiers = (): string[] =>
        [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);

      const before = tiers();

      title?.style.setProperty("color", color);
      await engine.flushNow();

      const during = tiers();

      await settle(engine);

      expect([before, during, tiers()]).toStrictEqual([
        ["certain"],
        after,
        after,
      ]);
    }
  );
});
