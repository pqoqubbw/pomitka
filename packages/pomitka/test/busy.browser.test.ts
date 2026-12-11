import { afterEach, describe, expect, it } from "vitest";

import { createPomitka, flushOf } from "../src/instance";
import type { Instance } from "../src/instance";
import { contrast } from "../src/rules/contrast";
import { name } from "../src/rules/name";
import type { Finding, Rule } from "../src/types";

const CHURN_MS = 5;
const TICK_MS = 100;
const SETTLE_WITHIN_MS = 3000;
const FIND_WITHIN_MS = 700;
const FRAME_GAP_MS = 100;

const live: Instance[] = [];

const shakenSteps = function* shakenSteps(): Generator<
  number,
  Finding[],
  undefined
> {
  yield 0;

  return [{ rule: "probe-shaken", tier: "certain" }];
};

describe("a page that never settles", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("reports the elements on the page when asked to flush", async () => {
    document.body.innerHTML =
      '<main><h1>busy page</h1><div id="t"></div></main>';

    const box = document.querySelector("#t");
    let n = 0;
    const churn = window.setInterval(() => {
      if (box) {
        box.innerHTML = `<button type="button"></button><span style="color:#ccc">${n}</span>`;
        n += 1;
      }
    }, CHURN_MS);

    try {
      const instance = createPomitka({ rules: [contrast, name] });

      live.push(instance);

      await expect(instance.settled(600)).resolves.toBe(false);

      await flushOf(instance)?.();

      const found = instance
        .issues()
        .filter((issue) => issue.el.isConnected)
        .map((issue) => `${issue.el.localName} ${issue.rule} ${issue.tier}`)
        .toSorted();

      expect(found).toStrictEqual([
        "button name certain",
        "span contrast certain",
      ]);
    } finally {
      window.clearInterval(churn);
    }
  });

  it("settles and keeps up while a ticker updates every 100 ms", async () => {
    document.body.innerHTML =
      '<main><h1>dashboard</h1><p class="ticker"><span class="tick up">s0 <b>100.00</b></span></p><div id="slot"></div></main>';

    const price = document.querySelector(".tick b");
    const tick = document.querySelector(".tick");
    let n = 0;
    const ticker = window.setInterval(() => {
      n += 1;

      if (price && tick) {
        price.textContent = (100 + n / 100).toFixed(2);
        tick.className = n % 2 === 0 ? "tick up" : "tick down";
      }
    }, TICK_MS);

    try {
      const instance = createPomitka({ rules: [contrast, name] });

      live.push(instance);

      await expect(instance.settled(SETTLE_WITHIN_MS)).resolves.toBe(true);

      const slot = document.querySelector("#slot");

      slot?.insertAdjacentHTML("beforeend", '<button type="button"></button>');

      await expect
        .poll(() => instance.issues().some((issue) => issue.rule === "name"), {
          interval: 10,
          timeout: FIND_WITHIN_MS,
        })
        .toBe(true);

      const heading = document.querySelector("h1");

      heading?.setAttribute("style", "color:#ccc");

      await expect
        .poll(
          () => instance.issues().some((issue) => issue.rule === "contrast"),
          { interval: 10, timeout: FIND_WITHIN_MS }
        )
        .toBe(true);
    } finally {
      window.clearInterval(ticker);
    }
  });

  it("reruns a page rule whose steps a script scroll split, so it gives the same counts as a still strip", async () => {
    const counts: number[] = [];

    for (const moving of [false, true]) {
      document.body.innerHTML = `<main><div id="track" style="display: flex; overflow-x: auto; width: 300px">${Array.from({ length: 40 }, (_, index) => `<span style="flex: none; width: 80px">Item ${index}</span>`).join("")}</div></main>`;

      const track = document.querySelector("#track");
      let scrolls = moving ? 1 : 0;
      const probe: Rule = {
        meta: {
          family: "structure",
          help: "",
          id: "probe-strip",
          label: "",
          level: "a",
          title: "",
          wcag: "",
        },
        scope: "page",
        steps: function* steps() {
          const before = track?.firstElementChild?.getBoundingClientRect().left;

          if (track && scrolls > 0) {
            scrolls -= 1;
            track.scrollLeft += 120;
          }

          const from = performance.now();

          while (performance.now() - from < FRAME_GAP_MS) {
            yield Number.MAX_SAFE_INTEGER;
          }

          const after = track?.firstElementChild?.getBoundingClientRect().left;

          return before === after
            ? []
            : [{ rule: "probe-strip", tier: "review" as const }];
        },
      };
      const instance = createPomitka({ rules: [probe] });

      live.push(instance);
      await instance.settled(SETTLE_WITHIN_MS);
      counts.push(instance.issues().length);
      instance.destroy();
      live.pop();
    }

    expect(counts).toStrictEqual([0, 0]);
  });

  it("rechecks a page rule a script scroll shook before its steps began, so the finding stays certain", async () => {
    document.body.innerHTML = `<main><div id="track" style="display: flex; overflow-x: auto; width: 300px">${Array.from({ length: 40 }, (_, index) => `<span style="flex: none; width: 80px">Item ${index}</span>`).join("")}</div></main>`;

    const track = document.querySelector("#track");
    let scrolls = 1;
    const probe: Rule = {
      meta: {
        family: "structure",
        help: "",
        id: "probe-shaken",
        label: "",
        level: "a",
        title: "",
        wcag: "",
      },
      prepare: function* prepare() {
        if (track && scrolls > 0) {
          scrolls -= 1;
          track.scrollLeft += 120;

          yield new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                resolve();
              });
            });
          });
        }

        return () => {
          scrolls = 0;
        };
      },
      scope: "page",
      steps: shakenSteps,
    };
    const instance = createPomitka({ rules: [probe] });

    live.push(instance);
    await instance.settled(SETTLE_WITHIN_MS);
    await flushOf(instance)?.();

    expect(
      instance.issues().map((issue) => `${issue.rule} ${issue.tier}`)
    ).toStrictEqual(["probe-shaken certain"]);
  });

  it("mariadb.org settles while a script scrolls its sponsor strip every 40 ms", async () => {
    document.body.innerHTML = `<main><div id="track" style="display: flex; overflow-x: auto; width: 300px; background: #fff">${Array.from({ length: 40 }, (_, index) => `<span style="flex: none; width: 80px; color: #ccc">Sponsor ${index}</span>`).join("")}</div></main>`;

    const track = document.querySelector("#track");
    const strip = window.setInterval(() => {
      if (track) {
        track.scrollLeft = (track.scrollLeft + 1) % 2000;
      }
    }, 40);

    try {
      const instance = createPomitka({ rules: [contrast] });

      live.push(instance);

      await expect(instance.settled(SETTLE_WITHIN_MS)).resolves.toBe(true);

      expect(instance.issues().some((issue) => issue.rule === "contrast")).toBe(
        true
      );
    } finally {
      window.clearInterval(strip);
    }
  });
});
