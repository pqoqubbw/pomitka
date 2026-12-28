import { afterEach, describe, expect, it, vi } from "vitest";

import { start } from "../src";
import { OPEN_MS } from "../src/core/opening";
import {
  COVERED_REASON,
  CROSSED_REASON,
  VEIL_REASON,
} from "../src/core/reasons";
import { ARRIVE_MS, contrast } from "../src/rules/contrast";
import { labelFor } from "../src/rules/label-for";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS, sleep } from "./helpers";
import { settle } from "./settle";

const TEXT = "margin:0;font:16px/24px sans-serif;background:#fff;";

const PAGE = `
  <header style="position:sticky;top:0;height:60px;background:#000;z-index:10"></header>
  <div style="height:3000px;background:#fff">
    <p id="near" style="${TEXT}color:#999">Faint text near the top</p>
  </div>
  <p id="far" style="${TEXT}color:#999">Faint text far below the fold</p>
  <p id="fine" style="${TEXT}color:#222">Dark text far below the fold</p>
  <div style="position:relative;background:#fff;padding:8px">
    <span style="position:absolute;inset:0;background:#000"></span>
    <p id="covered" style="${TEXT}position:relative;color:#999;background:transparent">Gray text on a black overlay passes</p>
  </div>
  <div style="height:2000px"></div>
`;

const REVEAL_MS = 2000;

const sidebarItem = (index: number): string =>
  `<p id="item-${index}" style="margin: 0; padding: 4px 8px; font: 14px/20px sans-serif; color: #999">Sidebar item ${index}</p>`;

const LINK = `class="mantine-focus-auto mantine-Anchor-root" href="/core/loader/" style="color: rgb(34, 139, 230); text-decoration: none"`;

const NEXT_PAGE = `
  <p style="${TEXT}font-size: 15px">When the <code>loading</code> prop is set, a <a id="near" ${LINK}>Loader</a> with overlay will be rendered.</p>
  <div style="height: 3000px"></div>
  <p style="${TEXT}font-size: 15px"><a id="far" ${LINK}>Loader</a> color depends on the <code>Button</code> variant.</p>
  <div style="height: 2000px"></div>
  <next-route-announcer><p aria-live="assertive" id="__next-route-announcer__" role="alert" style="border: 0; clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; top: 0; width: 1px; white-space: nowrap"></p></next-route-announcer>
`;

const withoutRegistry = async <T>(run: () => Promise<T>): Promise<T> => {
  const own = Object.getOwnPropertyDescriptor(window, "customElements");

  Object.defineProperty(window, "customElements", {
    configurable: true,
    value: null,
  });

  try {
    return await run();
  } finally {
    if (own) {
      Object.defineProperty(window, "customElements", own);
    } else {
      Reflect.deleteProperty(window, "customElements");
    }
  }
};

const scrolled = async (
  move: () => void,
  target: EventTarget = window
): Promise<void> => {
  await new Promise((resolve) => {
    target.addEventListener("scroll", resolve, { capture: true, once: true });
    move();
  });
};

const engines: Engine[] = [];

const cleanUp = (): void => {
  for (const engine of engines.splice(0)) {
    engine.stop();
  }

  document.body.innerHTML = "";
  scrollTo(0, 0);
};

const drifting = (place: string): string => `
  <style>
    @keyframes drift { from { transform: none; } to { transform: translateX(8px); } }
    #hero { position: relative; isolation: isolate; width: 700px; padding: 100px 20px; background: linear-gradient(90deg, #111, #fff); color: #fff; font: 32px/40px Arial; }
    #hero::before { content: ""; position: absolute; ${place}; min-width: 40px; min-height: 40px; z-index: -1; background: radial-gradient(rgba(255, 255, 255, 0.5), transparent); animation: drift 2s linear infinite alternate; }
  </style>
  <div id="hero"><b id="word">Fast</b></div>`;

const note = (id: string): string =>
  `<p id="${id}" style="margin:0;font:16px/24px sans-serif;color:#7b7473">Available on iOS</p>`;

const snapshot = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id}:${issue.rule}:${issue.tier}:${issue.reason ?? ""}`
    )
    .toSorted();

describe("contrast decided without the viewport", () => {
  afterEach(cleanUp);

  it("decides text below the fold on the first pass", async () => {
    document.body.innerHTML = PAGE;
    scrollTo(0, 0);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      ...(REPLAYS ? [] : [`covered:contrast:review:${COVERED_REASON}`]),
      "far:contrast:certain:",
      "near:contrast:certain:",
    ]);
  });

  it("ignores a full-screen fixed layer that paints nothing", async () => {
    document.body.innerHTML = `
      <p id="faint" style="${TEXT}color:#999">Faint text under an empty layer</p>
      <div style="position:fixed;inset:0;pointer-events:none;z-index:100"><div style="opacity:0"><div style="position:absolute;background:#fff;width:80px;height:40px">Tip</div></div></div>
      <div style="position:fixed;inset:0;pointer-events:none;background:rgba(0,0,0,0.5);opacity:0"></div>
    `;

    const quiet = await audit("aa", [contrast]);

    engines.push(quiet);
    await settle(quiet);

    const empty = snapshot(quiet);

    quiet.stop();
    engines.pop();

    document.body.insertAdjacentHTML(
      "beforeend",
      '<div style="position:fixed;inset:0;pointer-events:none"><div style="position:absolute;left:0;top:0;width:60px;height:30px;background:#000"></div></div>'
    );

    const covered = await audit("aa", [contrast]);

    engines.push(covered);
    await settle(covered);

    expect([empty, snapshot(covered)]).toStrictEqual([
      ["faint:contrast:certain:"],
      [
        "faint:contrast:review:measured on its own background, but another element might cover it",
      ],
    ]);
  });

  it("follows a fixed page layer that turns opaque and back, whatever it was before (wheely.com)", async () => {
    document.body.innerHTML = `
      <main style="position:relative;isolation:isolate;height:300vh;background:#ebe3da">
        <div id="layer" style="position:fixed;inset:0;z-index:-1;background:#fff;opacity:.45"></div>
        <div style="height:300px"></div>
      </main>
      <footer style="padding:20px;background:#f8f5f1"><p id="note" style="margin:0;font:16px/24px sans-serif;color:#7b7473">Available on iOS and Android</p></footer>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    const seen: string[][] = [];

    for (const opacity of ["0.45", "1", "0.45", "0", "1"]) {
      document
        .querySelector("#layer")
        ?.setAttribute(
          "style",
          `position:fixed;inset:0;z-index:-1;background:#fff;opacity:${opacity}`
        );

      await settle(engine);
      seen.push(snapshot(engine));
    }

    const fails = ["note:contrast:certain:"];
    const asks = [
      "note:contrast:review:measured on its own background, but another element might cover it",
    ];

    expect(seen).toStrictEqual([fails, asks, fails, fails, asks]);
  });

  it.each([
    [
      "the layer holds the fill in a child",
      "",
      "<div style='height:100%;background:#fff'></div>",
      "#layer",
    ],
    ["a wrapper fades it", "background:#fff", "", "#fade"],
    [
      "a gradient fills it",
      "background:linear-gradient(#fff,#fff)",
      "",
      "#layer",
    ],
  ])("checks far text again when %s", async (_, style, inner, faded) => {
    document.body.innerHTML = `
      <main style="position:relative;isolation:isolate;height:300vh;background:#ebe3da">
        <div id="fade"><div id="layer" style="position:fixed;inset:0;z-index:-1;${style}">${inner}</div></div>
        <div style="height:300px"></div>
      </main>
      <footer style="padding:20px;background:#f8f5f1"><p id="note" style="margin:0;font:16px/24px sans-serif;color:#7b7473">Available on iOS and Android</p></footer>`;

    const layer = document.querySelector<HTMLElement>(faded);

    layer?.style.setProperty("opacity", "0.45");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    const before = snapshot(engine);

    layer?.style.setProperty("opacity", "1");
    await settle(engine);

    const after = snapshot(engine);

    layer?.style.setProperty("opacity", "0.45");
    await settle(engine);

    expect([before, after, snapshot(engine)]).toStrictEqual([
      ["note:contrast:certain:"],
      [
        "note:contrast:review:measured on its own background, but another element might cover it",
      ],
      ["note:contrast:certain:"],
    ]);
  });

  it("notices a page layer that changes while the whole page is being checked", async () => {
    document.body.innerHTML = `
      <main style="position:relative;isolation:isolate;height:300vh;background:#ebe3da">
        <div id="layer" style="position:fixed;inset:0;z-index:-1;background:#fff;opacity:.45"></div>
      </main>
      <footer style="padding:20px;background:#f8f5f1">${note("first")}${note("last")}</footer>`;

    const layer = document.querySelector<HTMLElement>("#layer");
    let next = "";

    const probe: Rule = {
      check: (el) => {
        if (el.id === "last" && next !== "") {
          layer?.style.setProperty("opacity", next);
          next = "";
        }

        return null;
      },
      meta: {
        family: "structure",
        help: "",
        id: "probe-layer",
        label: "",
        level: "a",
        title: "",
        wcag: "",
      },
      scope: "element",
    };

    const engine = await audit("aa", [contrast, probe]);

    engines.push(engine);

    const seen: string[][] = [];

    for (const opacity of ["1", "0.45"]) {
      next = opacity;
      engine.rescan();
      await settle(engine);
      seen.push([...engine.issues.values()].map(({ tier }) => tier));
    }

    expect(seen).toStrictEqual([
      ["review", "review"],
      ["certain", "certain"],
    ]);
  });

  it("checks the text under a page layer again once a dialog in front of it closes", async () => {
    document.body.innerHTML = `
      <main style="position:relative;isolation:isolate;height:300vh;background:#ebe3da">
        <div id="layer" style="position:fixed;inset:0;z-index:-1;background:#fff;opacity:.45"></div>
        <div id="offer" role="dialog" aria-modal="true" aria-label="Offer" hidden style="width:200px;height:100px;background:#fff">Join us</div>
      </main>
      <footer style="padding:20px;background:#f8f5f1"><p id="note" style="margin:0;font:16px/24px sans-serif;color:#7b7473">Available on iOS and Android</p></footer>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    const seen: string[][] = [];

    for (const shut of [true, false, true]) {
      document.querySelector("#offer")?.toggleAttribute("hidden", shut);
      await settle(engine);
      seen.push([...engine.issues.values()].map(({ el }) => el.id));
    }

    expect(seen).toStrictEqual([["note"], ["layer"], ["note"]]);
  });

  it("ignores a full-screen fixed backdrop that paints below the content", async () => {
    const backdrop =
      '<div style="position:fixed;inset:0;pointer-events:none;background:#141414"></div>';
    const content = `<div style="position:relative;z-index:10;background:#0a0a0a;padding:8px"><p id="raised" style="margin:0;font:16px/24px sans-serif;color:#444">Faint text above a fixed backdrop</p></div>`;

    document.body.innerHTML = `${backdrop}${content}`;

    const below = await audit("aa", [contrast]);

    engines.push(below);
    await settle(below);

    const under = snapshot(below);

    below.stop();
    engines.pop();
    document.body.innerHTML = `${content}${backdrop.replace("pointer-events:none;", "pointer-events:none;z-index:20;")}`;

    const above = await audit("aa", [contrast]);

    engines.push(above);
    await settle(above);

    expect([under, snapshot(above)]).toStrictEqual([
      ["raised:contrast:certain:"],
      [
        "raised:contrast:review:measured on its own background, but another element might cover it",
      ],
    ]);
  });

  it("skips code fully under an opaque floating panel and judges it once the panel goes", async () => {
    document.body.innerHTML = `<div style="position:relative;width:620px;height:160px;overflow:hidden;border-radius:18px;background:#191918;font:13px/22px monospace"><span id="t" style="position:absolute;left:300px;top:60px;color:#444">right</span><div id="panel" style="position:absolute;z-index:10;left:250px;top:8px;width:208px;height:140px;overflow:hidden;border-radius:12px;background:linear-gradient(#f4f4f2,#e4e4e2)"><button type="button" style="display:block;margin:8px;border:0;background:none;color:#333;font:12px sans-serif">Preview</button></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const hidden = snapshot(engine);

    document.querySelector("#panel")?.remove();
    await settle(engine);

    expect([hidden, snapshot(engine)]).toStrictEqual([
      [],
      ["t:contrast:certain:"],
    ]);
  });

  it("skips text under a OneTrust dimmer and judges it once the dimmer goes", async () => {
    document.body.innerHTML = `<p id="dimmed" style="${TEXT}color:#999">Pricing for every team</p><div id="onetrust-consent-sdk"><div id="filter" class="onetrust-pc-dark-filter ot-fade-in" style="position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2147483645"></div><div id="onetrust-banner-sdk" style="position:fixed;top:90px;left:14px;width:650px;padding:20px;background:rgb(36,34,62);z-index:2147483645"><h2 id="title" style="margin:0;font:16px/24px sans-serif;color:#fff">Your privacy is important to us</h2></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const open = snapshot(engine);

    document.querySelector("#filter")?.remove();
    await settle(engine);

    expect([open, snapshot(engine)]).toStrictEqual([
      [`filter:contrast:review:${VEIL_REASON}`],
      ["dimmed:contrast:certain:"],
    ]);
  });

  it("skips text under a popup that locks the page with a fixed root (yespo.io)", async () => {
    document.body.innerHTML = `<style>html { position: fixed; width: 100%; overflow: hidden scroll }</style><p id="dimmed" style="${TEXT}color:#999">Coming soon</p><div id="popup" role="dialog" style="position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.7)"></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const open = snapshot(engine);

    document.querySelector("#popup")?.remove();
    await settle(engine);

    expect([open, snapshot(engine)]).toStrictEqual([
      [`popup:contrast:review:${VEIL_REASON}`],
      ["dimmed:contrast:certain:"],
    ]);
  });

  it("skips text under an Axeptio banner that dims the page with a gradient (gladia.io)", async () => {
    document.body.innerHTML = `<p id="dimmed" style="${TEXT}color:#999">Speech to text for every team</p><div id="axeptio" style="position:relative;z-index:9999"></div>`;

    const shadow = document
      .querySelector("#axeptio")
      ?.attachShadow({ mode: "open" });

    if (!shadow) {
      throw new Error("no shadow root");
    }

    shadow.innerHTML = `<style>.overlay{position:fixed;inset:0;z-index:20}.overlay::before{content:"";position:absolute;inset:0;opacity:.6;background:radial-gradient(50vh, rgb(87, 61, 61), rgb(74, 12, 12))}</style><div class="overlay" id="overlay"><div style="position:absolute;left:100px;top:100px;width:300px;height:200px;background:#080000"></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `overlay:contrast:review:${VEIL_REASON}`,
    ]);
  });

  describe.each([
    [
      "the pinned layer",
      (style: string) =>
        `<div id="layer" style="position:fixed;inset:0;z-index:9;${style}"></div>`,
    ],
    [
      "a child of the pinned layer",
      (style: string) =>
        `<div id="layer" style="position:fixed;inset:0;z-index:9"><div style="position:absolute;inset:0;${style}"></div><div role="dialog" aria-modal="true" style="position:absolute;left:350px;top:200px;background:#fff">Delete?</div></div>`,
    ],
  ])("with a tint on %s", (_, layer) => {
    it.each([
      [
        "an inset clip-path of zero",
        "clip-path:inset(0);background:rgb(0 0 0/.5)",
      ],
      [
        "a circle that has opened",
        "clip-path:circle(150% at 100% 0);background:rgb(0 0 0/.5)",
      ],
      [
        "a polygon around the whole box",
        "clip-path:polygon(0 0,100% 0,100% 100%,0 100%);background:rgb(0 0 0/.5)",
      ],
      [
        "a hole cut by path()",
        "clip-path:path(evenodd,'M0 0H9000V9000H0Z M20 20H60V60H20Z');background:rgb(0 0 0/.5)",
      ],
      [
        "an inset that names its box",
        "clip-path:inset(0) padding-box;background:rgb(0 0 0/.5)",
      ],
      [
        "a circle without a radius",
        "clip-path:circle(farthest-side at 100% 0);background:rgb(0 0 0/.5)",
      ],
      [
        "an outline drawn twice",
        "clip-path:polygon(nonzero,0 0,100% 0,100% 100%,0 100%,0 0,100% 0,100% 100%,0 100%);background:rgb(0 0 0/.5)",
      ],
      [
        "a gradient that doesn't repeat",
        "background:linear-gradient(rgb(0 0 20/.6),rgb(20 0 60/.6)) center no-repeat",
      ],
      [
        "a gradient sized to the box",
        "background:linear-gradient(rgb(0 0 20/.6),rgb(20 0 60/.6)) 0 0/100% 100%",
      ],
      ["a content box without padding", "background:rgb(0 0 0/.5) content-box"],
    ])("keeps the page dimmed with %s", async (__, style) => {
      document.body.innerHTML = `<p id="faint" style="${TEXT}color:#737373">Latest topics</p>${layer(style)}`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine)).toStrictEqual([
        `layer:contrast:review:${VEIL_REASON}`,
      ]);
    });

    it.each([
      [
        "a closed circle",
        "clip-path:circle(0 at 100% 0);background:rgb(0 0 0/.5)",
      ],
      [
        "a circle in one corner",
        "clip-path:circle(40px at 100% 0);background:rgb(0 0 0/.5)",
      ],
      [
        "an inset that leaves a strip",
        "clip-path:inset(0 0 99% 0);background:rgb(0 0 0/.5)",
      ],
      [
        "a gradient moved off the page",
        "background:linear-gradient(rgb(0 0 20/.6),rgb(20 0 60/.6)) no-repeat 0 9999px",
      ],
    ])("judges the page with %s", async (__, style) => {
      document.body.innerHTML = `<p id="faint" style="${TEXT}color:#999">Latest topics</p>${layer(style)}`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine).join(" ")).toContain("faint:contrast:");
      expect(snapshot(engine).join(" ")).not.toContain(VEIL_REASON);
    });
  });

  it("judges the page under a closed menu whose tint is a child of the clipped layer", async () => {
    document.body.innerHTML = `<p id="faint" style="${TEXT}color:#999">Latest topics</p><div style="position:fixed;inset:0;z-index:9;clip-path:circle(0 at 100% 0)"><div style="position:absolute;inset:0;background:rgb(0 0 20/.9)"></div><nav><a href="#home">Home page</a></nav></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual(["faint:contrast:certain:"]);
  });

  it("keeps the verdict of the page under a soft light film", async () => {
    document.body.innerHTML = `<p id="faint" style="${TEXT}color:#999">Latest topics</p><div style="position:fixed;inset:0;z-index:9;pointer-events:none;opacity:.3;mix-blend-mode:soft-light;background:linear-gradient(45deg,#f0f,#0ff)"></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine).join(" ")).toContain("faint:contrast:");
    expect(snapshot(engine).join(" ")).not.toContain(VEIL_REASON);
  });

  it("skips text under an iubenda banner that dims the page with a pseudo-element and judges it once the banner goes", async () => {
    document.body.innerHTML = `<style>#banner{position:fixed;inset:0;display:flex;align-items:flex-end;overflow:hidden;pointer-events:none;z-index:99999998}#banner::before{content:"";position:fixed;inset:0;background:rgba(0,0,0,.5)}</style><p id="dimmed" style="${TEXT}color:#999">The new Payments API</p><p id="fine" style="${TEXT}color:#333">Read the docs</p><div id="banner"><div style="position:relative;z-index:2;width:100%;padding:20px;background:#fff"><p id="title" style="${TEXT}color:#222">Your privacy matters</p></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const open = snapshot(engine);

    document.querySelector("#banner")?.remove();
    await settle(engine);

    expect([open, snapshot(engine)]).toStrictEqual([
      [`banner:contrast:review:${VEIL_REASON}`],
      ["dimmed:contrast:certain:"],
    ]);
  });

  it.each([
    [
      "a hidden pseudo-element",
      "visibility: hidden; background: rgba(0,0,0,.5)",
    ],
    [
      "a clipped away pseudo-element",
      "clip-path: inset(100%); background: rgba(0,0,0,.5)",
    ],
    [
      "a blurred glow in a corner",
      "inset: auto 0 0 auto; width: 200px; height: 200px; filter: blur(600px); background: rgba(0,0,0,.5)",
    ],
    ["a faint tint", "background: rgba(0,0,0,.03)"],
    [
      "a glow that fades out",
      "background: radial-gradient(rgba(80,40,200,.4), rgba(80,40,200,0))",
    ],
  ])("doesn't take %s for a dimmed page", async (_name, style) => {
    document.body.innerHTML = `<style>#shell{position:fixed;inset:0;pointer-events:none;z-index:9}#shell::before{content:"";position:fixed;inset:0;${style}}</style><p id="faint" style="${TEXT}color:#999">Latest topics</p><div id="shell"></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine).map((row) => row.split(":")[0])).toStrictEqual([
      "faint",
    ]);
  });

  it("doesn't take a tinted layer below the page for a dimmed page", async () => {
    document.body.innerHTML = `<div id="back" style="position:fixed;inset:0;z-index:-1;background:rgba(0,0,80,.2)"></div><p id="faint" style="${TEXT}color:#999">Latest topics</p>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine).map((row) => row.split(":")[0])).toStrictEqual([
      "faint",
    ]);
  });

  it.each([
    ["a banner in the corner", "inset: 0", "width: 480px; height: 60px"],
    [
      "a menu above the screen",
      "inset: 0; background: #111; transform: translateY(-100%)",
      "width: 480px; height: 60px",
    ],
  ])(
    "judges text that scrolls past %s of a full-screen fixed layer",
    async (_, layer, panel) => {
      document.body.innerHTML = `<style>#layer { position: fixed; ${layer}; z-index: 9; display: flex; align-items: flex-end; overflow: hidden; pointer-events: none } #panel { position: relative; ${panel}; background: #f8fbfc }</style>
        <div style="height: 3000px; background: #fff; position: relative"><p id="under" style="${TEXT}position:absolute;top:1600px;color:#999">Countries covered</p><div style="position: absolute; top: 1800px; width: 600px; overflow: hidden"><p id="boxed" style="${TEXT}color:#999">Accounting platforms</p></div></div>
        <div id="layer"><div id="panel"><p style="${TEXT}color:#222">Your privacy matters</p></div></div>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine)).toStrictEqual([
        "boxed:contrast:certain:",
        "under:contrast:certain:",
      ]);
    }
  );

  it("asks about text that rests under the corner of a full-screen fixed layer", async () => {
    document.body.innerHTML = `<div style="position: absolute; left: 0; top: 0; background: #fff"><p id="under" style="${TEXT}color:#999">Countries covered here</p></div>
      <div style="position: fixed; inset: 0; z-index: 9; overflow: hidden; pointer-events: none"><div style="position: relative; width: 60px; height: 60px; background: #111"></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine).map((line) => line.split(":")[2])).toStrictEqual([
      "review",
    ]);
  });

  it("doesn't take a background layer with a scrim for a dimmed page", async () => {
    document.body.innerHTML = `<style>#bg{position:fixed;inset:0;z-index:0;background:#335}#bg::before{content:"";position:absolute;inset:0;background:rgba(0,0,0,.5)}</style><a href="#light" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">Skip to content</a><div id="bg"></div><main style="position:relative;z-index:1"><p id="light" style="${TEXT}color:#fff;background:none">Latest topics</p></main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine).join(" ")).not.toContain(VEIL_REASON);
  });

  it("checks the page while a closed drawer waits beside the screen (myshell.ai)", async () => {
    document.body.innerHTML = `<p id="faint" style="${TEXT}color:#999">Portrait maker</p><div id="drawer" style="position:fixed;top:0;bottom:0;left:-100vw;width:100vw;z-index:90"><div style="position:absolute;inset:0;background:rgba(250,249,248,.5)"></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const closed = snapshot(engine);

    document
      .querySelector<HTMLElement>("#drawer")
      ?.style.setProperty("left", "0");

    await settle(engine);

    expect([closed, snapshot(engine)]).toStrictEqual([
      ["faint:contrast:certain:"],
      [`drawer:contrast:review:${VEIL_REASON}`],
    ]);
  });

  it.each([
    ["nothing", ""],
    ["a closed dialog", '<div role="dialog" style="display:none">Film</div>'],
    [
      "a dialog without a box whose content is hidden",
      '<div role="dialog" style="display:contents"><div style="visibility:hidden;width:200px;height:60px">Film</div></div>',
    ],
    [
      "a hidden dialog",
      '<div role="dialog" style="visibility:hidden;width:200px;height:60px">Film</div>',
    ],
  ])(
    "doesn't take a section with %s in it, pinned while the page scrolls, for a dimmed page (withjoy.com)",
    async (_, inside) => {
      document.body.innerHTML = `<div style="position:relative;height:300vh"><section style="position:fixed;inset:0;z-index:1"><div style="position:absolute;inset:0;background:rgba(0,0,0,.5)"></div>${inside}</section></div><p id="faint" style="${TEXT}color:#999">What couples say</p>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine).join(" ")).not.toContain(VEIL_REASON);
    }
  );

  it.each([
    ["absolute", 0],
    ["absolute", 200],
    ["fixed", 200],
  ])(
    "keeps the page dimmed by an %s backdrop in a dialog scrolled to %i",
    async (position, top) => {
      document.body.innerHTML = `<p id="faint" style="${TEXT}color:#999">Page text</p><div id="dialog" style="position:fixed;inset:0;overflow-y:auto"><div style="position:${position};inset:0;background:rgba(0,0,0,.5)"></div><div style="position:relative;margin:80px auto;width:300px;height:3000px;background:#fff"></div></div>`;
      document.querySelector("#dialog")?.scrollTo(0, top);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine)).toStrictEqual([
        `dialog:contrast:review:${VEIL_REASON}`,
      ]);
    }
  );

  it.each([
    [
      "is the pinned layer",
      '<div id="dialog" role="dialog" aria-modal="true" style="position:fixed;inset:0;background:rgba(0,0,0,.5)"></div>',
    ],
    [
      "sits inside the pinned layer",
      '<div id="dialog" role="presentation" style="position:fixed;inset:0;z-index:9"><div style="position:absolute;inset:0;background:rgba(0,0,0,.5)"></div><div role="dialog" aria-modal="true"></div></div>',
    ],
    [
      "has no box of its own",
      '<div id="dialog" style="position:fixed;inset:0;z-index:9"><div style="position:absolute;inset:0;background:rgba(0,0,0,.5)"></div><div role="dialog" aria-modal="true" style="display:contents"><div style="position:absolute;left:300px;top:200px;width:300px;height:80px;background:#fff"></div></div></div>',
    ],
  ])(
    "keeps the page dimmed when a dialog alone in a tall wrapper %s",
    async (_, modal) => {
      document.body.innerHTML = `<p id="faint" style="${TEXT}color:#999">Page text</p><main style="min-height:200vh">${modal}</main>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine)).toStrictEqual([
        `dialog:contrast:review:${VEIL_REASON}`,
      ]);
    }
  );

  it("keeps the page dimmed by a dialog that hides its overflow and was scrolled by focus", async () => {
    document.body.innerHTML = `<p id="faint" style="${TEXT}color:#999">Page text</p><div id="dialog" style="position:fixed;inset:0;overflow:hidden"><div style="position:fixed;inset:0;background:rgba(0,0,0,.5)"></div><div style="height:3000px"></div></div>`;
    document.querySelector("#dialog")?.scrollTo(0, 60);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `dialog:contrast:review:${VEIL_REASON}`,
    ]);
  });

  it.each([0, 170])(
    "asks about text that crosses a fixed card with a drop shadow at scroll %i",
    async (top) => {
      document.body.innerHTML = `<div style="position:fixed;inset:12px;border-radius:16px;background:#fff;filter:drop-shadow(0 3px 3px rgba(0,0,0,.4));z-index:-1"></div><div style="padding:140px 40px 3000px"><p id="faint" style="${TEXT}color:#999;background:none">Body text</p></div>`;
      scrollTo(0, top);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      scrollTo(0, 0);

      expect(snapshot(engine).map((line) => line.split(":")[2])).toStrictEqual([
        "review",
      ]);
    }
  );

  it("gives a code block one answer at every place of its own scroll", async () => {
    document.body.innerHTML = `<pre id="code" style="margin:0;height:200px;overflow:auto;background:#fff;color:#999;font:16px/24px monospace">${"npm install\n".repeat(40)}</pre><div style="position:fixed;inset:0;z-index:9;display:flex;align-items:flex-end;pointer-events:none"><div style="width:480px;height:60px;background:#f8fbfc"></div></div>`;

    const code = document.querySelector("#code");
    const seen: string[][] = [];
    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    for (const top of [0, 300, 760]) {
      code?.scrollTo(0, top);
      code?.classList.toggle("moved");
      await settle(engine);
      seen.push(snapshot(engine));
    }

    expect(seen).toStrictEqual(
      Array.from({ length: 3 }, () => ["code:contrast:certain:"])
    );
  });

  it("asks about a loading veil once text appears under it", async () => {
    document.body.innerHTML = `<div id="app" style="display:none"><p id="dimmed" style="${TEXT}color:#999">Latest topics</p></div><div id="veil" style="position:fixed;inset:0;z-index:9;background:rgba(255,255,255,.7)"></div><p style="${TEXT}position:fixed;top:200px;z-index:10;color:#222">Loading</p>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const app = document.querySelector<HTMLElement>("#app");

    if (app) {
      app.style.display = "block";
    }

    await vi.waitFor(() => {
      expect(snapshot(engine)).toStrictEqual([
        `veil:contrast:review:${VEIL_REASON}`,
      ]);
    });
  });

  it("asks once about a veil over text in a shadow root", async () => {
    document.body.innerHTML = `<div id="host"></div><div id="veil" style="position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.5)"></div>`;

    const root = document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" });

    if (root) {
      root.innerHTML = `<p style="${TEXT}color:#999">Latest topics</p><p style="${TEXT}color:#999">Older topics</p>`;
    }

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `veil:contrast:review:${VEIL_REASON}`,
    ]);
  });

  it("finds the dimmed text behind a dialog with a long table", async () => {
    const rows = Array.from(
      { length: 1500 },
      (_, at) => `<li><span>Row ${at}</span></li>`
    ).join("\n");

    document.body.innerHTML = `<div role="dialog" style="position:fixed;z-index:10;top:100px;left:300px;width:200px;height:200px;overflow:auto;background:#fff"><ul style="${TEXT}color:#222">${rows}</ul></div><div id="veil" style="position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.5)"></div><p style="${TEXT}color:#999">Latest topics</p>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `veil:contrast:review:${VEIL_REASON}`,
    ]);
  });

  it("finds the dimmed text behind a dialog with thousands of table rows", async () => {
    const rows = Array.from(
      { length: 2500 },
      (_, at) => `<tr><td><span>Row ${at}</span></td></tr>`
    ).join("");

    document.body.innerHTML = `<div role="dialog" style="position:fixed;z-index:10;top:100px;left:300px;width:200px;height:200px;overflow:auto;background:#fff"><table style="${TEXT}color:#222"><tbody>${rows}</tbody></table></div><div id="veil" style="position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.5)"></div><p style="${TEXT}color:#999">Latest topics</p><p style="${TEXT}color:#999">Older topics</p>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `veil:contrast:review:${VEIL_REASON}`,
    ]);
  });

  it("finds a veil over the middle of a page whose ends are raised above it", async () => {
    document.body.innerHTML = `<main><section style="transform:translateX(1px)"><p style="${TEXT}color:#222">First</p></section><section><p id="mid" style="${TEXT}color:#999">Latest topics</p></section><section style="transform:translateX(1px)"><p style="${TEXT}color:#222">Last</p></section></main>`;

    document
      .querySelector("main")
      ?.insertAdjacentHTML(
        "beforebegin",
        `<div id="veil" style="position:fixed;inset:0;background:rgba(0,0,0,.5)"></div>`
      );

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `veil:contrast:review:${VEIL_REASON}`,
    ]);
  });

  it("keeps a veil while the only text under it fades forever", async () => {
    document.body.innerHTML = `<p id="only" style="${TEXT}color:#999">Latest topics</p><div id="veil" style="position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.5)"></div>`;

    const fade = document
      .querySelector("#only")
      ?.animate([{ opacity: 1 }, { opacity: 0 }, { opacity: 0 }], {
        duration: 2000,
        iterations: Number.POSITIVE_INFINITY,
      });

    fade?.pause();

    const engine = await audit("aa", [contrast]);
    const seen: string[][] = [];

    engines.push(engine);

    for (const [at, name] of [
      [500, "half"],
      [1500, "gone"],
      [2000, "back"],
    ] as const) {
      if (fade) {
        fade.currentTime = at;
      }

      document.body.className = name;
      await settle(engine);
      seen.push(snapshot(engine));
    }

    expect(seen).toStrictEqual(
      Array.from({ length: 3 }, () => [`veil:contrast:review:${VEIL_REASON}`])
    );
  });

  it("skips raised text under a modal dialog that dims the page (bugbug.io)", async () => {
    document.body.innerHTML = `<dialog id="consent" style="position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none"><div style="position:fixed;left:300px;top:100px;width:200px;z-index:2;background:#fff"><p id="faint" style="${TEXT}color:#aaa">Cookies</p></div><div style="position:fixed;inset:0;z-index:1;background:#000;opacity:.75"></div></dialog><section style="background:url(data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7)"><p id="raised" style="${TEXT}position:relative;color:#999;background:none">Trusted by teams</p></section>`;

    document.querySelector("dialog")?.showModal();

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `consent:contrast:review:${VEIL_REASON}`,
      "faint:contrast:certain:",
    ]);
  });

  it.each([
    ["a modal dialog that paints over the page", "dialog", ["deny:certain"]],
    ["a pinned box that a raised tile can cover", "aside", ["deny:review"]],
  ])(
    "judges a filled button over tiles the page moves on scroll in %s (databank.com)",
    async (_name, tag, expected) => {
      document.body.innerHTML = `<main style="height:4000px;padding-top:40px"><div style="position:relative;z-index:3;height:1800px;background:#024;transform:translateY(75px)"></div></main><${tag} style="position:fixed;inset:0;margin:auto;width:400px;height:300px;padding:0;border:0;background:#fff"><button id="deny" style="border:0;font:16px/24px sans-serif;background:#999;color:#fff">Deny</button></${tag}>`;

      scrollTo(0, 300);
      document.querySelector("dialog")?.showModal();

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(
        [...engine.issues.values()].map(({ el, tier }) => `${el.id}:${tier}`)
      ).toStrictEqual(expected);
    }
  );

  it("asks about words in a popover without a fill over a tile with a z-index", async () => {
    document.body.innerHTML = `<div style="position:relative;z-index:3;height:400px;background:#024"></div><div popover style="position:fixed;inset:0;margin:40px;width:200px;height:100px;padding:0;border:0;background:none"><p id="words" style="${TEXT}background:none;color:#345">Deny</p></div>`;
    document.querySelector<HTMLElement>("[popover]")?.showPopover();

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `words:contrast:review:${COVERED_REASON}`,
    ]);
  });

  it.each([
    ["dark", "light"],
    ["light", "dark"],
  ])(
    "asks about words in a popover without a fill over another open popover, opened %s first",
    async (...order) => {
      const sheet =
        "position:fixed;inset:0;margin:40px;width:200px;height:100px;padding:0;border:0";

      document.body.innerHTML = `<div popover="manual" id="light" style="${sheet};background:none"><p id="pass" style="${TEXT}background:none;color:#345">Deny</p><p id="fail" style="${TEXT}background:none;color:#999">Allow</p><p id="own" style="${TEXT}color:#999">Later</p></div><div popover="manual" id="dark" style="${sheet};background:#024"></div><div popover="manual" id="host" style="${sheet};width:auto;height:auto;background:none"></div>`;

      for (const id of [...order, "host"]) {
        document.querySelector<HTMLElement>(`#${id}`)?.showPopover();
      }

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine)).toStrictEqual([
        `fail:contrast:review:${CROSSED_REASON}`,
        "own:contrast:certain:",
        `pass:contrast:review:${CROSSED_REASON}`,
      ]);

      document.querySelector<HTMLElement>("#dark")?.hidePopover();

      await expect
        .poll(() => snapshot(engine))
        .toStrictEqual(["fail:contrast:certain:", "own:contrast:certain:"]);
    }
  );

  it.each([
    [
      "is closed",
      (el: HTMLElement): void => {
        el.hidePopover();
      },
    ],
    [
      "is removed",
      (el: HTMLElement): void => {
        el.remove();
      },
    ],
    [
      "moves away",
      (el: HTMLElement): void => {
        el.style.marginTop = "300px";
      },
    ],
  ])(
    "gives the verdict back once the popover that shared the spot %s",
    async (_, part) => {
      const sheet =
        "position:fixed;inset:0;margin:40px;width:200px;height:100px;padding:0;border:0";

      document.body.innerHTML = `<div><div popover="manual" style="${sheet};background:none"><p id="fail" style="${TEXT}background:none;color:#999">Allow</p></div><div popover="manual" id="dark" style="${sheet};background:#024"></div></div>`;

      const popovers = [...document.querySelectorAll<HTMLElement>("[popover]")];
      const shown = popovers.map(
        async (el) =>
          await new Promise((resolve) => {
            el.addEventListener("toggle", resolve, { once: true });
          })
      );

      for (const el of popovers) {
        el.showPopover();
      }

      await Promise.all(shown);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine)).toStrictEqual([
        `fail:contrast:review:${CROSSED_REASON}`,
      ]);

      const dark = document.querySelector<HTMLElement>("#dark");

      if (dark === null) {
        throw new Error("no popover");
      }

      part(dark);

      await expect
        .poll(() => snapshot(engine))
        .toStrictEqual(["fail:contrast:certain:"]);
    }
  );

  it.each([
    ["nothing", "", false],
    ["a faded out panel", `<div style="opacity:0"><p>Saved</p></div>`, false],
    ["a hidden panel", `<div style="visibility:hidden">Saved</div>`, false],
    [
      "a clearfix",
      `<style>.clear::after{content:"";display:table}</style><div class="clear" style="height:90px"></div>`,
      false,
    ],
    [
      "a shown part of a hidden panel",
      `<div style="visibility:hidden"><p style="visibility:visible">Saved</p></div>`,
      true,
    ],
    [
      "rows a clip cuts off",
      `<div style="overflow:clip;height:0"><div style="height:90px;background:#024"></div></div>`,
      false,
    ],
    [
      "a box that a clip does not hold",
      `<div style="overflow:clip;height:0"><div style="position:absolute;inset:0;background:#024"></div></div>`,
      true,
    ],
    [
      "a list scrolled past its rows",
      `<div class="list" style="overflow:auto;height:90px"><p>Saved</p><div style="height:900px"></div></div>`,
      true,
    ],
  ])(
    "asks about words that share a spot with another open popover only when it draws there: %s",
    async (_, inner, asks) => {
      const sheet =
        "position:fixed;inset:0;margin:40px;width:200px;height:100px;padding:0;border:0;background:none";

      document.body.innerHTML = `<div popover="manual" style="${sheet}"><p id="fail" style="${TEXT}background:none;color:#999">Allow</p></div><div popover="manual" style="${sheet}">${inner}</div>`;

      for (const el of document.querySelectorAll<HTMLElement>("[popover]")) {
        el.showPopover();
      }

      document.querySelector(".list")?.scrollTo(0, 900);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(
        snapshot(engine).filter((row) => row.startsWith("fail:"))
      ).toStrictEqual([
        asks
          ? `fail:contrast:review:${CROSSED_REASON}`
          : "fail:contrast:certain:",
      ]);
    }
  );

  it("compares a scrolled option with another open popover by the list it is cut to", async () => {
    const sheet =
      "position:fixed;inset:0;width:200px;height:60px;padding:0;border:0;background:none";

    document.body.innerHTML = `<div popover="manual" style="${sheet};margin:0"><div class="list" style="height:60px;overflow:auto"><p id="fail" style="${TEXT}background:none;color:#999">Allow</p><div style="height:400px"></div></div></div><div popover="manual" style="${sheet};margin:160px 0 0">Saved</div>`;

    for (const el of document.querySelectorAll<HTMLElement>("[popover]")) {
      el.showPopover();
    }

    const list = document.querySelector<HTMLElement>(".list");
    const text = document.querySelector<HTMLElement>("#fail");

    if (list === null || text === null) {
      throw new Error("no list");
    }

    const rows: string[][] = [];

    for (const pad of [0, 160]) {
      text.style.marginTop = `${pad}px`;

      // eslint-disable-next-line no-await-in-loop
      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      // eslint-disable-next-line no-await-in-loop
      await settle(engine);
      rows.push(snapshot(engine).filter((row) => row.startsWith("fail:")));
    }

    expect(rows).toStrictEqual([
      ["fail:contrast:certain:"],
      ["fail:contrast:certain:"],
    ]);
  });

  it("reads no gradient on a page that lost its height to a fixed body", async () => {
    document.body.innerHTML = `<p id="gray" style="${TEXT}background:none;color:#666">Latest topics</p><p id="white" style="${TEXT}background:none;color:#fff">Pricing</p>`;

    const lock = "position:fixed;inset:0;margin:0;background:";
    const fill = "linear-gradient(#222,#333)";
    const rows: string[][] = [];

    try {
      for (const css of [
        fill,
        `${fill} 0 0/cover`,
        `${fill} fixed`,
        `${fill} 0 0/50px 50px`,
      ]) {
        document.body.style.cssText = lock + css;

        // eslint-disable-next-line no-await-in-loop
        const engine = await audit("aa", [contrast]);

        engines.push(engine);
        // eslint-disable-next-line no-await-in-loop
        await settle(engine);
        rows.push(snapshot(engine));
      }
    } finally {
      document.body.removeAttribute("style");
    }

    expect(rows).toStrictEqual([
      ["white:contrast:certain:"],
      ["white:contrast:certain:"],
      ["gray:contrast:certain:"],
      ["gray:contrast:certain:"],
    ]);
  });

  it("asks once about a popup that dims a page whose body is fixed to stop scrolling (chatplace.io)", async () => {
    document.body.innerHTML = `<header style="position:fixed;left:0;top:0;width:100%"><p id="nav" style="${TEXT}color:#999">Pricing</p></header><p id="text" style="${TEXT}margin-top:60px;color:#999">Latest topics</p><div id="popup" style="position:fixed;inset:0;z-index:9"><div style="position:absolute;inset:0;background:rgba(13,13,13,.6);backdrop-filter:blur(4px)"></div><p id="offer" style="${TEXT}position:relative;width:200px;color:#999">A month as a gift</p></div>`;

    document.body.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;overflow:visible";

    try {
      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(snapshot(engine)).toStrictEqual([
        REPLAYS
          ? "offer:contrast:certain:"
          : `offer:contrast:review:${COVERED_REASON}`,
        `popup:contrast:review:${VEIL_REASON}`,
      ]);
    } finally {
      document.body.removeAttribute("style");
    }
  });

  it("asks once about a page that a pseudo-element dims behind a cookie bar (intentiq.com)", async () => {
    document.body.innerHTML = `<style>.waits::after{content:"";position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.67)}</style><div id="page" class="waits"><main><p id="text" style="${TEXT}color:#282832;background:#e0f2fc">Backed by patents</p><p id="gray" style="${TEXT}color:#999;background:#fff">Read more</p></main><aside style="position:fixed;left:16px;bottom:16px;z-index:9900;width:300px;background:#202020"><p id="bar" style="${TEXT}color:#555;background:none">We use cookies</p></aside></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      "bar:contrast:certain:",
      `page:contrast:review:${VEIL_REASON}`,
    ]);

    document.querySelector("#page")?.classList.remove("waits");
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      "bar:contrast:certain:",
      "gray:contrast:certain:",
    ]);
  });

  it.each([
    {
      host: "html",
      html: `<style>html::before{WASH}</style>`,
      told: ["body"],
    },
    {
      host: "a hidden box",
      html: `<style>#wash::before{WASH}</style><div id="card"><i id="wash" aria-hidden="true"></i></div>`,
      told: ["card"],
    },
    {
      host: "a box that is not seen",
      html: `<style>#wash::before{WASH}</style><i id="wash" style="opacity:.01"></i>`,
      told: ["gray"],
    },
    {
      host: "a box that is ignored",
      html: `<style>#wash::before{WASH}</style><i id="wash" data-pomitka-ignore></i>`,
      told: ["gray"],
    },
  ])(
    "never drops the text that a pseudo-element of $host dims",
    async ({ html, told }) => {
      document.body.id = "body";
      document.body.innerHTML = `${html.replace("WASH", 'content:"";position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.5)')}<p id="gray" style="${TEXT}color:#999;background:#fff">Read more</p>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      const found = snapshot(engine).map((line) => line.split(":")[0]);

      document.body.removeAttribute("id");

      expect(found).toStrictEqual(told);
    }
  );

  it("brings back the text that a pseudo-element dims once its box is ignored", async () => {
    document.body.innerHTML = `<style>#wash::before{content:"";position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.5)}</style><i id="wash"></i><p id="gray" style="${TEXT}color:#999;background:#fff">Read more</p>`;

    const engine = await audit("aa", [contrast]);
    const found = () => snapshot(engine).map((line) => line.split(":")[0]);

    engines.push(engine);
    await settle(engine);

    expect(found()).toStrictEqual(["wash"]);

    const wash = document.querySelector<HTMLElement>("#wash");

    if (wash) {
      wash.dataset.pomitkaIgnore = "";
    }

    await expect.poll(found).toStrictEqual(["gray"]);
  });

  it("keeps checking text under a tint that lets clicks through", async () => {
    document.body.innerHTML = `<style>.tint::after{content:"";position:fixed;inset:0;z-index:999;pointer-events:none;background:rgba(0,0,0,.2)}</style><div class="tint"><p id="gray" style="${TEXT}color:#999;background:#fff">Read more</p></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine).map((line) => line.split(":")[0])).toStrictEqual([
      "gray",
    ]);
  });

  it("skips text under a backdrop below its own dialog", async () => {
    document.body.innerHTML = `<p id="dimmed" style="${TEXT}color:#999">Latest topics</p><div role="dialog" style="position:relative;z-index:50"><div id="backdrop" style="position:fixed;inset:0;z-index:-1;background:rgba(0,0,0,.5)"></div><div style="position:fixed;left:300px;top:100px;width:200px;background:#fff"><p style="${TEXT}color:#222">Your cart</p></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `backdrop:contrast:review:${VEIL_REASON}`,
    ]);
  });

  it("gives text in an app shell one answer at every inner scroll position", async () => {
    document.body.innerHTML = `<main style="height:100vh;overflow:auto;background:#fff"><div style="height:1600px"></div><p id="row" style="${TEXT}color:#999">Countries covered</p><div style="height:1600px"></div></main><div style="position:fixed;inset:0;z-index:9;display:flex;align-items:flex-end;pointer-events:none"><div style="width:480px;height:60px;background:#f8fbfc"></div></div>`;

    const main = document.querySelector("main");
    const row = document.querySelector<HTMLElement>("#row");
    const seen: string[][] = [];
    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    for (const top of [0, 1620 - innerHeight, 900]) {
      main?.scrollTo(0, top);
      row?.classList.toggle("moved");
      await settle(engine);
      seen.push(snapshot(engine));
    }

    expect(seen).toStrictEqual(
      Array.from({ length: 3 }, () => ["row:contrast:certain:"])
    );
  });

  it("skips text under a TrustArc overlay that dims with opacity", async () => {
    document.body.innerHTML = `<p id="dimmed" style="${TEXT}color:#999">Terms of service</p><div id="overlay" class="truste_overlay" style="position:fixed;inset:0;background:#000;opacity:.4;z-index:1002000"></div><div class="truste_cm_outerdiv" style="position:fixed;inset:0;z-index:2002000"><div class="truste_box_overlay" style="position:absolute;top:0;left:390px;width:660px;height:400px;background:#fff"><p id="choice" style="${TEXT}color:#222">Your choices regarding cookies</p></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      `overlay:contrast:review:${VEIL_REASON}`,
    ]);
  });

  it("skips text under the airtable cookie dialog and keeps judging the dialog text", async () => {
    document.body.innerHTML = `<p id="dimmed" style="${TEXT}color:#999">Query and edit your data</p><style>.overlay{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;display:flex;align-items:flex-end;background:rgba(28,28,30,.5);pointer-events:none;overflow:hidden}.overlay:not([open]){display:none}.banner{pointer-events:auto;width:100%;padding:20px;background:#fff}</style><dialog id="veil" class="overlay" aria-modal="true" open style="z-index:2147483647"><div class="banner"><p id="faint" style="${TEXT}color:#aaa">Cookie Preferences</p></div></dialog>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const open = snapshot(engine);

    document.querySelector("dialog")?.close();
    await settle(engine);

    expect([open, snapshot(engine)]).toStrictEqual([
      ["faint:contrast:certain:", `veil:contrast:review:${VEIL_REASON}`],
      ["dimmed:contrast:certain:"],
    ]);
  });

  it("keeps a row for text over an opaque fixed backdrop below it", async () => {
    document.body.innerHTML = `<div style="position:fixed;inset:0;z-index:-1;background:#fff"></div><p id="faint" style="${TEXT}color:#999">Latest topics</p>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine).map((row) => row.split(":")[0])).toStrictEqual([
      "faint",
    ]);
  });

  it("skips inert text, also inside a shadow root", async () => {
    document.body.innerHTML = `<div inert><p id="faint" style="${TEXT}color:#999">Inert text</p><div id="host"></div></div><p id="live" style="${TEXT}color:#999">Live text</p>`;

    const root = document.querySelector("#host")?.attachShadow({
      mode: "open",
    });

    if (!root) {
      throw new Error("no shadow root");
    }

    root.innerHTML = `<p id="deep" style="${TEXT}color:#999">Inert in a shadow root</p>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual(["live:contrast:certain:"]);
  });

  it("keeps the same issues while the page scrolls down and back", async () => {
    document.body.innerHTML = PAGE;
    scrollTo(0, 0);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const before = snapshot(engine);

    await scrolled(() => {
      document.querySelector("#far")?.scrollIntoView();
    });

    engine.rescan();
    await settle(engine);

    const during = snapshot(engine);

    await scrolled(() => {
      scrollTo(0, 0);
    });

    engine.rescan();
    await settle(engine);

    expect([during, snapshot(engine)]).toStrictEqual([before, before]);
  });

  it("judges a faded block as it is and drops the finding once the page reveals it", async () => {
    document.body.innerHTML = `
      <div style="height:3000px;background:#fff"></div>
      <style>.faded{opacity:0.2}</style>
      <div id="reveal" class="faded" style="background:#fff"><p id="later" style="${TEXT}color:#222">Revealed when scrolled into view</p></div>
      <div style="height:2000px"></div>
    `;

    scrollTo(0, 0);

    const target = document.querySelector<HTMLElement>("#reveal");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && target) {
          target.style.opacity = "1";
        }
      }
    });

    if (target) {
      observer.observe(target);
    }

    const pomitka = start({ overlay: false, rules: [contrast] });
    const ids = (): string[] =>
      pomitka
        .issues()
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted();

    await pomitka.settled(REVEAL_MS);

    const before = ids();

    target?.scrollIntoView();
    await pomitka.settled(REVEAL_MS);

    const during = ids();

    scrollTo(0, 0);
    await pomitka.settled(REVEAL_MS);

    const after = ids();

    observer.disconnect();
    pomitka.destroy();

    expect([before, during, after]).toStrictEqual([["later:certain"], [], []]);
  });

  it("judges again when hydration enables a hidden button right after the first pass", async () => {
    document.body.innerHTML = `
      <style>button:disabled{opacity:0}</style>
      ${Array.from({ length: 400 }, (_, index) => `<p style="${TEXT}color:#222">Line ${index}</p>`).join("")}
      <button id="copy" disabled inert style="background:#fff;border:0"><div id="label" style="font:13px sans-serif;color:#797979">Copy as Markdown</div></button>
    `;

    const button = document.querySelector("#copy");
    const pomitka = start({ overlay: false, rules: [contrast] });
    const stop = pomitka.subscribe((event) => {
      if (event.type === "pass") {
        stop();
        button?.removeAttribute("disabled");
        button?.removeAttribute("inert");
      }
    });

    await pomitka.settled(REVEAL_MS);

    const ids = pomitka.issues().map((issue) => `${issue.el.id}:${issue.tier}`);

    pomitka.destroy();

    expect(ids).toStrictEqual(["label:certain"]);
  });

  it("judges again after the fade hydration starts right after the first pass", async () => {
    document.body.innerHTML = `
      <style>button{transition:opacity 300ms linear}button:disabled{opacity:0}</style>
      ${Array.from({ length: 400 }, (_, index) => `<p style="${TEXT}color:#222">Line ${index}</p>`).join("")}
      <button id="copy" disabled inert style="background:#fff;border:0"><div id="label" style="font:13px sans-serif;color:#797979">Copy as Markdown</div></button>
    `;

    const button = document.querySelector("#copy");
    const pomitka = start({ overlay: false, rules: [contrast] });
    const stop = pomitka.subscribe((event) => {
      if (event.type === "pass") {
        stop();
        button?.removeAttribute("disabled");
        button?.removeAttribute("inert");
      }
    });

    await pomitka.settled(REVEAL_MS);

    const found = pomitka
      .issues()
      .map((issue) => `${issue.el.id}:${issue.tier}`);

    pomitka.destroy();

    expect(found).toStrictEqual(["label:certain"]);
  });

  it("treats bold text as large from exactly 14pt", async () => {
    document.body.innerHTML = `
      <p id="pt" style="${TEXT}font-size: 14pt; font-weight: 700; color: #949494">Bold at 14pt</p>
      <p id="under" style="${TEXT}font-size: 18.6px; font-weight: 700; color: #949494">Bold just under 14pt</p>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual(["under:contrast:certain:"]);
  });

  it("decides text scrolled out of an inner scroller and text cut off by an ellipsis", async () => {
    document.body.innerHTML = `
      <aside style="position: fixed; top: 0; left: 0; width: 200px; height: 300px; background: #fff">
        <nav id="side" style="height: 280px; overflow: auto">${Array.from({ length: 40 }, (_, index) => sidebarItem(index)).join("")}</nav>
      </aside>
      <div style="margin-left: 220px; width: 120px; background: #fff">
        <p id="cut" style="margin: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font: 14px/20px sans-serif; color: #999">A very long label that gets cut off</p>
      </div>
    `;

    document.querySelector("#side")?.scrollTo(0, 600);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const tiers = new Set(
      [...engine.issues.values()].map(
        (issue) => `${issue.tier}:${issue.reason ?? ""}`
      )
    );

    expect([...tiers]).toStrictEqual(["certain:"]);
    expect(engine.issues.size).toBe(41);
  });

  it("judges a tight heading by its glyphs, not by its font box", async () => {
    document.body.innerHTML = `
      <div style="background: #000; padding-top: 40px">
        <div style="background: #fff">
          <h1 id="tight" style="margin: 0; font: 600 34px/36px sans-serif; color: #999">Tabs</h1>
        </div>
      </div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual(["tight:contrast:certain:"]);
  });
});

describe("pages seen without an element registry", () => {
  afterEach(cleanUp);

  it.each([
    ["clears", "", []],
    ["stays", "blur(12px)", ["menu:contrast:review"]],
  ])(
    "waits while a script moves a blurred card under a clear header until the blur %s (parentsquare.com)",
    async (_, last, want) => {
      document.body.innerHTML = `
        <header id="bar" style="position: fixed; inset: 0 0 auto; height: 40px; z-index: 9"><a id="menu" style="color: #222; font: 16px/24px Arial">Sign in</a></header>
        <section style="position: relative; height: 900px; background: #fff"><div id="card" style="position: absolute; left: 0; top: 34px; width: 200px; height: 80px"><span style="position: absolute; left: 0; top: 10px; background: #fcd; font: 16px/24px Arial">Sign up free</span></div></section>
        <div style="height: 2000px"></div>`;

      const engine = await audit("aa", [contrast]);
      const card = document.querySelector<HTMLElement>("#card");
      const bar = document.querySelector<HTMLElement>("#bar");
      const seen = new Set<string>();
      const look = (): string[] =>
        snapshot(engine)
          .filter((row) => row.startsWith("menu:"))
          .map((row) => row.split(":").slice(0, 3).join(":"));

      engines.push(engine);
      await settle(engine);

      if (card === null || bar === null) {
        throw new Error("the page lost its card");
      }

      for (let step = 90; step > 0; step -= 1) {
        card.style.filter = `blur(${12 + step / 30}px)`;
        card.style.opacity = "0.6";

        if (step === 60) {
          bar.style.letterSpacing = "0.1px";
        }

        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => {
          requestAnimationFrame(resolve);
        });

        for (const row of look()) {
          seen.add(row);
        }
      }

      card.style.filter = last;
      card.style.opacity = "";
      await settle(engine);

      expect([...seen]).toStrictEqual([]);
      expect(look()).toStrictEqual(want);
    }
  );

  it("keeps a section that GSAP pins inside its spacer (parentsquare.com)", async () => {
    document.body.innerHTML = `
      <div style="background: #fff; font: 16px/24px Arial">
        <div class="pin-spacer" style="position: relative; height: 300px; padding-bottom: 1200px"><section style="position: fixed; left: 0; top: 0; width: 100%; height: 300px; background: #123"></section></div>
        <p id="below" style="position: relative; margin: 0; color: #aaa">Our story</p>
        <p id="next" style="position: relative; margin: 0; color: #222">Learn more</p>
        <div style="height: 2000px"></div>
      </div>
      <p id="apart" style="position: absolute; top: 700px; margin: 0; color: #222; font: 16px/24px Arial">Beside</p>`;

    scrollTo(0, 600);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(
      snapshot(engine).map((row) => row.split(":").slice(0, 3).join(":"))
    ).toStrictEqual(["apart:contrast:review", "below:contrast:certain"]);
  });

  it.each([
    ["#0a0b0e", 0],
    ["#999", 1],
  ])(
    "keeps the verdict of a digit in %s that rolls under a mask in a web component (decrypt.co)",
    async (ink, count) => {
      document.body.innerHTML = `<style>@property --roll { syntax: "<number>"; inherits: true; initial-value: 0; }</style><div style="border-image: linear-gradient(#fff, #fff) 30"><div id="price"></div></div>`;

      const shadow = document
        .querySelector("#price")
        ?.attachShadow({ mode: "open" });

      if (!shadow) {
        throw new Error("no shadow root");
      }

      shadow.innerHTML = `
      <style>
        #flow { display: inline-block; padding: 2px 8px; background: #fff; color: ${ink}; font: 17px/1 Arial; mask-image: linear-gradient(to right, transparent 0, #000 8px, #000 calc(100% - 8px), transparent), linear-gradient(transparent 0, #000 4px, #000 calc(100% - 4px), transparent), radial-gradient(at bottom right, #000 0, transparent 71%); mask-size: 100% calc(100% - 8px), calc(100% - 16px) 100%, 8px 4px; mask-position: center, center, top left; mask-repeat: no-repeat; }
        #digit { display: inline-block; }
        #face { display: inline-block; padding: 2px 0; transform: translateY(calc(var(--roll) * -100%)); }
      </style>
      <div id="flow"><span id="digit"><span id="face">7</span></span></div>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      const seen = new Set(snapshot(engine));
      const digit = shadow.querySelector("#digit");

      digit?.animate([{ "--roll": "-1" }, { "--roll": "0" }], 900);
      digit?.setAttribute("class", "rolls");

      while (shadow.getAnimations().length > 0) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => {
          requestAnimationFrame(resolve);
        });

        for (const row of snapshot(engine)) {
          seen.add(row);
        }
      }

      await settle(engine);

      expect(snapshot(engine)).toHaveLength(count);
      expect([...seen]).toStrictEqual(snapshot(engine));
    }
  );

  it("keeps a button that passed while a sheen runs over it (gupshup.io)", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes sheen { 0%, 40% { transform: translateX(-130%); } 50%, 90% { transform: none; } 100% { transform: translateX(130%); } }
        #button { position: relative; isolation: isolate; overflow: hidden; display: inline-block; padding: 5px 14px; background: rgba(255, 255, 255, 0.14); color: #fff; font: 13px/18px Arial; }
        #button::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.5) 50%, transparent 62%); animation: sheen 2s linear infinite; }
      </style>
      <section style="padding: 6px 300px; background: linear-gradient(90deg, #1b1c55, #331133)"><a id="button"><p style="margin: 0">Chat with us</p></a></section>`;

    const engine = await audit("aa", [contrast]);
    const button = document.querySelector<HTMLElement>("#button");
    const seen = new Set<string>();

    engines.push(engine);
    await settle(engine);

    const rest = snapshot(engine);
    const [sheen] = document.getAnimations();
    const until = Number(sheen?.currentTime) + 4000;

    while (Number(sheen?.currentTime) < until) {
      button?.toggleAttribute("data-seen");

      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });

      for (const row of snapshot(engine)) {
        seen.add(row);
      }
    }

    expect(rest).toHaveLength(0);
    expect([...seen]).toStrictEqual(rest);
  });

  it.each([
    ["its fill", "#button.on { background: #222; color: #fff; }"],
    [
      "the layer under it",
      "#button.on { color: #fff; } .on i { background: #222; }",
    ],
    ["its text fill", "#button.on { -webkit-text-fill-color: #000; }"],
  ])(
    "drops the failure of a button that changes %s under a sheen",
    async (_, css) => {
      document.body.innerHTML = `
      <style>
        @keyframes sheen { from { left: -100%; } to { left: 100%; } }
        #button { position: relative; isolation: isolate; overflow: hidden; display: inline-block; padding: 5px 14px; background: #ccc; color: #999; font: 13px/18px Arial; }
        i { position: absolute; inset: 0; z-index: -1; background: #ccc; }
        ${css}
        #button::before { content: ""; position: absolute; top: 0; bottom: 0; left: -100%; width: 100%; background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.5) 50%, transparent 62%); animation: sheen 60s linear infinite; }
      </style>
      <a id="button"><i></i>Chat with us</a>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      const before = snapshot(engine);
      const [sheen] = document.getAnimations();

      if (sheen === undefined) {
        throw new Error("no sheen");
      }

      sheen.currentTime = 30_000;
      document.querySelector("#button")?.classList.add("on");
      await sleep(OPEN_MS * 2);

      const seen = new Set<string>();

      for (let turn = 0; turn < 10; turn += 1) {
        document.querySelector("#button")?.toggleAttribute("data-seen");
        // eslint-disable-next-line no-await-in-loop
        await sleep(OPEN_MS / 2);
        // eslint-disable-next-line no-await-in-loop
        await engine.flushNow();

        for (const { tier } of engine.issues.values()) {
          seen.add(tier);
        }
      }

      expect(before).toHaveLength(1);
      expect(before.join("")).toContain("certain");
      expect([...seen]).not.toContain("certain");
    }
  );

  it.each([
    ["a word that is replaced", "word"],
    ["a slide that is replaced", "slide"],
    ["a counter that changes in place", "text"],
  ])("reviews %s under a moving layer", async (_, part) => {
    document.body.innerHTML = drifting("inset: 0");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    for (
      let left = Math.ceil(ARRIVE_MS / (OPEN_MS * 7)) + 1;
      left > 0;
      left -= 1
    ) {
      const text = `Shipping software for ${left} more teams`;
      const word = document.querySelector("#word");
      const hero = document.querySelector("#hero");

      if (part === "word" && hero !== null) {
        hero.innerHTML = `<b id="word">${text}</b>`;
      } else if (part === "slide" && hero !== null) {
        hero.outerHTML = `<div id="hero"><b id="word">${text}</b></div>`;
      } else if (word !== null) {
        word.textContent = text;
      }

      // eslint-disable-next-line no-await-in-loop
      await sleep(OPEN_MS * 7);
    }

    expect(snapshot(engine)).toHaveLength(1);
  });

  it.each([
    ["passed before", true],
    ["has no verdict yet", false],
  ])(
    "says nothing about a still button that %s once the sheen has gone",
    async (_, known) => {
      document.body.innerHTML = `
      <style>
        @keyframes sheen { from { left: -100%; } to { left: 100%; } }
        #button { position: relative; isolation: isolate; overflow: hidden; display: inline-block; padding: 5px 14px; background: #111; color: #fff; font: 13px/18px Arial; }
        #button::before { content: ""; position: absolute; top: 0; bottom: 0; left: -100%; width: 100%; background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.9) 50%, transparent 62%); animation: sheen ${ARRIVE_MS}ms linear infinite; }
      </style>
      <main><a id="button">Chat with us</a></main>`;

      const [sheen] = document.getAnimations();

      if (sheen === undefined) {
        throw new Error("no sheen");
      }

      sheen.currentTime = known ? 0 : ARRIVE_MS / 2;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);

      if (known) {
        await engine.flushNow();
        sheen.currentTime = ARRIVE_MS / 2;
        document.querySelector("#button")?.toggleAttribute("data-seen");
      }

      const seen = new Set<string>();
      const stop = engine.subscribe(() => {
        for (const row of snapshot(engine)) {
          seen.add(row);
        }
      });

      await sleep(ARRIVE_MS + OPEN_MS * 5);
      stop();

      expect([...seen, ...snapshot(engine)]).toStrictEqual([]);
      expect(engine.loading()).toBe(false);
    }
  );

  it("reviews a slide that is replaced in a shadow root under a moving layer", async () => {
    document.body.innerHTML = `<div id="host"></div>`;

    const root = document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" });

    if (root === undefined) {
      throw new Error("no shadow root");
    }

    root.innerHTML = drifting("inset: 0");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    for (let left = Math.ceil(ARRIVE_MS / (OPEN_MS * 7)) + 1; left > 0;) {
      left -= 1;

      root.innerHTML = drifting("inset: 0").replace(
        "Fast",
        `Shipping software for ${left} more teams`
      );

      // eslint-disable-next-line no-await-in-loop
      await sleep(OPEN_MS * 7);
    }

    expect(snapshot(engine)).toHaveLength(1);
  });

  it("reviews a word that a moving layer never reaches", async () => {
    document.body.innerHTML = drifting("inset: 0 0 auto auto");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const word = document.querySelector("#word");

    if (word === null) {
      throw new Error("no word");
    }

    word.textContent = "Shipping software for all of your teams";
    await sleep(OPEN_MS * 10);
    await engine.flushNow();

    expect(snapshot(engine)).toHaveLength(1);
  });

  it("counts a section that GSAP pins without spacing over the text below", async () => {
    document.body.innerHTML = `
      <div style="position: relative; z-index: 0; background: #fff; font: 16px/24px Arial">
        <div class="pin-spacer" style="position: relative; height: 300px"><section style="position: fixed; left: 0; top: 0; width: 100%; height: 300px; background: #123"></section></div>
        <p id="dark" style="position: relative; margin: 0; color: #222">Our story</p>
        <p id="light" style="position: relative; margin: 0; color: #aaa">Learn more</p>
        <div style="height: 2000px"></div>
      </div>`;

    scrollTo(0, 200);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(
      snapshot(engine).map((row) => row.split(":").slice(0, 3).join(":"))
    ).toStrictEqual(["dark:contrast:review", "light:contrast:review"]);
  });

  it("gives the same contrast issues from any start scroll on a page with a custom tag", async () => {
    document.body.innerHTML = NEXT_PAGE;

    const bottom = document.documentElement.scrollHeight - innerHeight;
    const runs: string[][] = [];

    await withoutRegistry(async () => {
      for (const y of [0, Math.round(bottom / 2), bottom]) {
        scrollTo(0, y);

        const engine = await audit("aa", [contrast]);

        engines.push(engine);
        await settle(engine);
        runs.push(snapshot(engine));
        engine.stop();
        engines.pop();
      }
    });

    const expected = ["far:contrast:certain:", "near:contrast:certain:"];

    expect(runs).toStrictEqual([expected, expected, expected]);
  });

  it("keeps the label rule on when a label points at a custom tag", async () => {
    document.body.innerHTML = `
      <label id="rating" for="stars">Rating</label><x-rating id="stars"></x-rating>
      <label id="email" for="wrap">Email</label><div id="wrap"><input type="email"></div>
    `;

    const ids = await withoutRegistry(async () => {
      const engine = await audit("aa", [labelFor]);

      engines.push(engine);
      await settle(engine);

      return [...engine.issues.values()].map(
        (issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`
      );
    });

    expect(ids).toStrictEqual(["email:label-for:review"]);
  });
});
