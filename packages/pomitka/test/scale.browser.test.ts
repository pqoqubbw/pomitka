import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { PomitkaEvent } from "../src";
import { accessibleName, labelsOf } from "../src/core/accname";
import { holdEpoch, releaseEpoch } from "../src/core/epoch";
import { nextFrame } from "../src/live/keyboard";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 50, timeout: 8000 };
const SECTIONS = 12;
const SECTION_PX = 900;
const DEEP = 260;
const ROWS = 4000;
const FLIP_EVERY = 3;
const MANY = 3000;
const ROW_PX = 40;

const LABELS_FIXTURE = `
  <label for="a">first</label>
  <label id="wrap">wrap <input id="a"> <input id="b"></label>
  <label for="b">for b</label>
  <label for="missing"><input id="c"></label>
  <label>outer <label>inner <select id="d"></select></label></label>
  <input type="hidden" id="e"><label for="e">hidden</label>
  <label for="f">f one</label><button id="f"></button><label for="f">f two</label>
  <textarea id="g"></textarea>
`;

const unnamed = (engine: Engine): number =>
  [...engine.issues.values()].filter((issue) => issue.rule === "name").length;

describe("engine at scale", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    scrollTo(0, 0);
    document.body.replaceChildren();
  });

  it("finds the same labels as el.labels from its per-pass index", () => {
    document.body.innerHTML = LABELS_FIXTURE;

    const fields = [
      ...document.body.querySelectorAll("input, select, button, textarea"),
    ];
    const native = fields.map((field) =>
      "labels" in field && field.labels instanceof NodeList
        ? [...field.labels]
        : []
    );

    holdEpoch();

    try {
      expect(fields.map((field) => labelsOf(field))).toStrictEqual(native);
    } finally {
      releaseEpoch();
    }
  });

  it("gives up on very deep names as unsure instead of overflowing", () => {
    let html = "deep";

    for (let index = 0; index < DEEP; index += 1) {
      html = `<span>${html}</span>`;
    }

    document.body.innerHTML = `<button id="deep">${html}</button>`;

    const button = document.querySelector("#deep");
    const result = button ? accessibleName(button) : null;

    expect(result?.unsure).toBeTruthy();
  });

  it("rechecks a name when the text of a referenced id changes", async () => {
    document.body.innerHTML =
      '<section id="outer"><span id="lbl"></span><button aria-labelledby="lbl"></button></section>';

    engine = await audit("aa", [name]);

    expect(unnamed(engine)).toBe(1);

    const label = document.querySelector("#lbl");

    if (label) {
      label.textContent = "save";
    }

    const current = engine;

    await expect.poll(() => unnamed(current), POLL).toBe(0);
  });

  it("does not rerun page rules when its own host is added", async () => {
    document.body.innerHTML = "<section><button>ok</button></section>";
    engine = await audit("aa", [name]);

    const { passes } = engine.stats;

    document.body.append(document.createElement("pomitka-page"));
    engine.drain();
    await engine.flushNow();

    expect(engine.stats.passes).toBe(passes);
  });

  it("checks content-visibility sections on load, without scrolling", async () => {
    document.body.innerHTML = Array.from(
      { length: SECTIONS },
      (_, index) =>
        `<section style="content-visibility:auto;contain-intrinsic-size:auto ${SECTION_PX}px;height:${SECTION_PX}px"><h2>part ${index}</h2><button></button></section>`
    ).join("");

    engine = await audit("aa", [name]);

    const current = engine;
    const atLoad = unnamed(current);

    for (let index = 1; index < SECTIONS; index += 1) {
      await new Promise((resolve) => {
        addEventListener("scroll", resolve, { once: true });
        scrollTo(0, index * SECTION_PX);
      });

      await nextFrame();
      await current.flushNow();

      await expect
        .poll(() => {
          current.drain();

          return current.idle();
        }, POLL)
        .toBeTruthy();
    }

    await nextFrame();
    current.drain();
    await current.flushNow();

    expect(atLoad).toBe(SECTIONS);
    await expect.poll(() => unnamed(current), POLL).toBe(SECTIONS);
  });

  it("keeps walking when rows are recycled in the middle of a pass", async () => {
    const list = document.createElement("section");

    list.innerHTML = Array.from({ length: ROWS }, (_, index) =>
      index % FLIP_EVERY === 0
        ? "<div><button></button></div>"
        : "<div>row</div>"
    ).join("");

    document.body.append(list);

    const started = audit("aa", [name]);

    const recycle = (): void => {
      const first = list.firstElementChild;

      if (first) {
        list.append(first);
      }
    };

    const timer = setInterval(recycle, 1);

    engine = await started;
    clearInterval(timer);

    const current = engine;
    const expected = list.querySelectorAll("button").length;

    await expect.poll(() => unnamed(current), POLL).toBe(expected);
  });

  it("shows findings near the viewport before the pass ends", async () => {
    document.body.innerHTML = `<section>${'<div style="height:40px"><button></button></div>'.repeat(MANY)}</section>`;

    const events: PomitkaEvent[] = [];
    const pomitka = createPomitka({ rules: [name] });

    pomitka.subscribe((event) => {
      events.push(event);
    });

    await pomitka.settled();
    pomitka.destroy();

    const firstChange = events.findIndex((event) => event.type === "change");
    const firstPass = events.findIndex((event) => event.type === "pass");
    const early = events[firstChange];

    expect(firstChange).toBeLessThan(firstPass);

    expect(early?.type === "change" && early.counts.certain).toBeLessThan(MANY);

    expect(pomitka.issues()).toHaveLength(MANY);
    expect(MANY * ROW_PX).toBeGreaterThan(innerHeight);
  });

  it("keeps issues in document order after an insert in the middle", async () => {
    document.body.innerHTML = `<section>${"<p><button></button></p>".repeat(SECTIONS)}</section>`;
    engine = await audit("aa", [name]);

    const middle = document.querySelectorAll("p")[SECTIONS / 2];

    middle?.insertAdjacentHTML("beforebegin", "<p><button></button></p>");

    const current = engine;

    await expect.poll(() => unnamed(current), POLL).toBe(SECTIONS + 1);

    const order = [...current.issues.values()].map((issue) => issue.el);

    expect(order).toStrictEqual([...document.querySelectorAll("button")]);
    expect(current.counts().certain).toBe(SECTIONS + 1);
  });

  it("rechecks rendering when a class on body hides a section", async () => {
    document.head.insertAdjacentHTML(
      "beforeend",
      '<style id="hide">.quiet .loud { display: none }</style>'
    );

    document.body.innerHTML =
      '<section class="loud"><button></button><div role="buton">x</div></section>';

    engine = await audit("aa", [name, role]);

    expect(engine.issues.size).toBe(2);

    document.body.classList.add("quiet");

    const current = engine;

    await expect.poll(() => current.issues.size, POLL).toBe(0);

    document.body.classList.remove("quiet");
    await expect.poll(() => current.issues.size, POLL).toBe(2);
    document.querySelector("#hide")?.remove();
  });
});
