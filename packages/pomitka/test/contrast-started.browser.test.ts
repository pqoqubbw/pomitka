import { afterEach, describe, expect, it } from "vitest";

import { dropEpoch } from "../src/core/epoch";
import { contrast } from "../src/rules/contrast";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const card = (own: string): string => `
  <style>.card { opacity: 0.6; transition: opacity 1s } .card.in { opacity: 1 }</style>
  <div style="background: #fff">
    <p style="margin: 0; color: #111" data-expect="">Some words first</p>
    <p id="go" style="margin: 0; color: #111" data-expect="">Some more words</p>
    <div class="card" style="${own}"><p style="margin: 0; padding: 20px; font: 16px Arial; color: #fff" data-expect="">Laurel Pike</p></div>
  </div>`;

const revealing: Rule = {
  ...contrast,
  check: (el, ctx) => {
    if (el.id === "go") {
      document.querySelector(".card")?.classList.add("in");
      dropEpoch();
    }

    return contrast.check?.(el, ctx) ?? null;
  },
};

describe("a fade that starts while the page is checked", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("does not fail white words on a card that is still fading in (dartai.com)", async () => {
    document.body.innerHTML = card("background: rgb(90, 90, 90)");
    engine = await audit("aa", [revealing]);

    expect(document.querySelector(".card")?.getAnimations()).toHaveLength(1);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
