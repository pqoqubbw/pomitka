import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const row = (height: number): string =>
  `<li style="visibility: visible; height: ${height}px"><a href="/a" data-expect="" style="color: #767676; font: 16px/24px Arial">Error boundary</a></li>`;

const PAGE = `
  <main style="position: relative; height: 3000px; background: #fff">
    <div style="position: sticky; top: -90px; height: 900px; padding-top: 20px; box-sizing: border-box">
      <span style="position: relative; display: block; width: 40px; height: 860px; transform: scale(-1)"><svg viewBox="0 0 16 16" preserveAspectRatio="none" width="40" height="860"><path d="M0 0h16v16H0z" fill="#234"/></svg></span>
    </div>
  </main>
  <nav style="position: fixed; left: 0; top: 0; width: 300px; height: 500px; z-index: 1000; overflow: auto scroll; background: #fff; transform: translateY(-600px); visibility: hidden">
    <ul style="margin: 0; padding: 0; list-style: none">${row(700)}${row(900)}</ul>
  </nav>`;

const DRAWER = `
  <main style="height: 3000px; background: #fff"></main>
  <div style="position: fixed; top: 0; left: 0; right: 0; z-index: 30; border-bottom: 1px solid #ddd; background: #fff; box-shadow: 0 1px 3px #0000001a"></div>
  <nav style="position: fixed; top: 0; left: 0; z-index: 70; width: 380px; height: 100%; background: #fff; translate: -100%">
    <div style="position: relative; height: 100%; overflow: hidden"><div style="display: flex; height: 100%">
      <div style="flex: none; width: 100%"></div>
      <div style="flex: none; width: 100%; overflow-y: auto"><h2 data-expect="" style="margin: 16px 20px; font: 700 18px/28px Arial; color: #171717">Categories</h2></div>
    </div></div>
  </nav>`;

describe("a menu parked off the screen", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    scrollTo(0, 0);
  });

  it("keeps quiet about rows below its edge that cross the page (cloudscape.design)", async () => {
    document.body.innerHTML = PAGE;
    scrollTo(0, 500);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps quiet about its second panel under a thin fixed bar (testsieger.de)", async () => {
    document.body.innerHTML = DRAWER;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
