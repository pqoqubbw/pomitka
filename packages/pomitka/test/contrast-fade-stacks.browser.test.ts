import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, tallWindow } from "./helpers";
import { settle } from "./settle";

const PAGES = ["#fff", "#2563eb", "linear-gradient(#ddd, #ccc)"];

const CARDS = ["none", "rgba(0, 0, 0, .6)", "rgba(255, 255, 255, .95)"];

const BLOCKS = ["none", "rgba(0, 0, 0, .35)", "#111"];

const LABELS = ["none", "rgba(255, 255, 255, .2)"];

const INKS = ["#fefefe", "#767676"];

const FADES = ["opacity: .1", "opacity: .39; transition: opacity .3s"];

const LINE = "margin: 0; font: 16px/24px Arial";

const STACKS = PAGES.flatMap((page) =>
  CARDS.flatMap((card) =>
    BLOCKS.flatMap((block) =>
      LABELS.flatMap((label) =>
        INKS.map((ink) => ({ block, card, ink, label, page }))
      )
    )
  )
);

const pageOf = (fade: string): string =>
  STACKS.map(
    ({ block, card, ink, label, page }, index) => `
      <section style="background: ${page}">
        <div style="background: ${card}">
          <div style="${fade}; background: ${block}">
            <p style="${LINE}" aria-hidden="true">Our plans</p>
            <p id="t${index}" style="${LINE}; background: ${label}; color: ${ink}">See pricing</p>
          </div>
        </div>
      </section>`
  ).join("");

const engines: Engine[] = [];

const failedIn = async (fade: string): Promise<string[]> => {
  document.body.innerHTML = pageOf(fade);

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);

  const failed = new Set(
    [...engine.issues.values()]
      .filter(({ tier }) => tier === "certain")
      .map(({ el }) => el.id)
  );

  engine.stop();

  return STACKS.filter((_, index) => failed.has(`t${index}`)).map((stack) =>
    Object.values(stack).join(" | ")
  );
};

describe("text in a block before its reveal", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it.each(FADES)("fails at %s only where it fails once shown", async (fade) => {
    await tallWindow(8000);
    const shown = await failedIn("opacity: 1");

    expect(shown).not.toStrictEqual([]);
    await expect(failedIn(fade)).resolves.toStrictEqual(shown);
  });
});
