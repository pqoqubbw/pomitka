import { afterEach, describe, expect, it } from "vitest";

import { replayIdle } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

type Case = {
  art: string;
  attrs: string;
  ink: string;
  name: string;
  use?: string;
  wrap?: string;
};

const ASKS = 'data-expect="contrast:review"';

const FAILS =
  'data-expect="contrast:certain" data-expect-webkit="contrast:review"';

const PASSES = 'data-expect-webkit="contrast:review"';

const SPLIT = (left: string, right: string): string =>
  `<svg id="art" width="300" height="80" viewBox="0 0 300 80" fill="none"><path d="M0 0H150V80H0Z" fill="${left}"/><path d="M150 0H300V80H150Z" fill="${right}"/></svg>`;

const CASES: readonly Case[] = [
  {
    art: SPLIT("#111", "#222"),
    attrs: PASSES,
    ink: "#fff",
    name: "passes white text over a dark drawing",
  },
  {
    art: SPLIT("#eee", "#ddd"),
    attrs: FAILS,
    ink: "#fff",
    name: "fails white text over a pale drawing",
  },
  {
    art: `<svg id="art" viewBox="0 0 30 8" overflow="visible"><g clip-path="url(#cut)"><path d="M0 0H30V8H0Z" fill="var(--tone, #fff)"/></g><defs><clipPath id="cut"><rect width="30" height="8"/></clipPath></defs></svg>`,
    attrs: PASSES,
    ink: "#fff",
    name: "reads a variable that holds the same value in both places",
    wrap: "",
  },
  {
    art: `<svg id="art" viewBox="0 0 30 8"><path d="M0 0H30V8H0Z" fill="var(--tone, #fff)"/></svg>`,
    attrs: ASKS,
    ink: "#fff",
    name: "asks when a variable differs where the drawing is used",
    wrap: "--tone: #999",
  },
  {
    art: `<style>.sprite path { fill: #eee }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path d="M0 0H30V8H0Z" fill="#111"/></svg></div>`,
    attrs: ASKS,
    ink: "#222",
    name: "asks when a rule paints the drawing only where it stands",
  },
  {
    art: `<style>.sprite { --k: #eee } path { fill: var(--k, #111) }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#eee",
    name: "asks when a rule takes a variable that only the place of the drawing sets, under pale text",
  },
  {
    art: `<style>.sprite { --k: #eee } path { fill: var(--k, #111) }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#222",
    name: "asks when a rule takes a variable that only the place of the drawing sets, under dark text",
  },
  {
    art: `<style>path { fill: var(--k, #111) }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#eee",
    name: "asks when a rule takes a variable that only the place of the use sets, under pale text",
    wrap: "--k: #eee",
  },
  {
    art: `<style>path { fill: var(--k, #111) }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#222",
    name: "asks when a rule takes a variable that only the place of the use sets, under dark text",
    wrap: "--k: #eee",
  },
  {
    art: `<style>@scope (.sprite) { path { fill: #eee } }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#eee",
    name: "asks when a scoped rule paints the drawing only where it stands, under pale text",
  },
  {
    art: `<style>@scope (.sprite) { path { fill: #eee } }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#222",
    name: "asks when a scoped rule paints the drawing only where it stands, under dark text",
  },
  {
    art: `<style>.sprite { container-type: inline-size; width: 200px } @container (max-width: 300px) { .ico { fill: #eee } }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#eee",
    name: "asks when a container query paints the drawing only where it stands, under pale text",
  },
  {
    art: `<style>.sprite { container-type: inline-size; width: 200px } @container (max-width: 300px) { .ico { fill: #eee } }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#222",
    name: "asks when a container query paints the drawing only where it stands, under dark text",
  },
  {
    art: `<style>@container (max-width: 400px) { .ico { fill: #eee } }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#eee",
    name: "asks when a container query could paint the drawing where it is used, under pale text",
    wrap: "container-type: inline-size",
  },
  {
    art: `<style>@container (max-width: 400px) { .ico { fill: #eee } }</style><div class="sprite"><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg></div>`,
    attrs: ASKS,
    ink: "#222",
    name: "asks when a container query could paint the drawing where it is used, under dark text",
    wrap: "container-type: inline-size",
  },
  {
    art: `<style>body { --k: #111 } .ico { fill: var(--k, #eee) }</style><svg id="art" viewBox="0 0 30 8"><path class="ico" d="M0 0H30V8H0Z"/></svg>`,
    attrs: PASSES,
    ink: "#fff",
    name: "reads a rule whose variable holds the same value in both places",
  },
  {
    art: `<style>#art path { fill: #eee }</style><svg id="art" viewBox="0 0 30 8"><path d="M0 0H30V8H0Z" fill="#111"/></svg>`,
    attrs: FAILS,
    ink: "#fff",
    name: "reads a rule that paints the drawing in both places",
  },
  {
    art: `<svg id="art" viewBox="0 0 30 8"><path d="M0 0H30V8H0Z" fill="currentColor"/></svg>`,
    attrs: ASKS,
    ink: "#fff",
    name: "asks when the drawing takes the text color of its place",
    wrap: "color: #ddd",
  },
  {
    art: `<svg id="art" viewBox="0 0 30 8"><path d="M0 0H30V8H0Z"/></svg>`,
    attrs: ASKS,
    ink: "#fff",
    name: "asks when the place hands the drawing another fill",
    wrap: "fill: #ddd",
  },
  {
    art: SPLIT("#111", "#222"),
    attrs: ASKS,
    ink: "#fff",
    name: "asks when the use sets its own size",
    use: 'width="50%"',
  },
];

const pageOf = ({ art, attrs, ink, use = "", wrap = "" }: Case): string =>
  `<style>body { --tone: #111; color: rgb(17, 17, 17) }</style>
  <div style="position: absolute; overflow: hidden; top: 0; left: 0; width: 0; height: 0"><div id="host">${art}</div></div>
  <div style="position: relative; width: 300px; height: 80px; background: rgb(150, 150, 150)">
    <div style="position: absolute; inset: 0; ${wrap}"><svg style="width: 100%; height: 100%" viewBox="0 0 300 80" preserveAspectRatio="none" width="100%" height="100%"><use href="#art" ${use}></use></svg></div>
    <p ${attrs} style="position: relative; margin: 0; padding: 20px; color: ${ink}; font: 16px/24px Arial">Track every expense</p>
  </div>`;

describe("contrast over a drawing that a use element takes from elsewhere", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES)("$name", async (item) => {
    document.body.innerHTML = pageOf(item);
    engine = await audit("aa", [contrast]);
    await engine.flushNow();
    await replayIdle();
    await engine.flushNow();

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a drawing on a page whose text color is the initial black (v7labs.com)", async () => {
    document.body.innerHTML = pageOf({
      art: SPLIT("#111", "#222"),
      attrs: PASSES,
      ink: "#fff",
      name: "",
      wrap: "color: #fff",
    }).replace("color: rgb(17, 17, 17)", "color: rgb(0, 0, 0)");

    engine = await audit("aa", [contrast]);
    await engine.flushNow();
    await replayIdle();
    await engine.flushNow();

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
