import { afterEach, describe, expect, it } from "vitest";

import { nextFrame, wait } from "../src/live/keyboard";
import { FIRST_SCAN_MS, flashes, WINDOW_MS } from "../src/rules/flashes";
import type { Target } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 50, timeout: 4000 };

const AFTER_FIRST_SCAN_MS = FIRST_SCAN_MS + WINDOW_MS / 5;

const CSS = `
@keyframes blink { 0%, 50% { opacity: 1 } 51%, 100% { opacity: 0 } }
@keyframes fade { from { opacity: 1 } to { opacity: 0 } }
@keyframes dim { from { background-color: #000 } to { background-color: #111 } }
@keyframes pale { from { background-color: #fff } to { background-color: #f0f0f0 } }
@keyframes red { 0%, 50% { background-color: rgb(255, 0, 0) } 51%, 100% { background-color: rgb(127, 127, 127) } }
@keyframes flicker { 0%, 50% { filter: brightness(1) } 51%, 100% { filter: brightness(0.2) } }
@keyframes spin { to { transform: rotate(360deg) } }
@keyframes pulse { 50% { opacity: 0.5 } }
.big { width: 400px; height: 300px; background: #000 }
.small { width: 40px; height: 40px; background: #000 }
.fast { animation: blink 0.2s infinite }
.slow { animation: blink 1s infinite }
`;

const REVEAL_STEPS = 40;

const STACK = "position: absolute; top: 0; left: 0";

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id}:${issue.tier}:${issue.wcag ?? "2.3.1"}:${issue.data?.kind}`
    )
    .toSorted();

const seenWhile = async (
  current: Engine,
  every: number,
  act: (el: HTMLElement, step: number) => Promise<void> | void
): Promise<string[]> => {
  const seen = new Set<string>();
  const el = document.querySelector<HTMLElement>("#a");

  if (!el) {
    throw new Error("missing #a");
  }

  for (let step = 1; step * every <= WINDOW_MS * 2; step += 1) {
    await act(el, step);
    await wait(every);

    for (const finding of findings(current)) {
      seen.add(finding);
    }
  }

  return [...seen];
};

describe("live flash check", () => {
  let engine: Engine | null = null;
  let style: HTMLStyleElement | null = null;

  const run = async (
    html: string,
    target: Target = "aa",
    before?: () => void
  ): Promise<Engine> => {
    style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);
    document.body.innerHTML = html;
    before?.();
    await nextFrame();
    await nextFrame();
    engine = await audit(target, [flashes]);

    return engine;
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    style?.remove();
    document.body.replaceChildren();
  });

  it("flags large blinks, fades, red flashes and script animations, and asks about filters and blinking text", async () => {
    const current = await run(
      [
        `<div id="blink" class="big fast" style="${STACK}"></div>`,
        `<div id="fade" class="big" style="${STACK}; animation: fade 0.1s infinite alternate"></div>`,
        `<div id="red" class="big" style="${STACK}; animation: red 0.2s infinite"></div>`,
        `<div id="script" class="big" style="${STACK}"></div>`,
        `<div id="shade" class="big" style="${STACK}; animation: flicker 0.2s infinite"></div>`,
        `<p id="text" class="fast" style="${STACK}; width: 400px; height: 300px; margin: 0">${"warning ".repeat(80)}</p>`,
      ].join(""),
      "aa",
      () => {
        document
          .querySelector("#script")
          ?.animate(
            [
              { backgroundColor: "#000" },
              { backgroundColor: "#fff" },
              { backgroundColor: "#000" },
            ],
            { duration: 150, iterations: Number.POSITIVE_INFINITY }
          );
      }
    );

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual([
        "blink:certain:2.3.1:general",
        "fade:certain:2.3.1:general",
        "red:certain:2.3.1:red",
        "script:certain:2.3.1:general",
        "shade:review:2.3.1:general",
        "text:review:2.3.1:general",
      ]);
  });

  it("flags a large blink far below the fold without scrolling", async () => {
    const current = await run(
      `<div style="height: 4000px"></div><div id="low" class="big fast"></div>`
    );

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["low:certain:2.3.1:general"]);
  });

  it("flags a small fast blink only at aaa", async () => {
    const aaa = await run('<div id="a" class="small fast"></div>', "aaa");
    const aa = await audit("aa", [flashes]);

    try {
      await wait(FIRST_SCAN_MS);

      await expect
        .poll(() => findings(aaa), POLL)
        .toStrictEqual(["a:certain:2.3.2:general"]);

      await aa.flushNow();

      expect(findings(aa)).toStrictEqual([]);
    } finally {
      aa.stop();
    }
  });

  it("drops the aaa blink finding when the level goes back to aa", async () => {
    const current = await run('<div id="a" class="small fast"></div>', "aaa");

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["a:certain:2.3.2:general"]);

    current.setTarget("aa");
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("flags a background that a script toggles with a transition", async () => {
    const current = await run(
      '<div id="a" class="big" style="transition: background-color 40ms linear"></div>'
    );
    const el = document.querySelector<HTMLElement>("#a");
    let dark = true;
    const timer = setInterval(() => {
      dark = !dark;

      if (el) {
        el.style.backgroundColor = dark ? "#000" : "#fff";
      }
    }, 90);

    try {
      await expect
        .poll(() => findings(current), POLL)
        .toStrictEqual(["a:certain:2.3.1:general"]);
    } finally {
      clearInterval(timer);
    }

    await expect
      .poll(() => findings(current), { interval: 100, timeout: 6000 })
      .toStrictEqual([]);
  });

  it("asks about text whose color a script toggles with a transition", async () => {
    const current = await run(
      `<p id="a" style="width: 400px; height: 300px; margin: 0; color: #000; transition: color 40ms linear">${"warning ".repeat(80)}</p>`
    );
    const el = document.querySelector<HTMLElement>("#a");
    let dark = true;
    const timer = setInterval(() => {
      dark = !dark;

      if (el) {
        el.style.color = dark ? "#000" : "#fff";
      }
    }, 90);

    try {
      await expect
        .poll(() => findings(current), POLL)
        .toStrictEqual(["a:review:2.3.1:general"]);
    } finally {
      clearInterval(timer);
    }
  });

  it("accepts a slow reveal that a script restarts on every frame (frame.io)", async () => {
    const current = await run(
      '<div id="a" class="big" style="opacity: 0; transition: opacity 400ms"></div><p id="b" style="width: 400px; height: 300px; margin: 0; opacity: 0; transition: opacity 400ms">words</p>'
    );
    const seen = new Set<string>();

    for (let step = 1; step <= REVEAL_STEPS * 2; step += 1) {
      for (const el of document.querySelectorAll<HTMLElement>("#a, #b")) {
        el.style.opacity = String(Math.min(1, step / REVEAL_STEPS));
      }

      await wait(WINDOW_MS / REVEAL_STEPS);

      for (const finding of findings(current)) {
        seen.add(finding);
      }
    }

    expect([...seen]).toStrictEqual([]);
  });

  it("flags a fade a script restarts from full strength before it ends", async () => {
    const current = await run('<div id="a" class="big"></div>');

    const seen = await seenWhile(current, WINDOW_MS / 6, (el) => {
      el.style.transition = "none";
      el.style.opacity = "1";
      el.getBoundingClientRect();
      el.style.transition = "opacity 300ms ease-out";
      el.style.opacity = "0";
    });

    expect(seen).toStrictEqual(["a:certain:2.3.1:general"]);
  });

  it("accepts a fade that a script stops at its start and then leaves alone", async () => {
    const current = await run('<div id="a" class="big"></div>');

    const seen = await seenWhile(current, WINDOW_MS / 8, async (el) => {
      el.style.transition = "opacity 300ms linear";
      el.style.opacity = "0";
      await wait(WINDOW_MS / REVEAL_STEPS);
      el.style.transition = "none";
      el.style.opacity = "1";
    });

    expect(seen).toStrictEqual([]);
  });

  it("counts an overlay that fades and hides at once as one change", async () => {
    const current = await run(
      '<div id="a" class="big" style="transition: opacity 200ms, visibility 200ms"></div>'
    );

    const seen = await seenWhile(current, WINDOW_MS / 4, (el, step) => {
      el.style.opacity = String(step % 2);
      el.style.visibility = step % 2 === 0 ? "hidden" : "visible";
    });

    expect(seen).toStrictEqual([]);
  });

  it("accepts a delayed fade that a script always cancels before it starts", async () => {
    const current = await run(
      '<div id="a" class="big" style="transition: opacity 50ms 200ms"></div>'
    );

    const seen = await seenWhile(current, WINDOW_MS / 10, (el, step) => {
      el.style.opacity = String(step % 2);
    });

    expect(seen).toStrictEqual([]);
  });

  it("counts no change that an unseen box made before a script showed it", async () => {
    const current = await run(
      '<div id="a" class="big" style="opacity: 0; transition: background-color 50ms"></div>'
    );

    const seen = await seenWhile(current, WINDOW_MS / 10, (el, step) => {
      el.style.opacity = step % 10 === 0 ? "1" : "0";
      el.style.backgroundColor = step % 2 === 0 ? "#fff" : "#000";
    });

    expect(seen).toStrictEqual([]);
  });

  it("counts no change of a box that a script hid at once after its fade", async () => {
    const current = await run('<div id="a" class="big"></div>');

    const seen = await seenWhile(current, WINDOW_MS / 10, (el, step) => {
      el.style.transition =
        step > 2
          ? "background-color 50ms"
          : "opacity 50ms, background-color 50ms";

      el.style.opacity = step === 1 ? "0.5" : String(Number(step === 2));
      el.style.backgroundColor = step % 2 === 0 ? "#fff" : "#000";
    });

    expect(seen).toStrictEqual([]);
  });

  it("counts no change of an unseen box once it appears and fades a little", async () => {
    const current = await run(
      '<div id="a" class="big" style="opacity: 0; transition: background-color 50ms, opacity 50ms"></div>'
    );

    const seen = await seenWhile(current, WINDOW_MS / 10, (el, step) => {
      if (step < 15) {
        el.style.backgroundColor = step % 2 === 0 ? "#fff" : "#000";
      }

      if (step === 15) {
        const { transition } = el.style;

        el.style.transition = "none";
        el.style.opacity = "1";
        el.getBoundingClientRect();
        el.style.transition = transition;
        el.style.opacity = "0.97";
      }
    });

    expect(seen).toStrictEqual([]);
  });

  it("counts a pulse that takes the color of the page as no change", async () => {
    const current = await run(
      '<div id="a" class="big" style="opacity: 0; transition: opacity 50ms"></div>'
    );

    const seen = await seenWhile(current, WINDOW_MS / 9, (el, step) => {
      if (step % 2 === 1) {
        el.style.backgroundColor = step % 4 === 1 ? "#000" : "#fff";
      }

      el.style.opacity = String(step % 2);
    });

    expect(seen).toStrictEqual([]);
  });

  it("never takes the changes of a pseudo-element for changes of its host", async () => {
    const current = await run(`
      <style>
        #a::before { content: ""; opacity: 0.99; transition: opacity 50ms }
        #a.dim::before { opacity: 0.95 }
      </style>
      <div id="a" class="big" style="transition: opacity 900ms linear"></div>
    `);

    const seen = await seenWhile(current, WINDOW_MS / 10, (el, step) => {
      el.classList.toggle("dim");
      el.style.opacity = String(Math.floor(step / 9) % 2);
    });

    expect(seen).toStrictEqual([]);
  });

  it("measures a blinking pseudo-element by its own colors and box (graspop.be)", async () => {
    const current = await run(`
      <style>
        .host { position: relative; width: 400px; height: 300px; background: #000 }
        .host::after { content: ""; position: absolute; animation: blink 0.2s infinite }
        #full::after { inset: 0; background: #fff }
        #same::after { inset: 0; background: #000 }
        #dot::after { top: 0; left: 0; width: 10px; height: 10px; background: #fff }
        #cut { height: 20px; overflow: hidden }
        #cut::after { top: 0; left: 0; width: 400px; height: 300px; background: #fff }
        #photo::after { inset: 0; background: linear-gradient(#fff, #ccc) }
        #none::after { content: none; inset: 0; background: #fff }
        #clear { opacity: 0 }
        #clear::after { inset: 0; background: #fff }
        #two::before { content: ""; position: absolute; width: 10px; height: 10px; background: #fff; animation: blink 0.2s infinite }
        #two::after { inset: 0; background: #fff }
        #word::after { content: "WARNING"; position: static; font: 80px/300px Arial; background: #fff }
        #tag::after { content: "REC"; position: static; font: 12px/20px Arial; background: #fff }
        #sunk::after { inset: 0; z-index: -1; background: #fff }
        #item { display: flex }
        #item::after { position: static; flex: 1; z-index: -1; background: #fff }
        #image::after { content: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='390' height='290'/%3E"); position: static; font-size: 2px; background: #fff }
        #free { position: static; width: 0; height: 0; overflow: hidden }
        #free::after { position: fixed; inset: 0; background: #fff }
      </style>
      ${[
        "full",
        "same",
        "dot",
        "cut",
        "photo",
        "none",
        "clear",
        "two",
        "word",
        "tag",
        "sunk",
        "item",
        "image",
        "free",
      ]
        .map((id) => `<div id="${id}" class="host"></div>`)
        .join("")}
    `);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual([
        "free:certain:2.3.1:general",
        "full:certain:2.3.1:general",
        "image:review:2.3.1:general",
        "photo:review:2.3.1:general",
        "two:certain:2.3.1:general",
        "word:review:2.3.1:general",
      ]);
  });

  it("flags a toggled fade of an element with a small blinking dot", async () => {
    const current = await run(`
      <style>
        #a { position: relative; transition: opacity 50ms }
        #a::before { content: ""; position: absolute; width: 10px; height: 10px; background: #f00; animation: blink 0.2s infinite }
      </style>
      <div id="a" class="big"></div>
    `);

    const seen = await seenWhile(current, WINDOW_MS / 10, (el, step) => {
      el.style.opacity = String(step % 2 || 0.2);
    });

    expect(seen).toStrictEqual(["a:certain:2.3.1:general"]);
  });

  it("flags a toggled fade on a page with a frame named timeline", async () => {
    const current = await run(
      '<div id="a" class="big" style="transition: opacity 50ms"></div><iframe name="timeline" title="t" sandbox srcdoc=""></iframe>'
    );

    const seen = await seenWhile(current, WINDOW_MS / 10, (el, step) => {
      el.style.opacity = String(step % 2);
    });

    expect(seen).toStrictEqual(["a:certain:2.3.1:general"]);
  });

  it("keeps watching after a transition is canceled before its events", async () => {
    const current = await run(
      '<div id="a" class="big"></div><div id="b" style="width: 10px; height: 10px; transition: background-color 1s"></div>'
    );
    const b = document.querySelector<HTMLElement>("#b");

    if (b) {
      b.style.backgroundColor = "rgb(255 0 0)";
      getComputedStyle(b).getPropertyValue("background-color");
      b.style.transition = "none";
      getComputedStyle(b).getPropertyValue("background-color");
    }

    await nextFrame();
    await nextFrame();
    document.querySelector("#a")?.classList.add("fast");

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["a:certain:2.3.1:general"]);
  });

  it("rechecks a blink that a carousel slides into view with a transition", async () => {
    const current = await run(
      '<div style="width: 400px; height: 300px; overflow: hidden"><div id="slide" style="transform: translateX(100%); transition: transform 50ms"><div id="a" class="big fast"></div></div></div>'
    );

    await wait(AFTER_FIRST_SCAN_MS);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);

    const slide = document.querySelector<HTMLElement>("#slide");

    if (slide) {
      slide.style.transform = "none";
    }

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["a:certain:2.3.1:general"]);
  });

  it("accepts motion and pulses that are slow, small or not bright", async () => {
    const current = await run(
      [
        '<div id="slow" class="big slow"></div>',
        '<div id="dim" class="big" style="animation: dim 0.1s infinite alternate"></div>',
        '<div id="pale" class="big" style="animation: pale 0.1s infinite alternate"></div>',
        '<div id="spinner" class="big" style="animation: spin 0.2s linear infinite"></div>',
        '<div id="skeleton" class="big" style="background: #e4e4e7; animation: pulse 2s infinite"></div>',
        '<div id="paused" class="big fast" style="animation-play-state: paused"></div>',
        '<div id="short" class="big" style="animation: blink 0.2s 2"></div>',
        '<div id="hidden" style="opacity: 0"><div class="big fast"></div></div>',
        '<div id="held" class="big"></div>',
      ].join(""),
      "aaa",
      () => {
        const ticker = document
          .querySelector("#held")
          ?.animate(
            [
              { backgroundColor: "#000" },
              { backgroundColor: "#fff" },
              { backgroundColor: "#000" },
            ],
            { duration: 150, iterations: Number.POSITIVE_INFINITY }
          );

        ticker?.updatePlaybackRate(0);
      }
    );

    await wait(AFTER_FIRST_SCAN_MS);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });
});
