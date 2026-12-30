import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const MOVING =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7";

const OPAQUE = "linear-gradient(247deg, #fffffa 0%, #f0ffeb 65%)";

const SHEER = "linear-gradient(247deg, #fffffa99 0%, #f0ffeb99 65%)";

const page = (plate: string): string => `<style>
    .hero { width: 1000px; height: 300px; }
    .hero img { display: block; width: 1000px; height: 300px; }
    .seal { position: fixed; left: 0; top: 50px; z-index: 9; box-sizing: border-box; width: 188px; height: 48px; padding: 15px; transform: rotate(90deg); background: ${plate}; }
    .seal span { display: block; transform: rotate(180deg); color: #606060; font: 14px/18px Arial; }
  </style>
  <div class="hero"><img alt="" src="${MOVING}"></div>
  <div style="height: 4000px"></div>
  <div class="seal"><span>Reviews: 4.8</span></div>`;

describe("text on a fixed gradient plate over a photo that scrolls away", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    window.scrollTo(0, 0);
  });

  it.each([
    { expected: [], name: "an opaque plate passes", plate: OPAQUE, top: 0 },
    { expected: [], name: "an opaque plate passes", plate: OPAQUE, top: 2000 },
    { expected: ["review"], name: "a sheer plate asks", plate: SHEER, top: 0 },
    {
      expected: ["review"],
      name: "a sheer plate asks",
      plate: SHEER,
      top: 2000,
    },
  ])(
    "$name when the check starts at scroll $top (lojapegada.com.br)",
    async ({ expected, plate, top }) => {
      document.body.innerHTML = page(plate);
      window.scrollTo(0, top);
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual(
        expected
      );
    }
  );
});
