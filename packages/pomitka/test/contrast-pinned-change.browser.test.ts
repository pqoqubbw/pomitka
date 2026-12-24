import { afterEach, describe, expect, it } from "vitest";

import { replayIdle } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";

type Case = {
  after: string;
  change: () => void;
  html: string;
  name: string;
  rest: string;
};

const DRAWN = REPLAYS ? "" : "review";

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
];

const verdict = async (engine: Engine): Promise<string> => {
  engine.rescan();
  await engine.flushNow();
  await replayIdle();
  await engine.flushNow();

  return [...engine.issues.values()].map(({ tier }) => tier).join(" ");
};

describe("pinned text whose surroundings change while the page is scrolled", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.documentElement.classList.remove("dark-theme");
    document.body.replaceChildren();
    window.scrollTo(0, 0);
  });

  it.each(CASES)("$name", async ({ after, change, html, rest }) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    const seen = [await verdict(engine)];

    window.scrollTo(0, 800);
    seen.push(await verdict(engine));
    change();
    seen.push(await verdict(engine));

    expect(seen).toStrictEqual([rest, rest, after]);
  });
});
