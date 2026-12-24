import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const engines: Engine[] = [];

const textsOf = (engine: Engine): (string | null)[] =>
  [...engine.issues.values()].map(({ el }) => el.textContent);

const toggled = async (panel: HTMLElement, open: boolean): Promise<void> => {
  await new Promise((resolve) => {
    panel.addEventListener("toggle", resolve, { once: true });
    panel.togglePopover(open);
  });
};

describe("a popover opened while the page is watched", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it.each([
    ["on the page", false],
    ["in a shadow root", true],
  ])(
    "checks its text %s and drops the finding when it closes",
    async (_name, shadow) => {
      const main = document.createElement("main");
      const home = shadow ? main.attachShadow({ mode: "open" }) : main;
      const panel = document.createElement("div");

      panel.popover = "manual";
      panel.style.background = "#fff";
      panel.innerHTML = '<p style="color: #aaa">Read more</p>';
      home.append(panel);
      document.body.append(main);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);

      expect(textsOf(engine)).toStrictEqual([]);

      await toggled(panel, true);
      await settle(engine);

      expect(textsOf(engine)).toStrictEqual(["Read more"]);

      await toggled(panel, false);
      await settle(engine);

      expect(textsOf(engine)).toStrictEqual([]);
    }
  );
});
