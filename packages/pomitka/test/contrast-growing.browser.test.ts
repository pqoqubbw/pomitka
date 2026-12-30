import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { settle } from "./settle";

const FAILS = "linear-gradient(#000 50%, #fff 50%)";

const PASSES = "linear-gradient(#fff 50%, #000 50%)";

const TEXT =
  '<p class="t" style="position: relative; margin: 0; font: 16px/20px sans-serif; color: rgb(60 60 60)">Pick a plan</p>';

const ICON =
  '<button class="t" aria-label="Save" style="display: block; border: 0; padding: 0; background: none; color: rgb(60 60 60)"><svg style="display: block" width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M2 2h16v16H2z"/></svg></button>';

const column = (inside: string): string =>
  `<div style="height: 420px"></div>${inside}<div style="height: 220px"></div>`;

const REPLAYED: ReadonlySet<string> = new Set([
  "a fixed header over the page background",
  "text over a layer that fills the section",
]);

const PLACES: readonly [
  name: string,
  rule: Rule,
  page: (ramp: string) => string,
][] = [
  [
    "text over the page background",
    contrast,
    (ramp) =>
      `<style>body { min-height: 0; margin: 0; background: ${ramp} }</style>${column(TEXT)}`,
  ],
  [
    "a fixed header over the page background",
    contrast,
    (ramp) =>
      `<style>body { min-height: 0; margin: 0; background: ${ramp} }</style><div style="position: fixed; top: 480px">${TEXT}</div>${column("")}`,
  ],
  [
    "text over the background of a section",
    contrast,
    (ramp) =>
      `<div class="g" style="background: ${ramp}">${column(TEXT)}</div>`,
  ],
  [
    "text over a layer that fills the section",
    contrast,
    (ramp) =>
      `<div class="g" style="position: relative"><div style="position: absolute; inset: 0; background: ${ramp}"></div>${column(TEXT)}</div>`,
  ],
  [
    "text over a pseudo-element that fills the section",
    contrast,
    (ramp) =>
      `<style>.g::before { content: ""; position: absolute; inset: 0; background: ${ramp} }</style><div class="g" style="position: relative">${column(TEXT)}</div>`,
  ],
  [
    "an icon over the page background",
    nonTextContrast,
    (ramp) =>
      `<style>body { min-height: 0; margin: 0; background: ${ramp} }</style>${column(ICON)}`,
  ],
];

describe("a page that grows after the check", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(
    PLACES.flatMap(([name, rule, page]) =>
      [FAILS, PASSES].map((ramp) => ({
        at: ramp === FAILS ? "darker" : "lighter",
        fails: `${rule.meta.id}:${REPLAYS || !REPLAYED.has(name) ? "certain" : "review"}`,
        name,
        page: page(ramp),
        rule,
      }))
    )
  )(
    "judges $name again when it stretches to a $at part",
    async ({ at, fails, page, rule }) => {
      document.body.innerHTML = page;

      const mark = (failing: boolean): void => {
        const text = document.querySelector<HTMLElement>(".t");

        if (text !== null) {
          text.dataset.expect = failing ? fails : "";
        }
      };

      mark(at === "lighter");
      engine = await audit("aa", [rule]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);

      const more = document.createElement("div");

      more.style.height = "2400px";
      (document.querySelector(".g") ?? document.body).append(more);
      mark(at === "darker");

      await expect
        .poll(() => (engine === null ? null : mismatches(engine, "aa")), {
          timeout: 5000,
        })
        .toStrictEqual([]);
    }
  );
});
