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
    html: `<div style="${DIM}"></div>${CARD}`,
    name: "a dimmer over a page held by a fixed body (bild.de)",
    open: () => lock("position: fixed; width: 100%; top: 0;"),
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
});
