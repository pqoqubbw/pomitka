import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";

const ESCAPE =
  '<slot></slot><div style="position:absolute;left:0;top:0;width:160px;height:22px;background:#eee"></div>';

const FIXTURE = `<style>
  main { display: flex; flex-direction: column; gap: 12px; padding: 8px; }
  .low { color: #bbb; background: #fff; font: 14px/1.4 sans-serif; }
  .c { position: relative; display: flex; align-self: flex-start; }
  .host { width: 6px; }
</style><main>
  <div class="c"><span class="low" data-id="clear">faint clear</span></div>
  <div class="c"><div class="host" id="closed"><i>x</i></div><span class="low" data-id="closed">faint closed</span></div>
  <div class="c" id="declared"></div>
  <div class="c" style="padding:4px"><div style="position:absolute;inset:0;background:#333"></div><span class="low" data-id="underlay" style="position:relative;background:transparent">faint underlay</span></div>
  <div class="c" style="flex-direction:column"><span class="low" data-id="pulled" style="background:transparent">faint pulled</span><div style="margin-top:-12px;height:12px;width:80px;background:#eee"></div></div>
  <div class="c"><span class="low" data-id="covered-text">faint covered</span><span style="position:absolute;left:0;top:0;color:#000;white-space:nowrap">over the text</span></div>
</main>`;

const DECLARED = `<div class="host"><template shadowrootmode="closed">${ESCAPE}</template><i>x</i></div><span class="low" data-id="declared">faint declared</span>`;

const verdictsOf = (engine: Engine): Record<string, string> =>
  Object.fromEntries(
    [...engine.issues.values()].flatMap((issue) => {
      const id = issue.el.closest<HTMLElement>("[data-id]")?.dataset.id;

      return id === undefined
        ? []
        : [[id, `${issue.tier} ${issue.reason ?? ""}`.trim()]];
    })
  );

describe("contrast overlaps", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("keeps text under overlays and closed shadow content out of certain, and judges text on an underlay by what is painted", async () => {
    document.body.innerHTML = FIXTURE;

    const host = document.querySelector("#closed");
    const declared = document.querySelector("#declared");

    if (host) {
      host.attachShadow({ mode: "closed" }).innerHTML = ESCAPE;
    }

    if (declared) {
      declared.setHTMLUnsafe(DECLARED);
    }

    const engine = await audit("aa", [contrast]);
    const overlap =
      "review measured on its own background, but another element might cover it";

    expect(verdictsOf(engine)).toStrictEqual({
      clear: "certain",
      closed: overlap,
      "covered-text": overlap,
      declared: overlap,
      pulled: "certain",
      ...(REPLAYS ? {} : { underlay: overlap }),
    });

    engine.stop();
  });
});
