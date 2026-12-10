import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { nextFrame, wait } from "../src/live/keyboard";
import { focusObscured, RECHECK_MS } from "../src/rules/focus-obscured";
import { focusVisible } from "../src/rules/focus-visible";
import type { Target } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer, pressTab } from "./helpers";

const HEADER =
  '<header style="position: fixed; top: 0; left: 0; right: 0; height: 120px; background: rgb(255 255 255); z-index: 10"></header>';

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();
const MARGIN_MS = 200;
const POLL = { interval: 50, timeout: 4000 };

const addStyle = (css: string): void => {
  const style = document.createElement("style");

  style.dataset.test = "";
  style.textContent = css;
  document.head.append(style);
};

const tabThrough = async (presses: number): Promise<void> => {
  for (let press = 0; press < presses; press += 1) {
    await pressTab();
    await nextFrame();
    await nextFrame();
    await wait(RECHECK_MS + MARGIN_MS);
  }
};

describe("live focus checks", () => {
  let engine: Engine | null = null;

  const run = async (html: string, target: Target): Promise<Engine> => {
    document.body.innerHTML = `<span id="start" tabindex="-1"></span>${html}`;
    engine = await audit(target, [focusVisible, focusObscured]);
    document.querySelector<HTMLElement>("#start")?.focus();

    return engine;
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.head.querySelector("style[data-test]")?.remove();
  });

  it("flags focus that changes nothing when nothing else reacts", async () => {
    addStyle(
      "#styled { appearance: none; } #styled:focus-visible { outline: none; box-shadow: 0 0 0 3px rgb(0 0 255); } #plain:focus { outline: none; }"
    );

    const current = await run(
      `<button id="bare" style="outline: none">bare</button>
       <button id="native">native</button>
       <button id="plain">plain</button>
       <button id="styled">styled</button>
       <button id="last">last</button>
       <div><input id="field" aria-label="field" style="outline: none"></div>
       <div><select id="pick" aria-label="pick" style="outline: none"><option>one</option></select></div>
       <div><button id="tail">tail</button></div>`,
      "aa"
    );

    await tabThrough(8);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual([
        "bare:focus-visible:certain",
        "plain:focus-visible:certain",
      ]);
  });

  it("keeps focus that something far away may show in review", async () => {
    addStyle(`
      .sep:focus-visible { outline: 2px solid rgb(0 0 255); }
      .wrap:focus-within .far { text-decoration: underline; }
      #vars:focus { outline: none; --ring: red; }
      .box:not(:focus-within) .hint { visibility: hidden; }
      button { outline: none; }
    `);

    const current = await run(
      `<div class="wrap"><div><div><div><div><button id="far">far</button></div></div></div></div><p class="far">status</p></div>
       <button class="sep">a</button>
       <button id="script" onfocus="document.querySelector('#log').dataset.seen = '1'">script</button>
       <button class="sep">b</button>
       <button id="vars">vars</button>
       <button class="sep">c</button>
       <div class="box"><div><div><div><div><button id="within">within</button></div></div></div></div><p class="hint">hint</p></div>
       <button class="sep">d</button>
       <p id="log">log</p>`,
      "aa"
    );

    await tabThrough(8);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual([
        "far:focus-visible:review",
        "script:focus-visible:review",
        "vars:focus-visible:review",
        "within:focus-visible:review",
      ]);
  });

  it("keeps nested declarations, closed shadow hosts and first-line rules in review", async () => {
    addStyle(`
      button { outline: none; }
      .sep:focus-visible { outline: 2px solid rgb(0 0 255); }
      .grow { width: 100px; }
      .grow:focus { color: inherit; & i { color: red; } width: 200px; }
      #line:focus:first-line { font-weight: 700; }
    `);

    const current = await run(
      `<div><button id="nested" class="grow">nested</button></div>
       <button class="sep">a</button>
       <div id="host"><button id="slotted">slotted</button></div>
       <button class="sep">b</button>
       <div><button id="line">line</button></div>
       <button class="sep">c</button>`,
      "aa"
    );

    const root = document
      .querySelector("#host")
      ?.attachShadow({ mode: "closed" });

    if (root) {
      root.innerHTML =
        "<style>::slotted(button:focus) { border-style: dashed; }</style><slot></slot>";
    }

    await tabThrough(6);

    await expect
      .poll(() => findings(current), POLL)
      .toContain("line:focus-visible:review");

    expect(
      findings(current).filter((finding) => finding.endsWith(":certain"))
    ).toStrictEqual([]);
  });

  it("keeps everything in review when a canvas could draw the ring", async () => {
    addStyle("#plain:focus { outline: none; }");

    const current = await run(
      `<canvas width="10" height="10"></canvas><button id="plain">plain</button><button id="next">next</button><button id="after">after</button>`,
      "aa"
    );

    await tabThrough(3);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["plain:focus-visible:review"]);
  });

  it("flags focus fully hidden under a fixed header at aa", async () => {
    const current = await run(
      `${HEADER}<button id="under" style="display: block; margin-top: 30px">under</button><button id="clear" style="display: block; margin-top: 200px">clear</button>`,
      "aa"
    );

    await tabThrough(1);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["under:focus-obscured:certain"]);
  });

  it("leaves a focusable canvas to draw its own focus", async () => {
    const current = await run(
      `<div><canvas id="board" tabindex="0" width="120" height="60" aria-label="whiteboard" style="outline: none"></canvas></div>
       <div><button id="tail">tail</button></div>`,
      "aa"
    );

    await tabThrough(2);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("accepts an element that hands focus on before the recheck", async () => {
    const current = await run(
      `${HEADER}<div id="slides" tabindex="0" style="margin-top: 30px; height: 20px" onfocus="requestAnimationFrame(() => document.getElementById('slide').focus())">slides</div><button id="slide" style="display: block; margin-top: 200px">slide</button>`,
      "aa"
    );

    await tabThrough(1);
    await current.flushNow();

    expect(document.activeElement?.id).toBe("slide");
    expect(findings(current)).toStrictEqual([]);
  });

  it("flags partly hidden focus only at aaa", async () => {
    const html = `${HEADER}<button id="half" style="margin-top: 100px; height: 40px">half</button>`;
    const atAa = await run(html, "aa");

    await tabThrough(1);
    await atAa.flushNow();

    expect(findings(atAa)).toStrictEqual([]);

    atAa.stop();
    document.body.replaceChildren();

    const atAaa = await run(html, "aaa");

    await tabThrough(1);

    await expect
      .poll(() => findings(atAaa), POLL)
      .toStrictEqual(["half:focus-obscured:certain"]);
  });

  it("leaves a hovered element alone when hover and focus share a style", async () => {
    addStyle(
      "#both { outline: none; } #both:hover, #both:focus-visible { background: rgb(0 0 255); }"
    );

    const current = await run(
      '<div><button id="both">both</button></div><div><button id="next">next</button></div>',
      "aa"
    );

    try {
      await tabThrough(1);

      await userEvent.hover(
        document.querySelector<HTMLElement>("#both") ?? document.body
      );

      await tabThrough(1);
      await current.flushNow();

      expect(findings(current)).toStrictEqual([]);
    } finally {
      await parkPointer();
    }
  });

  it("flags focus scrolled under a sticky header", async () => {
    const current = await run(
      `<header style="position: sticky; top: 0; height: 120px; background: rgb(255 255 255); z-index: 10"></header><div style="height: 1000px"></div><button id="under" style="display: block">under</button><div style="height: 2000px"></div>`,
      "aa"
    );
    const under = document.querySelector<HTMLElement>("#under");

    scrollTo(0, (under?.offsetTop ?? 0) - 30);
    await tabThrough(1);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["under:focus-obscured:certain"]);
  });

  it("ignores a zero-size element and a header faded to nothing", async () => {
    const current = await run(
      `${HEADER}<div style="position: fixed; top: 180px; left: 0; right: 0; height: 100px; background: rgb(255 255 255); opacity: 0; z-index: 20"></div><button id="zero" style="position: absolute; top: 40px; left: 40px; width: 0; height: 0; padding: 0; border: 0; overflow: hidden"></button><button id="faded" style="position: absolute; top: 200px; left: 40px">faded</button>`,
      "aa"
    );

    await tabThrough(2);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });

  it("ignores a header that does not paint", async () => {
    const current = await run(
      '<header style="position: fixed; top: 0; left: 0; right: 0; height: 120px"></header><button id="under" style="margin-top: 30px">under</button>',
      "aa"
    );

    await tabThrough(1);
    await current.flushNow();

    expect(findings(current)).toStrictEqual([]);
  });
});
