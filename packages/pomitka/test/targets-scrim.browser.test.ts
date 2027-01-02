import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const DOTS = ["Pink", "Navy"]
  .map(
    (color) =>
      `<button aria-label="${color}" style="width: 16px; height: 16px; border: 0; padding: 0"></button>`
  )
  .join("");

const DOT_COUNT = 2;

const VENDORS = 400;

const PAGE = `<p>Pick a color for the case before you add it to the cart.</p><div class="dots" style="display: flex; gap: 2px">${DOTS}</div>`;

const SCRIM = "position: fixed; inset: 0; background: rgb(0 0 0 / 60%)";

const expectAll = (selector: string, verdict: string): void => {
  for (const el of document.querySelectorAll<HTMLElement>(
    `${selector} button`
  )) {
    el.dataset.expect = verdict;
  }
};

describe("small targets behind a scrim", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    ["an element", `<div class="scrim" style="${SCRIM}"></div>`],
    [
      "a pseudo-element",
      `<style>.scrim::before { content: ""; ${SCRIM} }</style><div class="scrim"></div>`,
    ],
  ])(
    "fails small buttons behind a consent scrim painted by %s, open and closed (oefb.at)",
    async (_name, scrim) => {
      document.body.innerHTML = `${PAGE}${scrim}<div role="dialog" aria-label="Cookies" class="ask" style="position: fixed; top: 200px; left: 40px; display: flex; gap: 2px; background: #fff">${DOTS}</div>`;
      expectAll(".ask", "target:certain");
      expectAll(".dots", "target:certain");
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);

      document.querySelector(".scrim")?.remove();
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("fails small buttons behind a consent dialog that lists hundreds of vendors, as on bazos.cz", async () => {
    const vendors = "<li><label>Vendor <input type='checkbox'></label></li>";

    document.body.innerHTML = `${PAGE}<div style="position: fixed; inset: 0; z-index: 9; overflow: auto"><div style="${SCRIM}; z-index: -1"></div><div role="dialog" aria-label="Cookies" style="background: #fff"><p>We ask for your consent</p><ul hidden>${vendors.repeat(VENDORS)}</ul></div></div>`;
    expectAll(".dots", "target:certain");
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "fails small buttons around the spotlight of a product tour",
      "certain",
      `<div style="position: fixed; top: 300px; left: 40px; width: 200px; height: 80px"><div style="width: 200px; height: 80px; box-shadow: 0 0 0 9999px rgb(0 0 0 / 60%)"></div></div>`,
    ],
    [
      "asks about small buttons behind an inert shade",
      "review",
      `<div inert><div style="${SCRIM}"></div></div>`,
    ],
    [
      "fails small buttons in the hole of a shade",
      "certain",
      `<div style="${SCRIM}; clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, 0 30px, 0 100px, 200px 100px, 200px 30px, 0 30px)"></div>`,
    ],
  ])("%s", async (_name, verdict, shade) => {
    document.body.innerHTML = PAGE + shade;
    expectAll(".dots", `target:${verdict}`);
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([0, 600])(
    "fails small buttons above a half sheet that leaves them in reach, scrolled to %i",
    async (top) => {
      document.body.innerHTML = `${PAGE}<div style="${SCRIM}; pointer-events: none"><div class="sheet" style="position: absolute; bottom: 0; left: 0; right: 0; height: 50vh; overflow: auto; pointer-events: auto; background: #fff"><div style="height: 400vh">Pick your size</div></div></div>`;
      expectAll(".dots", "target:certain");
      document.querySelector(".sheet")?.scrollTo(0, top);
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    [
      "a strip that contains its paint",
      '<div style="height: 30px; margin-top: 300px; contain: paint"><div style="height: 200vh; margin-top: -300px; pointer-events: auto">Sizes</div></div>',
    ],
    [
      "a clip rectangle",
      '<div style="position: absolute; inset: 0; clip: rect(300px, 800px, 600px, 0); pointer-events: auto">Sizes</div>',
    ],
  ])(
    "asks about small buttons beside a layer cut by %s",
    async (_name, layer) => {
      document.body.innerHTML = `${PAGE}<div style="${SCRIM}; pointer-events: none">${layer}</div>`;
      expectAll(".dots", "target:review");
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["a clip path", "clip-path: inset(0 0 100% 0)", SCRIM],
    [
      "a clip rectangle",
      "position: absolute; width: 1px; height: 1px; clip: rect(0, 0, 0, 0)",
      SCRIM,
    ],
    [
      "round corners",
      "position: fixed; inset: 0; border-radius: 400px; overflow: hidden; pointer-events: none",
      `${SCRIM}; position: absolute; pointer-events: auto`,
    ],
  ])(
    "reports small buttons beside a shade that %s of its wrapper cuts",
    async (_name, wrapper, shade) => {
      document.body.innerHTML = `${PAGE}<nav style="${wrapper}"><div style="${shade}"></div></nav>`;
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toHaveLength(DOT_COUNT);
    }
  );

  it.each([
    [
      "in a wrapper that hides its overflow",
      `<main style="overflow: hidden; height: 40px"><div style="${SCRIM}"></div></main>`,
    ],
    [
      "drawn by a pseudo-element in a wrapper that hides its overflow",
      `<style>.shade::before { content: ""; ${SCRIM} }</style><main style="overflow: hidden; height: 20px"><div class="shade"></div></main>`,
    ],
    [
      "in an app shell with soft corners",
      `<main style="position: fixed; inset: 0; overflow: hidden; border-radius: 12px; pointer-events: none"><div style="${SCRIM}; position: absolute; pointer-events: auto"></div></main>`,
    ],
  ])("fails small buttons behind a shade %s", async (_name, shade) => {
    document.body.innerHTML = `${PAGE}${shade}`;
    expectAll(".dots", "target:certain");
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails small buttons behind a shade inside a wrapper that lets clicks through", async () => {
    document.body.innerHTML = `${PAGE}<div style="position: fixed; inset: 0; pointer-events: none"><div style="${SCRIM}; position: absolute; pointer-events: auto"></div></div>`;
    expectAll(".dots", "target:certain");
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "a shade that lets clicks through",
      `<div style="${SCRIM}; pointer-events: none"></div>`,
    ],
    [
      "a shade drawn by a pseudo-element that lets clicks through",
      `<style>.shade::before { content: ""; ${SCRIM}; pointer-events: none } .shade::after { content: "Cookies" }</style><div class="shade"></div>`,
    ],
    [
      "the shadow of a card below them",
      '<div style="position: relative; height: 40px; background: #fff; box-shadow: 0 0 60px 20px rgb(0 0 0 / 30%)"></div>',
    ],
    [
      "the blur of a glow below them",
      '<div style="height: 40px; background: #96f; filter: blur(40px)"></div>',
    ],
  ])("fails small buttons under %s", async (_name, layer) => {
    document.body.innerHTML = `${PAGE}${layer}`;
    expectAll(".dots", "target:certain");
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
