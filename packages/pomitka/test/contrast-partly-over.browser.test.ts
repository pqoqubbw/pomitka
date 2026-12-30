import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const LINES = `url("data:image/svg+xml,${encodeURIComponent('<svg width="240" height="120" viewBox="0 0 240 120" fill="none" xmlns="http://www.w3.org/2000/svg"><path opacity="0.3" d="M0 20L240 100M10 110L230 10" stroke="white"/></svg>')}")`;

const page = (layer: string, before = ""): string =>
  `<style>.sheet{position:relative;width:480px;height:120px;background:rgb(2,169,127)}.sheet::after{content:"";position:absolute;top:0;right:0;width:240px;height:120px;${layer}}</style><section class="sheet">${before}<p style="position:relative;z-index:1;margin:0;padding:48px 20px;font:18px/24px sans-serif;color:#fff">People can be themselves in the place where they work</p></section>`;

describe("text that fails both beside and over a layer under part of it", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    [
      "vagas.com.br white lines of a background picture",
      page(`background:${LINES} no-repeat`),
    ],
    ["a pale box", page("background:#eee")],
  ])("reports the best ratio, not the one on %s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map(({ data, tier }) => ({
        bg: data?.bg,
        ratio: data?.ratio,
        tier,
      }))
    ).toStrictEqual([{ bg: "rgb(2 169 127)", ratio: 3, tier: "certain" }]);
  });
});
