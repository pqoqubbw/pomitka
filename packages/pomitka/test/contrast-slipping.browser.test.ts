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

const readBox = Object.getOwnPropertyDescriptor(
  Element.prototype,
  "getBoundingClientRect"
)?.value as () => DOMRect;

const slideOnRead = (step: number): void => {
  const [run] = document.getAnimations();
  let count = 0;

  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function slide(this: Element): DOMRect {
      count += 1;

      if (run) {
        run.currentTime = (count % LOOK) * step;
      }

      return readBox.call(this);
    }
  );
};

const JUMP = 100_000;

const MAX_READS = 400;

type Jump = { at: number; reads: number };

const jumpOnRead = (run: Animation | undefined): Jump => {
  const jump: Jump = { at: 0, reads: 0 };

  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function slide(this: Element): DOMRect {
      jump.reads += 1;

      if (run && jump.reads === jump.at) {
        run.currentTime = JUMP;
      }

      return readBox.call(this);
    }
  );

  return jump;
};

const recheck = async (engine: Engine): Promise<void> => {
  engine.rescan();
  await nextFrame();
  await engine.flushNow();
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
    slideOnRead(300);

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

  it("keeps a proven failure wherever in a check the track jumps (okcredit.in)", async () => {
    document.body.innerHTML = PAGE;

    const [run] = document.getAnimations();

    run?.pause();

    const jump = jumpOnRead(run);
    const running = await audit("aa", [contrast]);
    const changed: number[] = [];

    engine = running;

    for (let at = 1; at === 1 || jump.reads >= jump.at; at += 1) {
      jump.at = 0;

      if (run) {
        run.currentTime = 0;
      }

      await recheck(running);
      Object.assign(jump, { at, reads: 0 });
      await recheck(running);

      if (at > MAX_READS || tierOf(running) !== "certain") {
        changed.push(at);
        break;
      }
    }

    expect(changed).toStrictEqual([]);
  });

  it("drops a kept failure once the color is fixed, though the track never rests", async () => {
    document.body.innerHTML = PAGE;

    const running = await audit("aa", [contrast]);

    engine = running;

    const before = tierOf(running);

    slideOnRead(300);

    for (const text of document.querySelectorAll<HTMLElement>(".card span")) {
      text.style.color = "rgb(0, 0, 0)";
    }

    await vi.waitFor(
      () => {
        expect(tierOf(running)).toBe("none");
      },
      { interval: 100, timeout: 10_000 }
    );

    expect(before).toBe("certain");
  });
});
