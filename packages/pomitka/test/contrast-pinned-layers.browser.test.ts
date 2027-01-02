import { afterEach, describe, expect, it } from "vitest";

import { replayIdle } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";

const nextFrame = async (): Promise<number> =>
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });

const CARD = '<div class="card"><i></i><span>June 2025</span></div>';

const MARQUEE = `
  <style>
    @keyframes carry { to { transform: translateX(-600px); } }
    #port { width: 300px; overflow: hidden; background: rgb(255, 255, 255); }
    .track { display: flex; width: max-content; animation: carry 10s linear infinite; }
    .track > div { flex: none; width: 100px; }
    .track span, .track button { padding: 0; border: 0; background: none; color: rgb(170, 170, 170); font: 16px/20px Arial; }
  </style>
  <div id="port">
    <div class="track">
      <div><span id="ridden">Fast words</span></div>
      <div><button id="pressed">Press</button></div>
      ${"<div><span>Words</span></div>".repeat(10)}
    </div>
  </div>`;

const stripOf = (name: string, more: string): string => `
  <div class="strip" style="${more}">
    <div class="moved">${`<b class="${name}">Free shipping on all orders</b>`.repeat(9)}</div>
  </div>`;

const ride = (run: Animation | undefined, time: number): void => {
  run?.pause();

  if (run !== undefined) {
    run.currentTime = time;
  }
};

const HAZE_AT = 185;

const hazyWords = (rest: string): string => `
  <i style="position: absolute; top: 0; left: ${HAZE_AT}px; width: 200px; height: 40px; background: rgb(17, 17, 17); filter: blur(4px)"></i>
  <p style="position: absolute; top: 0; left: 10px; margin: 0; white-space: nowrap; font: 16px/40px Arial; color: rgb(238, 238, 238)">Readable words here now ok</p>
  ${rest}`;

const LAZY_PAGE = `
  <main style="background: rgb(255, 255, 255)">
    <div style="position: relative; width: 600px; padding-top: 3000px; background-image: linear-gradient(rgb(255, 255, 255), rgb(255, 255, 255))">
      ${hazyWords('<section style="content-visibility: auto; contain-intrinsic-size: auto 500px"><p>Later</p></section>')}
    </div>
  </main>`;

const SLOT_PAGE = `
  <main style="position: relative; width: 600px; height: 300px; background: rgb(255, 255, 255)">
    <div style="position: absolute; inset: 0; aspect-ratio: 2"></div>
    ${hazyWords("")}
  </main>`;

const tiersSeen = (): { seen: string[]; watched: Rule } => {
  const seen: string[] = [];

  return {
    seen,
    watched: {
      ...contrast,
      check: (el, ctx) => {
        const found = contrast.check?.(el, ctx) ?? null;

        if (el.localName === "p" && el.textContent !== "Later") {
          seen.push(
            Array.isArray(found) ? "several" : (found?.tier ?? "nothing")
          );
        }

        return found;
      },
    },
  };
};

const drawn = async (running: Engine): Promise<void> => {
  await nextFrame();
  await running.flushNow();
  await replayIdle();
  await running.flushNow();
};

const verdictsAt = async (
  running: Engine,
  tops: readonly number[]
): Promise<string[]> => {
  const seen: string[] = [];

  for (const top of tops) {
    window.scrollTo(0, top);
    running.rescan();
    await nextFrame();
    await running.flushNow();

    seen.push(
      [...running.issues.values()]
        .map(({ el, tier }) => `${el.id}:${tier}`)
        .toSorted()
        .join(" ")
    );
  }

  return seen;
};

const times4 = (verdict: string): string[] =>
  Array.from({ length: 4 }, () => verdict);

const SHY = "background: rgb(20, 20, 20)";

const SLOW_MS = 1200;

const ECHO_MS = 1050;

const stuckBand = (style: string): string =>
  `<div style="${style}"><div style="position: sticky; top: 0; width: 300px; height: 100px; background: rgb(51, 51, 51)"></div></div>`;

const stuckRow = (expected: string): string =>
  `<div style="position: sticky; top: 0; width: 300px; overflow: hidden"><div style="width: 600px; height: 80px"><p ${expected} style="margin: 10px; color: rgb(51, 51, 51); font: 16px/24px Arial">New in</p></div></div>`;

const darkenOnScroll = (more?: (bar: HTMLElement) => void): void => {
  window.addEventListener(
    "scroll",
    () => {
      for (const bar of document.querySelectorAll("header")) {
        bar.style.setProperty("color", "rgb(34, 34, 34)");
        more?.(bar);
      }
    },
    { once: true }
  );
};

const CLEAR_BAR = `
  <div style="background: rgb(255, 255, 255)">
    <header style="position: fixed; inset: 0 0 auto 0; z-index: 9; height: 60px; color: rgb(170, 170, 170)"><p id="nav" style="margin: 20px; font: 16px/20px Arial">Stock</p></header>
    <div id="cart" style="display: none; position: fixed; inset: 0; z-index: 2; visibility: hidden; background: rgb(0, 0, 0, 0.5)"></div>
    <div style="height: 1000px"></div>
    <div style="height: 900px; background: rgb(34, 34, 34)"></div>
    <div style="height: 3000px"></div>
  </div>`;

const wallIn = (overflow: string): string => `
  <style>
    @keyframes wall { from { transform: translateY(-1800px); } to { transform: translateY(-1790px); } }
    .box { position: relative; height: 600px; overflow: ${overflow}; background: #1a1a1a; }
    .wall { position: absolute; top: 0; width: 274px; animation: wall 4000s linear infinite; }
    .wall i { display: block; height: 430px; margin-bottom: 10px; background: #272727; }
    .days { height: 1200px; padding-top: 200px; background: #1a1a1a; color: #7e7e7e; font: 14px/18px Arial; }
    .day { position: sticky; top: 120px; }
  </style>
  <div style="height: 600px"></div>
  <div class="box"><div class="wall">${"<i></i>".repeat(8)}</div></div>
  <div class="days"><div style="height: 98px"><div class="day" id="day">Nov</div></div></div>
  <div style="height: 3000px"></div>`;

const sheet = (id: string, style: string, words: string): string =>
  `<div id="${id}" style="position: fixed; left: 0; width: 300px; background: #fff; font: 16px/20px Arial; ${style}">${words}</div>`;

const faintLine = (style = "", expected = ""): string =>
  `<p style="margin: 0; color: #bbb; ${style}"${expected}>Faint words</p>`;

describe("pinned layers and moving cards on real sites", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    window.scrollTo(0, 0);
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("keeps the verdict of a text above a sticky stage whose content slides up inside it (claimsorted.com)", async () => {
    document.body.innerHTML = `
      <div style="height: 200px"></div>
      <p style="margin: 0; color: rgb(170, 170, 170)" data-expect="contrast:certain">Delegated claims administrator</p>
      <div style="height: 200px"></div>
      <section style="height: 400vh">
        <div style="position: sticky; top: 0; height: 100vh; overflow: clip">
          <div style="position: absolute; top: -700px; left: 0; width: 100%; height: 60px; background: rgb(20, 20, 20)"></div>
        </div>
      </section>`;

    const running = await audit("aa", [contrast]);
    const seen = [mismatches(running, "aa")];

    engine = running;

    for (const top of [1500, 2200]) {
      window.scrollTo(0, top);
      running.rescan();
      await nextFrame();
      await running.flushNow();
      seen.push(mismatches(running, "aa"));
    }

    expect(seen).toStrictEqual([[], [], []]);
  });

  it("keeps the verdict of a marquee item that is half out of its strip over a sticky header (sbcollection.co.in)", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes shift { to { transform: translateX(-50%); } }
        .shell { height: 600px; overflow: auto; }
        .strip { position: relative; z-index: 9; overflow: hidden; background: rgb(227, 151, 18); }
        .moved { display: flex; width: max-content; animation: shift 60s linear -3s infinite; }
        .moved b { flex: none; width: 250px; color: rgb(255, 255, 255); font: 14px/30px Arial; }
        header { position: sticky; top: 0; z-index: 1; height: 100px; background: linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255)); }
      </style>
      <div class="shell">
        ${stripOf("closed", "")}
        ${stripOf("sheer", "background: linear-gradient(rgb(227, 151, 18), rgba(227, 151, 18, 0.9))")}
        <header></header>
        <p style="height: 3000px"></p>
      </div>`;

    const running = await audit("aa", [contrast]);

    engine = running;

    const tiers = new Map(
      [...running.issues.values()].map((issue) => [issue.el, issue.tier])
    );
    const cut = (name: string): string | undefined =>
      [...document.querySelectorAll(`.${name}`)]
        .filter((item) => item.getBoundingClientRect().left < 0)
        .map((item) => tiers.get(item))
        .at(-1);

    expect([cut("closed"), cut("sheer")]).toStrictEqual(["certain", "review"]);
  });

  it("gives a text on its own card one verdict while a marquee carries it (okcredit.in, herondata.io)", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes run { to { transform: translateX(-600px); } }
        .track { display: flex; width: max-content; animation: run 1.2s linear infinite; }
        .card { display: flex; flex: none; align-items: center; gap: 1.5px; box-sizing: border-box; width: 200px; padding: 16px; border-radius: 16px; background: rgb(255, 255, 255); }
        .card i { flex: none; width: 40px; height: 40px; border-radius: 50%; background: rgb(33, 90, 200); }
        .card span { color: rgb(170, 170, 170); font: 14px/20px Arial; }
      </style>
      <div style="width: 300px; overflow: hidden; background: rgb(249, 250, 240)">
        <div class="track">${CARD.repeat(6)}</div>
      </div>`;

    const running = await audit("aa", [contrast]);
    const cards = [...document.querySelectorAll(".card span")];
    const seen = cards.map((): string[] => []);
    const [run] = document.getAnimations();

    engine = running;

    while (Number(run?.currentTime) < 1800) {
      running.rescan();
      await nextFrame();
      await running.flushNow();

      const tiers = new Map(
        [...running.issues.values()].map((issue) => [issue.el, issue.tier])
      );

      for (const [at, card] of cards.entries()) {
        const tier = tiers.get(card) ?? "none";

        const asked =
          tier === "review" && seen[at]?.includes("certain") !== true;

        if (!asked && seen[at]?.at(-1) !== tier) {
          seen[at]?.push(tier);
        }
      }
    }

    run?.pause();
    running.rescan();
    await nextFrame();
    await running.flushNow();

    expect(
      [...running.issues.values()].filter(({ tier }) => tier === "review")
    ).toStrictEqual([]);

    expect(
      [...new Set(seen.map((tiers) => tiers.join(" ")))].toSorted()
    ).toStrictEqual(["certain", "none", "none certain"]);
  });

  it.each(["#port", ".track"])(
    "drops the kept verdict of a text off screen once %s changes its background",
    async (selector) => {
      document.body.innerHTML = MARQUEE;

      const [run] = document.getAnimations();
      const running = await audit("aa", [contrast]);
      const text = document.querySelector("#ridden");

      const verdict = async (): Promise<string> => {
        running.rescan();
        await running.flushNow();

        return (
          [...running.issues.values()].find((issue) => issue.el === text)
            ?.tier ?? "none"
        );
      };

      engine = running;
      ride(run, 0);

      const seen = [await verdict()];

      ride(run, 6000);
      seen.push(await verdict());

      document
        .querySelector<HTMLElement>(selector)
        ?.style.setProperty("background", "rgb(17, 17, 17)");

      seen.push(await verdict());

      expect(seen).toStrictEqual(["certain", "certain", "none"]);
    }
  );

  it("forgets a failure it measured off screen and did not report", async () => {
    document.body.innerHTML = `
      <main style="position: relative; height: 4000px; background: rgb(255, 255, 255)">
        <i style="position: absolute; top: 0; left: 0; width: 300px; height: 40px; background: rgb(17, 17, 17)"></i>
        <p style="position: absolute; top: 0; left: 0; margin: 0; font: 16px/24px sans-serif; color: rgb(255, 255, 255)">Readable words</p>
      </main>`;

    const text = document.querySelector("p");
    const seen: string[] = [];

    const watched: Rule = {
      ...contrast,
      check: (el, ctx) => {
        const found =
          contrast.check?.(el, Object.assign(ctx, { parked: () => true })) ??
          null;

        if (el === text) {
          seen.push(
            Array.isArray(found) ? "several" : (found?.tier ?? "nothing")
          );
        }

        return found;
      },
    };

    const running = await audit("aa", [watched]);

    engine = running;

    const move = async (top: string, filter: string): Promise<void> => {
      text?.style.setProperty("top", top);
      document.querySelector("i")?.style.setProperty("filter", filter);
      running.rescan();
      await nextFrame();
      await running.flushNow();
    };

    await move("3000px", "none");
    await move("0px", "blur(1px)");

    expect(seen).toContain("nothing");
    expect(seen).not.toContain("certain");
  });

  it.runIf(REPLAYS).each([
    ["an empty slot", SLOT_PAGE],
    ["a section not laid out yet", LAZY_PAGE],
  ])(
    "keeps asking about text over %s while a blurred layer creeps by",
    async (_, page) => {
      document.body.innerHTML = page;

      const { seen, watched } = tiersSeen();
      const running = await audit("aa", [watched]);

      engine = running;
      await drawn(running);
      seen.length = 0;

      for (const step of [1, 2, 3]) {
        document
          .querySelector("i")
          ?.style.setProperty("left", `${HAZE_AT + step}px`);

        await drawn(running);
      }

      expect(seen.length).toBeGreaterThan(3);
      expect(new Set(seen)).toStrictEqual(new Set(["review"]));
    }
  );

  it.runIf(REPLAYS)(
    "never goes back to a failure from before a section turned lazy",
    async () => {
      document.body.innerHTML = LAZY_PAGE;

      const section = document.querySelector("section");
      const haze = document.querySelector("i");
      const { seen, watched } = tiersSeen();

      section?.style.setProperty("content-visibility", "visible");

      const running = await audit("aa", [watched]);

      engine = running;
      await drawn(running);

      expect(seen.at(-1)).toBe("certain");

      seen.length = 0;
      section?.style.setProperty("content-visibility", "auto");
      running.rescan();
      await drawn(running);

      expect(seen.at(-1)).toBe("review");

      section?.style.setProperty("content-visibility", "visible");
      haze?.style.setProperty("left", "-20px");
      haze?.style.setProperty("width", "400px");
      running.rescan();
      await drawn(running);

      expect(seen).not.toContain("certain");
      expect(seen.at(-1)).toBe("nothing");
    }
  );

  it("keeps asking about a sticky header over an empty slot after a full check over a dark section", async () => {
    document.body.innerHTML = `
      <header style="position: sticky; top: 0; height: 60px">
        <div style="position: absolute; inset: 0"></div>
        <p data-expect="contrast:review" style="position: relative; margin: 0; font: 16px/40px Arial; color: rgb(255, 255, 255)">Bar words</p>
      </header>
      <main style="background: rgb(255, 255, 255)">
        <div style="height: 500px"></div>
        <section style="height: 3000px; background: rgb(17, 17, 17)"></section>
      </main>`;

    const running = await audit("aa", [contrast]);

    engine = running;

    expect(mismatches(running, "aa")).toStrictEqual([]);

    window.scrollTo(0, 900);
    await nextFrame();
    running.rescan();
    await drawn(running);

    expect(mismatches(running, "aa")).toStrictEqual([]);
  });

  it.each([
    ["flex", ""],
    ["block", "contrast:review"],
  ])(
    "knows how far a sticky custom element shown as %s can rise under the words above it (99bikes.com.au)",
    async (display, expected) => {
      document.body.innerHTML = `
        <div style="height: 50px"></div>
        <header style="position: relative; z-index: 20; background: rgb(220, 36, 30)">
          <div style="display: grid; padding: 6px 0">
            <div style="z-index: 1"><span data-expect="${expected}" style="font: 900 16px/16px Arial; color: rgb(255, 255, 255)">Workshop</span></div>
          </div>
          <store-finder style="display: ${display}; position: sticky; top: 165px; background: rgb(255, 255, 255)"><span style="font: 16px/40px Arial; color: rgb(17, 17, 17)">Preferred store</span></store-finder>
          <div style="height: 1px"></div>
        </header>
        <div style="height: 4000px"></div>`;

      engine = await audit("aa", [contrast]);
      await drawn(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("compares a fixed header with a sticky bar only where the scroll box around the bar is (buildwithfern.com)", async () => {
    document.body.innerHTML = `
      <div style="padding-top: 500px; background: rgb(240, 240, 240)">
        <header style="position: fixed; inset: 0 0 auto 0; z-index: 99; height: 60px; background: rgba(240, 240, 240, 0.5)"><span data-expect="contrast:certain" style="color: rgb(111, 111, 111); font: 16px Arial">Bar words</span></header>
        <div style="position: relative; width: 400px; height: 300px">
          <div style="position: absolute; inset: 0; overflow: auto">
            <div style="position: sticky; top: 0; z-index: 50; height: 40px; background: rgb(255, 255, 255)"><video width="60" height="20" loop></video></div>
            <div style="height: 900px"></div>
          </div>
        </div>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(["rgb(255, 255, 255)", "rgb(34, 34, 34)"])(
    "sees a fixed box inside a sticky bar outside the scroll box, under %s words",
    async (ink) => {
      document.body.innerHTML = `
        <div style="background: rgb(255, 255, 255)">
          <nav style="position: relative; z-index: 1; float: left; width: 200px; height: 300px"><p data-expect="contrast:review" style="margin: 0; padding-top: 100px; color: ${ink}; font: 16px Arial">Sidebar</p></nav>
          <main style="height: 300px; overflow: auto">
            <header style="position: sticky; top: 0; height: 40px"><div style="position: fixed; left: 0; top: 90px; width: 150px; height: 60px; background: rgb(17, 17, 17)"></div></header>
            <div style="height: 900px"></div>
          </main>
        </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("keeps the verdict of a fixed bar while cards that wait to fade in pass under it (givefront.com, matidor.com)", async () => {
    document.body.innerHTML = `
      <div style="height: 4000px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <header style="position: fixed; inset: 0 0 auto 0; z-index: 9; height: 60px">
          <p id="plain" style="position: absolute; left: 10px; margin: 0; color: rgb(170, 170, 170)">Menu</p>
          <p id="shaded" style="position: absolute; left: 400px; margin: 0; color: rgb(170, 170, 170)">Sign up</p>
        </header>
        <i style="position: absolute; top: 0; left: 380px; width: 200px; height: 100px; ${SHY}"></i>
        <i style="position: absolute; top: 1000px; left: 0; width: 200px; height: 200px; ${SHY}"></i>
      </div>`;

    for (const card of document.querySelectorAll("i")) {
      card.style.opacity = "0";
    }

    engine = await audit("aa", [contrast]);

    await expect(verdictsAt(engine, [0, 1050, 2000, 0])).resolves.toStrictEqual(
      times4("plain:certain shaded:review")
    );
  });

  it("keeps the verdict a glass bar got at rest while a stage that slides away leaves it (usetwine.com)", async () => {
    document.body.innerHTML = `
      <div style="height: 6000px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <header style="position: fixed; inset: 0 0 auto 0; z-index: 9; height: 60px; background: rgba(255, 255, 255, 0.2)">
          <p id="link" style="margin: 0; width: 100px; color: rgb(60, 60, 60)">Sign in</p>
        </header>
        <div style="height: 1500px">
          <section style="position: sticky; top: 0; height: 400px; background: linear-gradient(90deg, rgb(255, 255, 255) 60px, rgb(20, 20, 20) 60px)"></section>
        </div>
      </div>`;

    engine = await audit("aa", [contrast]);

    const seen = await verdictsAt(engine, [0, 700, 3000, 0]);

    expect(seen).toStrictEqual(times4(seen[0] ?? ""));
    expect(seen[0]).toMatch(/^link:/u);
  });

  it("keeps a failure while a script moves a snowflake over the text, and asks once the text itself changes (greentoe.com)", async () => {
    document.body.innerHTML = `
      <div style="position: relative; height: 500px; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <p id="words" style="position: absolute; top: 200px; margin: 0; color: rgb(170, 170, 170)">No reviews yet</p>
        <video id="flake" style="position: absolute; top: 0; left: 0; width: 60px; height: 60px"></video>
      </div>`;

    const running = await audit("aa", [contrast]);
    const words = document.querySelector<HTMLElement>("#words");
    const flake = document.querySelector<HTMLElement>("#flake");

    const verdict = async (shift: number): Promise<string> => {
      if (flake) {
        flake.style.transform = `translateY(${shift}px)`;
      }

      running.rescan();
      await running.flushNow();
      await replayIdle();
      await running.flushNow();

      return [...running.issues.values()].map(({ tier }) => tier).join(" ");
    };

    engine = running;

    const seen = [await verdict(0), await verdict(180)];

    if (words) {
      words.style.color = "rgb(150, 150, 150)";
    }

    expect([...seen, await verdict(181)]).toStrictEqual([
      "certain",
      "certain",
      "review",
    ]);
  });

  it("lets go of a failure once a dark video slides in behind the words", async () => {
    document.body.innerHTML = `
      <div style="position: relative; width: 400px; height: 120px; overflow: hidden; background: rgb(255, 255, 255)">
        <video id="slide" style="position: absolute; inset: 0; width: 100%; height: 100%; background: rgb(17, 17, 17); transform: translateX(100%)"></video>
        <p style="position: absolute; z-index: 2; top: 40px; left: 20px; margin: 0; color: rgb(221, 221, 221); font: 700 16px/20px Arial">Meet the team</p>
      </div>`;

    const running = await audit("aa", [contrast]);

    const verdict = async (): Promise<string> => {
      running.rescan();
      await running.flushNow();
      await replayIdle();
      await running.flushNow();

      return [...running.issues.values()].map(({ tier }) => tier).join(" ");
    };

    engine = running;

    const seen = [await verdict()];

    document
      .querySelector<HTMLElement>("#slide")
      ?.style.setProperty("transform", "none");

    seen.push(await verdict());

    expect(seen).toStrictEqual(["certain", "review"]);
  });

  it("drops the kept verdict of a button that is disabled off screen", async () => {
    document.body.innerHTML = MARQUEE;

    const [run] = document.getAnimations();
    const running = await audit("aa", [contrast]);
    const button = document.querySelector("#pressed");
    const flagged = (): boolean =>
      [...running.issues.values()].some((issue) => issue.el === button);

    engine = running;
    ride(run, 0);
    running.rescan();
    await running.flushNow();

    const seen = [flagged()];

    ride(run, 6000);
    button?.toggleAttribute("disabled", true);
    running.rescan();
    await running.flushNow();
    seen.push(flagged());

    expect(seen).toStrictEqual([true, false]);
  });

  it.each([
    ["a sidebar that never reaches it", "width: 120px", "pass"],
    [
      "a sidebar on its column",
      "width: 300px; margin-right: -200px; flex: none; margin-left: calc(100% - 300px)",
      "review",
    ],
  ])(
    "judges the contents list of a docs page beside %s",
    async (_name, place, tier) => {
      document.body.innerHTML = `
      <div style="display: flex; justify-content: space-between; height: 2400px; background: #fff; font: 14px/20px Arial; color: #444">
        <nav style="position: sticky; top: 40px; align-self: flex-start; ${place}; height: 400px; overflow: auto; background: #333"></nav>
        <div style="position: sticky; top: 60px; align-self: flex-start; z-index: 21; width: 160px; height: 200px; overflow: auto"><div style="height: 100%; overflow: scroll"><h2 id="toc" style="margin: 0; font: inherit">On this page</h2></div></div>
      </div>`;

      engine = await audit("aa", [contrast]);

      const seen = await verdictsAt(engine, [0, 700, 1900, 0]);

      expect(seen).toStrictEqual(times4(tier === "pass" ? "" : `toc:${tier}`));
    }
  );

  it.each([
    "top: 80px; left: 0; width: 100%; height: 100%",
    "inset: 80px 0 -80px 0",
    "top: 100%; left: 0; width: 100%; height: 100%",
  ])("counts a pseudo-element drawn below its host (%s)", async (place) => {
    document.body.innerHTML = `
      <style>
        .host { position: absolute; top: 0; left: 0; width: 300px; height: 60px; background: #fff; }
        .host::after { content: ""; position: absolute; ${place}; background: #000; }
        .words { position: absolute; top: 90px; margin: 0; }
      </style>
      <div style="position: relative; width: 600px; height: 200px; background: #fff; font: 16px/20px Arial">
        <div class="host"></div>
        <p class="words" style="left: 20px; color: #bbb" data-expect-webkit="contrast:review">Light words</p>
        <p class="words" style="left: 140px; color: #333" data-expect="contrast:certain" data-expect-webkit="contrast:review">Dark words</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("leaves out the words of a sheet parked under the screen, and checks a panel the screen cuts off (gwmmotors.com.br)", async () => {
    const fails = ' data-expect="contrast:certain"';

    document.body.innerHTML = [
      sheet(
        "shut",
        "bottom: 0; height: 200px; transform: translateY(100%)",
        faintLine()
      ),
      sheet(
        "peek",
        "bottom: 0; height: 200px; transform: translateY(80%)",
        faintLine("padding-top: 100px", fails)
      ),
      sheet(
        "tall",
        "top: 0; left: 320px; height: 3000px",
        faintLine("padding-top: 2500px", fails)
      ),
    ].join("");

    engine = await audit("aa", [contrast]);

    const shut = mismatches(engine, "aa");

    document
      .querySelector<HTMLElement>("#shut")
      ?.style.setProperty("transform", "none");

    await engine.flushNow();

    const open = [...engine.issues.values()]
      .filter(({ el }) => el.closest("#shut"))
      .map(({ tier }) => tier);

    expect({ open, shut }).toStrictEqual({ open: ["certain"], shut: [] });
  });

  it("keeps the failure of a sticky date below a wall of cards that slides inside its own box, and asks when nothing cuts the wall off (onepage.io)", async () => {
    const seen: string[][] = [];

    for (const overflow of ["hidden", "visible"]) {
      document.body.innerHTML = wallIn(overflow);
      window.scrollTo(0, 700);
      engine = await audit("aa", [contrast]);
      seen.push(await verdictsAt(engine, [700, 900]));
      engine.stop();
    }

    expect(seen).toStrictEqual([
      ["day:certain", "day:certain"],
      ["day:review", "day:review"],
    ]);
  });

  it("compares a card in a sticky row that never travels only with what stands at its height, when the page scrolls in the body and is too wide (lefoficial.com.br)", async () => {
    document.body.innerHTML = `
      <style>html, body { margin: 0; overflow: hidden auto; } body { background: rgb(255, 255, 255); }</style>
      <div style="width: 2000px; height: 10px"></div>
      ${stuckBand("padding: 20px")}
      <div style="padding: 20px">${stuckRow("")}</div>
      <div style="padding: 20px; margin-top: 20px">${stuckBand("height: 0")}${stuckRow('data-expect="contrast:review"')}</div>
      <div style="height: 2000px"></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a bar again when a class on the body recolors it long after the scroll", async () => {
    document.body.innerHTML = `
      <style>.faint header { color: rgb(200, 200, 200) !important; }</style>
      <header style="position: fixed; inset: 0 0 auto 0; height: 60px; color: rgb(85, 85, 85)"><p id="nav" style="margin: 20px; font: 16px/20px Arial">Stock</p></header>
      <main style="height: 4000px; background: rgb(255, 255, 255)"></main>`;

    darkenOnScroll();
    engine = await audit("aa", [contrast]);

    const seen = await verdictsAt(engine, [0, 500]);

    await Promise.all(
      [...document.querySelectorAll("main")].map(
        async (page) => await page.animate([], ECHO_MS).finished
      )
    );

    document.body.classList.add("faint");
    seen.push(...(await verdictsAt(engine, [500])));
    document.body.classList.remove("faint");

    expect(seen).toStrictEqual(["", "", "nav:certain"]);
  });

  it("keeps the verdict of a clear bar after a slow transition that the scroll started has ended and when a cart drawer that stays hidden joins the page (convertiblecenter.fr)", async () => {
    document.body.innerHTML = CLEAR_BAR;
    engine = await audit("aa", [contrast]);

    const seen = await verdictsAt(engine, [0]);
    const slow: Animation[] = [];

    darkenOnScroll((bar) => {
      slow.push(bar.animate([{ top: "0px" }, { top: "0px" }], SLOW_MS));
    });

    seen.push(...(await verdictsAt(engine, [1050])));
    await Promise.all(slow.map(async ({ finished }) => await finished));
    seen.push(...(await verdictsAt(engine, [1050])));

    document
      .querySelector<HTMLElement>("#cart")
      ?.style.setProperty("display", "block");

    seen.push(...(await verdictsAt(engine, [1050])));

    expect(seen).toStrictEqual(times4("nav:certain"));
  });
});
