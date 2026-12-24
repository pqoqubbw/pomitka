import { afterEach, describe, expect, it } from "vitest";

import { framesIdle, framesIn } from "../src/core/frames";

describe("frames of a canvas", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("follows a fixed canvas under more than a hundred texts", async () => {
    document.body.innerHTML = `<canvas width="400" height="300" style="position: fixed; left: 0; top: 0"></canvas>${"<p>Text</p>".repeat(120)}`;

    const canvas = document.querySelector("canvas");
    const context = canvas?.getContext("2d");
    const style = canvas === null ? null : getComputedStyle(canvas);
    let at = 0;

    if (!(canvas && context && style)) {
      throw new Error("no canvas");
    }

    const timer = setInterval(() => {
      at += 1;
      context.fillStyle = at % 2 === 0 ? "#222" : "#333";
      context.fillRect(0, 0, 400, 300);
    }, 50);

    const look = (): (string | null)[] =>
      [...document.querySelectorAll("p")].map((text, index) => {
        const found = framesIn(
          canvas,
          {
            box: { height: 300, left: 0, top: 0, width: 400 },
            reach: { height: 20, left: index, top: index, width: 40 },
            style,
            swept: true,
          },
          text,
          () => undefined
        );

        return found === null || found === "sampling" ? found : "seen";
      });

    try {
      expect(new Set(look())).toStrictEqual(new Set(["sampling"]));

      await framesIdle();

      expect(new Set(look())).toStrictEqual(new Set(["seen"]));
    } finally {
      clearInterval(timer);
    }
  });
});
