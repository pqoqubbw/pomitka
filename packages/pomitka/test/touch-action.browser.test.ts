import { afterEach, describe, expect, it } from "vitest";

import { touchAction } from "../src/rules/touch-action";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const TALL = '<div style="height: 400px">tall content</div>';

const SCROLLER = "height: 100px; overflow: auto";

const FIXTURE = `
  <section id="fail">
    <div data-expect="touch-action:improve" style="${SCROLLER}; touch-action: none">${TALL}</div>
    <div data-expect="touch-action:improve" style="height: 100px; overflow-y: scroll; touch-action: none">${TALL}</div>
    <div data-expect="touch-action:improve" style="width: 100px; overflow-x: auto; touch-action: none"><div style="width: 400px">wide</div></div>
    <div data-expect="touch-action:improve" class="h-72 overflow-y-auto rounded-md border touch-none" style="${SCROLLER}; touch-action: none">${TALL}</div>
  </section>
  <section id="pass">
    <div style="${SCROLLER}">${TALL}</div>
    <div style="${SCROLLER}; touch-action: pan-y">${TALL}</div>
    <div style="${SCROLLER}; touch-action: manipulation">${TALL}</div>
    <div style="${SCROLLER}; touch-action: pinch-zoom">${TALL}</div>
    <div style="height: 300px; overflow: auto; touch-action: none">short</div>
    <div style="height: 100px; overflow: hidden; touch-action: none">${TALL}</div>
    <div class="leaflet-container" style="height: 100px; overflow: hidden; touch-action: none; position: relative">${TALL}</div>
    <div style="touch-action: none; width: 600px; height: 400px">drawing area</div>
    <canvas style="touch-action: none" width="300" height="200"></canvas>
    <button data-dnd-kit-handle style="touch-action: none">drag</button>
    <span role="slider" aria-valuenow="5" tabindex="0" style="display: block; touch-action: none; ${SCROLLER}">${TALL}</span>
    <div role="application" style="${SCROLLER}; touch-action: none">${TALL}</div>
    <div style="${SCROLLER}; touch-action: none; display: none">${TALL}</div>
    <div data-radix-scroll-area-viewport style="${SCROLLER}">${TALL}</div>
  </section>
`;

const RULES = [touchAction];

const ids = (engine: Engine | null): string[] =>
  [...(engine?.issues.values() ?? [])].map(
    (issue) => `${issue.el.localName}:${issue.rule}`
  );

describe("touch-action", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.body.removeAttribute("style");
    document.documentElement.removeAttribute("style");
  });

  it("flags touch-action: none on scrollers and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("flags the page when it scrolls", async () => {
    document.body.innerHTML =
      '<section><div style="height: 3000px">long page</div></section>';

    document.body.style.touchAction = "none";
    engine = await audit("aa", RULES);

    expect(ids(engine)).toStrictEqual(["body:touch-action"]);
  });

  it("stays quiet on a page that does not scroll or is scroll-locked", async () => {
    document.body.innerHTML =
      "<section><p>short page whose margin spills a few pixels past the viewport</p></section>";

    document.body.style.touchAction = "none";
    engine = await audit("aa", RULES);

    expect(ids(engine)).toStrictEqual([]);
    engine.stop();

    document.body.innerHTML =
      '<section><div style="height: 3000px">long page</div></section>';

    document.body.style.overflow = "hidden";
    engine = await audit("aa", RULES);

    expect(ids(engine)).toStrictEqual([]);
  });

  it("follows touch-action set from script", async () => {
    document.body.innerHTML = `<section><div id="s" style="${SCROLLER}">${TALL}</div></section>`;
    engine = await audit("aa", RULES);

    const scroller = document.querySelector<HTMLElement>("#s");

    if (!scroller) {
      throw new Error("missing fixture");
    }

    scroller.style.touchAction = "none";

    await expect.poll(() => ids(engine)).toStrictEqual(["div:touch-action"]);

    scroller.style.touchAction = "pan-y";

    await expect.poll(() => ids(engine)).toStrictEqual([]);
  });
});
