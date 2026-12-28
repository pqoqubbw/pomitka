import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { holdRechecks, recheckLater } from "../src/core/later";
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
const SLOW_RULE_MS = 250;
const HELD_CHECK = 5;
const RENDER_MS = 80;
const LONG_LOAD_MS = 1800;
const PAST_LOAD_MS = 2200;
const MOVING_CARDS = 400;
const MOVING_FRAMES = 240;
const STEP_PX = 45;
const SLOW_STEP_PX = 5;
const MOVING_BUTTONS = 300;
const ROWS = 2000;
const FULL_CHECK_MS = 10_000;
const LOOP_PX = 3000;
const GRAY_CARDS = 120;
const SHORT_LOOP_PX = 300;
const GRAY = "rgb(187, 187, 187)";
const WALL_SETS = 125;
const WALL_ROWS = 6000;
const LOOP_ROWS = 8000;
const MOVES_BOXES_MID_TASK = server.browser === "webkit";
const SHADOW_CARDS = 40;
const SWAY_PX = 40;
const AWAY_PX = -900;
const BACK_CARDS = 30;
const BACK_FRAMES = 100;
const BACK_TURNS = 6;
const EASED_ROWS = 20;
const EASED_CARDS = 24;
const EASE_FRAMES = 54;
const WHEEL_FRAMES = 42;
const WHEEL_PX = 300;
const WHEEL_TURNS = 7;

const live: Instance[] = [];

const shakenSteps = function* shakenSteps(): Generator<
  number,
  Finding[],
  undefined
> {
  yield 0;

  return [{ rule: "probe-shaken", tier: "certain" }];
};

const slowSteps = function* slowSteps(): Generator<
  number,
  Finding[],
  undefined
> {
  const from = performance.now();

  while (performance.now() - from < SLOW_RULE_MS) {
    yield Number.MAX_SAFE_INTEGER;
  }

  return [{ rule: "probe-slow", tier: "certain" }];
};

const nextFrames = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
};

const scrollOf = async (el: Element): Promise<void> => {
  await new Promise<void>((resolve) => {
    el.addEventListener(
      "scroll",
      () => {
        resolve();
      },
      { once: true }
    );
  });
};

const shakenStrip = (): { probe: Rule; shake: () => void } => {
  document.body.innerHTML = `<main><div id="track" style="display: flex; overflow-x: auto; width: 300px">${Array.from({ length: 40 }, (_, index) => `<span style="flex: none; width: 80px">Item ${index}</span>`).join("")}</div></main>`;

  const track = document.querySelector("#track");
  let armed = false;

  return {
    probe: {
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
        if (track && armed) {
          armed = false;

          const scrolled = scrollOf(track);

          track.scrollLeft += 120;

          yield scrolled.then(nextFrames);
        }

        return () => {
          armed = false;
        };
      },
      scope: "page",
      steps: shakenSteps,
    },
    shake: () => {
      armed = true;
    },
  };
};

const memoryProbe = (
  scroller: Element | null
): { gaps: number[]; probe: Rule } => {
  const gaps: number[] = [];
  const topOf = (): number => scroller?.scrollTop ?? 0;

  return {
    gaps,
    probe: {
      check: (_, ctx) => {
        gaps.push(ctx.slice("probe-top", topOf) - topOf());

        return null;
      },
      meta: {
        family: "structure",
        help: "",
        id: "probe-memory",
        label: "",
        level: "a",
        title: "",
        wcag: "",
      },
      prepare: function* prepare(ctx) {
        ctx.slice("probe-top", topOf);

        if (scroller && scroller.scrollTop === 0) {
          const scrolled = scrollOf(scroller);

          scroller.scrollTop = 120;

          yield scrolled;
        }

        return () => {
          gaps.push(ctx.slice("probe-top", topOf) - topOf());
        };
      },
      scope: "element",
    },
  };
};

const keepMoving = (track: Element | null): (() => void) => {
  let frame = 0;
  let moves = 0;

  const move = (): void => {
    moves += 1;

    track?.setAttribute(
      "style",
      `display: flex; transform: translateX(${-(moves * SLOW_STEP_PX) % LOOP_PX}px)`
    );

    frame = requestAnimationFrame(move);
  };

  move();

  return () => {
    cancelAnimationFrame(frame);
  };
};

const cardOf = (color: string, cover: string): string =>
  `<div style="position: relative; flex: none; width: 100px; height: 40px">${cover}<p style="position: relative; margin: 0; font: 16px/24px sans-serif; color: ${color}">Card</p></div>`;

const DARK = '<i style="position: absolute; inset: 0; background: #111"></i>';

const nextFrame = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const easeRows = async (rows: HTMLElement[]): Promise<void> => {
  let from = 0;
  let to = 0;
  let step = EASE_FRAMES;

  const shift = (): number =>
    from + (to - from) * (1 - (1 - Math.min(1, step / EASE_FRAMES)) ** 3);

  for (let turn = 0; turn < WHEEL_TURNS + 2; turn += 1) {
    if (turn < WHEEL_TURNS) {
      window.scrollTo(0, turn % 2 === 0 ? WHEEL_PX : 0);
      from = shift();
      to = turn % 2 === 0 ? -WHEEL_PX : 0;
      step = 0;
    }

    for (let frame = 0; frame < WHEEL_FRAMES; frame += 1) {
      step += 1;

      for (const row of rows) {
        row.style.transform = `translateX(${shift()}px)`;
      }

      await nextFrame();
    }
  }
};

const keepSwaying = (track: Element | null): (() => void) => {
  let frame = 0;
  let moves = 0;

  const move = (): void => {
    moves += SLOW_STEP_PX;

    if (track instanceof HTMLElement) {
      track.style.transform = `translateX(${moves % SWAY_PX}px)`;
    }

    frame = requestAnimationFrame(move);
  };

  move();

  return () => {
    cancelAnimationFrame(frame);
  };
};

const swayUntil = async (
  track: HTMLElement,
  from: number,
  done: () => boolean
): Promise<number> => {
  let frames = 0;

  while (frames < MOVING_FRAMES && !done()) {
    frames += 1;
    track.style.transform = `translateX(${from + ((frames * SLOW_STEP_PX) % SWAY_PX)}px)`;

    await nextFrame();
  }

  return frames;
};

const median = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

const tiersOf = (instance: Instance): string[] =>
  instance.issues().map((issue) => `${issue.rule} ${issue.tier}`);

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

  it("settles when every check of an updating page starts another render", async () => {
    document.body.innerHTML =
      '<main><h1>dashboard</h1><p id="feed" class="on">live</p></main>';

    const feed = document.querySelector("#feed");
    const ticker = window.setInterval(() => {
      feed?.classList.toggle("on");
    }, TICK_MS);
    const rendering: Rule = {
      check: () => {
        const release = holdRechecks();

        window.setTimeout(release, RENDER_MS);

        return null;
      },
      meta: {
        family: "structure",
        help: "",
        id: "probe-render",
        label: "probe",
        level: "a",
        source: "WCAG 2.2",
        tier: "review",
        title: "probe",
        wcag: "1.3.1",
      },
      scope: "element",
    };

    try {
      const instance = createPomitka({ rules: [rendering] });

      live.push(instance);

      await expect(instance.settled(SETTLE_WITHIN_MS)).resolves.toBe(true);
    } finally {
      window.clearInterval(ticker);
    }
  });

  it("waits for the check that a long load starts when it ends", async () => {
    document.body.innerHTML = '<main><p id="late">text</p></main>';

    const loads = { done: false, started: false };
    const loading: Rule = {
      check: (el, ctx) => {
        if (el.id !== "late") {
          return null;
        }

        if (!loads.started) {
          loads.started = true;

          const release = holdRechecks();

          window.setTimeout(() => {
            loads.done = true;
            release();
            recheckLater(ctx, 0, el);
          }, LONG_LOAD_MS);
        }

        return loads.done ? { rule: "probe-load", tier: "review" } : null;
      },
      meta: {
        family: "structure",
        help: "",
        id: "probe-load",
        label: "probe",
        level: "a",
        source: "WCAG 2.2",
        tier: "review",
        title: "probe",
        wcag: "1.3.1",
      },
      scope: "element",
    };
    const instance = createPomitka({ rules: [loading] });

    live.push(instance);

    await expect(instance.settled(PAST_LOAD_MS)).resolves.toBe(true);

    expect(tiersOf(instance)).toStrictEqual(["probe-load review"]);
  });

  it("never fails text on cards that a script moves in every frame", async () => {
    const card = `<div style="position: relative; flex: none; width: 100px; height: 40px"><i style="position: absolute; inset: 0; background: #111"></i><p style="position: relative; margin: 0; font: 16px/24px sans-serif; color: #fff">Card</p></div>`;

    document.body.innerHTML = `<main style="overflow: hidden; background: #fff"><div id="track" style="display: flex; flex-wrap: wrap; gap: 120px; width: 1280px">${card.repeat(MOVING_CARDS)}</div></main>`;

    const track = document.querySelector<HTMLElement>("#track");
    const instance = createPomitka({ rules: [contrast] });

    live.push(instance);

    const failed = new Set<string>();

    for (let frame = 0; frame < MOVING_FRAMES; frame += 1) {
      if (track) {
        track.style.transform = `translateX(${-((frame * STEP_PX) % LOOP_PX)}px)`;
      }

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve();
        });
      });

      for (const issue of instance.issues()) {
        failed.add(`${issue.rule} ${issue.tier}`);
      }
    }

    expect([...failed]).not.toContain("contrast certain");
  });

  it("finds every unnamed button in a row that never stops, and drops each one once it has a name", async () => {
    const card =
      '<div style="position: relative; flex: none; width: 100px; height: 60px; background: #eee"><button></button></div>';

    document.body.innerHTML = `<main style="overflow: hidden"><div id="track" style="display: flex">${card.repeat(MOVING_BUTTONS)}</div>${'<div style="background: #fafafa">row</div>'.repeat(ROWS)}</main>`;

    const stop = keepMoving(document.querySelector("#track"));

    try {
      const instance = createPomitka({ rules: [contrast, name] });

      live.push(instance);

      await expect(instance.settled(FULL_CHECK_MS)).resolves.toBe(true);

      expect(tiersOf(instance)).toStrictEqual(
        Array.from({ length: MOVING_BUTTONS }, () => "name certain")
      );

      for (const button of document.querySelectorAll("button")) {
        button.setAttribute("aria-label", "Open");
      }

      await expect
        .poll(() => tiersOf(instance), { interval: 50, timeout: FULL_CHECK_MS })
        .toStrictEqual([]);
    } finally {
      stop();
    }
  });

  it("shows every real failure as soon as moving cards come to a stop", async () => {
    document.body.innerHTML = `<main style="overflow: hidden; background: #fff"><div id="track" style="display: flex; flex-wrap: wrap; gap: 20px; width: 340px">${cardOf("#bbb", "").repeat(GRAY_CARDS)}</div>${'<div style="background: #fafafa">row</div>'.repeat(ROWS)}</main>`;

    const track = document.querySelector<HTMLElement>("#track");
    const instance = createPomitka({ rules: [contrast] });

    live.push(instance);

    for (let frame = 1; frame <= MOVING_FRAMES; frame += 1) {
      if (track) {
        track.style.transform = `translateX(${-(frame * SLOW_STEP_PX) % SHORT_LOOP_PX}px)`;
      }

      await nextFrame();
    }

    await expect(instance.settled(SETTLE_WITHIN_MS)).resolves.toBe(true);

    expect(tiersOf(instance)).toStrictEqual(
      Array.from({ length: GRAY_CARDS }, () => "contrast certain")
    );
  });

  it("reports a real failure again as soon as moving text comes back into view", async () => {
    document.body.innerHTML = `<main style="overflow: hidden; background: #fff"><div id="track" style="display: flex; flex-wrap: wrap; gap: 20px; width: 340px">${cardOf("#fff", DARK).repeat(GRAY_CARDS)}${cardOf("#bbb", "").repeat(BACK_CARDS)}</div>${'<div style="background: #fafafa">row</div>'.repeat(ROWS)}</main>`;

    const track =
      document.querySelector<HTMLElement>("#track") ?? document.body;
    const instance = createPomitka({ rules: [contrast] });
    const failures = (): number =>
      tiersOf(instance).filter((line) => line === "contrast certain").length;
    const all = (): boolean => failures() === BACK_CARDS;
    const none = (): boolean => failures() === 0;

    live.push(instance);

    const turns: number[] = [];

    for (let turn = 0; turn < BACK_TURNS; turn += 1) {
      turns.push(await swayUntil(track, 0, all));
      await swayUntil(track, AWAY_PX, none);
    }

    expect(median(turns.slice(1))).toBeLessThan(BACK_FRAMES);
  });

  it("fails only the unreadable cards on a wall that a CSS animation moves", async () => {
    document.body.innerHTML = `<style>@keyframes climb { to { transform: translateY(-1440px) } }</style><main style="height: 480px; overflow: hidden; background: #fff"><div style="display: flex; flex-wrap: wrap; gap: 20px; width: 460px; animation: climb 4s linear infinite">${(cardOf("#fff", DARK).repeat(3) + cardOf("#bbb", "")).repeat(WALL_SETS)}</div></main>${'<div style="background: #fafafa">row</div>'.repeat(WALL_ROWS)}`;

    const instance = createPomitka({ rules: [contrast] });

    live.push(instance);

    await expect(instance.settled(FULL_CHECK_MS)).resolves.toBe(true);

    const colors = (tier: string): string[] =>
      instance
        .issues()
        .filter((issue) => issue.tier === tier)
        .map(({ el }) => getComputedStyle(el).color);

    expect(colors("certain").filter((color) => color !== GRAY)).toStrictEqual(
      []
    );

    expect([...colors("certain"), ...colors("review")]).toContain(GRAY);
  });

  it("is certain about unreadable text that a CSS animation carries over a plain page", async () => {
    document.body.innerHTML = `<style>@keyframes climb { to { transform: translateY(-1440px) } }</style><main style="height: 480px; overflow: hidden; background: #fff"><div style="display: flex; flex-wrap: wrap; gap: 20px; width: 460px; animation: climb 2s linear infinite">${cardOf("#bbb", "").repeat(GRAY_CARDS)}</div></main>`;

    const instance = createPomitka({ rules: [contrast] });

    live.push(instance);

    await expect(instance.settled(FULL_CHECK_MS)).resolves.toBe(true);

    expect(tiersOf(instance)).toContain("contrast certain");
  });

  it("never fails readable text on a panel that rides one short loop with it", async () => {
    document.body.innerHTML = `<style>@keyframes climb { to { transform: translateY(-1400px) } }</style><main style="height: 700px; overflow: hidden; background: #fff"><div style="position: relative; animation: climb 0.6s linear infinite"><div style="position: absolute; top: 1000px; width: 300px; height: 60px; background: #111"></div>${'<i style="position: absolute; left: 320px; width: 5px; height: 5px; background: #eee"></i>'.repeat(LOOP_ROWS)}<p style="position: absolute; left: 20px; top: 1010px; margin: 0; font: 16px/24px sans-serif; color: #fff">Readable words</p></div></main>`;

    const instance = createPomitka({ rules: [contrast] });

    live.push(instance);

    const found = new Set<string>();

    for (let frame = 0; frame < MOVING_FRAMES; frame += 1) {
      await nextFrame();

      for (const line of tiersOf(instance)) {
        found.add(line);
      }
    }

    expect([...found]).not.toContain("contrast certain");
  });

  it.runIf(MOVES_BOXES_MID_TASK)(
    "keeps a finding on faint text that a short loop carries out of view and back",
    async () => {
      document.body.innerHTML = `<style>@keyframes climb { to { transform: translateY(-1400px) } } @keyframes spin { to { transform: rotate(360deg) } }</style><main style="height: 700px; overflow: hidden; background: #fff"><div style="position: relative; animation: climb 0.6s linear infinite">${'<i style="position: absolute; left: 320px; width: 5px; height: 5px; background: #eee"></i>'.repeat(LOOP_ROWS)}<i style="position: absolute; left: 500px; top: 300px; width: 20px; height: 20px; background: #abc; animation: spin 1s linear infinite"></i><p style="position: absolute; left: 20px; top: 700px; margin: 0; font: 16px/24px sans-serif; color: #ccc">Faint words</p></div></main>`;

      const instance = createPomitka({ rules: [contrast] });

      live.push(instance);

      await expect
        .poll(() => tiersOf(instance).length, { timeout: FULL_CHECK_MS })
        .toBe(1);

      const counts: number[] = [];

      for (let frame = 0; frame < MOVING_FRAMES; frame += 1) {
        await nextFrame();
        counts.push(tiersOf(instance).length);
      }

      expect(Math.min(...counts)).toBe(1);
    }
  );

  it("keeps asking about text in a shadow root while a script moves it", async () => {
    document.body.innerHTML = `<main style="overflow: hidden; background: #fff"><div id="track" style="width: 340px"></div>${'<div style="background: #fafafa">row</div>'.repeat(ROWS)}</main>`;

    const track = document.querySelector("#track");

    if (track) {
      track.attachShadow({
        mode: "open",
      }).innerHTML = `<div style="display: flex; flex-wrap: wrap; gap: 20px">${cardOf("#bbb", "").repeat(SHADOW_CARDS)}</div>`;
    }

    const stop = keepSwaying(track);

    try {
      const instance = createPomitka({ rules: [contrast] });

      live.push(instance);

      await expect(instance.settled(FULL_CHECK_MS)).resolves.toBe(true);

      const fewest: number[] = [tiersOf(instance).length];

      instance.subscribe(() => {
        fewest.push(tiersOf(instance).length);
      });

      for (let frame = 0; frame < MOVING_FRAMES; frame += 1) {
        await nextFrame();
      }

      expect(Math.min(...fewest)).toBe(SHADOW_CARDS);
    } finally {
      stop();
    }
  });

  it("leaves no false failure on rows that ease to a stop after the page scrolls", async () => {
    document.body.innerHTML = `<main style="overflow: hidden; background: #fff; padding-bottom: 3000px">${`<div class="row" style="display: flex; gap: 20px; margin: 20px 0">${cardOf("#fff", DARK).repeat(EASED_CARDS)}</div>`.repeat(EASED_ROWS)}</main>`;

    const instance = createPomitka({ rules: [contrast] });

    live.push(instance);
    await instance.settled(SETTLE_WITHIN_MS);

    const failed = new Set<string>();

    instance.subscribe(() => {
      for (const tier of tiersOf(instance)) {
        failed.add(tier);
      }
    });

    await easeRows([...document.querySelectorAll<HTMLElement>(".row")]);
    await instance.settled(SETTLE_WITHIN_MS);

    expect([...failed, ...tiersOf(instance)]).not.toContain("contrast certain");
  });

  it("never measures from a place the page had before it scrolled", async () => {
    document.body.innerHTML =
      '<main style="height: 100px; overflow: auto"><p style="margin-bottom: 900px">words</p></main>';

    const { gaps, probe } = memoryProbe(document.querySelector("main"));
    const instance = createPomitka({ rules: [probe] });

    live.push(instance);

    await expect(instance.settled(SETTLE_WITHIN_MS)).resolves.toBe(true);

    expect(new Set(gaps)).toStrictEqual(new Set([0]));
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
          const waits = new Set<string>();

          if (track && scrolls > 0) {
            scrolls -= 1;

            waits.add("scroll");

            track.addEventListener(
              "scroll",
              () => {
                waits.clear();
              },
              { once: true }
            );

            track.scrollLeft += 120;
          }

          const from = performance.now();

          while (waits.size > 0 || performance.now() - from < FRAME_GAP_MS) {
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

  it("brings in a page finding a script scroll shook as review and confirms it on the recheck", async () => {
    const strip = shakenStrip();
    const instance = createPomitka({ rules: [strip.probe] });
    const seen = new Set<string>();

    instance.subscribe(() => {
      for (const tier of tiersOf(instance)) {
        seen.add(tier);
      }
    });

    live.push(instance);
    strip.shake();
    await instance.settled(SETTLE_WITHIN_MS);
    await flushOf(instance)?.();

    expect([...seen, ...tiersOf(instance)]).toStrictEqual([
      "probe-shaken review",
      "probe-shaken certain",
      "probe-shaken certain",
    ]);
  });

  it("keeps a certain page finding certain while a rescan a script scroll shook waits for its recheck", async () => {
    const strip = shakenStrip();
    const instance = createPomitka({ rules: [strip.probe] });
    const seen = new Set<string>();

    live.push(instance);
    await instance.settled(SETTLE_WITHIN_MS);

    instance.subscribe(() => {
      for (const tier of tiersOf(instance)) {
        seen.add(tier);
      }
    });

    strip.shake();
    instance.rescan();
    await instance.settled(SETTLE_WITHIN_MS);
    await flushOf(instance)?.();

    expect([...seen, ...tiersOf(instance)]).toStrictEqual([
      "probe-shaken certain",
      "probe-shaken certain",
    ]);
  });

  it("finishes a long page rule on a page with a 100 ms clock once its retries run out", async () => {
    document.body.innerHTML = '<main><p id="clock">0</p></main>';

    const clock = document.querySelector("#clock");
    const tick = window.setInterval(() => {
      if (clock) {
        clock.textContent = String(Number(clock.textContent) + 1);
      }
    }, TICK_MS);
    const probe: Rule = {
      meta: {
        family: "structure",
        help: "",
        id: "probe-slow",
        label: "",
        level: "a",
        title: "",
        wcag: "",
      },
      scope: "page",
      steps: slowSteps,
    };

    try {
      const instance = createPomitka({ rules: [probe] });

      live.push(instance);
      await instance.settled(SETTLE_WITHIN_MS);

      expect(tiersOf(instance)).toStrictEqual(["probe-slow review"]);
    } finally {
      window.clearInterval(tick);
    }
  });

  it("settles after a recheck whose hold opened and closed inside one pass", async () => {
    document.body.innerHTML = '<main><p id="late">0</p></main>';

    const meta = {
      family: "structure",
      help: "",
      label: "",
      level: "a",
      title: "",
      wcag: "",
    } as const;
    let checks = 0;

    const late: Rule = {
      check: (el, ctx) => {
        if (el.id !== "late") {
          return null;
        }

        checks += 1;

        if (checks <= HELD_CHECK) {
          const release = holdRechecks();

          window.setTimeout(() => {
            ctx.recheck?.(el);
            release();
          }, 0);

          return {
            reason: `look ${checks}`,
            rule: "probe-late",
            tier: "review",
          };
        }

        return { rule: "probe-late", tier: "certain" };
      },
      meta: { ...meta, id: "probe-late" },
      scope: "element",
    };
    const slow: Rule = {
      meta: { ...meta, id: "probe-slow" },
      scope: "page",
      steps: slowSteps,
    };
    const instance = createPomitka({ rules: [late, slow] });

    live.push(instance);

    await expect(instance.settled(SETTLE_WITHIN_MS)).resolves.toBe(true);

    expect(tiersOf(instance)).toContain("probe-late certain");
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
