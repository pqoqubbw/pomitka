import { afterEach, describe, expect, it, vi } from "vitest";

import { LATE } from "../src/core/pixels";
import { createPomitka } from "../src/index";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";

const WHITE = "rgb(255, 255, 255)";

const INK = "rgb(30, 30, 30)";

const SEED = 7;

const STEP = 1_103_515_245;

const SHIFT = 12_345;

const SPAN = 2 ** 31;

const painted = (
  width: number,
  height: number,
  draw: (x: number, y: number) => number
): string => {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    const image = paint.createImageData(width, height);

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const at = (y * width + x) * 4;
        const tone = draw(x, y);

        image.data.set([tone, tone, tone, 255], at);
      }
    }

    paint.putImageData(image, 0, 0);
  }

  return canvas.toDataURL("image/png");
};

const noise = (
  low: number,
  high: number,
  [width, height]: readonly [number, number]
): string => {
  let state = SEED;

  return painted(width, height, () => {
    state = (state * STEP + SHIFT) % SPAN;

    return low + (state % (high - low + 1));
  });
};

const LIGHT = noise(215, 250, [200, 40]);

const CHECKER = painted(2, 2, (x, y) => ((x + y) % 2 === 0 ? 0 : 255));

const striped = (width: number, height: number, from: number): string =>
  painted(width, height, (_, y) => (y >= from && y < from + 3 ? 240 : 20));

const STRIPED = striped(320, 80, 18);

const SEAMED = striped(24, 80, 18);

const EDGED = painted(24, 80, (x) => (x === 23 ? 240 : 20));

const arrowOf = (wide: number): string =>
  painted(300, 40, (x) => (x < wide ? 20 : 255));

const ROWS = painted(200, 90, (_, y) => (y < 30 || y >= 60 ? 0 : 285 - y));

const BAND = painted(200, 60, (_, y) => (y >= 20 && y < 37 ? 255 : 0));

const LIGHT_TILE = painted(40, 10, () => 255);

const rowed = (top: number, verdict: string): string =>
  `<p style="margin:0 0 8px;width:200px;height:30px;font:10px/13px sans-serif;color:#555;background:url(${ROWS}) 0 ${top}px no-repeat" ${verdict}>16:00, HOME</p>`;

const arrowed = (wide: number, left: number, verdict: string): string =>
  `<p style="margin:0 0 20px ${left}px;font:13px/18px Arial;color:${INK}"><span ${verdict} style="padding-left:8px;background:url(${arrowOf(wide)}) 0 0 no-repeat">Read the archive</span></p>`;

const CAPPED = painted(640, 640, (_x, y) => (y < 580 ? 0 : 250));

const SMALL_LIGHT = noise(215, 250, [40, 20]);

const SMALL_DARK = noise(5, 40, [40, 20]);

const big = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 2600;
  canvas.height = 1700;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgb(20, 20, 20)";
    paint.fillRect(0, 0, 2600, 1700);
    paint.fillStyle = "rgb(240, 240, 240)";
    paint.fillRect(1300, 0, 1300, 1700);
  }

  return canvas.toDataURL("image/png");
};

const UNPLAYED = "contrast:review";

const expected = (want: string, webkit = UNPLAYED): string =>
  [
    want === "" ? "" : `data-expect="${want}"`,
    webkit === want ? "" : `data-expect-webkit="${webkit}"`,
  ].join(" ");

const boxed = (
  id: string,
  background: string,
  color: string,
  want: string,
  webkit = UNPLAYED
): string =>
  `<div style="width: 320px; height: 80px; margin-bottom: 8px; background: ${background}"><p id="${id}" ${expected(want, webkit)} style="margin: 0; padding: 28px 16px; font: 16px/24px sans-serif; white-space: nowrap; color: ${color}">Text on a picture</p></div>`;

const picture = (url: string, rest = ""): string =>
  `url(&quot;${url}&quot;) ${rest}`;

const FULL = "0 0 / 320px 80px";

const PHOTOS = 40;

const LISTED = { interval: 100, timeout: 12_000 };

const over = (id: string, url: string): string =>
  `<div style="position: relative; width: 320px; height: 80px; margin-bottom: 8px"><img alt="" src="${url}" style="position: absolute; inset: 0; width: 100%; height: 100%"><p id="${id}" ${expected("")} style="position: relative; margin: 0; padding: 28px 16px; font: 16px/24px sans-serif; white-space: nowrap; color: ${WHITE}">Text on a picture</p></div>`;

const lattice = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 400;
  canvas.height = 400;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgba(0, 0, 0, 0.1)";
    paint.fillRect(0, 0, 400, 20);
    paint.fillRect(0, 0, 20, 400);
  }

  return canvas.toDataURL("image/png");
};

const laid = (
  id: string,
  art: string,
  color: string,
  wants: [string, string?]
): string =>
  `<div class="laid" style="--art: ${art}">${boxed(id, "none", color, ...wants)}</div>`;

const VEIL = `<style>.veiled { position: relative; } .veiled > div::before { content: ""; position: absolute; inset: 0; background-image: radial-gradient(400px, rgba(250, 250, 250, 0.1), rgba(250, 250, 250, 0.3)); } .veiled p { position: relative; }</style>`;

const plain = (tone: string, side = 20): string => {
  const canvas = document.createElement("canvas");

  canvas.width = side;
  canvas.height = side;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = tone;
    paint.fillRect(0, 0, side, side);
  }

  return canvas.toDataURL();
};

const veiled = (
  id: string,
  background: string,
  color: string,
  want: string,
  webkit = want
): string =>
  `<div class="veiled" style="margin-bottom: 8px"><div style="width: 880px; height: 120px; background: ${background}"><p id="${id}" ${expected(want, webkit)} style="margin: 0; padding: 30px 16px 66px; font: 16px/24px sans-serif; white-space: nowrap; color: ${color}">Text under a glow that runs across many tiles of a pattern which is mostly see-through</p></div></div>`;

const tiers = (engine: Engine): string[] =>
  [...engine.issues.values()].map((issue) => `${issue.el.id}:${issue.tier}`);

const later = (): number => Number(document.timeline.currentTime) + LATE * 2;

const arrived = (url: string): boolean => {
  const probe = new Image();

  probe.loading = "lazy";
  probe.src = url;

  return probe.complete && probe.naturalWidth > 0;
};

const loaded = async (url: string): Promise<void> => {
  const probe = new Image();

  probe.src = url;
  await probe.decode();
};

const ICON = noise(215, 250, [10, 5]);

const onLink = (
  style: string,
  ground: string,
  color: string,
  verdict: string
): string =>
  `<p style="width: 300px"><a href="#a" style="position: relative; padding: 4px 60px; color: ${color}; background: ${ground}">&nbsp;<span data-expect="${verdict}" data-expect-webkit="contrast:review" style="${style}">Words</span></a></p>`;

const iconLink = (color: string, icon: string, attrs: string): string =>
  `<p style="margin: 0; width: 200px"><a href="#go" ${attrs} style="padding-left: 20px; color: ${color}; background: ${picture(ICON, icon)}">Affiliation</a></p>`;

describe("contrast over a background image the page may read", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("judges text by the pixels of the photo under its line, so a light stripe between lines does not count and a fine checker stays for review", async () => {
    document.body.innerHTML = `<section>
      ${boxed("clear", picture(STRIPED, FULL), WHITE, "")}
      ${boxed("dim", picture(STRIPED, FULL), INK, "contrast:certain")}
      ${boxed("checker", picture(CHECKER), WHITE, "contrast:review")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a photo too large for the tone reader at the size the page paints it", async () => {
    const photo = big();

    document.body.innerHTML = `<section>
      ${boxed("large", picture(photo, FULL), WHITE, "")}
      ${boxed("large-dim", picture(photo, FULL), INK, "contrast:certain")}
      ${boxed("covered", picture(photo, "left / cover"), WHITE, "")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("places tiles by position, size and repeat, keeps both sides of a seam, and leaves out a tile that never reaches the text", async () => {
    document.body.innerHTML = `<section>
      ${boxed("seams", picture(SEAMED, "0.5px 0 / 24px 80px repeat-x"), WHITE, "")}
      ${boxed("edged", picture(EDGED, "0 0 / 24px 80px repeat-x"), WHITE, "contrast:review")}
      ${boxed("far", `${picture(SMALL_LIGHT, "no-repeat right 4px bottom 4px / 40px 20px")}, ${picture(STRIPED, FULL)}`, WHITE, "")}
      ${boxed("under", `${picture(LIGHT, "no-repeat 8px 20px / 200px 40px")}, ${picture(STRIPED, FULL)}`, WHITE, "contrast:certain", "contrast:certain")}
      ${boxed("contained", picture(striped(640, 160, 36), "center / contain no-repeat"), WHITE, "", "")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("mixes the edge of a photo with the fill under it (starttest.com)", async () => {
    document.body.innerHTML = `<section>
      ${boxed("ends", `${picture(CAPPED, "no-repeat -580px 100%")} rgb(255, 255, 255)`, INK, "")}
      ${boxed("starts", `${picture(CAPPED, "no-repeat 56.5px 100%")} rgb(255, 255, 255)`, INK, "")}
      ${boxed("lined", `${picture(EDGED, "no-repeat 4px 0")} rgb(0, 0, 0)`, WHITE, "contrast:review")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads the icon in the background of an inline link by its place beside the words (cisceboard.org)", async () => {
    document.body.innerHTML = `<section style="font: 16px/32px sans-serif; background: linear-gradient(rgb(20, 20, 20), rgb(50, 50, 50))">
      ${iconLink(WHITE, "no-repeat 0 6px", 'data-expect-webkit="contrast:review"')}
      ${iconLink("rgb(90, 90, 90)", "no-repeat 0 6px", 'data-expect="contrast:certain" data-expect-webkit="contrast:review"')}
      ${iconLink(WHITE, "no-repeat 24px 0 / 40px 40px", 'data-expect="contrast:review"')}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("leaves the picture of an inline link out of the block inside it, where browsers do not paint it", async () => {
    document.body.innerHTML = `<section style="font: 16px/32px sans-serif; background: linear-gradient(rgb(20, 20, 20), rgb(50, 50, 50))">
      <p style="width: 300px"><a href="#a" style="color: ${WHITE}; background: ${picture(LIGHT, "0 0")}"><span style="display: block">Block words</span></a></p>
      <p style="width: 300px"><a href="#b" style="color: rgb(17, 17, 17); background: ${picture(LIGHT, "0 0")}"><span data-expect="contrast:certain" style="display: block">Block words</span></a></p>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "an absolute label",
      "position: absolute; left: 8px; top: 0; line-height: 24px",
    ],
    ["a table cell", "display: table-cell"],
  ])(
    "keeps the background of an inline link behind %s that stands on it",
    async (_, style) => {
      document.body.innerHTML = [picture(LIGHT, "0 0"), "rgb(238, 238, 238)"]
        .map(
          (ground) =>
            `<section style="font: 16px/32px sans-serif; background: linear-gradient(rgb(20, 20, 20), rgb(50, 50, 50))">${onLink(style, ground, INK, "")}${onLink(style, ground, WHITE, "contrast:certain")}</section>`
        )
        .join("");

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("stacks a photo under a gradient and under another photo in layer order", async () => {
    document.body.innerHTML = `<section>
      ${boxed("tinted", `linear-gradient(rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.1)), ${picture(STRIPED, FULL)}`, WHITE, "")}
      ${boxed("over", `${picture(STRIPED, FULL)}, ${picture(LIGHT, FULL)}`, WHITE, "")}
      ${boxed("beneath", `${picture(LIGHT, FULL)}, ${picture(STRIPED, FULL)}`, WHITE, "contrast:certain", "contrast:certain")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a same-origin photo from the page's own copy and a dated photo from another origin through a copy loaded with CORS, and leaves text for review over an undated one, a fixed photo and an image set with several densities or an unknown type", async () => {
    const key = `bg-${crypto.randomUUID()}-striped-png`;

    await fetch(`/__pomitka/release/${key}`);

    const own = `/__pomitka/hold/${key}`;
    const elsewhere = `${location.protocol}//[::1]:${location.port}`;
    const foreign = `${elsewhere}${own}`;
    const undated = `${elsewhere}/__pomitka/fickle/${key}-plain`;

    document.body.innerHTML = `<section>
      ${boxed("own", picture(own, FULL), WHITE, "")}
      ${boxed("foreign", picture(foreign, FULL), WHITE, "")}
      ${boxed("undated", picture(undated, FULL), WHITE, "contrast:review")}
      ${boxed("fixed", picture(STRIPED, `${FULL} fixed`), WHITE, "contrast:review")}
      ${boxed("set", `image-set(&quot;${STRIPED}&quot; 1x) ${FULL}`, WHITE, "")}
      ${boxed("vector", `image-set(&quot;${STRIPED}&quot; 1x type(&quot;image/svg+xml&quot;)) ${FULL}`, WHITE, "contrast:review")}
      ${boxed("typed", `image-set(&quot;${STRIPED}&quot; 1x type(&quot;image/webp&quot;), &quot;/none.png&quot; 1x type(&quot;image/png&quot;)) ${FULL}`, WHITE, "")}
      ${boxed("dense", `image-set(&quot;${STRIPED}&quot; 1x, &quot;${STRIPED}&quot; 2x) ${FULL}`, WHITE, "contrast:review")}
      ${boxed("untold", `image-set(&quot;${STRIPED}&quot; 1x type(&quot;image/jxl&quot;), &quot;${STRIPED}&quot; 1x) ${FULL}`, WHITE, "contrast:review")}
    </section>`;

    await expect
      .poll(() => [own, foreign, undated].map(arrived))
      .toStrictEqual([true, true, true]);

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return [run.loading(), mismatches(run, "aa")];
      })
      .toStrictEqual([false, []]);
  });

  it("judges the text over every one of many photos from another origin, and judges it the same after a change (skeidar.no)", async () => {
    const key = `many-${crypto.randomUUID()}`;
    const names = Array.from(
      { length: PHOTOS },
      (_, at) => `/__pomitka/hold/${key}-${at}-striped-png`
    );
    const elsewhere = `${location.protocol}//[::1]:${location.port}`;
    const urls = names.map((name) => `${elsewhere}${name}`);

    await Promise.all(
      names.map(async (name) => await fetch(name.replace("hold", "release")))
    );

    document.body.innerHTML = `<section>${urls
      .map((url, at) =>
        at % 2 === 0
          ? boxed(`photo-${at}`, picture(url, FULL), WHITE, "")
          : over(`photo-${at}`, url)
      )
      .join("")}</section>`;

    await Promise.all(urls.map(loaded));

    engine = await audit("aa", [contrast]);

    const run = engine;

    const judged = async (): Promise<unknown> => {
      await run.flushNow();

      return [run.loading(), mismatches(run, "aa")];
    };

    await expect.poll(judged, LISTED).toStrictEqual([false, []]);

    for (const text of document.querySelectorAll<HTMLElement>("section p")) {
      text.style.letterSpacing = "1px";
    }

    await expect.poll(judged, LISTED).toStrictEqual([false, []]);
  });

  it("settles and keeps its verdicts while a script moves many photos from another origin", async () => {
    const key = `moving-${crypto.randomUUID()}`;
    const names = Array.from(
      { length: PHOTOS },
      (_, at) => `/__pomitka/hold/${key}-${at}-striped-png`
    );

    await Promise.all(
      names.map(async (name) => await fetch(name.replace("hold", "release")))
    );

    document.body.innerHTML = names
      .map((name, at) =>
        over(
          `moving-${at}`,
          `${location.protocol}//[::1]:${location.port}${name}`
        )
      )
      .join("");

    const images = [...document.querySelectorAll("img")];

    await Promise.all(
      images.map(async (img) => {
        await img.decode();
      })
    );

    let moved = 0;
    const timer = window.setInterval(() => {
      moved += 1;

      for (const img of images) {
        img.style.top = `${(moved % 8) / -4}px`;
      }
    }, 300);
    const run = createPomitka({ level: "aa" });

    try {
      await expect(run.settled(LISTED.timeout)).resolves.toBe(true);

      expect(
        run
          .issues()
          .filter(({ rule }) => rule === "contrast")
          .map(({ tier }) => tier)
      ).toStrictEqual(REPLAYS ? [] : names.map(() => "review"));
    } finally {
      window.clearInterval(timer);
      run.destroy();
    }
  });

  it("reads the copy on screen of a photo that is another one on the next request, and leaves text for review when that copy is on another origin", async () => {
    const at = `/__pomitka/fickle/bg-${crypto.randomUUID()}`;
    const here = `${location.origin}${at}`;
    const elsewhere = `${location.protocol}//[::1]:${location.port}${at}`;
    const urls = ["own", "own-pale", "far", "far-pale"].map(
      (id) => `${id.startsWith("own") ? here : elsewhere}-${id}-shifting`
    );
    const [own = "", ownPale = "", far = "", farPale = ""] = urls;
    const gray = "rgb(90, 90, 90)";

    document.body.innerHTML = `<section>
      ${boxed("own", picture(own, FULL), gray, "")}
      ${boxed("own-pale", picture(ownPale, FULL), WHITE, "contrast:certain")}
      ${boxed("far", picture(far, FULL), gray, "contrast:review")}
      ${boxed("far-pale", picture(farPale, FULL), WHITE, "contrast:review")}
    </section>`;

    await expect.poll(() => urls.every(arrived)).toBe(true);

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return [run.loading(), mismatches(run, "aa")];
      })
      .toStrictEqual([false, []]);
  });

  it("langfuse.com reads a see-through pattern tiled many times over its opaque background color, one tile period at a time", async () => {
    const grid = picture(lattice(), "0 0 / 40px 40px");

    document.body.innerHTML = `<section>${VEIL}
      ${veiled("pattern-pale", `${grid} rgb(255, 255, 255)`, "rgb(150, 150, 150)", "contrast:certain")}
      ${veiled("pattern-ink", `${grid} rgb(246, 246, 243)`, "rgb(61, 61, 56)", "")}
      ${veiled("pattern-over-black", `${grid}, linear-gradient(rgb(0, 0, 0), rgb(0, 0, 0)) rgb(255, 255, 255)`, WHITE, "", UNPLAYED)}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads see-through layers, layers of pseudo-elements, local layers and large pictures", async () => {
    const shade = picture(plain("rgba(0, 0, 0, 0.2)"), FULL);
    const heavy = picture(plain("rgba(0, 0, 0, 0.5)"), FULL);
    const pale = picture(plain("rgb(238, 238, 238)"), FULL);
    const mid = picture(plain("rgb(119, 119, 119)"), FULL);
    const large = picture(plain("rgba(0, 0, 0, 0.2)", 2100), FULL);

    document.body.innerHTML = `<section>
      <style>
        .fore { position: relative; isolation: isolate; }
        .fore > div { background: none !important; }
        .fore::before { content: ""; position: absolute; inset: 0; z-index: -1; background: var(--art); }
      </style>
      ${boxed("shaded", `${shade}, ${pale}`, INK, "", "")}
      ${boxed("shaded-mid", `${heavy}, ${mid}`, "rgb(85, 85, 85)", "contrast:certain", "contrast:certain")}
      ${boxed("large", `${large}, ${pale}`, INK, "")}
      ${boxed("large-floor", `${large} rgb(255, 255, 255)`, INK, "")}
      ${boxed("local", `${pale} local`, INK, "", "")}
      ${boxed("local-mid", `${mid} local`, "rgb(85, 85, 85)", "contrast:certain", "contrast:certain")}
      <div class="fore" style="--art: ${pale}">${boxed("fore", "none", INK, "", "")}</div>
      <div class="fore" style="--art: ${mid}">${boxed("fore-mid", "none", "rgb(85, 85, 85)", "contrast:certain", "contrast:certain")}</div>
      <div class="fore" style="--art: ${shade}">${boxed("fore-shade", "none", INK, "", "")}</div>
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("puts the layers of a pseudo-element in paint order, so a picture hides the fill under it and a fill hides the picture under it", async () => {
    const dark = picture(plain("rgb(20, 20, 20)"), FULL);
    const fill = "linear-gradient(rgb(250, 250, 250), rgb(250, 250, 250))";
    const shade = "linear-gradient(rgb(20, 20, 20), rgb(26, 26, 26))";
    const fails: [string, string?] = ["contrast:certain", "contrast:certain"];

    document.body.innerHTML = `<section>
      <style>
        .laid { position: relative; isolation: isolate; width: 320px; }
        .laid > div { background: none !important; }
        .laid::before { content: ""; position: absolute; inset: 0; z-index: -1; background: var(--art); }
        .capped::after { content: ""; position: absolute; inset: 0 0 0 0; z-index: -1; background: linear-gradient(rgb(20, 20, 20), rgb(20, 20, 20)) 0 0 / 200px 80px no-repeat; }
      </style>
      ${laid("over-fill", `${dark} rgb(250, 250, 250)`, INK, fails)}
      ${laid("over-fill-white", `${dark} rgb(250, 250, 250)`, WHITE, ["", ""])}
      ${laid("over-half", `${dark} rgba(250, 250, 250, 0.5)`, INK, fails)}
      ${laid("under-fill", `${fill}, ${dark}`, INK, ["", ""])}
      ${laid("under-fill-white", `${fill}, ${dark}`, WHITE, ["contrast:certain", "contrast:certain"])}
      ${laid("shade-over-fill", `${shade} rgb(250, 250, 250)`, INK, fails)}
      ${laid("shade-over-fill-white", `${shade} rgb(250, 250, 250)`, WHITE, ["", ""])}
      ${laid("capped", "rgb(250, 250, 250)", INK, ["contrast:certain", "contrast:certain"]).replace('class="laid', 'class="laid capped')}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports nothing for text over a background photo that has not arrived yet, and judges the text by the photo once it is there", async () => {
    const key = `bg-${crypto.randomUUID()}-striped-png`;

    document.body.innerHTML = `<section>
      ${boxed("held", `${picture(`/__pomitka/hold/${key}`, FULL)} rgb(250, 250, 250)`, INK, "")}
    </section>`;

    engine = await audit("aa", [contrast]);

    const run = engine;
    const before = tiers(run);

    await fetch(`/__pomitka/release/${key}`);

    await expect
      .poll(async () => {
        await run.flushNow();

        return tiers(run);
      })
      .toStrictEqual([REPLAYS ? "held:certain" : "held:review"]);

    expect(before).toStrictEqual([]);
  });

  it("asks about text over a photo that takes longer than the page is waited for, and judges it once the photo is there, even when the server gives it no date", async () => {
    const key = `bg-${crypto.randomUUID()}-undated-png`;

    document.body.innerHTML = `<section>
      ${boxed("held", `${picture(`/__pomitka/hold/${key}`, FULL)} rgb(250, 250, 250)`, INK, "")}
    </section>`;

    engine = await audit("aa", [contrast]);

    const run = engine;

    const seen = async (): Promise<string[]> => {
      await run.flushNow();

      return tiers(run);
    };

    vi.spyOn(performance, "now").mockImplementation(later);

    await expect.poll(seen).toStrictEqual(REPLAYS ? ["held:review"] : []);

    await fetch(`/__pomitka/release/${key}`);

    await expect
      .poll(seen)
      .toStrictEqual([REPLAYS ? "held:certain" : "held:review"]);
  });

  it("rechecks only the texts a late background photo can paint under, whichever box or pseudo-element shows it", async () => {
    const key = `bg-${crypto.randomUUID()}-striped-png`;
    const art = picture(`/__pomitka/hold/${key}`, FULL);
    const checked: string[] = [];
    const apart = Array.from(
      { length: 6 },
      (_, at) =>
        `<p id="apart-${at}" style="margin: 0 0 40px; color: ${INK}">Apart</p>`
    ).join("");

    document.body.innerHTML = `<section>
      <style>
        #host { position: relative; isolation: isolate; }
        #host > div { background: none !important; }
        #host::before { content: ""; position: absolute; inset: 0; z-index: -1; background: var(--art); }
      </style>
      ${boxed("held", `${art} rgb(250, 250, 250)`, INK, "")}
      <div id="host" style="--art: ${art} rgb(250, 250, 250)">${boxed("fore", "none", INK, "")}</div>
      ${apart}
    </section>`;

    engine = await audit("aa", [
      {
        ...contrast,
        check: (el, ctx) => {
          checked.push(el.id);

          return contrast.check?.(el, ctx) ?? null;
        },
      },
    ]);

    const run = engine;
    const before = tiers(run);

    checked.length = 0;

    await fetch(`/__pomitka/release/${key}`);

    await expect
      .poll(async () => {
        await run.flushNow();

        return tiers(run).toSorted();
      })
      .toStrictEqual(
        REPLAYS
          ? ["fore:certain", "held:certain"]
          : ["fore:review", "held:review"]
      );

    expect(before).toStrictEqual([]);
    expect(checked.filter((id) => id.startsWith("apart"))).toStrictEqual([]);
  });

  it("resursecrestine.ro reads a sprite arrow beside a link at any fraction of a pixel", async () => {
    document.body.innerHTML = `<section>
      ${[0, 0.3, 0.7, 0.9].map((left) => arrowed(3, left, expected(""))).join("")}
      ${arrowed(20, 0.7, expected("contrast:review"))}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("floorball.lv reads its own row of a sprite, never the dark rows next to it", async () => {
    document.body.innerHTML = `<section>
      ${rowed(-30, expected(""))}
      ${rowed(-16, expected("contrast:certain"))}
      ${rowed(-26, expected("contrast:review"))}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about a sprite row in a turned or scaled box, where the image is not placed", async () => {
    document.body.innerHTML = `<section>
      ${["rotate:10deg", "transform:rotate(10deg)", "scale:1.2"]
        .map(
          (pose) =>
            `<p style="margin:0 0 60px 40px;width:200px;height:17px;font:13px/17px Arial;color:#555;background:#000 url(${BAND}) 0 -20px no-repeat;${pose}" ${expected("contrast:review")}>Winter sale</p>`
        )
        .join("")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("ignores the offset of tiles spread with repeat: space, as the browser does", async () => {
    document.body.innerHTML = `<section><p style="margin:0;width:160px;height:40px;font:13px/20px Arial;color:#555;background:#000 url(${LIGHT_TILE}) 0 26px space" ${expected("contrast:review")}>Winter sale</p></section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads the row next to its own when centering puts a sprite between two pixels", async () => {
    document.body.innerHTML = `<section>
      ${[
        "top:50%;transform:translateY(-50%)",
        "top:50%;translate:0 -50%",
        "top:18px",
      ]
        .map(
          (place, at) =>
            `<div style="position:relative;height:57px"><p style="position:absolute;margin:0;width:200px;height:21px;font:13px/21px Arial;color:#555;background:url(${BAND}) 0 -19px no-repeat;${place}" ${expected(at === 2 ? "" : "contrast:review")}>Happy gypsy jugs</p></div>`
        )
        .join("")}
    </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("alamy.de keeps the photo under the text when a consent script holds back img.src", async () => {
    const native = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "src"
    );

    Object.defineProperty(HTMLImageElement.prototype, "src", {
      configurable: true,
      get: () => "",
      set: vi.fn<() => void>(),
    });

    try {
      document.body.innerHTML = `<section>
        ${boxed("light", picture(SMALL_DARK, "0 0 / cover"), WHITE, "", "")}
        ${boxed("dark", picture(SMALL_DARK, "0 0 / cover"), INK, "contrast:certain", "contrast:certain")}
      </section>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    } finally {
      if (native !== undefined) {
        Object.defineProperty(HTMLImageElement.prototype, "src", native);
      }
    }
  });
});
