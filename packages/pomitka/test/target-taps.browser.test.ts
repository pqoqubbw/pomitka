import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const WRAPPERS = [
  "",
  "padding: 12px",
  "padding: 4px",
  "padding: 20px 2px 2px 20px; border-radius: 0 0 24px 0",
  "padding: 20px 2px 2px 20px; border-radius: 0 0 40px 10px / 0 0 12px 30px",
  "padding: 30px 4px 4px 30px; border-radius: 0 0 20px 0",
  "padding: 6px; border-radius: 50%",
  "padding: 3px; border-radius: 100% 0 0 0",
  "padding: 4px 4px 20px 20px; border-radius: 50%",
  "padding: 12px; visibility: hidden",
  "padding: 12px; pointer-events: none",
  "padding: 12px; z-index: -1",
  "display: inline; padding: 12px",
];

const OUTERS = [
  ["", 20],
  ["transform: scale(2); transform-origin: 100% 100%", 10],
  ["zoom: 1.5", 13],
  ["overflow: hidden; border: 6px solid transparent; pointer-events: none", 20],
  ["padding: 12px", 20],
  ["clip-path: inset(3px)", 20],
] as const;

const LINKS = [
  "inset: 0",
  "inset: 0; border-radius: 50%",
  "inset: 0; border-radius: 80px 20px 60px 10px / 20px 70px 10px 90px",
  "inset: 0; pointer-events: none",
  "left: 0; right: 0; bottom: 34px; height: 20px",
  "left: 0; bottom: 0; width: 82px; height: 60px",
];

const scenes = (link: string): string =>
  OUTERS.flatMap(([outer, size], row) =>
    WRAPPERS.flatMap((wrapper, column) =>
      ["right: 10px; bottom: 10px", "right: 48px; bottom: 12px"].map(
        (at, index) =>
          `<section style="position: relative; width: 120px; height: 120px; margin: 60px"><a href="/${row}-${column}-${index}" aria-label="Chair ${row} ${column} ${index}" style="position: absolute; display: block; ${link}"></a><div style="position: absolute; ${at}; ${outer}"><div style="${wrapper}"><button aria-label="Add ${row} ${column} ${index}" style="display: block; visibility: visible; pointer-events: auto; width: ${size}px; height: ${size}px; border: 0; padding: 0"></button></div></div></section>`
      )
    )
  ).join("");

const middleOf = (el: Element): [number, number] => {
  const { height, left, top, width } = el.getBoundingClientRect();

  return [left + width / 2, top + height / 2];
};

const circlesMeet = (button: Element, link: Element | null): boolean => {
  if (link === null || link.getBoundingClientRect().height >= 24) {
    return false;
  }

  const [x, y] = middleOf(button);
  const [left, top] = middleOf(link);

  return Math.hypot(x - left, y - top) < 24;
};

const REACH = 11.9;

const GRID = Array.from({ length: 11 }, (_, index) => index * 2 - 10);

const POINTS = [
  ...GRID.flatMap((across) => GRID.map((down) => [across, down] as const)),
  ...Array.from({ length: 64 }, (_, index) => {
    const turn = (index * Math.PI) / 32;

    return [Math.cos(turn) * REACH, Math.sin(turn) * REACH] as const;
  }),
].filter(([across, down]) => Math.hypot(across, down) <= REACH + 0.01);

const tapsOf = (button: Element, link: Element | null): number => {
  button.scrollIntoView({ block: "center" });

  const [x, y] = middleOf(button);

  return POINTS.filter(
    ([across, down]) => document.elementFromPoint(x + across, y + down) === link
  ).length;
};

describe("the space around a small button in a wrapper", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(LINKS)(
    "agrees with real hit tests over a link with %s",
    async (style) => {
      document.body.innerHTML = scenes(style);
      engine = await audit("aa", [target]);

      const tiers = new Map(
        [...engine.issues.values()].map((issue) => [issue.el, issue.tier])
      );
      const wrong = [...document.querySelectorAll("button")].flatMap(
        (button) => {
          const section = button.closest("section");
          const link = section?.querySelector("a") ?? null;

          if (
            button.getBoundingClientRect().width >= 24 ||
            circlesMeet(button, link)
          ) {
            return [];
          }

          const tier = tiers.get(button) ?? "silent";
          const taps = tapsOf(button, link);

          return (tier === "certain" && taps === 0) ||
            (tier === "silent" && taps > 0)
            ? [`${tier}, ${taps} taps: ${section?.outerHTML}`]
            : [];
        }
      );

      expect(wrong).toStrictEqual([]);
    }
  );
});
