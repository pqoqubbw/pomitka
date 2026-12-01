import { afterEach, describe, expect, it } from "vitest";

import { start } from "../src";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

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

const SETTLE_MS = 900;

const REVEAL_MS = 2000;

const sidebarItem = (index: number): string =>
  `<p id="item-${index}" style="margin: 0; padding: 4px 8px; font: 14px/20px sans-serif; color: #999">Sidebar item ${index}</p>`;

const engines: Engine[] = [];

const snapshot = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id}:${issue.rule}:${issue.tier}:${issue.reason ?? ""}`
    )
    .toSorted();

const settle = async (engine: Engine): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, SETTLE_MS);
  });

  await engine.flushNow();
};

describe("contrast decided without the viewport", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
    scrollTo(0, 0);
  });

  it("decides text below the fold on the first pass", async () => {
    document.body.innerHTML = PAGE;
    scrollTo(0, 0);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      "covered:contrast:review:measured on its own background, but another element might cover it",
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

  it("keeps the same issues while the page scrolls down and back", async () => {
    document.body.innerHTML = PAGE;
    scrollTo(0, 0);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const before = snapshot(engine);

    document.querySelector("#far")?.scrollIntoView();
    await settle(engine);

    const during = snapshot(engine);

    scrollTo(0, 0);
    await settle(engine);

    expect([during, snapshot(engine)]).toStrictEqual([before, before]);
  });

  it("judges a faded block as it is and drops the finding once the page reveals it", async () => {
    document.body.innerHTML = `
      <div style="height:3000px;background:#fff"></div>
      <div id="reveal" style="opacity:0.2;background:#fff"><p id="later" style="${TEXT}color:#222">Revealed when scrolled into view</p></div>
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
