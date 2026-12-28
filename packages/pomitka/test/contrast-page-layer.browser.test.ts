import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const engines: Engine[] = [];

const cleanUp = (): void => {
  for (const engine of engines.splice(0)) {
    engine.stop();
  }

  document.body.innerHTML = "";
  scrollTo(0, 0);
};

const note = (id: string): string =>
  `<p id="${id}" style="margin:0;font:16px/24px sans-serif;color:#7b7473">Available on iOS</p>`;

const snapshot = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id}:${issue.rule}:${issue.tier}:${issue.reason ?? ""}`
    )
    .toSorted();

describe("text far from the viewport over a fixed page layer", () => {
  afterEach(cleanUp);

  it("follows a fixed page layer that turns opaque and back, whatever it was before (wheely.com)", async () => {
    document.body.innerHTML = `
      <main style="position:relative;isolation:isolate;height:300vh;background:#ebe3da">
        <div id="layer" style="position:fixed;inset:0;z-index:-1;background:#fff;opacity:.45"></div>
        <div style="height:300px"></div>
      </main>
      <footer style="padding:20px;background:#f8f5f1"><p id="note" style="margin:0;font:16px/24px sans-serif;color:#7b7473">Available on iOS and Android</p></footer>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    const seen: string[][] = [];

    for (const opacity of ["0.45", "1", "0.45", "0", "1"]) {
      document
        .querySelector("#layer")
        ?.setAttribute(
          "style",
          `position:fixed;inset:0;z-index:-1;background:#fff;opacity:${opacity}`
        );

      await settle(engine);
      seen.push(snapshot(engine));
    }

    const fails = ["note:contrast:certain:"];
    const asks = [
      "note:contrast:review:measured on its own background, but another element might cover it",
    ];

    expect(seen).toStrictEqual([fails, asks, fails, fails, asks]);
  });

  it.each([
    [
      "the layer holds the fill in a child",
      "",
      "<div style='height:100%;background:#fff'></div>",
      "#layer",
    ],
    ["a wrapper fades it", "background:#fff", "", "#fade"],
    [
      "a gradient fills it",
      "background:linear-gradient(#fff,#fff)",
      "",
      "#layer",
    ],
  ])("checks far text again when %s", async (_, style, inner, faded) => {
    document.body.innerHTML = `
      <main style="position:relative;isolation:isolate;height:300vh;background:#ebe3da">
        <div id="fade"><div id="layer" style="position:fixed;inset:0;z-index:-1;${style}">${inner}</div></div>
        <div style="height:300px"></div>
      </main>
      <footer style="padding:20px;background:#f8f5f1"><p id="note" style="margin:0;font:16px/24px sans-serif;color:#7b7473">Available on iOS and Android</p></footer>`;

    const layer = document.querySelector<HTMLElement>(faded);

    layer?.style.setProperty("opacity", "0.45");

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    const before = snapshot(engine);

    layer?.style.setProperty("opacity", "1");
    await settle(engine);

    const after = snapshot(engine);

    layer?.style.setProperty("opacity", "0.45");
    await settle(engine);

    expect([before, after, snapshot(engine)]).toStrictEqual([
      ["note:contrast:certain:"],
      [
        "note:contrast:review:measured on its own background, but another element might cover it",
      ],
      ["note:contrast:certain:"],
    ]);
  });

  it("notices a page layer that changes while the whole page is being checked", async () => {
    document.body.innerHTML = `
      <main style="position:relative;isolation:isolate;height:300vh;background:#ebe3da">
        <div id="layer" style="position:fixed;inset:0;z-index:-1;background:#fff;opacity:.45"></div>
      </main>
      <footer style="padding:20px;background:#f8f5f1">${note("first")}${note("last")}</footer>`;

    const layer = document.querySelector<HTMLElement>("#layer");
    let next = "";

    const probe: Rule = {
      check: (el) => {
        if (el.id === "last" && next !== "") {
          layer?.style.setProperty("opacity", next);
          next = "";
        }

        return null;
      },
      meta: {
        family: "structure",
        help: "",
        id: "probe-layer",
        label: "",
        level: "a",
        title: "",
        wcag: "",
      },
      scope: "element",
    };

    const engine = await audit("aa", [contrast, probe]);

    engines.push(engine);

    const seen: string[][] = [];

    for (const opacity of ["1", "0.45"]) {
      next = opacity;
      engine.rescan();
      await settle(engine);
      seen.push([...engine.issues.values()].map(({ tier }) => tier));
    }

    expect(seen).toStrictEqual([
      ["review", "review"],
      ["certain", "certain"],
    ]);
  });

  it("checks the text under a page layer again once a dialog in front of it closes", async () => {
    document.body.innerHTML = `
      <main style="position:relative;isolation:isolate;height:300vh;background:#ebe3da">
        <div id="layer" style="position:fixed;inset:0;z-index:-1;background:#fff;opacity:.45"></div>
        <div id="offer" role="dialog" aria-modal="true" aria-label="Offer" hidden style="width:200px;height:100px;background:#fff">Join us</div>
      </main>
      <footer style="padding:20px;background:#f8f5f1"><p id="note" style="margin:0;font:16px/24px sans-serif;color:#7b7473">Available on iOS and Android</p></footer>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    const seen: string[][] = [];

    for (const shut of [true, false, true]) {
      document.querySelector("#offer")?.toggleAttribute("hidden", shut);
      await settle(engine);
      seen.push([...engine.issues.values()].map(({ el }) => el.id));
    }

    expect(seen).toStrictEqual([["note"], ["layer"], ["note"]]);
  });
});
