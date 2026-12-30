import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const LINK =
  '<style>.whole::after { content: ""; position: absolute; inset: 0 }</style>';

const CARD =
  '<div style="position: relative; height: 200px"><a class="whole" href="/case">Case</a></div>';

const row = (verdict: string, more = ""): string =>
  `<div style="display: flex; gap: 2px; ${more}">${["Pink", "Navy"]
    .map(
      (color) =>
        `<button aria-label="${color}" style="width: 16px; height: 16px; border: 0; padding: 0" data-expect="target:${verdict}"></button>`
    )
    .join("")}</div>`;

describe("target size beside stretched links that are cut", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    scrollTo({ behavior: "instant", top: 0 });
  });

  it.each([
    [
      "fails small buttons under a folded accordion with a stretched link",
      `<div style="position: relative; height: 0; overflow: hidden">${CARD}</div>${row("certain")}`,
    ],
    [
      "fails small buttons under a shortened text with a stretched link",
      `<div style="position: relative; max-height: 30px; overflow: hidden">${CARD}</div>${row("certain", "margin-top: 20px")}`,
    ],
    [
      "fails small buttons under a card cut by a clip path",
      `<div style="height: 30px; clip-path: inset(0)">${CARD}</div>${row("certain", "margin-top: 20px")}`,
    ],
    [
      "fails small buttons under the stretched link of an inert card",
      `<div style="position: relative; height: 200px">${row("certain")}<div inert><a class="whole" href="/case">Case</a></div></div>`,
    ],
    [
      "asks about small buttons under a stretched link its scroller does not hold",
      `<div style="position: relative; height: 200px">${row("review")}<div style="height: 0; overflow: hidden"><a class="whole" href="/case">Case</a></div></div>`,
    ],
    [
      "asks about small buttons under the clear one of two stretched layers",
      `<style>.whole::after { opacity: 0; z-index: 3 } .whole::before { content: ""; position: absolute; inset: 0; z-index: 1 }</style><div style="position: relative; height: 200px">${row("review", "position: absolute; z-index: 2")}<a class="whole" href="/case" style="display: block; padding-top: 80px"><span>Case</span></a></div>`,
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = LINK + html;
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([0, 100])(
    "fails small buttons in a sticky bar at scroll %i",
    async (top) => {
      document.body.innerHTML = `${LINK}<div style="position: sticky; top: 0">${row("certain")}</div><div style="height: 60px"></div>${CARD}<div style="height: 3000px"></div>`;
      scrollTo({ behavior: "instant", top });
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );
});
