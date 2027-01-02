import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { settle } from "./settle";

const frame = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const WAIT = { interval: 50, timeout: 10_000 };

const FAILS = 'data-expect="contrast:certain"';

const PASSES = 'data-expect=""';

const UNSURE = 'data-expect="contrast:review"';

const DRAWN = `${FAILS} data-expect-webkit="contrast:review"`;

const TYPE = "margin: 0; font: 14px/20px Arial";

const LAZY =
  "content-visibility: auto; contain-intrinsic-size: auto 100px; background: #fff";

const WHITE_SHADE = "#fff 1.33px 0 0";

const lines = (
  verdict: string,
  { css = "", own = UNSURE, shadow = WHITE_SHADE } = {}
): string => `
  <style>*::before, *::after { box-sizing: border-box; } .line { position: relative; color: #999; text-shadow: ${WHITE_SHADE}; } .first { text-shadow: ${shadow}; } ${css}</style>
  <p style="${TYPE}; width: 300px; background: #fff"><span class="first line" ${own}>We store and read data on your device and share it with </span><span class="line" ${verdict}>partners, on this site and in our mail, as well as in other places.</span></p>`;

const consent = (
  verdict: string,
  { floor = "#fff", more = "" } = {}
): string => `
  <div style="height: 4000px; background: #fff"></div>
  <div style="position: fixed; z-index: 100; inset: auto 0 0 0; height: 200px">
    <div style="position: relative; height: 200px; background: ${floor}">
      <span style="${TYPE}; display: block; padding: 10px; background: #fff; color: #06a000; filter: contrast(0.95)" ${verdict}>Continue without accepting</span>${more}
    </div>
  </div>`;

const DRAWER =
  "position: fixed; top: 0; left: 0; z-index: 70; width: 100%; height: 100%; background: #fff; transform: translateX(-100%)";

const UNREAD = `${PASSES} data-expect-webkit="contrast:review"`;

const BLACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='10'/%3E%3C/svg%3E";

const pagePicture = (background: string): string =>
  `<style>body::before { content: ""; position: fixed; inset: 0; z-index: -1; background: ${background}; }</style>`;

const gallery = (label: string, verdict: string): string => `
  <div style="position: relative; width: 300px; height: 120px; background: #fff">
    <div style="display: flex; overflow-x: auto; height: 120px">
      <img alt="" src="${BLACK}" style="flex: none; width: 300px; height: 120px"><img alt="" src="${BLACK}" style="flex: none; width: 300px; height: 120px">
    </div>
    <span style="position: absolute; left: 0; bottom: 20px; z-index: 2; padding: 4px 8px; font: 600 12px/16px Arial; ${label}" ${verdict}>Online price</span>
  </div>`;

const MOVING =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='10'%3E%3Canimate attributeName='y' values='0;1' dur='1s' repeatCount='indefinite'/%3E%3C/rect%3E%3C/svg%3E";

const SPINNER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'%3E%3Crect width='20' height='20' fill='%23ccc'/%3E%3C/svg%3E";

const photoCard = (color: string): string => `
  <div style="position: relative; width: 300px; height: 160px; background: #fff">
    <img alt="" src="${MOVING}" style="display: block; width: 300px; height: 160px; background: url(&quot;${SPINNER}&quot;) center no-repeat">
    <p style="${TYPE}; position: absolute; left: 20px; bottom: 20px; color: ${color}" ${UNSURE}>Last minute</p>
  </div>`;

const imageButton = (color: string): string => `
  <div style="position: relative; width: 300px; height: 160px; background: #fff">
    <input type="image" alt="Search" src="${BLACK}" style="position: absolute; inset: 0; width: 300px; height: 160px">
    <p style="${TYPE}; position: absolute; left: 20px; bottom: 20px; color: ${color}" ${UNSURE}>Last minute</p>
  </div>`;

const badge = (color: string, label = ""): string => `
  <style>@keyframes float { to { transform: translateY(-5px) } }</style>
  <div style="animation: float 2s infinite alternate; width: 110px; margin: 40px">
    <div style="position: relative; display: grid; place-items: center; width: 110px; height: 110px; overflow: hidden; transform: rotate(-24deg)">
      <div style="position: absolute; inset: 0; background: ${color}; clip-path: circle(50%)"></div>
      <div class="badge" style="position: relative; font: 700 13px/29px Arial; color: #fff; ${label}">Kids</div>
    </div>
  </div>`;

const inner = (verdict: string): string =>
  `<div style="height: 100px; overflow: auto"><p style="${TYPE}; color: #999" ${verdict}>Our policy on privacy</p><div style="height: 400px"></div></div>`;

const SOFT = "0 25px 50px -12px rgba(0, 0, 0, 0.25)";

const footer = (
  color: string,
  verdict: string,
  shadow: string,
  { css = "" } = {}
): string => `
  <div style="height: 1500px; background: #fff"></div>
  <footer style="padding: 16px; background: rgb(233, 246, 251)"><a style="${TYPE}; color: ${color}" ${verdict}>Buy a car</a></footer>
  <div style="height: 2000px; background: #fff"></div>
  <div style="${DRAWER}; box-shadow: ${shadow}; ${css}"></div>`;

const GRAY = "rgb(107, 114, 128)";

const pointed = (
  verdict: string,
  { arrow = "", fill = "#12a1c5", font = "12px/12px", names = "" } = {}
): string => `
  <style>.tip::after { content: ""; position: absolute; left: 8px; bottom: 2px; z-index: 1; width: 10px; height: 10px; transform: rotate(45deg); background: ${fill}; ${arrow} }</style>
  <span class="tip ${names}" style="position: relative; display: inline-block; padding: 8px 12px 7px; font: ${font} Arial; color: #fff; background: ${fill}" ${verdict}>New this week</span>`;

const blankDays = (rows: string): string =>
  `<table style="${TYPE}; background: #fff; color: #000"><tbody>${rows}</tbody></table>`;

const BLANK = 'class="blank" style="color: #fff"';

const CASES: Record<string, string> = {
  "taniefajerwerki.pl: an arrow in the label's color over the foot of a letter":
    pointed(DRAWN),
  "an arrow in another color over the foot of a letter": pointed(UNSURE, {
    arrow: "background: #000;",
  }),
  "an arrow over a label that looks disabled": pointed(UNSURE, {
    names: "disabled",
  }),
  "an arrow over a large semibold label between 3:1 and 4.5:1": pointed(
    UNSURE,
    {
      font: "600 20px/20px",
    }
  ),
  "an arrow over a label parked where no scroll reaches it": `<div style="position: absolute; left: -400px; top: 0">${pointed(REPLAYS ? PASSES : UNSURE)}</div>`,
  "a plate in the label's color over most of its letters": pointed(UNSURE, {
    arrow: "width: 60px; height: 20px; transform: none;",
  }),
  "stops.lt: one question for the blank days of a calendar": blankDays(`
    <tr><td><span ${BLANK} ${UNSURE}>S</span></td><td>1</td><td><span ${BLANK} ${PASSES}>S</span></td></tr>
    <tr><td><span ${BLANK} ${PASSES}>S</span></td><td><b ${BLANK} ${UNSURE}>S</b></td><td>2</td></tr>`),
  "blank days drawn in the color of each row": blankDays(`
    <tr><td><span class="blank" style="-webkit-text-fill-color: #fff" ${UNSURE}>S</span></td></tr>
    <tr style="background: #f00"><td><span class="blank" style="-webkit-text-fill-color: #f00" ${UNSURE}>S</span></td></tr>`),
  "two blank texts that share no class": blankDays(`
    <tr><td><span style="color: #fff" ${UNSURE}>S</span></td></tr>
    <tr><td><span style="color: #fff" ${UNSURE}>Call us</span></td></tr>`),
  "blank days of two calendars": `
    ${blankDays(`<tr><td><span ${BLANK} ${UNSURE}>S</span></td></tr>`)}
    ${blankDays(`<tr><td><span ${BLANK} ${UNSURE}>S</span></td></tr>`)}`,
  "blackcircles.ca: one question for the texts of a section still to be laid out": `
    <div style="height: 20000px"></div>
    <section style="${LAZY}"><div style="height: 300px"></div>
      <p style="${TYPE}; color: #999" ${UNSURE}>Select</p>
      <p style="${TYPE}; color: #999" ${PASSES}>Compare</p>
      <p style="${TYPE}; color: #888" ${PASSES}>Save for later</p>
    </section>`,
  "lemondeducampingcar.fr: a line after words whose white shadow ends in the space between":
    lines(FAILS, { own: FAILS }),
  "a line over the far shadow of the words before it": lines(UNSURE, {
    shadow: "#000 60px 0 0",
  }),
  "a line over the blurred shadow of the words before it": lines(UNSURE, {
    shadow: "#000 0 0 16px",
  }),
  "a line over words drawn after the words before it": lines(UNSURE, {
    css: '.first::after { content: "more"; margin-right: -60px; color: #000; }',
  }),
  "a line over the thick underline of the words before it": lines(UNSURE, {
    css: ".first { text-decoration: underline 20px #000; }",
    own: FAILS,
  }),
  "a line over a thick underline that the block around the paragraph draws": `<div style="text-decoration: underline 20px #000">${lines(UNSURE)}</div>`,
  "a line over words with emphasis marks below": lines(UNSURE, {
    css: ".first { text-emphasis: filled circle #000; text-emphasis-position: under right; }",
    own: `${FAILS} data-expect-webkit="contrast:review"`,
  }),
  "a line over a shadow that a box stretches down": `<div style="transform: scaleY(6); transform-origin: 0 0">${lines(UNSURE, { shadow: "#000 0 20px 0" })}</div>`,
  "a line over the shadow of a first letter": lines(UNSURE, {
    css: "p::first-letter { text-shadow: #000 0 40px 0; }",
  }),
  "a line over a shadow that a scaled box stretches": `<div style="scale: 3; transform-origin: 0 0">${lines(UNSURE, { shadow: "#000 3px 0 0" })}</div>`,
  "lemondeducampingcar.fr: a consent layer over a fixed header while the footer is still to be laid out": `
    <div style="position: fixed; z-index: 10; top: 0; left: 0; width: 100%; height: 50px"><svg width="30" height="30" fill="#fff"><path d="M0 0h30v30z"></path></svg></div>
    <div style="height: 20000px; background: #fff"></div>
    <section style="${LAZY}"><div style="height: 300px">Legal</div></section>
    <div style="position: fixed; z-index: 20; inset: 150px 0 0 0"><div style="position: relative; height: 100%; overflow: auto; background: #fff">
      <p style="${TYPE}; color: #999" ${FAILS}>We store and read data</p>
      <div style="height: 2000px"></div>
    </div></div>`,
  "tomato-a.co.jp: a broken page picture paints nothing": `${pagePicture("url(/__pomitka/no-such-picture.png) no-repeat")}
    <p style="${TYPE}; color: #999" ${DRAWN}>Our policy on privacy</p>
    <p style="${TYPE}; color: #111" ${UNREAD}>We keep your data safe</p>`,
  "a page picture from a host that gives no answer": `${pagePicture("url(https://pictures.invalid/page.png) no-repeat")}
    <p style="${TYPE}; color: #999" ${UNSURE}>Our policy on privacy</p>`,
  "eliteperfumes.cl: a label whose plate is dark enough for any photo of the gallery under it":
    gallery("background: rgba(0, 0, 0, 0.72); color: #fff", PASSES),
  "a label whose plate is too pale for any photo of the gallery under it":
    gallery("background: rgba(255, 255, 255, 0.8); color: #aaa", FAILS),
  "a label whose thin plate lets the gallery decide": gallery(
    "background: rgba(0, 0, 0, 0.3); color: #fff",
    UNSURE
  ),
  "invia.cz: pale text on a photo that has a small loading picture behind it":
    photoCard("#fff"),
  "dark text on a photo that has a small loading picture behind it":
    photoCard("#111"),
  "pale text on an image button": imageButton("#999"),
  "dark text on an image button": imageButton("#111"),
  "a broken page picture over a dark fill": `${pagePicture("#000 url(/__pomitka/no-such-picture.png) no-repeat")}
    ${inner(UNSURE)}`,
  "a dark page picture that loads": `${pagePicture(`url("${BLACK}") 0 0 / 100% 100%`)}
    ${inner(PASSES)}`,
  "a dark page picture that fills half of the page": `${pagePicture(`url("${BLACK}") 0 0 / 100% 50% no-repeat`)}
    ${inner(UNSURE)}`,
  "a broken page picture under a scroller": `${pagePicture("url(/__pomitka/no-such-picture.png) no-repeat")}
    ${inner(DRAWN)}`,
  "bilweb.se: pale text under the soft shadow of a closed drawer": footer(
    GRAY,
    FAILS,
    SOFT
  ),
  "dark text under the soft shadow of a closed drawer": footer(
    "#111",
    PASSES,
    SOFT
  ),
  "pale text under the hard shadow of a closed drawer": footer(
    GRAY,
    UNSURE,
    "0 0 4px 40px #000"
  ),
  "dark text under the edge of a half-open see-through drawer": footer(
    "#111",
    UNSURE,
    SOFT,
    { css: "transform: translateX(-80%); background: rgba(0, 0, 0, 0.5)" }
  ),
  "pale text under the crisp shadow of a closed drawer": footer(
    GRAY,
    UNSURE,
    "0 25px 20px 4px rgba(0, 0, 0, 0.25)"
  ),
  "pale text under the two-colored shadow of a closed drawer": footer(
    GRAY,
    UNSURE,
    "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 60px 20px rgba(255, 255, 255, 0.9)"
  ),
};

const CONE = (size: string): string =>
  `<svg ${size} viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0L100 0L50 100z" fill="#666"></path></svg>`;

const LATE_SECTIONS = `
  <style>
    .late { content-visibility: auto; margin-top: 120px; display: flex; align-items: center }
    .art { position: relative; isolation: isolate; overflow: hidden; margin-top: 120px; padding: 160px 0 }
    .art svg { position: absolute; top: -140px; left: 0; z-index: -1 }
  </style>
  <div style="height: 3000px"></div>
  <div class="late" style="display: block"><div style="background: #fff; padding: 110px 0 32px"><p style="${TYPE}; color: #000" ${PASSES}>Solar panels in 2027</p></div></div>
  <div class="art">${CONE('width="100%" height="600"')}</div>
  <div style="margin-top: 20px"><p style="${TYPE}; color: #000" ${PASSES}>Daily news in your mail</p></div>
  <div class="late">${CONE('width="300" height="700"')}</div>
  <div style="margin-top: 20px">${CONE('width="300" height="300"')}</div>
  <div class="late"><div style="height: 700px"><p style="${TYPE}; color: #000" ${PASSES}>The team behind the site</p></div></div>`;

const bannerOver = (fill: string, layer: string): string => `
  <style>
    html { overflow: auto scroll } body { overflow-x: hidden }
    .pin { position: fixed; top: 0; left: 0 }
    .bar { z-index: 9; width: 100%; height: 35px; background: ${fill} }
    .arrow { z-index: 9; margin: 0; padding: 6px; font: 14px/20px Arial; color: #fff }
    @keyframes pass { to { transform: translateY(-300px) } }
  </style>
  <div class="pin bar"></div>
  ${layer}
  <div class="pin arrow"><span>Previous offer</span></div>
  <div style="height: 3000px"></div>`;

const CONSENT = `<div class="pin" style="z-index: 5; width: 100%; height: 100%"><div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.2)"></div><div style="position: fixed; top: 200px; left: 40px; width: 300px; height: 100px; background: #fff"><button>Accept all</button></div></div>`;

const PASSING = `<div class="pin" style="z-index: 9; width: 100%; height: 100%"><div style="position: absolute; top: 300px; left: 0; width: 300px; height: 40px; background: #fff; animation: pass 4s linear infinite"></div></div>`;

const freeBox = (level: number, fill: string): string =>
  `<div class="pin" style="z-index: ${level}; width: 100%; height: 100%"><div style="overflow: auto; margin-top: 200px; width: 300px; height: 100px"><div style="position: absolute; top: 0; left: 0; width: 300px; height: 35px; background: ${fill}"></div><div style="height: 400px"></div></div></div>`;

const MOVED_PAINT = `<svg width="0" height="0"><filter id="up" x="-100%" y="-300%" width="300%" height="700%"><feOffset dy="-60"></feOffset></filter></svg><div class="pin" style="z-index: 5; width: 100%; height: 100%"><div style="position: absolute; inset: 0; background: #fff"></div><div style="position: absolute; top: 60px; left: 0; width: 300px; height: 35px; background: #102a5c; filter: url(#up)"></div></div>`;

describe("contrast on real pages, part seven", () => {
  let engine: Engine | null = null;

  beforeAll(() => {
    performance.clearResourceTimings();
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    scrollTo(0, 0);
    document.body.replaceChildren();
  });

  it.each(Object.entries(CASES))("%s", async (_, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports a label under its arrow that fails only AAA as an AAA failure", async () => {
    document.body.innerHTML = pointed("", { fill: "#1b6a82" });
    engine = await audit("aaa", [contrast]);

    expect(
      [...engine.issues.values()].map(({ level, tier, wcag }) => ({
        level,
        tier,
        wcag,
      }))
    ).toStrictEqual([
      REPLAYS
        ? { level: "aaa", tier: "certain", wcag: "1.4.6" }
        : { level: undefined, tier: "review", wcag: undefined },
    ]);
  });

  it("gives each text of a section in a shadow root its own answer once it is laid out", async () => {
    document.body.innerHTML = '<div style="height: 20000px"></div><div></div>';

    const root = document.body.lastElementChild?.attachShadow({ mode: "open" });

    if (root === undefined) {
      throw new Error("no shadow root");
    }

    root.innerHTML = `<section style="${LAZY}"><div style="height: 300px"></div><p style="color: #999">One</p><p style="color: #999">Two</p></section>`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const reasons = (): (string | undefined)[] =>
      [...(engine?.issues.values() ?? [])].map(({ reason }) => reason);

    const [before, ...more] = reasons();

    expect(more).toStrictEqual([]);

    scrollTo(0, 20_000);
    await vi.waitUntil(() => !reasons().includes(before), WAIT);
    await settle(engine);

    expect(reasons()).toHaveLength(2);
    expect(reasons()).not.toContain(before);
  });

  it("keeps the question of a section on its first text after the texts change places", async () => {
    document.body.innerHTML = `<div style="height: 20000px"></div><section style="${LAZY}"><div style="height: 300px"></div>${["a", "b", "c", "d"].map((id) => `<p id="${id}" style="color: #999">Text ${id}</p>`).join("")}</section>`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const asked = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ el }) => el.id);

    expect(asked()).toStrictEqual(["a"]);

    document
      .querySelector("#b")
      ?.before(document.querySelector("#d") ?? "no text");

    await settle(engine);
    document.querySelector("#a")?.remove();
    await settle(engine);

    expect(asked()).toStrictEqual(["d"]);
  });

  it("asks about text over a picture whose blob is gone", async () => {
    const pixel = document.createElement("canvas");

    pixel.getContext("2d")?.fillRect(0, 0, 300, 150);

    const url = await new Promise<string>((resolve) => {
      pixel.toBlob((blob) => {
        resolve(blob === null ? "" : URL.createObjectURL(blob));
      });
    });
    const image = new Image();

    image.src = url;
    await image.decode();

    document.body.innerHTML = `
      <style>.card { position: relative; z-index: 0; } .card::before { content: ""; position: absolute; inset: 0; z-index: -1; background: url("${url}"); }</style>
      <div class="card"><p style="${TYPE}; color: #999" ${UNSURE}>Our policy</p><p style="${TYPE}; color: #444" ${UNSURE}>We keep your data</p></div>
      <div style="background: url('${url}')"><p style="${TYPE}; color: #999" ${UNSURE}>Our policy</p><p style="${TYPE}; color: #444" ${UNSURE}>We keep your data</p></div>`;

    await frame();
    await frame();
    URL.revokeObjectURL(url);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a filtered button in a consent layer opened far down the page (lemondeducampingcar.fr)", async () => {
    document.body.innerHTML = consent(DRAWN);
    scrollTo(0, 900);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports the color of a turned badge, not the page behind it (pampili.com.br)", async () => {
    document.body.innerHTML = badge("rgb(226, 84, 152)");
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].map(({ data, tier }) => [
        tier,
        data?.bg,
        data?.ratio,
      ])
    ).toStrictEqual([["certain", "rgb(226 84 152)", 3.52]]);
  });

  it("reports the faded color of a label on a turned badge", async () => {
    document.body.innerHTML = badge("#111", "opacity: 0.35");
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].map(({ data, tier }) => [
        tier,
        data?.fg,
        data?.bg,
        data?.ratio,
      ])
    ).toStrictEqual([["certain", "rgb(100 100 100)", "rgb(17 17 17)", 3.2]]);
  });

  it("ignores pictures that meet a text only until their section is laid out (energievergelijk.nl)", async () => {
    document.body.innerHTML = LATE_SECTIONS;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["reads the fill of a fixed bar", "#102a5c", CONSENT, []],
    ["reports that fill when it fails", "#4376f7", CONSENT, ["certain 4.05"]],
    ["asks when a box passes by", "#102a5c", PASSING, ["review"]],
    [
      "asks when a box leaves its scroller and covers the text",
      "#102a5c",
      freeBox(9, "#fff"),
      ["review"],
    ],
    [
      "asks when a box leaves its scroller and shows through the bar",
      "rgba(16, 42, 92, 0.3)",
      freeBox(5, "#102a5c"),
      ["review"],
    ],
    [
      "asks when a filter moves paint under the bar",
      "rgba(16, 42, 92, 0.3)",
      MOVED_PAINT,
      ["review"],
    ],
  ])(
    "%s beside other fixed layers (sportovna.cz)",
    async (_name, fill, layer, expected) => {
      document.body.innerHTML = bannerOver(fill, layer);
      engine = await audit("aa", [contrast]);
      await settle(engine);

      const arrow = document.querySelector(".arrow span");
      const found = [...engine.issues.values()].flatMap(({ data, el, tier }) =>
        el === arrow
          ? [tier === "certain" ? `${tier} ${String(data?.ratio)}` : tier]
          : []
      );

      expect(found).toStrictEqual(REPLAYS ? expected : ["review"]);
    }
  );
});
