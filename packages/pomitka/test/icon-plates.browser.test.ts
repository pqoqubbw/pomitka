import { afterEach, describe, expect, it } from "vitest";

import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80"><rect width="200" height="80" fill="#123"/></svg>')}`;

const PAGE = `<div style="position:relative;width:200px;height:80px"><img alt="" src="${PHOTO}" style="width:200px;height:80px"><div role="button" tabindex="0" aria-label="Save" class="plate" style="position:absolute;left:20px;top:16px;padding:12px;background:rgba(255,255,255,0.9);color:#b2b2b2"><svg width="24" height="24" viewBox="0 0 24 24" style="display:block"><path d="M2 2h20v20H2z" fill="currentColor"/></svg></div></div>`;

describe("an icon on a translucent plate over a photo", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("is judged once the plate has its final color", async () => {
    document.body.innerHTML = PAGE;

    const plate = document.querySelector<HTMLElement>(".plate");
    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);

    plate?.style.setProperty("transition", "background-color 60s linear");
    plate?.getBoundingClientRect();
    plate?.style.setProperty("background-color", "rgba(250,250,250,0.9)");
    engine = await audit("aa", [nonTextContrast]);

    const seen = tiers();

    for (const fade of plate?.getAnimations() ?? []) {
      fade.finish();
    }

    await expect.poll(tiers).toStrictEqual(["certain"]);

    expect(seen).toStrictEqual(["review"]);
  });
});
