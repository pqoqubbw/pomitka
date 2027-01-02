import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src/instance";
import type { Instance } from "../src/instance";
import { clippedText } from "../src/rules/clipped-text";
import { contrast } from "../src/rules/contrast";
import { linkInText } from "../src/rules/link-in-text";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import { placeholderContrast } from "../src/rules/placeholder";
import { target } from "../src/rules/target";

const RULES = [
  clippedText,
  contrast,
  linkInText,
  nonTextContrast,
  placeholderContrast,
  target,
];

const SETTLE_MS = 8000;

const TEXT = "margin: 0; font: 16px/24px Arial;";

const DIM = "position: fixed; inset: 0; z-index: 9; background: #0009";

const CARD =
  '<div role="dialog" aria-label="Cookies" style="position: fixed; top: 300px; left: 40px; z-index: 10; width: 200px; background: #fff; color: #222">We use cookies</div>';

const ICON =
  '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M2 2h16v16H2z"/></svg>';

const DOT =
  "width: 16px; height: 16px; border: 0; padding: 0; background: #555";

const PAGE = `
  <style>#find::placeholder { color: #aaa; opacity: 1 }</style>
  <header style="position: sticky; top: 0; z-index: 5; background: #fff"><p id="nav" style="${TEXT} color: #999">Pricing</p></header>
  <div style="position: fixed; left: 0; bottom: 0; z-index: 4; background: #fff"><p id="help" style="${TEXT} color: #999">Need help?</p></div>
  <main style="background: #fff">
    <p id="fine" style="${TEXT} color: #333">Flights and hotels</p>
    <p id="pale" style="${TEXT} color: #999">Weekend trips</p>
    <p id="glow" style="${TEXT} color: #888; text-shadow: 0 0 4px #000">City breaks</p>
    <p style="${TEXT} color: #595c5f">Read <a id="terms" href="#terms" style="color: #a9122c; text-decoration: none">the terms</a> before you book a room.</p>
    <button id="copy" aria-label="Copy" style="border: 0; background: none; color: #ccc">${ICON}</button>
    <input id="find" aria-label="Find" placeholder="Search" style="border: 1px solid #555; background: #fff; font: 16px/24px Arial">
    <div style="display: flex; gap: 2px"><button id="pink" aria-label="Pink" style="${DOT}"></button><button id="navy" aria-label="Navy" style="${DOT}"></button></div>
    <div style="height: 3000px"></div>
    <div style="display: flex; gap: 2px"><button id="red" aria-label="Red" style="${DOT}"></button><button id="sand" aria-label="Sand" style="${DOT}"></button></div>
    <p id="far" style="${TEXT} color: #999">Archive</p>
  </main>`;

const HERO =
  '<section style="position: relative; height: 100vh; background: #707070"><div style="position: absolute; inset: 0; background: rgb(0 0 0 / 50%)"></div><h1 style="margin: 0; font: 16px/24px Arial; color: #fff">Coming soon</h1></section>';

const lock = (css: string): (() => void) => {
  document.body.style.cssText += css;

  return () => {
    document.body.removeAttribute("style");
  };
};

const still = (): void => {
  document.body.className = "";
};

const LAYERS: {
  html: string;
  name: string;
  open?: () => () => void;
}[] = [
  {
    html: `<div style="${DIM}"></div>${CARD}`,
    name: "a dimmer beside its dialog",
  },
  {
    html: `<div style="${DIM}">${CARD}</div>`,
    name: "a dimmer around its dialog",
  },
  {
    html: `<div style="${DIM}; background: #fff3; backdrop-filter: blur(8px)"></div>${CARD}`,
    name: "a glass layer",
  },
  {
    html: `<div role="dialog" aria-label="Cookies" style="${DIM}; pointer-events: none">${CARD.replace('role="dialog"', "").replace("position: fixed;", "position: fixed; pointer-events: auto;")}</div>`,
    name: "a dialog that dims the page and lets clicks through",
  },
  {
    html: `<style>body.ask::after { content: ""; ${DIM} }</style>${CARD}`,
    name: "a dimmer drawn by body::after (sportano.sk)",
    open: () => {
      document.body.className = "ask";

      return still;
    },
  },
  {
    html: '<dialog aria-label="Cookies">We use cookies</dialog>',
    name: "a modal dialog with its own backdrop",
    open: () => {
      document.querySelector("dialog")?.showModal();

      return still;
    },
  },
  {
    html: '<div role="dialog" aria-label="Privacy" style="position: fixed; inset: 0; z-index: 9"><iframe title="Privacy" srcdoc="<p>We value your privacy</p>" style="width: 100%; height: 100%; border: 0"></iframe></div>',
    name: "a consent frame over a page that stops scrolling (theguardian.com)",
    open: () => lock("overflow: hidden; height: 100vh;"),
  },
  {
    html: `<style>html { height: 100% } body { overflow: hidden; height: 100% }</style><div style="${DIM}"></div>${CARD}`,
    name: "a dimmer that locks the page to the height of the window",
  },
  {
    html: `<style>html { height: 100%; overflow-x: hidden } body { overflow: hidden; height: 100% }</style><div style="${DIM}"></div>${CARD}`,
    name: "a dimmer that cuts the page at the height of the window (deeluxe.fr)",
  },
  {
    html: `<div style="${DIM}"></div>${CARD}`,
    name: "a dimmer over a page held by a fixed body (bild.de)",
    open: () => lock("position: fixed; width: 100%; top: 0;"),
  },
  {
    html: `<div style="${DIM}"></div>${CARD}`,
    name: "a dimmer over a scrolled page held by a lifted body (body-scroll-lock)",
    open: () => {
      scrollTo(0, 500);

      const free = lock("position: fixed; width: 100%; top: -500px;");

      return () => {
        free();
        scrollTo(0, 500);
      };
    },
  },
];

const engines: Instance[] = [];

describe("the page behind a dialog", () => {
  afterEach(() => {
    for (const pomitka of engines.splice(0)) {
      pomitka.destroy();
    }

    document.body.innerHTML = "";
    document.body.removeAttribute("style");
  });

  it.each(LAYERS)(
    "keeps every verdict while $name opens and closes",
    async ({ html, open }) => {
      document.body.innerHTML = `${PAGE}<div id="layer"></div>`;

      const pomitka = createPomitka({ rules: RULES });

      engines.push(pomitka);

      const told = (): string =>
        pomitka
          .issues()
          .filter(({ el }) => el.closest("#layer") === null)
          .map(({ el, rule, tier }) => `${el.id}:${rule}:${tier}`)
          .toSorted()
          .join(" ");

      await pomitka.settled(SETTLE_MS);

      const before = told();
      const seen = new Set([before]);

      pomitka.subscribe(() => {
        seen.add(told());
      });

      const layer = document.querySelector("#layer");

      layer?.insertAdjacentHTML("beforeend", html);

      const close = open?.();

      await pomitka.settled(SETTLE_MS);

      const during = told();

      layer?.replaceChildren();
      close?.();
      await pomitka.settled(SETTLE_MS);

      expect(before.split(" ")).toHaveLength(12);
      expect([during, ...seen]).toStrictEqual([before, before]);
    }
  );

  it("keeps the question about a film that lets clicks through while a dialog opens beside it", async () => {
    document.body.innerHTML = `${PAGE}<div id="film" style="position: fixed; inset: 0; z-index: 8; pointer-events: none; background: rgb(0 0 40 / 30%)"></div><div id="layer"></div>`;

    const pomitka = createPomitka({ rules: [contrast] });

    engines.push(pomitka);

    const told = (): string[] =>
      pomitka.issues().map(({ el, tier }) => `${el.id}:${tier}`);

    await pomitka.settled(SETTLE_MS);

    const seen = [told()];

    for (const html of [
      `<div style="${DIM}"></div>${CARD}`,
      `<div style="${DIM}; background: none"></div>`,
      "",
    ]) {
      const layer = document.querySelector("#layer");

      if (layer) {
        layer.innerHTML = html;
      }

      await pomitka.settled(SETTLE_MS);
      seen.push(told());
    }

    expect(seen).toStrictEqual(
      Array.from({ length: 4 }, () => ["film:review"])
    );
  });

  it("judges the page again when a link arrives or leaves behind an open dimmer", async () => {
    document.body.innerHTML = `<main style="background: #fff"><p id="pale" style="${TEXT} color: #999">Weekend trips</p><div id="links"></div></main><div id="dim" style="${DIM}"></div>`;

    const pomitka = createPomitka({ rules: [contrast] });

    engines.push(pomitka);

    const seen: string[][] = [];

    for (const html of [
      "",
      '<a href="/rooms" style="color: #222">Rooms</a>',
      "",
    ]) {
      const links = document.querySelector("#links");

      if (links) {
        links.innerHTML = html;
      }

      await pomitka.settled(SETTLE_MS);
      seen.push(pomitka.issues().map(({ el, tier }) => `${el.id}:${tier}`));
    }

    expect(seen).toStrictEqual([
      ["dim:review"],
      ["pale:certain"],
      ["dim:review"],
    ]);
  });

  it.each([
    ["an overlay in a one-screen hero", HERO],
    [
      "a fixed tint over static words",
      '<main style="height: 3000px; background: #707070"><h1 style="margin: 0; font: 16px/24px Arial; color: #fff">Coming soon</h1></main><div style="position: fixed; inset: 0; background: rgb(0 0 0 / 50%)"></div>',
    ],
    [
      "a tint drawn by body::before",
      '<style>body::before { content: ""; position: fixed; inset: 0; background: rgb(0 0 0 / 50%) }</style><main style="height: 3000px; background: #707070"><h1 style="margin: 0; font: 16px/24px Arial; color: #fff">Coming soon</h1><a href="/tickets" style="position: relative; color: #fff; background: #000">Tickets</a></main>',
    ],
    [
      "an overlay beside a skip link parked off the page",
      `<a href="#c" style="position: absolute; left: -9999px; top: 0">Skip to content</a>${HERO}`,
    ],
    [
      "an overlay beside a skip link only screen readers see",
      `<a href="#c" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">Skip to content</a>${HERO}`,
    ],
    [
      "an overlay beside a menu that is still closed",
      `<nav style="position: fixed; top: 0; left: 0; width: 200px; transform: translateX(-100%)"><a href="/rooms">Rooms</a></nav>${HERO}`,
    ],
    [
      "an overlay under the raised label of a button",
      HERO.replace(
        "</section>",
        '<button style="border: 0; background: #fff; color: #000"><span style="position: relative">Notify me</span></button></section>'
      ),
    ],
    [
      "an overlay under a link stretched over its card (Bootstrap)",
      `<style>.stretched-link::after { content: ""; position: absolute; inset: 0; z-index: 1 }</style>${HERO.replace(
        "</section>",
        '<a class="stretched-link" href="/tickets" style="background: #fff; color: #000">Tickets</a></section>'
      )}`,
    ],
  ])("asks about %s that blocks no control", async (_name, html) => {
    document.body.innerHTML = html;

    const pomitka = createPomitka({ rules: [contrast] });

    engines.push(pomitka);
    await pomitka.settled(SETTLE_MS);

    expect(pomitka.issues().map(({ tier }) => tier)).toStrictEqual(["review"]);
  });
});
