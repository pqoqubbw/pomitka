import { afterEach, describe, expect, it } from "vitest";

import { replayIdle } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";

type Case = {
  after: string;
  change: () => void;
  html: string;
  late?: true;
  name: string;
  rest: string;
};

const DRAWN = REPLAYS ? "" : "review";

const AFTER_SCROLL_MS = 1100;

const LONG = '<div style="height: 4000px"></div>';

const BAR = "position: fixed; inset: 0 0 auto 0; height: 60px";

const words = (ink: string, css = ""): string =>
  `<span id="text" style="color: ${ink}; font: 700 16px/20px Arial; ${css}">Open an account</span>`;

const styleOf = (selector: string): CSSStyleDeclaration | undefined =>
  document.querySelector<HTMLElement>(selector)?.style;

const setStyle =
  (selector: string, name: string, value: string): (() => void) =>
  () => {
    styleOf(selector)?.setProperty(name, value);
  };

const stage = (panel: string): string =>
  `<section style="height: 3000px; background: #fff">
    <div style="position: sticky; top: 0; height: 300px; overflow: hidden">
      <div id="panel" style="position: absolute; inset: 0; background: #111; ${panel}"></div>
      <p style="position: relative; margin: 20px">${words("#222")}</p>
    </div>
  </section>${LONG}`;

const CASES: readonly Case[] = [
  {
    after: DRAWN,
    change: setStyle("#bar", "visibility", "visible"),
    html: `<div style="height: 600px; background: #fff"></div>${LONG}
      <div id="bar" style="${BAR}; z-index: 8; background: #111; visibility: hidden"></div>
      <header style="${BAR}; z-index: 9">${words("#ddd")}</header>`,
    name: "a dark bar appears behind pale words",
    rest: "certain",
  },
  {
    after: "review",
    change: setStyle("#bar", "visibility", "visible"),
    html: `<div style="height: 600px; background: #111"></div>${LONG}
      <div id="bar" style="${BAR}; z-index: 8; background: #fff; visibility: hidden"></div>
      <header style="${BAR}; z-index: 9">${words("#fff")}</header>`,
    name: "a white bar appears behind white words",
    rest: DRAWN,
  },
  {
    after: "certain",
    change: setStyle("aside", "transform", "none"),
    html: `<div style="background: #fff">${LONG}</div>
      <aside style="position: fixed; left: 0; top: 0; width: 260px; height: 300px; background: #fff; transform: translateX(-100%)">${words("#bbb")}</aside>`,
    name: "a drawer slides in",
    rest: "",
  },
  {
    after: "certain",
    change: setStyle("#text", "-webkit-text-fill-color", "#ccc"),
    html: `${LONG}<header style="${BAR}; background: #fff">${words("#222", "-webkit-text-fill-color: #222")}</header>`,
    name: "the text fill turns pale",
    rest: "",
  },
  {
    after: "review",
    change: setStyle("#panel", "translate", "0 0"),
    html: stage("translate: 0 100%"),
    name: "a dark panel moves behind the words of a sticky stage",
    rest: "",
  },
  {
    after: "review",
    change: setStyle("#panel", "clip-path", "inset(0)"),
    html: stage("clip-path: inset(100% 0 0 0)"),
    name: "a clip opens a dark panel behind the words of a sticky stage",
    rest: "",
  },
  {
    after: "review",
    change: setStyle("header", "box-shadow", "inset 0 0 0 100px #111"),
    html: `${LONG}<header style="${BAR}; background: #fff">${words("#222")}</header>`,
    name: "an inset shadow fills the header",
    rest: "",
  },
  {
    after: "review",
    change: () => {
      document.documentElement.classList.add("dark-theme");
    },
    html: `<style>main { background: #fff } .dark-theme main { background: #111 }</style>
      <main>${LONG}</main><header style="${BAR}">${words("#222")}</header>`,
    name: "a theme class turns the page dark under a clear header",
    rest: "",
  },
  {
    after: "review",
    change: () => {
      const next = document.createElement("main");

      next.style.background = "#111";
      next.innerHTML = LONG;
      document.querySelector("main")?.replaceWith(next);
    },
    html: `<main style="background: #fff">${LONG}</main><header style="${BAR}">${words("#222")}</header>`,
    name: "a router swaps the page under a clear header",
    rest: "",
  },
  ...(
    [
      ["dark", "light", "#111", "#fff", "#fff", "certain", DRAWN],
      ["light", "dark", "#fff", "#111", "#ccc", DRAWN, "certain"],
    ] as const
  ).map(([from, to, first, second, ink, after, rest]) => ({
    after,
    change: setStyle("#track", "transform", "translateX(-100%)"),
    html: `<header style="${BAR}; z-index: 9">${words(ink)}</header>
      <div style="position: relative; overflow: hidden; height: 600px">
        <div id="track" style="display: flex; height: 100%">
          <div style="flex: 0 0 100%; background: ${first}"></div>
          <div style="flex: 0 0 100%; background: ${second}"></div>
        </div>
      </div>${LONG}`,
    name: `a carousel turns from a ${from} slide to a ${to} one`,
    rest,
  })),
  {
    after: DRAWN,
    change: () => {
      document.querySelector("section")?.classList.add("on");
    },
    html: `<style>.bg { position: fixed; inset: 0; background: #fff; z-index: -1 } body:has(section.on) .bg { background: #111 }</style>
      <header style="${BAR}; z-index: 9">${words("#ccc")}</header>
      <div class="bg"></div><div style="height: 1200px"></div><section style="height: 3000px"></section>`,
    name: "a class far below darkens the page through :has()",
    rest: "certain",
  },
  {
    after: DRAWN,
    change: () => {
      const [rule] =
        document.querySelector<HTMLStyleElement>("body style")?.sheet
          ?.cssRules ?? [];

      if (rule instanceof CSSStyleRule) {
        rule.style.setProperty("background", "#111");
      }
    },
    html: `<style>main { background: #fff }</style><main>${LONG}</main><header style="${BAR}">${words("#ccc")}</header>`,
    name: "a script rewrites the rule that paints the page",
    rest: "certain",
  },
  {
    after: DRAWN,
    change: () => {
      document
        .querySelector("#bar")
        ?.animate({ opacity: [0, 1] }, { duration: 1, fill: "forwards" })
        .finish();
    },
    html: `<div style="height: 600px; background: #fff"></div>${LONG}
      <div id="bar" style="${BAR}; z-index: 8; background: #111; opacity: 0"></div>
      <header style="${BAR}; z-index: 9">${words("#ccc")}</header>`,
    late: true,
    name: "an animation without a mutation shows a dark bar",
    rest: "certain",
  },
  {
    after: "review",
    change: setStyle("#panel", "transform", "translateY(100%)"),
    html: `<header style="${BAR}; z-index: 9">${words("#fff")}</header>
      <div style="position: relative; overflow: hidden; height: 600px; background: #fff">
        <div id="panel" style="position: absolute; inset: 0; background: #111"></div>
      </div>${LONG}`,
    name: "a dark panel leaves the words over a white block",
    rest: DRAWN,
  },
  {
    after: "",
    change: setStyle("#top", "visibility", "visible"),
    html: `<div style="height: 600px; background: #fff"></div>${LONG}
      <button id="top" style="position: fixed; right: 20px; bottom: 20px; visibility: hidden; color: #111; background: #fff; border: 0">Up</button>
      <header style="${BAR}; z-index: 9">${words("#222")}</header>`,
    name: "a button far from the words appears",
    rest: "",
  },
];

const verdict = async (engine: Engine): Promise<string> => {
  engine.rescan();
  await engine.flushNow();
  await replayIdle();
  await engine.flushNow();

  return [...engine.issues.values()].map(({ tier }) => tier).join(" ");
};

const hero = (ink: string, fades: boolean, page = "#234"): string =>
  `<style>html { background: ${page} }</style>
    <header style="${BAR}; z-index: 9">${words(ink)}</header>
    <div id="hero" data-fades="${fades}" style="height: 600px; background: #111"></div>${LONG}`;

const drift = (): void => {
  const at = document.querySelector<HTMLElement>("#hero");

  if (at) {
    at.style.transform = `translateY(${window.scrollY * 0.4}px)`;

    at.style.opacity =
      at.dataset.fades === "true"
        ? String(Math.max(0, 1 - window.scrollY / 600))
        : "1";
  }
};

describe("pinned text over a hero that a script moves on scroll", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    window.removeEventListener("scroll", drift);
    document.body.replaceChildren();
    window.scrollTo(0, 0);
  });

  it.each([
    ["moves", "#fff", false, ""],
    ["fades out", "#fff", true, ""],
    ["moves under failing words", "#333", false, "certain"],
  ])("keeps one verdict while it %s", async (_, ink, fades, rest) => {
    document.body.innerHTML = hero(ink, fades);
    window.addEventListener("scroll", drift);
    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    for (const top of [100, 200, 700, 1500, 0]) {
      const moved = new Promise((resolve) => {
        window.addEventListener("scroll", resolve, { once: true });
      });

      window.scrollTo(0, top);
      await moved;
      seen.push(await verdict(engine));
    }

    expect(new Set(seen)).toStrictEqual(new Set([rest]));
  });

  it("asks when the check starts on a scrolled page", async () => {
    document.body.innerHTML = hero("#fff", false, "#fff");
    window.addEventListener("scroll", drift);

    const moved = new Promise((resolve) => {
      window.addEventListener("scroll", resolve, { once: true });
    });

    window.scrollTo(0, 700);
    await moved;
    engine = await audit("aa", [contrast]);

    await expect(verdict(engine)).resolves.toBe("review");
  });
});

describe("pinned text whose surroundings change while the page is scrolled", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.documentElement.classList.remove("dark-theme");
    document.body.replaceChildren();
    window.scrollTo(0, 0);
  });

  it.each(CASES)("$name", async ({ after, change, html, late, rest }) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    window.scrollTo(0, 800);
    seen.push(await verdict(engine));

    if (late) {
      await new Promise((resolve) => {
        setTimeout(resolve, AFTER_SCROLL_MS);
      });
    }

    change();
    seen.push(await verdict(engine));

    expect(seen).toStrictEqual([rest, rest, after]);
  });
});
