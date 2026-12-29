import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const nextFrame = async (): Promise<number> =>
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });

const CARD = `<div class="card"><i></i><span>Acme Corp</span></div>`;

const PAGE = `
  <style>
    @keyframes run { to { transform: translateX(-600px); } }
    .track { display: flex; width: max-content; animation: run 600s linear infinite; }
    .card { display: flex; flex: none; align-items: center; gap: 1.5px; box-sizing: border-box; width: 200px; padding: 16px; background: rgb(255, 255, 255); }
    .card i { flex: none; width: 40px; height: 40px; border-radius: 50%; background: rgb(33, 90, 200); }
    .card span { color: rgb(170, 170, 170); font: 14px/20px Arial; }
  </style>
  <div style="width: 300px; overflow: hidden; background: rgb(249, 250, 240)">
    <div class="track">${CARD.repeat(6)}</div>
  </div>`;

const LOOK = 20;

const slideOnRead = (step: number, reads: number): void => {
  const read = Object.getOwnPropertyDescriptor(
    Element.prototype,
    "getBoundingClientRect"
  )?.value as () => DOMRect;
  const [run] = document.getAnimations();
  let count = 0;

  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function slide(this: Element): DOMRect {
      count += 1;

      if (run && count < reads) {
        run.currentTime = (count % LOOK) * step;
      }

      return read.call(this);
    }
  );
};

const tierOf = (engine: Engine): string => {
  const [text] = document.querySelectorAll(".card span");

  return (
    [...engine.issues.values()].find(({ el }) => el === text)?.tier ?? "none"
  );
};

describe("text that slides while it is measured", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    vi.restoreAllMocks();
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("keeps a proven failure when the same one comes back from a card on the move (okcredit.in)", async () => {
    document.body.innerHTML = PAGE;
    slideOnRead(300, Infinity);

    const running = await audit("aa", [contrast]);
    const seen = [tierOf(running)];

    engine = running;

    for (let round = 0; round < 3; round += 1) {
      running.rescan();
      await nextFrame();
      await running.flushNow();
      seen.push(tierOf(running));
    }

    expect(seen).toStrictEqual(["certain", "certain", "certain", "certain"]);
  });

  it("measures a card again when it slid during the first look (okcredit.in)", async () => {
    document.body.innerHTML = PAGE;
    slideOnRead(1500, 150);
    engine = await audit("aa", [contrast]);

    expect(tierOf(engine)).toBe("certain");
  });
});
