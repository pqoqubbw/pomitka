import { afterEach, describe, expect, it } from "vitest";

import { accessibleName, labelsOf } from "../src/core/accname";
import { holdEpoch, releaseEpoch } from "../src/core/epoch";
import { name } from "../src/rules/name";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const POLL = { interval: 50, timeout: 8000 };
const SECTIONS = 12;
const SECTION_PX = 900;
const DEEP = 260;
const ROWS = 4000;
const FLIP_EVERY = 3;
const STOP_MS = 400;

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

    await new Promise((resolve) => {
      setTimeout(resolve, 400);
    });

    expect(engine.stats.passes).toBe(passes);
  });

  it("checks content-visibility sections once they render", async () => {
    document.body.innerHTML = Array.from(
      { length: SECTIONS },
      (_, index) =>
        `<section style="content-visibility:auto;contain-intrinsic-size:auto ${SECTION_PX}px;height:${SECTION_PX}px"><h2>part ${index}</h2><button></button></section>`
    ).join("");

    engine = await audit("aa", [name]);

    const current = engine;

    expect(unnamed(current)).toBeLessThan(SECTIONS);

    for (let index = 0; index < SECTIONS; index += 1) {
      scrollTo(0, index * SECTION_PX);

      await new Promise((resolve) => {
        setTimeout(resolve, STOP_MS);
      });

      await expect.poll(() => current.idle(), POLL).toBeTruthy();
    }

    expect(unnamed(current)).toBe(SECTIONS);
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
});
