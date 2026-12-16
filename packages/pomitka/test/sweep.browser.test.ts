import { afterEach, describe, expect, it } from "vitest";

import { trackHosts } from "../src/live/hosts";
import { contrast } from "../src/rules/contrast";
import { name } from "../src/rules/name";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";

const BAR =
  '<div style="background: #5c2d91; padding: 12px"><slot></slot></div>';

const hostOf = (
  mode: ShadowRootMode,
  shadow: string
): CustomElementConstructor =>
  class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode }).innerHTML = shadow;
    }
  };

const WA_BUTTON = `<style>
  :host { display: inline-block; }
  .button { display: inline-flex; padding: 0 16px; border: 1px solid transparent; border-radius: 2px; font-weight: 500; line-height: 41px; background-color: var(--fill); color: var(--on); }
  :host([appearance="outlined"]) .button { border-color: rgb(126, 144, 255); background-color: transparent; color: rgb(71, 56, 252); }
</style><a part="base" class="button" href="#w"><slot name="start"></slot><slot></slot><slot name="end"></slot></a>`;

trackHosts();
customElements.define("sweep-open-bar", hostOf("open", BAR));
customElements.define("sweep-closed-bar", hostOf("closed", BAR));
customElements.define("sweep-wa-button", hostOf("open", WA_BUTTON));
customElements.define("sweep-closed-button", hostOf("closed", WA_BUTTON));

customElements.define(
  "sweep-veiled-button",
  hostOf(
    "open",
    '<a href="#v" style="position: relative; display: inline-block; padding: 4px; background: rgb(255, 255, 255); color: rgb(51, 51, 51); font: 16px sans-serif"><slot></slot><span style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.7)"></span></a>'
  )
);

customElements.define(
  "sweep-scroll-veil",
  hostOf(
    "open",
    '<div style="height: 60px; overflow: auto; background: rgb(255, 255, 255); color: rgb(51, 51, 51); font: 16px sans-serif"><div style="position: relative; height: 200px; padding: 4px"><slot></slot><div style="position: absolute; top: 0; left: 0; width: 300px; height: 30px; background: rgba(0, 0, 0, 0.7)"></div></div></div>'
  )
);

customElements.define(
  "sweep-sticky-slot",
  hostOf(
    "open",
    '<div style="height: 80px; overflow: auto; background: rgb(255, 255, 255); font: 16px sans-serif"><div style="position: sticky; top: 0; color: rgb(51, 51, 51)"><slot></slot></div><div style="height: 30px"></div><div style="position: relative; z-index: 2; height: 30px; background: rgba(0, 0, 0, 0.8)"></div><div style="height: 300px"></div></div>'
  )
);

const WA = `
  <style>.lede::first-line { font-weight: 600 }</style>
  <section style="font: 16px / 24px sans-serif">
    <p class="lede">Pick a plan</p>
    <article style="padding: 40px; background: rgb(255, 255, 255); color: rgb(19, 22, 67)">
      <sweep-wa-button appearance="outlined"> Start free →
</sweep-wa-button>
    </article>
    <article style="padding: 40px; background: rgb(53, 36, 199); color: rgb(245, 245, 244)">
      <sweep-wa-button data-expect="contrast:certain" style="--fill: rgb(0, 184, 255); --on: rgb(250, 250, 249)"> Start free →
</sweep-wa-button>
    </article>
    <aside style="padding: 24px; background: rgb(255, 255, 255); color: rgb(19, 22, 67)">
      <sweep-wa-button data-expect="contrast:certain" style="--fill: rgb(91, 101, 255); --on: rgb(250, 250, 249)">
Get started →
</sweep-wa-button>
      <sweep-wa-button style="--fill: rgb(53, 36, 199); --on: rgb(250, 250, 249)">Talk to sales</sweep-wa-button>
      <sweep-closed-button data-expect="contrast:review" style="--fill: rgb(0, 184, 255); --on: rgb(250, 250, 249)">Book a demo</sweep-closed-button>
    </aside>
  </section>
`;

const SLOTS = `
  <section style="background: #fff">
    <sweep-open-bar><p style="color: rgb(244 250 253)">light text on the purple bar</p></sweep-open-bar>
    <sweep-open-bar><p data-expect="contrast:certain" style="color: #333">dark text on the purple bar</p></sweep-open-bar>
    <sweep-closed-bar><p data-expect="contrast:review" style="color: rgb(244 250 253)">light text in a closed bar</p></sweep-closed-bar>
  </section>
`;

const INLINE_BLOCK = REPLAYS ? "contrast:certain" : "contrast:review";

const INLINE = `
  <section>
    <div style="background: #22252b; padding: 16px">
      <code style="background: #ebeef2"><pre style="color: #bec4cc; margin: 0">ember install ember-concurrency</pre></code>
      <code style="background: #ebeef2"><div style="display: contents"><pre style="color: #bec4cc; margin: 0">inside display contents</pre></div></code>
      <code style="padding: 4px; background: #ebeef2; font: 16px/24px sans-serif"><span data-expect="${INLINE_BLOCK}" style="display: inline-block; color: #bec4cc">inline block</span></code>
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

  it("leaves slotted text in a closed shadow root to review when the page has no other shadow host", async () => {
    document.body.innerHTML = `<section style="background: #fff"><div id="closed-card"><p data-expect="contrast:review" style="color: #ddd">light text in a closed card</p><p data-expect="contrast:review" style="color: #ddd; mix-blend-mode: screen">screened text in a closed card</p></div></section>`;

    document
      .querySelector("#closed-card")
      ?.attachShadow({ mode: "closed" })
      .append(
        document
          .createRange()
          .createContextualFragment(
            '<div style="background: #000; padding: 20px"><slot></slot></div>'
          )
      );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("rechecks slotted text once its host is upgraded with a closed shadow root", async () => {
    const tag = `sweep-late-bar-${crypto.randomUUID()}`;

    document.body.innerHTML = `<section style="background: #fff"><${tag}><p data-expect="contrast:review" style="color: #ddd; mix-blend-mode: screen">screened text in a late bar</p></${tag}></section>`;
    const audited = await audit("aa", [contrast]);

    engine = audited;

    customElements.define(
      tag,
      hostOf(
        "closed",
        '<div style="background: #000; padding: 20px"><slot></slot></div>'
      )
    );

    await expect.poll(() => mismatches(audited, "aa")).toStrictEqual([]);
  });

  it("leaves slotted text in a closed shadow root on a plain element to review", async () => {
    document.body.innerHTML = `${SLOTS}<section style="background: #fff"><div id="closed-div"><p data-expect="contrast:review" style="color: #ddd">light text in a closed div</p></div></section>`;

    document
      .querySelector("#closed-div")
      ?.attachShadow({ mode: "closed" })
      .append(
        document
          .createRange()
          .createContextualFragment(
            '<div style="background: #000; padding: 20px"><slot></slot></div>'
          )
      );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads slotted button text with the color and fill of the shadow part that paints it", async () => {
    document.body.innerHTML = WA;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("counts painters inside the shadow tree over slotted host text as cover", async () => {
    document.body.innerHTML = `<section>
      <sweep-veiled-button data-expect="contrast:review">Start free</sweep-veiled-button>
      <sweep-scroll-veil data-expect="contrast:review">Label in a shadow scroller</sweep-scroll-veil>
      <sweep-sticky-slot data-expect="contrast:review">Sticky label over a dark band</sweep-sticky-slot>
    </section>`;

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

    const sheet = document.body.querySelector("style")?.sheet;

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
