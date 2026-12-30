import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const DOTS = ["Pink", "Navy"]
  .map(
    (color) =>
      `<button aria-label="${color}" style="width: 16px; height: 16px; border: 0; padding: 0"></button>`
  )
  .join("");

const PAGE = `<p>Pick a color for the case before you add it to the cart.</p><div class="dots" style="display: flex; gap: 2px">${DOTS}</div>`;

const SCRIM = "position: fixed; inset: 0; background: rgb(0 0 0 / 60%)";

const expectAll = (selector: string, verdict: string): void => {
  for (const el of document.querySelectorAll<HTMLElement>(
    `${selector} button`
  )) {
    el.dataset.expect = verdict;
  }
};

describe("small targets behind a scrim", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    ["an element", `<div class="scrim" style="${SCRIM}"></div>`],
    [
      "a pseudo-element",
      `<style>.scrim::before { content: ""; ${SCRIM} }</style><div class="scrim"></div>`,
    ],
  ])(
    "waits for the page behind a consent scrim painted by %s (oefb.at)",
    async (_name, scrim) => {
      document.body.innerHTML = `${PAGE}${scrim}<div role="dialog" aria-label="Cookies" class="ask" style="position: fixed; top: 200px; left: 40px; display: flex; gap: 2px; background: #fff">${DOTS}</div>`;
      expectAll(".ask", "target:certain");
      engine = await audit("aa", [target]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);

      document.querySelector(".scrim")?.remove();
      expectAll(".dots", "target:certain");

      await expect
        .poll(() => (engine === null ? null : mismatches(engine, "aa")))
        .toStrictEqual([]);
    }
  );

  it("fails small buttons behind a shade that lets clicks through", async () => {
    document.body.innerHTML = `${PAGE}<div style="${SCRIM}; pointer-events: none"></div>`;
    expectAll(".dots", "target:certain");
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
