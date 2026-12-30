import { afterEach, describe, expect, it } from "vitest";

import { accessibleName } from "../src/core/accname";
import { imageAlt } from "../src/rules/image-alt";
import { name } from "../src/rules/name";
import { nested } from "../src/rules/nested";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const RULES = [name, imageAlt, nested];

const NAMES = `
  <section>
    <button data-expect="name:certain"></button>
    <button>save</button>
    <span id="hid" hidden>hidden text</span>
    <button aria-labelledby="hid">x</button>
    <input type="text" aria-label="email" />
    <label>city <input type="text" /></label>
    <input type="text" data-expect="name:certain" />
    <label for="s">pick</label><select id="s"><option>a</option></select>
    <select data-expect="name:certain"><option>a</option></select>
    <a href="#a" data-expect="name:certain"></a>
    <a href="#b" aria-label="search"><svg width="10" height="10"><path d="M0 0h10v10z"></path></svg></a>
    <details><summary>more</summary>text</details>
    <details><summary data-expect="name:certain"></summary>text</details>
    <div role="progressbar" data-expect="name:review"></div>
    <div role="tooltip" data-expect="name:review"></div>
    <button aria-label="close" data-expect="nested:review"><span role="button" tabindex="-1"></span></button>
    <div role="tab" tabindex="0" aria-label="t"><div role="checkbox"></div></div>
    <div aria-hidden="true"><button></button></div>
    <div inert><button></button></div>
    <div role="slider" tabindex="0" aria-valuenow="1" data-expect="name:certain"></div>
    <button role="presentation" data-expect="name:certain"></button>
    <iframe tabindex="-1" src="about:blank"></iframe>
    <iframe role="none" src="about:blank"></iframe>
  </section>
`;

const IMAGES = `
  <section>
    <img src="data:," data-expect="image-alt:certain" />
    <img src="data:," alt="" />
    <img src="data:," alt="logo" />
    <img src="data:," title="logo" />
    <input type="image" data-expect="image-alt:certain" />
    <input type="image" alt="go" />
    <div role="img" data-expect="image-alt:certain"></div>
    <svg role="img" width="10" height="10" data-expect="image-alt:certain"></svg>
    <svg role="img" width="10" height="10" aria-label="chart"></svg>
    <svg width="10" height="10"></svg>
    <button aria-label="Close"><svg role="img" width="10" height="10"></svg></button>
    <button aria-label="Search"><img src="data:," /></button>
    <div aria-hidden="true"><img src="data:," /></div>
    <img src="data:," role="presentation" tabindex="0" data-expect="image-alt:certain" />
    <img src="data:," role="presentation" />
  </section>
`;

const SELF_LABELED = `
  <button id="self-a" aria-labelledby="self-a file-a">Delete</button>
  <span id="file-a">file.txt</span>
  <button id="self-b" aria-label="Remove" aria-labelledby="self-b row-b">x</button>
  <span id="row-b">row 3</span>
  <button id="self-c" aria-labelledby="self-c">Only me</button>
  <button id="self-d" aria-labelledby="row-d self-d">Edit</button>
  <span id="row-d">Row <span aria-labelledby="self-d">inner</span></span>
`;

const nameOf = (id: string): string =>
  accessibleName(document.querySelector(`#${id}`) ?? document.body).name;

const NESTING = `
  <section>
    <a href="#a" data-expect="nested:review">go <button>x</button></a>
    <button data-expect="nested:certain">go <a href="#b">x</a></button>
    <a href="#c" data-expect="nested:review">go <span tabindex="0"></span></a>
    <a href="#d" data-expect="nested:review">go <button tabindex="-1">x</button></a>
    <button data-expect="nested:review">go <span role="checkbox"></span></button>
    <button aria-label="menu"><svg width="16" height="16"><line x2="16" tabindex="-1" /></svg></button>
    <button aria-label="zoom" data-expect="nested:review"><svg width="16" height="16"><g role="button" tabindex="-1"><rect width="8" height="8" /></g></svg></button>
    <button aria-label="map" data-expect="nested:certain"><svg width="16" height="16"><g tabindex="0"><rect width="8" height="8" /></g></svg></button>
    <p role="checkbox" aria-checked="false" tabindex="0" data-expect="nested:certain">agree to <a href="#terms">terms</a></p>
    <ul role="tablist"><li role="tab" data-expect="nested:certain"><a href="#t1">Tab 1</a></li></ul>
    <span role="img" aria-label="art" data-expect="nested:certain">art <a href="#art">link</a></span>
    <ul role="menu"><li role="menuitemcheckbox" aria-checked="true" data-expect="nested:certain"><input type="checkbox" aria-label="sort" checked> sort</li></ul>
    <ul role="menu"><li role="menuitemcheckbox" aria-checked="true"><input type="checkbox" role="none" disabled checked> sort</li></ul>
    <div role="listbox" aria-label="l"><div role="option" aria-selected="false">plain option</div></div>
    <div role="tablist"><div role="tab" aria-selected="true">plain tab</div><button>close</button></div>
    <a href="#e">go <button disabled>x</button></a>
    <a href="#f">go <span style="display: none"><button>x</button></span></a>
    <a href="#g">plain <span>text</span></a>
  </section>
`;

const GIF = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

const HIDDEN_PARTS = `
  <button id="hp-a" aria-labelledby="l1">x</button><span id="l1">Save <span hidden>draft</span></span>
  <label for="hp-b">Email <span style="display:none">secret</span></label><input id="hp-b" />
  <button id="hp-c" aria-labelledby="l2">x</button><span id="l2">Ship<span aria-hidden="true">*</span></span>
  <button id="hp-d" aria-labelledby="l3">x</button><span id="l3" hidden>Hidden whole <span hidden>draft</span></span>
`;

const IMAGE_BUTTONS = `
  <label>Search <input id="ib-a" type="image" src="${GIF}" alt="Go" /></label>
  <input id="ib-b" type="image" src="${GIF}" alt="Find" title="Tip" value="v" />
  <input id="ib-c" type="image" src="${GIF}" alt="Go" />
  <input id="ib-d" type="image" src="${GIF}" title="Tip" value="v" />
  <input id="ib-e" type="image" src="${GIF}" value="v" />
  <input id="ib-f" type="image" src="${GIF}" />
`;

const card = (key: string, rest = ""): string =>
  `<div role="button" tabindex="0" style="width: 80px; height: 80px"><img src="/__pomitka/hold/${key}" alt="Mega Sic Bo" style="visibility: hidden" ${rest}><span style="display: none">Mega Sic Bo</span></div>`;

describe("names rules", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("checks accessible names", async () => {
    document.body.innerHTML = NAMES;
    engine = await audit("aa", RULES);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("checks image alternatives", async () => {
    document.body.innerHTML = IMAGES;
    engine = await audit("aa", RULES);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports a combobox button named by nothing but its value (snap.com)", async () => {
    document.body.innerHTML = `
      <button type="button" role="combobox" aria-expanded="false" data-expect="name:certain">English (US)</button>
      <button type="button" role="combobox" aria-expanded="false" data-expect="name:certain"><span>English (US)</span></button>
      <button type="button" role="combobox" aria-expanded="false" aria-label="Language">English (US)</button>
      <label for="lang">Language</label><button id="lang" type="button" role="combobox" aria-expanded="false">English (US)</button>
      <button type="button" aria-haspopup="listbox">English (US)</button>`;

    engine = await audit("aa", [name]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("waits for the hidden image that names a card before it reports the card (girocerto.io)", async () => {
    const shown = `name-card-${crypto.randomUUID()}`;
    const stuck = `name-stuck-${crypto.randomUUID()}`;

    document.body.innerHTML = `
      ${card(shown, `onload="this.style.visibility = 'visible'"`)}
      <div role="button" tabindex="0" data-expect="name:review" style="width: 80px; height: 80px"><img data-src="/a.webp" alt="Blackjack" style="visibility: hidden"></div>
      <a href="/" data-expect="name:review" style="display: block; width: 80px; height: 80px"><img loading="lazy" alt="A page on refero.design" style="visibility: hidden"></a>
      <a href="/a" data-expect="name:certain" style="display: block; width: 80px; height: 80px"><img src="${GIF}" loading="lazy" alt="A loaded page" style="visibility: hidden"></a>
      <a href="/b" data-expect="name:review"><picture class="lazy"><data-src srcset="/caiacosmetics-se.jpg"></data-src><data-img src="/caiacosmetics-se.jpg" alt="A cream in a holiday setting"></data-img></picture></a>
      <a href="/c" data-expect="name:certain"><picture class="lazy"><data-img src="/caiacosmetics-se.jpg" alt=""></data-img></picture></a>
      <a href="/d" data-expect="name:review"><div class="lazyload-wrapper"><div class="lazyload-placeholder" style="height: 40px"></div></div></a>
      <a href="/e" data-expect="name:certain"><span class="icon lazy" data-bg="/icon.svg" style="display: block; height: 40px"></span></a>
      <a href="/i" data-expect="name:review" style="display: block"><div class="lazyload-placeholder" style="height: 40px"></div><noscript><img src="/x.jpg" alt="Shoes"></noscript></a>
      <a href="/k" data-expect="name:review" style="display: block"><div class="lazyload" style="height: 40px"><noscript><img src="/x.jpg" alt="Shoes"></noscript></div></a>
      <style>.ratio::before { content: ""; display: block; padding-top: 56% }</style>
      <a href="/l" data-expect="name:review" style="display: block; width: 80px"><div class="lazyload-placeholder ratio"></div></a>
      <a href="/mensxp-com" data-expect="name:review"><span class="lazy-load-wrapper" style="display: inline-block; width: 30px; height: 30px"><span class="" style="display: inline-block; width: 30px; height: 30px"></span></span></a>
      <style>.slot, .slot * { box-sizing: border-box; border: 0 solid }</style>
      <a href="/q" class="slot" data-expect="name:review"><span class="lazy not-loaded" style="display: inline-block; width: 30px; height: 30px"><span style="display: inline-block; width: 30px; height: 30px"></span></span></a>
      <a href="/r" class="slot" data-expect="name:review" style="display: block; width: 200px; height: 100px"><div class="lazyload-wrapper"><div></div></div></a>
      <a href="/n" data-expect="name:certain"><span class="lazy-nav" style="display: block; width: 24px"><span style="display: block; height: 3px; margin: 3px 0; background: #000"></span><span style="display: block; height: 3px; background: #000"></span></span></a>
      <a href="/o" data-expect="name:certain"><span class="lazy"><span style="display: inline-block; width: 12px; height: 12px; border: solid #000; border-width: 0 2px 2px 0"></span></span></a>
      <a href="/p" data-expect="name:certain"><span class="lazyloaded"><span style="display: inline-block; width: 30px; height: 30px"></span></span></a>
      <a href="/m" data-expect="name:certain"><span class="lazy-load-wrapper"><span class="icon" style="display: inline-block; width: 30px; height: 30px; background: #000"></span></span></a>
      <a href="/j" data-expect="name:certain"><span class="icon-lazy" style="display: block; width: 16px; height: 16px; background: #000; mask-image: linear-gradient(#000, #000)"></span></a>
      <a href="/g" data-expect="name:certain"><div class="lazyload" data-bgset="/x.jpg" style="height: 40px"></div></a>
      <a href="/h" data-expect="name:certain" style="display: block"><img src="${GIF}" alt="" width="40" height="40"><span class="lazy-placeholder"></span></a>
      <button data-expect="name:certain"><svg width="16" height="16"><path d="M0 0h16v16z"></path></svg><span class="lazy-spinner" style="display: none"></span></button>
      <a href="/f">Complaints book<span class="lazyload-placeholder"></span></a>
      <div role="button" tabindex="0" data-expect="name:certain" style="width: 80px; height: 80px"><img alt="Baccarat" style="visibility: hidden"></div>
      <div role="button" tabindex="0" data-expect="name:certain" style="width: 80px; height: 80px"><img src="${GIF}" alt="Roulette" style="visibility: hidden"></div>`;

    engine = await audit("aa", RULES);
    expect(mismatches(engine, "aa")).toStrictEqual([]);

    await fetch(`/__pomitka/release/${shown}`);

    const picture = document.querySelector("img");

    await expect.poll(() => picture?.complete).toBe(true);
    await engine.flushNow();
    expect(mismatches(engine, "aa")).toStrictEqual([]);

    document.body.innerHTML = card(stuck).replace(
      "<div ",
      '<div data-expect="name:certain" '
    );

    await engine.flushNow();
    expect(engine.issues.size).toBe(0);

    await fetch(`/__pomitka/release/${stuck}`);

    await expect
      .poll(async () => {
        await engine?.flushNow();

        return engine && mismatches(engine, "aa");
      })
      .toStrictEqual([]);
  });

  it("checks nested interactive elements", async () => {
    document.body.innerHTML = NESTING;
    engine = await audit("aa", RULES);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("names a control that lists itself in aria-labelledby", () => {
    document.body.innerHTML = SELF_LABELED;

    expect(nameOf("self-a")).toBe("Delete file.txt");
    expect(nameOf("self-b")).toBe("Remove row 3");
    expect(nameOf("self-c")).toBe("Only me");
    expect(nameOf("self-d")).toBe("Row inner Edit");
  });

  it("leaves out hidden parts of a visible label", () => {
    document.body.innerHTML = HIDDEN_PARTS;

    expect(nameOf("hp-a")).toBe("Save");
    expect(nameOf("hp-b")).toBe("Email");
    expect(nameOf("hp-c")).toBe("Ship");
    expect(nameOf("hp-d")).toBe("Hidden whole draft");
  });

  it("names image buttons from labels, alt and title", () => {
    document.body.innerHTML = IMAGE_BUTTONS;

    expect(
      ["ib-a", "ib-b", "ib-c", "ib-d", "ib-e", "ib-f"].map(nameOf)
    ).toStrictEqual(["Search", "Find", "Go", "Tip", "", ""]);
  });
});
