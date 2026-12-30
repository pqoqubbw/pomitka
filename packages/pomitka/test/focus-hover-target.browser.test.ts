import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const ITEM = "width: 180px; height: 20px; font: 14px/20px sans-serif";

const page = (css: string): string =>
  `<style>.pressable { cursor: pointer } ${css}</style><main style="padding: 40px"><div role="menu" class="menu"><div role="menuitem" class="item" style="${ITEM}">One</div><div role="menuitem" class="item" style="${ITEM}">Two</div></div></main>`;

describe("target size of elements that have only a role, under the pointer", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    ["asks while an item", ".item:hover { cursor: pointer }", "", "review"],
    ["asks while a menu", ".menu:hover { cursor: pointer }", "", "review"],
    ["fails once a class", "", "pressable", "certain"],
    [
      "fails over a plain hover cursor once a class",
      ".menu:hover { cursor: default }",
      "pressable",
      "certain",
    ],
  ])(
    "%s sets the pointer cursor under the mouse",
    async (_name, css, added, expected) => {
      document.body.innerHTML = page(css);
      engine = await audit("aa", [target]);

      const run = engine;
      const items = [...document.querySelectorAll(".item")];

      const tiers = (): string[] =>
        [...run.issues.values()].map(({ tier }) => tier);

      const before = tiers();

      await userEvent.hover(items[0] ?? document.body);

      for (const item of items) {
        item.className = `item changed ${added}`;
      }

      await settle(run);

      expect([before, tiers()]).toStrictEqual([
        ["review", "review"],
        [expected, expected],
      ]);
    }
  );
});
