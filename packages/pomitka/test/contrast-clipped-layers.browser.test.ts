import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const FAR = "polygon(200px 4000px, 300px 4000px, 320px 4010px, 180px 4010px)";

const NEAR = "polygon(0px 0px, 300px 0px, 320px 200px, 0px 200px)";

const page = (clip: string, wrap: string, expects: string): string => `
  <main style="height: 3000px; background: #fff">
    <p style="margin: 0; padding: 20px; font: 16px/24px Arial; color: #595959" data-expect="${expects}">Installation</p>
    <div style="${wrap}"><div id="shape" style="position: fixed; inset: 0; z-index: 9; background: #ff6347; opacity: 0.5; clip-path: ${clip}"></div></div>
  </main>`;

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
      html: page(NEAR, "", "contrast:review"),
      name: "asks about a text the shape covers",
    },
  ])("$name", async ({ html }) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks once the shape moves over the text", async () => {
    document.body.innerHTML = page(FAR, "", "contrast:review");
    engine = await audit("aa", [contrast]);
    await settle(engine);

    document
      .querySelector<HTMLElement>("#shape")
      ?.style.setProperty("clip-path", NEAR);

    await expect
      .poll(() => (engine === null ? null : mismatches(engine, "aa")), {
        timeout: 5000,
      })
      .toStrictEqual([]);
  });
});
