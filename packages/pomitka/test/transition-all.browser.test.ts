import { afterEach, describe, expect, it } from "vitest";

import { transitionAll } from "../src/rules/transition-all";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const TW_TRANSITION =
  "transition-property: color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, translate, scale, rotate, filter, backdrop-filter; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms";

const FIXTURE = `
  <section id="fail">
    <button data-expect="transition-all:improve" style="transition: all 150ms">all</button>
    <div data-expect="transition-all:improve" style="transition: all 0.3s ease-in-out">card</div>
    <a data-expect="transition-all:improve" href="#" class="transition-all duration-200" style="transition-property: all; transition-duration: 200ms">link</a>
    <div data-expect="transition-all:improve" style="transition: opacity 0s, all 250ms">mixed</div>
    <div data-expect="transition-all:improve" style="transition-property: opacity, all; transition-duration: 100ms">repeat</div>
    <div data-expect="transition-all:improve" class="MuiButtonBase-root" style="transition: all 0.2s">
      <span data-expect="transition-all:improve" style="transition: all 0.2s">own inline transition</span>
    </div>
  </section>
  <section id="pass">
    <div>no transition</div>
    <div style="transition: all 0s">zero</div>
    <div style="transition: all 0s 200ms">delay only</div>
    <div style="transition-property: all; transition-duration: 0ms">zero ms</div>
    <button class="transition-colors" style="transition: color 150ms, background-color 150ms">colours</button>
    <button class="transition" style="${TW_TRANSITION}">tailwind transition</button>
    <div style="transition: opacity 200ms, transform 200ms">named</div>
    <div style="transition: all 0s, opacity 200ms">all at zero</div>
    <div style="transition-property: none; transition-duration: 300ms">none</div>
    <div style="transition: all 200ms; display: none">hidden</div>
  </section>
  <section id="tailwind">
    <style>.tw-all { transition-property: all; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms }</style>
    <a data-expect="transition-all:improve" href="#" class="tw-all">parent<span data-expect="transition-all:improve" class="tw-all">child with the same class</span></a>
  </section>
`;

const RULES = [transitionAll];

const places = (engine: Engine): Element[] => {
  const found = new Set([...engine.issues.values()].map((issue) => issue.el));

  return [...document.querySelectorAll("*")].filter((el) => found.has(el));
};

describe("transition-all", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags transition: all with a duration and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports one place for a global transition: all", async () => {
    document.body.innerHTML = `
      <style>#g, #g * { transition: all 200ms }</style>
      <section id="g"><div><p>one</p><p>two</p></div><button>three</button></section>
    `;

    engine = await audit("aa", RULES);

    expect(
      [...engine.issues.values()].map((issue) => issue.el.id)
    ).toStrictEqual(["g"]);
  });

  it.each([
    "* { transition: all 0.2s }",
    "*, *::before, *::after { transition: all 0.2s }",
    ":where(*) { transition: all 0.2s }",
    "@layer base { * { transition: all 0.2s } }",
    "@media screen { * { transition: all 0.2s } }",
  ])("reports a page-wide %s once, on the body", async (css) => {
    document.body.innerHTML = `
      <style>${css}</style>
      <main><div><p>one</p></div><button>two</button></main>
    `;

    engine = await audit("aa", RULES);

    expect(places(engine)).toStrictEqual([document.body]);
  });

  it("falls back to the parent's computed transition for unreadable sheets", async () => {
    const links = ["localhost", "127.0.0.1", "[::1]"]
      .filter((host) => host !== location.hostname)
      .map((host) => {
        const link = document.createElement("link");

        link.rel = "stylesheet";
        link.href = `${location.protocol}//${host}:${location.port}/packages/pomitka/test/transition-all.css?direct`;

        return link;
      });
    const loaded = links.map(
      async (link) =>
        await new Promise((resolve) => {
          link.addEventListener("load", resolve);
          link.addEventListener("error", resolve);
        })
    );

    document.head.append(...links);
    await Promise.all(loaded);

    document.body.innerHTML =
      "<main><div><p>one</p></div><button>two</button></main>";

    try {
      expect(getComputedStyle(document.body).transitionDuration).toBe("0.2s");

      engine = await audit("aa", RULES);

      expect(places(engine)).toStrictEqual([document.body]);
    } finally {
      for (const link of links) {
        link.remove();
      }
    }
  });

  it("reports a child whose parent names other properties", async () => {
    document.body.innerHTML = `
      <style>* { transition: all 0.2s } #d { transition: opacity 0.2s }</style>
      <div id="d" data-expect="transition-all:improve"><p data-expect="transition-all:improve">inside</p></div>
    `;

    engine = await audit("aa", RULES);

    expect(places(engine)).toStrictEqual([
      document.body,
      document.querySelector("#d p"),
    ]);
  });

  it("reports a child whose own rule differs from the universal one", async () => {
    document.body.innerHTML = `
      <style>#g, #g * { transition: all 200ms } #g .slow { transition: all 400ms }</style>
      <section id="g"><p>quiet</p><button class="slow">own</button></section>
    `;

    engine = await audit("aa", RULES);

    expect(places(engine)).toStrictEqual([
      document.querySelector("#g"),
      document.querySelector("#g .slow"),
    ]);
  });

  it("reports elements whose duration overrides the universal rule, and their children", async () => {
    document.body.innerHTML = `
      <style>*, ::before, ::after { transition: all 0.2s } .x { transition-duration: 0.3s }</style>
      <main><div class="x"><span>in</span></div><p>quiet</p></main>
    `;

    engine = await audit("aa", RULES);

    expect(places(engine)).toStrictEqual([
      document.body,
      document.querySelector(".x"),
      document.querySelector(".x span"),
    ]);
  });

  it("reports the top children of a .card * rule once each", async () => {
    document.body.innerHTML = `
      <style>.card * { transition: all 0.2s }</style>
      <div class="card"><p id="a">a</p><p id="b">b <span>c</span></p></div>
    `;

    engine = await audit("aa", RULES);

    expect(places(engine)).toStrictEqual([
      document.querySelector("#a"),
      document.querySelector("#b"),
    ]);
  });

  it("explains the problem without inventing a replacement", async () => {
    document.body.innerHTML = `
      <style>.cta { transition-property: all; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 0.15s } .cta:hover { background-color: #262626; box-shadow: 0 0 0 4px #e5e5e5 }</style>
      <a class="cta" href="#">Start for free</a>
    `;

    engine = await audit("aa", RULES);

    const [issue] = [...engine.issues.values()];

    if (!issue) {
      throw new Error("missing finding");
    }

    const card = transitionAll.card?.(issue);
    const fix = transitionAll.fix?.(issue);
    const text = JSON.stringify({ card, fix, help: transitionAll.meta.help });

    expect(card?.sheet).toStrictEqual([
      { kind: "code", sign: "-", text: "transition-property: all;" },
      {
        kind: "code",
        sign: "-",
        text: "transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);",
      },
      { kind: "code", sign: "-", text: "transition-duration: 0.15s;" },
      { kind: "note", text: "list only the properties that change" },
    ]);

    expect(fix).toStrictEqual({
      text: "list only the properties this element changes on hover, focus or open",
    });

    expect(text).not.toMatch(/opacity|transform|150ms/u);
    expect(transitionAll.meta.help).toMatch(/resize.*theme/u);
  });

  it.each([
    [
      '<div style="transition: opacity 1s, all 250ms">x</div>',
      ["transition: opacity 1s, all 250ms;"],
    ],
    [
      '<div style="transition: all 0.2s allow-discrete">x</div>',
      ["transition: all 0.2s allow-discrete;"],
    ],
    [
      '<style>div { transition: all 0.2s } .x { transition-duration: 0.3s }</style><div class="x">x</div>',
      ["transition-property: all;"],
    ],
  ])("shows the authored value for %s", async (html, lines) => {
    document.body.innerHTML = html;
    engine = await audit("aa", RULES);

    const [issue] = [...engine.issues.values()];

    if (!issue) {
      throw new Error("missing finding");
    }

    expect(
      transitionAll
        .card?.(issue)
        .sheet.filter((row) => row.kind === "code")
        .map((row) => row.text)
    ).toStrictEqual(lines);
  });

  it("follows transitions set from script", async () => {
    document.body.innerHTML = '<section><div id="t">box</div></section>';
    engine = await audit("aa", RULES);

    const box = document.querySelector<HTMLElement>("#t");

    if (!box) {
      throw new Error("missing fixture");
    }

    box.style.transition = "all 120ms";

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].map((i) => i.rule))
      .toStrictEqual(["transition-all"]);

    box.style.transition = "opacity 120ms";

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
