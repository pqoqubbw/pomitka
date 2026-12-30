import { afterEach, describe, expect, it } from "vitest";

import type { Engine } from "../src/watch/engine";
import { audit, settled } from "./helpers";

const MARKUP = `
  <div aria-label="Size guide">text</div>
  <button aria-checked="true">Buy</button>
  <ul role="list"><li>one</li><div role="button" tabindex="0">two</div></ul>
  <div role="listitem">lost</div>
  <a href="/tab" role="tab">Tab</a>
  <h5>Fifth</h5>
  <input placeholder="Your name">
  <table><tr><td headers="none">1</td><th scope="wide">2</th></tr></table>
  <dl><p>stray</p><dt>term</dt><dd>text</dd></dl>
  <img alt="IMG_1234.jpg" width="40" height="40" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
  <p style="color: #111">Read <a href="/k" style="color: #333; text-decoration: none">the terms</a> first.</p>`;

let engine: Engine | null = null;

const found = (): string[] =>
  [
    ...new Set(
      [...(engine?.issues.values() ?? [])]
        .filter((issue) => issue.tier !== "improve")
        .map((issue) => issue.rule)
    ),
  ].toSorted();

describe("content nobody can reach", () => {
  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("mq.se reports only what an open drawer holds, never a closed inert one", async () => {
    document.body.innerHTML = `<main style="background: #fff"><h1>Shop</h1><div id="drawer" inert>${MARKUP}</div></main>`;
    engine = await audit("aa");

    expect(found()).toStrictEqual([]);

    const drawer = document.querySelector("#drawer");

    drawer?.removeAttribute("inert");
    await settled(engine);
    await engine.flushNow();

    expect(found()).toStrictEqual([
      "alt-text",
      "aria-allowed",
      "aria-children",
      "aria-parent",
      "aria-prohibited",
      "autocomplete-missing",
      "dl",
      "heading-order",
      "link-in-text",
      "placeholder-label",
      "td-headers",
      "th-scope",
    ]);

    drawer?.setAttribute("inert", "");
    await settled(engine);
    await engine.flushNow();

    expect(found()).toStrictEqual([]);
  });
});
