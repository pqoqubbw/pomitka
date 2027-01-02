import { afterEach, describe, expect, it } from "vitest";

import { VEIL_REASON } from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, HOME } from "./helpers";
import { settle } from "./settle";

const LINE =
  "margin: 0; padding: 20px; background: #fff; font: 16px/24px sans-serif; color: #999";

const page = (frame: string, layer: string): string =>
  `${HOME}<p id="near" style="${LINE}">Orders</p><div style="height: 3000px"></div><p id="far" style="${LINE}">Archive</p><div id="consent" style="position: fixed; inset: 0; z-index: 9${layer}"><iframe title="Cookies" srcdoc="<p>We use cookies</p>" style="display: block; border: 0; ${frame}"></iframe></div>`;

const FULL = "width: 100%; height: 100%";

describe("a frame over the whole window", () => {
  let engine: Engine | null = null;

  const told = (): string[] =>
    [...(engine?.issues.values() ?? [])]
      .map(({ el, reason, tier }) =>
        [el.id, tier, reason === VEIL_REASON ? "veil" : ""]
          .filter(Boolean)
          .join(":")
      )
      .toSorted();

  const checked = async (frame: string, layer = ""): Promise<void> => {
    document.body.innerHTML = page(frame, layer);
    engine = await audit("aa", [contrast]);
    await settle(engine);
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("bergfex.fr gives the page behind the consent frame the verdicts it has after it", async () => {
    await checked(FULL);

    expect(told()).toStrictEqual(["far:certain", "near:certain"]);

    document.querySelector("#consent")?.remove();

    await expect.poll(told).toStrictEqual(["far:certain", "near:certain"]);
  });

  it("changes nothing behind an inline frame with a sliver of line under it", async () => {
    await checked(`${FULL}; display: inline`, "; overflow: auto");

    expect(told()).toStrictEqual(["far:certain", "near:certain"]);
  });

  it("never takes a frame that scrolls inside its layer for a cover of the window, wherever the layer stands", async () => {
    await checked(
      "width: 100%; height: 120vh; margin-top: 40px",
      "; overflow: auto"
    );

    const atTop = told();

    engine?.stop();
    document.querySelector("#consent")?.scrollTo({ top: 60 });
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(told()).toStrictEqual(atTop);
    expect(atTop).toStrictEqual(["far:review", "near:review"]);
  });

  it.each([
    {
      frame: `${FULL}; pointer-events: none`,
      name: "lets clicks through",
      verdicts: ["far:review", "near:review"],
    },
    {
      frame: "width: 320px; height: 200px; margin: 200px auto",
      name: "fills only a part of its layer",
      verdicts: ["far:certain", "near:certain"],
    },
  ])(
    "keeps checking the text when the frame $name",
    async ({ frame, verdicts }) => {
      await checked(frame);

      expect(told()).toStrictEqual(verdicts);
    }
  );
});
