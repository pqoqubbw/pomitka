import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { contrast } from "../src/rules/contrast";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer } from "./helpers";
import { settle } from "./settle";

const PAGE = `
  <style>
    button { font: 16px/24px sans-serif; border: 0; padding: 8px 12px; background: #fff; margin: 8px; }
    #rest-ok { color: #222; }
    #rest-ok:hover { color: #bbb; }
    #rest-bad { color: #bbb; }
    #rest-bad:hover { color: #222; }
  </style>
  <button id="rest-ok" type="button">Passes at rest</button>
  <button id="rest-bad" type="button">Fails at rest</button>
`;

const TEXT =
  "margin: 8px; padding: 8px; font: 16px/24px sans-serif; background: #fff;";

const STATES = `
  <style>
    @media (hover: hover) {
      .group-hover\\:text-faint:is(:where(.group):hover *) { color: #bbb; }
      .peer-hover\\:text-faint:is(:where(.peer):hover ~ *) { color: #bbb; }
    }
    .has-card:has(a:hover) .has-text { color: #bbb; }
    .aria-item[data-hovered] { color: #bbb; }
    .card-item { color: #222; }
    .card-item:is(:hover, .is-hovered) { color: #bbb; }
  </style>
  <div id="group" class="group" style="${TEXT}">
    <p id="group-text" class="group-hover:text-faint" style="margin: 0; color: #222">Card text</p>
  </div>
  <div style="${TEXT}">
    <span id="peer" class="peer" style="display: inline-block; padding: 4px">Peer</span>
    <p id="peer-text" class="peer-hover:text-faint" style="margin: 0; color: #222">Next to the peer</p>
  </div>
  <div class="has-card" style="${TEXT}">
    <a id="has-link" href="#x" style="color: #222">Open</a>
    <p id="has-text" class="has-text" style="margin: 0; color: #222">Card body</p>
  </div>
  <div id="aria" class="aria-item" role="menuitem" tabindex="-1" style="${TEXT}color: #222">Menu item</div>
  <div id="card-item" class="card-item" role="button" tabindex="0" style="${TEXT}">Card item</div>
  <div id="wrapper" style="${TEXT}">
    <p id="plain" style="margin: 0; color: #bbb">Faint at rest, no hover styles</p>
  </div>
`;

const engines: Engine[] = [];

const byId = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`#${id}`);

  if (!el) {
    throw new Error(`no #${id}`);
  }

  return el;
};

const snapshot = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .filter((issue) => issue.rule === "contrast")
    .map((issue) => `${issue.el.id}:${issue.tier}`)
    .toSorted();

const hoverAndPoke = async (engine: Engine, id: string): Promise<void> => {
  await userEvent.hover(byId(id));
  await settle(engine);
  byId(id).dataset.poked = "yes";
  await settle(engine);
};

describe("contrast reflects the resting state", () => {
  afterEach(async () => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    await parkPointer();
    document.body.innerHTML = "";
  });

  it("neither adds nor drops findings while a button is hovered", async () => {
    await parkPointer();
    document.body.innerHTML = PAGE;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const before = snapshot(engine);

    await hoverAndPoke(engine, "rest-ok");

    const overPassing = snapshot(engine);

    await hoverAndPoke(engine, "rest-bad");

    const overFailing = snapshot(engine);

    await parkPointer();
    await settle(engine);

    expect([before, overPassing, overFailing, snapshot(engine)]).toStrictEqual([
      ["rest-bad:certain"],
      ["rest-bad:certain"],
      ["rest-bad:certain"],
      ["rest-bad:certain"],
    ]);
  });

  it("holds group-hover, peer-hover, :has, scripted hover states and hover classes", async () => {
    await parkPointer();
    document.body.innerHTML = STATES;

    const aria = byId("aria");

    aria.addEventListener("pointerenter", () => {
      aria.dataset.hovered = "true";
    });

    aria.addEventListener("pointerleave", () => {
      delete aria.dataset.hovered;
    });

    const card = byId("card-item");

    card.addEventListener("pointerenter", () => {
      card.classList.add("is-hovered");
    });

    card.addEventListener("pointerleave", () => {
      card.classList.remove("is-hovered");
    });

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const before = snapshot(engine);
    const during: string[][] = [];

    for (const id of ["group", "peer", "has-link", "aria", "card-item"]) {
      await hoverAndPoke(engine, id);
      during.push(snapshot(engine));
    }

    await parkPointer();
    await settle(engine);

    expect([before, ...during, snapshot(engine)]).toStrictEqual(
      Array.from({ length: 7 }, () => ["plain:certain"])
    );
  });

  it("publishes nothing for text hovered at load until the pointer leaves", async () => {
    await parkPointer();

    document.body.innerHTML = `
      <style>.card:hover .note { color: #222; }</style>
      <div id="card" class="card" style="${TEXT}"><p id="note" class="note" style="margin: 0; color: #bbb">Faint at rest</p></div>
    `;

    await userEvent.hover(byId("card"));

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const hovered = snapshot(engine);

    await parkPointer();
    await settle(engine);

    expect([hovered, snapshot(engine)]).toStrictEqual([[], ["note:certain"]]);
  });

  it("holds text a script marks hovered at load until the pointer leaves", async () => {
    await parkPointer();

    document.body.innerHTML = `
      <style>.note { color: #222; } .card-item:is(:hover, .is-hovered) .note { color: #bbb; }</style>
      <div id="card" class="card-item" style="${TEXT}"><p id="note" class="note" style="margin: 0">Dark at rest</p></div>
    `;

    const card = byId("card");

    card.addEventListener("pointerenter", () => {
      card.classList.add("is-hovered");
    });

    card.addEventListener("pointerleave", () => {
      card.classList.remove("is-hovered");
    });

    await userEvent.hover(card);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const hovered = snapshot(engine);

    await parkPointer();
    await settle(engine);

    expect([hovered, snapshot(engine)]).toStrictEqual([[], []]);
  });

  it("keeps checking an option highlighted by a class that shares a rule with :hover", async () => {
    await parkPointer();

    document.body.innerHTML = `
      <style>
        .option:is(.highlighted, :hover) { background: #fff; }
        .option.highlighted, .option:hover { text-decoration: none; }
      </style>
      <div role="listbox" style="${TEXT}">
        <a id="highlighted" class="option highlighted" role="option" href="#a" style="display: block; color: #bbb">Highlighted option</a>
        <a id="resting" class="option" role="option" href="#b" style="display: block; color: #bbb">Resting option</a>
      </div>
      <div id="elsewhere" style="${TEXT}">Somewhere else</div>
    `;

    await userEvent.hover(byId("elsewhere"));

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      "highlighted:certain",
      "resting:certain",
    ]);
  });

  it("keeps checking under a hovered wrapper that has no hover styles", async () => {
    await parkPointer();
    document.body.innerHTML = STATES;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);
    await hoverAndPoke(engine, "plain");

    expect(snapshot(engine)).toStrictEqual(["plain:certain"]);
  });

  it("judges a header again when a click opens it under the pointer (ng-bootstrap.github.io)", async () => {
    await parkPointer();

    document.body.innerHTML = `<style>
      #header { padding: 20px; background: #cfe2ff; transition: background-color 0.05s }
      #header.closed { background: #fff }
      #header:hover { z-index: 2; cursor: pointer }
      button { border: 0; background: none; font: 16px/24px sans-serif; color: #dc3545 }
      button:hover { text-decoration: underline }
    </style>
    <div id="header" class="closed"><button id="toggle" type="button">Toggle</button><button id="all" type="button">Collapse all</button></div>`;

    byId("toggle").addEventListener("click", () => {
      byId("header").classList.toggle("closed");
    });

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);
    await userEvent.click(byId("toggle"));

    await expect
      .poll(() => snapshot(engine))
      .toStrictEqual(["all:certain", "toggle:certain"]);

    await userEvent.click(byId("toggle"));

    await expect.poll(() => snapshot(engine)).toStrictEqual([]);
  });

  it("judges a link again once the pointer that lifted it leaves", async () => {
    await parkPointer();

    document.body.innerHTML = `<style>
      #lifted { position: relative; display: inline-block; padding: 20px; background: #fff; color: #737373 }
      #lifted:hover { z-index: 2 }
      #veil { position: absolute; left: 0; top: 0; width: 200px; height: 64px; z-index: 1; background: rgba(255, 255, 255, 0.4); pointer-events: none }
    </style>
    <div style="position: relative"><a id="lifted" href="#x">Hello words</a><div id="veil"></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const atRest = snapshot(engine);

    await userEvent.hover(byId("lifted"));
    byId("lifted").className = "seen";
    await settle(engine);
    await parkPointer();

    await expect
      .poll(() => snapshot(engine), { interval: 50, timeout: 5000 })
      .toStrictEqual(atRest);

    expect(atRest).toHaveLength(1);
  });

  it("doesn't count a focus ring that reaches the words beside a link", async () => {
    document.body.innerHTML = `
      <style>#policy:focus { outline: 2px solid #6f33b7; outline-offset: 2px; }</style>
      <div style="width: 300px; padding: 20px; background: #111; color: #eee; font: 16px/20px Arial">
        <span id="notice">This site keeps cookies to work and to count visits. You can change your settings any day. You may close it.</span>
        <a id="policy" href="#policy" style="display: inline-block; color: #eee">Privacy</a>
      </div>`;

    byId("policy").focus();

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([]);
  });

  it("counts an outline that a focused link always has", async () => {
    document.body.innerHTML = `
      <style>#policy { outline: 2px solid #6f33b7; outline-offset: 2px; }</style>
      <div style="width: 300px; padding: 20px; background: #111; color: #eee; font: 16px/20px Arial">
        <span id="notice">This site keeps cookies to work and to count visits. You can change your settings any day. You may close it.</span>
        <a id="policy" href="#policy" style="display: inline-block; color: #eee">Privacy</a>
      </div>`;

    byId("policy").focus();

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual(["notice:review"]);
  });

  it("counts an outline that a focused link in a shadow root always has", async () => {
    document.body.innerHTML = `<div id="host"></div>`;

    const root = byId("host").attachShadow({ mode: "open" });

    root.innerHTML = `
      <style>#policy { outline: 2px solid #6f33b7; outline-offset: 2px; }</style>
      <div style="width: 300px; padding: 20px; background: #111; color: #eee; font: 16px/20px Arial">
        <span id="notice">This site keeps cookies to work and to count visits. You can change your settings any day. You may close it.</span>
        <a id="policy" href="#policy" style="display: inline-block; color: #eee">Privacy</a>
      </div>`;

    root.querySelector<HTMLElement>("#policy")?.focus();

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(snapshot(engine)).toStrictEqual(["notice:review"]);
  });

  it("keeps the verdict on pale checkboxes while one of them has focus", async () => {
    document.body.innerHTML = `
      <style>
        input { appearance: none; position: absolute; width: 1px; height: 1px; opacity: 0 }
        .mark { display: block; width: 18px; height: 18px; margin: 12px; background: #ddd }
        input:focus + .mark { background: #ccc }
      </style>
      <fieldset style="border: 0; background: #fff">${["a", "b", "c"]
        .map(
          (id) =>
            `<label style="display: block"><input type="checkbox" id="${id}" name="cat[]" aria-label="Option ${id}"><span class="mark"></span></label>`
        )
        .join("")}</fieldset>`;

    byId("a").focus();

    const engine = await audit("aa", [nonTextContrast]);

    engines.push(engine);

    const tiers = (): string[] =>
      [...engine.issues.values()].map(({ tier }) => tier);
    const loaded = tiers();

    byId("b").focus();
    byId("b").dataset.poked = "yes";
    await settle(engine);

    expect([loaded, tiers()]).toStrictEqual([
      ["certain", "certain", "certain"],
      ["certain", "certain", "certain"],
    ]);
  });
});
