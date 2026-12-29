import { afterEach, describe, expect, it } from "vitest";

import { OPEN_MS } from "../src/core/opening";
import { ARRIVE_MS, contrast } from "../src/rules/contrast";
import { labelFor } from "../src/rules/label-for";
import type { Engine } from "../src/watch/engine";
import { audit, sleep } from "./helpers";
import { settle } from "./settle";

const TEXT = "margin:0;font:16px/24px sans-serif;background:#fff;";

const LINK = `class="mantine-focus-auto mantine-Anchor-root" href="/core/loader/" style="color: rgb(34, 139, 230); text-decoration: none"`;

const NEXT_PAGE = `
  <p style="${TEXT}font-size: 15px">When the <code>loading</code> prop is set, a <a id="near" ${LINK}>Loader</a> with overlay will be rendered.</p>
  <div style="height: 3000px"></div>
  <p style="${TEXT}font-size: 15px"><a id="far" ${LINK}>Loader</a> color depends on the <code>Button</code> variant.</p>
  <div style="height: 2000px"></div>
  <next-route-announcer><p aria-live="assertive" id="__next-route-announcer__" role="alert" style="border: 0; clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; top: 0; width: 1px; white-space: nowrap"></p></next-route-announcer>
`;

const withoutRegistry = async <T>(run: () => Promise<T>): Promise<T> => {
  const own = Object.getOwnPropertyDescriptor(window, "customElements");

  Object.defineProperty(window, "customElements", {
    configurable: true,
    value: null,
  });

  try {
    return await run();
  } finally {
    if (own) {
      Object.defineProperty(window, "customElements", own);
    } else {
      Reflect.deleteProperty(window, "customElements");
    }
  }
};

const engines: Engine[] = [];

const cleanUp = (): void => {
  for (const engine of engines.splice(0)) {
    engine.stop();
  }

  document.body.innerHTML = "";
  scrollTo(0, 0);
};

const drifting = (place: string): string => `
  <style>
    @keyframes drift { from { transform: none; } to { transform: translateX(8px); } }
    #hero { position: relative; isolation: isolate; width: 700px; padding: 100px 20px; background: linear-gradient(90deg, #111, #fff); color: #fff; font: 32px/40px Arial; }
    #hero::before { content: ""; position: absolute; ${place}; min-width: 40px; min-height: 40px; z-index: -1; background: radial-gradient(rgba(255, 255, 255, 0.5), transparent); animation: drift 2s linear infinite alternate; }
  </style>
  <div id="hero"><b id="word">Fast</b></div>`;

const snapshot = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id}:${issue.rule}:${issue.tier}:${issue.reason ?? ""}`
    )
    .toSorted();

describe("pages seen without an element registry", () => {
  afterEach(cleanUp);

  it.each([
    ["clears", "", []],
    ["stays", "blur(12px)", ["menu:contrast:review"]],
  ])(
    "waits while a script moves a blurred card under a clear header until the blur %s (parentsquare.com)",
    async (_, last, want) => {
      document.body.innerHTML = `
        <header id="bar" style="position: fixed; inset: 0 0 auto; height: 40px; z-index: 9"><a id="menu" style="color: #222; font: 16px/24px Arial">Sign in</a></header>
        <section style="position: relative; height: 900px; background: #fff"><div id="card" style="position: absolute; left: 0; top: 34px; width: 200px; height: 80px"><span style="position: absolute; left: 0; top: 10px; background: #fcd; font: 16px/24px Arial">Sign up free</span></div></section>
        <div style="height: 2000px"></div>`;

      const engine = await audit("aa", [contrast]);
      const card = document.querySelector<HTMLElement>("#card");
      const bar = document.querySelector<HTMLElement>("#bar");
      const seen = new Set<string>();
      const look = (): string[] =>
        snapshot(engine)
          .filter((row) => row.startsWith("menu:"))
          .map((row) => row.split(":").slice(0, 3).join(":"));

      engines.push(engine);
      await settle(engine);

      if (card === null || bar === null) {
        throw new Error("the page lost its card");
      }

      for (let step = 90; step > 0; step -= 1) {
        card.style.filter = `blur(${12 + step / 30}px)`;
        card.style.opacity = "0.6";

        if (step === 60) {
          bar.style.letterSpacing = "0.1px";
        }

        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => {
          requestAnimationFrame(resolve);
        });

        for (const row of look()) {
          seen.add(row);
        }
      }

      card.style.filter = last;
      card.style.opacity = "";
      await settle(engine);

      expect([...seen]).toStrictEqual([]);
      expect(look()).toStrictEqual(want);
    }
  );

  it("keeps a section that GSAP pins inside its spacer (parentsquare.com)", async () => {
    document.body.innerHTML = `
      <div style="background: #fff; font: 16px/24px Arial">
        <div class="pin-spacer" style="position: relative; height: 300px; padding-bottom: 1200px"><section style="position: fixed; left: 0; top: 0; width: 100%; height: 300px; background: #123"></section></div>
        <p id="below" style="position: relative; margin: 0; color: #aaa">Our story</p>
        <p id="next" style="position: relative; margin: 0; color: #222">Learn more</p>
        <div style="height: 2000px"></div>
      </div>
      <p id="apart" style="position: absolute; top: 700px; margin: 0; color: #222; font: 16px/24px Arial">Beside</p>`;

    scrollTo(0, 600);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(
      snapshot(engine).map((row) => row.split(":").slice(0, 3).join(":"))
    ).toStrictEqual(["apart:contrast:review", "below:contrast:certain"]);
  });

  it.each([
    ["#0a0b0e", 0],
    ["#999", 1],
  ])(
    "keeps the verdict of a digit in %s that rolls under a mask in a web component (decrypt.co)",
    async (ink, count) => {
      document.body.innerHTML = `<style>@property --roll { syntax: "<number>"; inherits: true; initial-value: 0; }</style><div style="border-image: linear-gradient(#fff, #fff) 30"><div id="price"></div></div>`;

      const shadow = document
        .querySelector("#price")
        ?.attachShadow({ mode: "open" });

      if (!shadow) {
        throw new Error("no shadow root");
      }

      shadow.innerHTML = `
      <style>
        #flow { display: inline-block; padding: 2px 8px; background: #fff; color: ${ink}; font: 17px/1 Arial; mask-image: linear-gradient(to right, transparent 0, #000 8px, #000 calc(100% - 8px), transparent), linear-gradient(transparent 0, #000 4px, #000 calc(100% - 4px), transparent), radial-gradient(at bottom right, #000 0, transparent 71%); mask-size: 100% calc(100% - 8px), calc(100% - 16px) 100%, 8px 4px; mask-position: center, center, top left; mask-repeat: no-repeat; }
        #digit { display: inline-block; }
        #face { display: inline-block; padding: 2px 0; transform: translateY(calc(var(--roll) * -100%)); }
      </style>
      <div id="flow"><span id="digit"><span id="face">7</span></span></div>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      const seen = new Set(snapshot(engine));
      const digit = shadow.querySelector("#digit");

      digit?.animate([{ "--roll": "-1" }, { "--roll": "0" }], 900);
      digit?.setAttribute("class", "rolls");

      while (shadow.getAnimations().length > 0) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => {
          requestAnimationFrame(resolve);
        });

        for (const row of snapshot(engine)) {
          seen.add(row);
        }
      }

      await settle(engine);

      expect(snapshot(engine)).toHaveLength(count);
      expect([...seen]).toStrictEqual(snapshot(engine));
    }
  );

  it("keeps a button that passed while a sheen runs over it (gupshup.io)", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes sheen { 0%, 40% { transform: translateX(-130%); } 50%, 90% { transform: none; } 100% { transform: translateX(130%); } }
        #button { position: relative; isolation: isolate; overflow: hidden; display: inline-block; padding: 5px 14px; background: rgba(255, 255, 255, 0.14); color: #fff; font: 13px/18px Arial; }
        #button::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.5) 50%, transparent 62%); animation: sheen 2s linear infinite; }
      </style>
      <section style="padding: 6px 300px; background: linear-gradient(90deg, #1b1c55, #331133)"><a id="button"><p style="margin: 0">Chat with us</p></a></section>`;

    const engine = await audit("aa", [contrast]);
    const button = document.querySelector<HTMLElement>("#button");
    const seen = new Set<string>();

    engines.push(engine);
    await settle(engine);

    const rest = snapshot(engine);
    const [sheen] = document.getAnimations();
    const until = Number(sheen?.currentTime) + 4000;

    while (Number(sheen?.currentTime) < until) {
      button?.toggleAttribute("data-seen");

      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });

      for (const row of snapshot(engine)) {
        seen.add(row);
      }
    }

    expect(rest).toHaveLength(0);
    expect([...seen]).toStrictEqual(rest);
  });

  it.each([
    [
      "its fill",
      "#button.on { background: #222; color: #fff; } .on i { background: none; }",
    ],
    [
      "the layer under it",
      "#button.on { color: #fff; } .on i { background: #222; }",
    ],
    ["its text fill", "#button.on { -webkit-text-fill-color: #000; }"],
  ])(
    "drops the failure of a button that changes %s under a sheen",
    async (_, css) => {
      document.body.innerHTML = `
      <style>
        @keyframes sheen { from { left: -100%; } to { left: 100%; } }
        #button { position: relative; isolation: isolate; overflow: hidden; display: inline-block; padding: 5px 14px; background: #ccc; color: #999; font: 13px/18px Arial; }
        i { position: absolute; inset: 0; z-index: -1; background: #ccc; }
        ${css}
        #button::before { content: ""; position: absolute; top: 0; bottom: 0; left: -100%; width: 100%; background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.5) 50%, transparent 62%); animation: sheen 60s linear infinite; }
      </style>
      <a id="button"><i></i>Chat with us</a>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      const before = snapshot(engine);
      const [sheen] = document.getAnimations();

      if (sheen === undefined) {
        throw new Error("no sheen");
      }

      sheen.currentTime = 30_000;
      document.querySelector("#button")?.classList.add("on");
      await sleep(OPEN_MS * 2);

      const seen = new Set<string>();

      for (let turn = 0; turn < 10; turn += 1) {
        document.querySelector("#button")?.toggleAttribute("data-seen");
        // eslint-disable-next-line no-await-in-loop
        await sleep(OPEN_MS / 2);
        // eslint-disable-next-line no-await-in-loop
        await engine.flushNow();

        for (const { tier } of engine.issues.values()) {
          seen.add(tier);
        }
      }

      expect(before).toHaveLength(1);
      expect(before.join("")).toContain("certain");
      expect([...seen]).not.toContain("certain");
    }
  );

  it.each([
    ["a word that is replaced", "word"],
    ["a slide that is replaced", "slide"],
    ["a counter that changes in place", "text"],
  ])("reviews %s under a moving layer", async (_, part) => {
    document.body.innerHTML = drifting("inset: 0");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    for (
      let left = Math.ceil(ARRIVE_MS / (OPEN_MS * 7)) + 1;
      left > 0;
      left -= 1
    ) {
      const text = `Shipping software for ${left} more teams`;
      const word = document.querySelector("#word");
      const hero = document.querySelector("#hero");

      if (part === "word" && hero !== null) {
        hero.innerHTML = `<b id="word">${text}</b>`;
      } else if (part === "slide" && hero !== null) {
        hero.outerHTML = `<div id="hero"><b id="word">${text}</b></div>`;
      } else if (word !== null) {
        word.textContent = text;
      }

      // eslint-disable-next-line no-await-in-loop
      await sleep(OPEN_MS * 7);
    }

    expect(snapshot(engine)).toHaveLength(1);
  });

  it.each([
    ["passed before", true],
    ["has no verdict yet", false],
  ])(
    "says nothing about a still button that %s once the sheen has gone",
    async (_, known) => {
      document.body.innerHTML = `
      <style>
        @keyframes sheen { from { left: -100%; } to { left: 100%; } }
        #button { position: relative; isolation: isolate; overflow: hidden; display: inline-block; padding: 5px 14px; background: #111; color: #fff; font: 13px/18px Arial; }
        #button::before { content: ""; position: absolute; top: 0; bottom: 0; left: -100%; width: 100%; background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.9) 50%, transparent 62%); animation: sheen ${ARRIVE_MS}ms linear infinite; }
      </style>
      <main><a id="button">Chat with us</a></main>`;

      const [sheen] = document.getAnimations();

      if (sheen === undefined) {
        throw new Error("no sheen");
      }

      sheen.currentTime = known ? 0 : ARRIVE_MS / 2;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);

      if (known) {
        await engine.flushNow();
        sheen.currentTime = ARRIVE_MS / 2;
        document.querySelector("#button")?.toggleAttribute("data-seen");
      }

      const seen = new Set<string>();
      const stop = engine.subscribe(() => {
        for (const row of snapshot(engine)) {
          seen.add(row);
        }
      });

      await sleep(ARRIVE_MS + OPEN_MS * 5);
      stop();

      expect([...seen, ...snapshot(engine)]).toStrictEqual([]);
      expect(engine.loading()).toBe(false);
    }
  );

  it("reviews a slide that is replaced in a shadow root under a moving layer", async () => {
    document.body.innerHTML = `<div id="host"></div>`;

    const root = document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" });

    if (root === undefined) {
      throw new Error("no shadow root");
    }

    root.innerHTML = drifting("inset: 0");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    for (let left = Math.ceil(ARRIVE_MS / (OPEN_MS * 7)) + 1; left > 0;) {
      left -= 1;

      root.innerHTML = drifting("inset: 0").replace(
        "Fast",
        `Shipping software for ${left} more teams`
      );

      // eslint-disable-next-line no-await-in-loop
      await sleep(OPEN_MS * 7);
    }

    expect(snapshot(engine)).toHaveLength(1);
  });

  it("reviews a word that a moving layer never reaches", async () => {
    document.body.innerHTML = drifting("inset: 0 0 auto auto");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const word = document.querySelector("#word");

    if (word === null) {
      throw new Error("no word");
    }

    word.textContent = "Shipping software for all of your teams";
    await sleep(OPEN_MS * 10);
    await engine.flushNow();

    expect(snapshot(engine)).toHaveLength(1);
  });

  it("counts a section that GSAP pins without spacing over the text below", async () => {
    document.body.innerHTML = `
      <div style="position: relative; z-index: 0; background: #fff; font: 16px/24px Arial">
        <div class="pin-spacer" style="position: relative; height: 300px"><section style="position: fixed; left: 0; top: 0; width: 100%; height: 300px; background: #123"></section></div>
        <p id="dark" style="position: relative; margin: 0; color: #222">Our story</p>
        <p id="light" style="position: relative; margin: 0; color: #aaa">Learn more</p>
        <div style="height: 2000px"></div>
      </div>`;

    scrollTo(0, 200);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(
      snapshot(engine).map((row) => row.split(":").slice(0, 3).join(":"))
    ).toStrictEqual(["dark:contrast:review", "light:contrast:review"]);
  });

  it("gives the same contrast issues from any start scroll on a page with a custom tag", async () => {
    document.body.innerHTML = NEXT_PAGE;

    const bottom = document.documentElement.scrollHeight - innerHeight;
    const runs: string[][] = [];

    await withoutRegistry(async () => {
      for (const y of [0, Math.round(bottom / 2), bottom]) {
        scrollTo(0, y);

        const engine = await audit("aa", [contrast]);

        engines.push(engine);
        await settle(engine);
        runs.push(snapshot(engine));
        engine.stop();
        engines.pop();
      }
    });

    const expected = ["far:contrast:certain:", "near:contrast:certain:"];

    expect(runs).toStrictEqual([expected, expected, expected]);
  });

  it("keeps the label rule on when a label points at a custom tag", async () => {
    document.body.innerHTML = `
      <label id="rating" for="stars">Rating</label><x-rating id="stars"></x-rating>
      <label id="email" for="wrap">Email</label><div id="wrap"><input type="email"></div>
    `;

    const ids = await withoutRegistry(async () => {
      const engine = await audit("aa", [labelFor]);

      engines.push(engine);
      await settle(engine);

      return [...engine.issues.values()].map(
        (issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`
      );
    });

    expect(ids).toStrictEqual(["email:label-for:review"]);
  });
});
