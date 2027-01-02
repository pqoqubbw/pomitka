import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, HOME, mismatches } from "./helpers";
import { settle } from "./settle";

const FAR = "polygon(200px 4000px, 300px 4000px, 320px 4010px, 180px 4010px)";

const NEAR = "polygon(0px 0px, 100% 0px, 100% 100%, 1px 100%)";

const page = (clip: string, wrap: string, veil: string): string => `
  <main style="height: 3000px; background: #fff">
    ${HOME}
    <p style="margin: 0; padding: 20px; font: 16px/24px Arial; color: #595959" data-expect="">Installation</p>
    <div style="${wrap}"><div id="shape" data-expect="${veil}" style="position: fixed; inset: 0; z-index: 9; background: #ff6347; opacity: 0.5; clip-path: ${clip}"></div></div>
  </main>`;

const CORNER = "inset(calc(100% - 84px) 0px 0px calc(100% - 84px))";

const chat = (clip: string, expects: string, own = ""): string => `
  <main style="height: 3000px; padding-top: 1200px; background: #fff">
    <div style="overflow: auto"><pre style="width: 1400px; margin: 0; font: 14px/24px monospace; color: #888"><span data-expect="${expects}">import type</span></pre></div>
  </main>
  <div id="shape" data-expect="${own}" style="position: fixed; inset: 0; z-index: 9; background: #ff6347; clip-path: ${clip}"></div>`;

const drawer = `
  <main style="height: 3700px; padding-top: 380px; background: #fff">
    <div style="position: sticky; top: 90px">${'<div style="height: 11px; border: 1px solid #ddd; background: #eee"></div>'.repeat(260)}</div>
  </main>
  <nav style="position: fixed; inset: 96px 0 auto; z-index: 9; height: 500px; overflow: auto; visibility: hidden; background: #fff; transform: translateY(-700px)">${'<a href="#a" style="visibility: visible; display: block; font: 16px/24px Arial; color: #424650" data-expect="">Board item</a>'.repeat(40)}</nav>`;

describe("text under a fixed layer that a clip path cuts", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    window.scrollTo(0, 0);
  });

  it.each([
    {
      html: page(FAR, "", ""),
      name: "passes a text the shape stays away from (shoelace.style)",
    },
    {
      html: page(FAR, "container-type: inline-size", ""),
      name: "passes it inside a size container too (webawesome.com)",
    },
    {
      html: page(NEAR, "", ""),
      name: "changes nothing under a see-through shape that covers the screen",
    },
    {
      html: chat(CORNER, "contrast:certain"),
      name: "fails pale code that scrolls past a chat widget cut to its corner (heroui.com)",
    },
    {
      html: chat("none", "", "contrast:review"),
      name: "asks once about the widget when it fills the screen",
    },
    {
      html: drawer,
      name: "keeps quiet about a closed menu parked above the page (cloudscape.design)",
    },
  ])("$name", async ({ html }) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks once an opaque shape opens over the screen", async () => {
    document.body.innerHTML = page(FAR, "", "contrast:review").replace(
      "opacity: 0.5; ",
      ""
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    document
      .querySelector<HTMLElement>("#shape")
      ?.style.setProperty("clip-path", "none");

    await expect
      .poll(() => (engine === null ? null : mismatches(engine, "aa")), {
        timeout: 5000,
      })
      .toStrictEqual([]);
  });
});
