import { afterEach, describe, expect, it } from "vitest";

import { trackHosts } from "../src/live/focus-style";
import { contrast } from "../src/rules/contrast";
import { name } from "../src/rules/name";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const BAR =
  '<div style="background: #5c2d91; padding: 12px"><slot></slot></div>';

const barOf = (mode: ShadowRootMode): CustomElementConstructor =>
  class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode }).innerHTML = BAR;
    }
  };

trackHosts();
customElements.define("sweep-open-bar", barOf("open"));
customElements.define("sweep-closed-bar", barOf("closed"));

const SLOTS = `
  <section style="background: #fff">
    <sweep-open-bar><p style="color: rgb(244 250 253)">light text on the purple bar</p></sweep-open-bar>
    <sweep-open-bar><p data-expect="contrast:certain" style="color: #333">dark text on the purple bar</p></sweep-open-bar>
    <sweep-closed-bar><p data-expect="contrast:review" style="color: rgb(244 250 253)">light text in a closed bar</p></sweep-closed-bar>
  </section>
`;

const INLINE = `
  <section>
    <div style="background: #22252b; padding: 16px">
      <code style="background: #ebeef2"><pre style="color: #bec4cc; margin: 0">ember install ember-concurrency</pre></code>
      <code style="background: #ebeef2"><div style="display: contents"><pre style="color: #bec4cc; margin: 0">inside display contents</pre></div></code>
      <code style="background: #ebeef2"><span data-expect="contrast:review" style="display: inline-block; color: #bec4cc">inline block</span></code>
      <code data-expect="contrast:certain" style="background: #ebeef2; color: #bec4cc">text in the inline itself</code>
      <span style="background: #ebeef2"><em data-expect="contrast:certain" style="color: #bec4cc">nested inline</em></span>
    </div>
  </section>
`;

const USE = `
  <svg style="display: none">
    <symbol id="sweep-titled" viewBox="0 0 10 10"><title>search</title><circle cx="5" cy="5" r="4"></circle></symbol>
    <symbol id="sweep-bare" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"></circle></symbol>
  </svg>
  <section>
    <button data-expect="name:review"><svg width="16" height="16"><use href="#sweep-titled"></use></svg></button>
    <button data-expect="name:review"><svg width="16" height="16"><use href="sprite.svg#search"></use></svg></button>
    <button data-expect="name:certain"><svg width="16" height="16"><use href="#sweep-bare"></use></svg></button>
    <button data-expect="name:certain"><svg width="16" height="16"><use href="#sweep-missing"></use></svg></button>
    <button><svg width="16" height="16" aria-label="search"><use href="#sweep-bare"></use></svg></button>
  </section>
`;

describe("sweep regressions", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("reads the background a shadow root paints behind slotted text", async () => {
    document.body.innerHTML = SLOTS;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("ignores an inline background behind a block inside it", async () => {
    document.body.innerHTML = INLINE;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("sees a ::first-line rule inserted into a sheet it already read", async () => {
    document.body.innerHTML = `<style>.sweep-quiet { margin: 0 }</style><section><p id="grey" style="color: rgb(150 150 150)">grey text on white</p></section>`;
    engine = await audit("aa", [contrast]);

    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])].map((issue) => issue.tier);

    expect(tiers()).toStrictEqual(["certain"]);

    const sheet = document.querySelector("style")?.sheet;

    sheet?.insertRule(
      "#grey::first-line { color: rgb(20 20 20) }",
      sheet.cssRules.length
    );

    document.querySelector("#grey")?.setAttribute("title", "changed");

    await expect.poll(tiers).toStrictEqual(["review"]);
  });

  it("leaves a name that may come from a use reference to review", async () => {
    document.body.innerHTML = USE;
    engine = await audit("aa", [name]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
