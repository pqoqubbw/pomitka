import { afterEach, describe, expect, it } from "vitest";

import { textSpacing } from "../src/rules/text-spacing";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const LONG =
  "a paragraph long enough to wrap onto a second line inside its narrow box";

const FIXTURE = `
  <section style="width:220px;font-size:16px">
    <p style="letter-spacing:0.05em !important" data-expect="spacing:certain">${LONG}</p>
    <p style="word-spacing:0 !important" data-expect="spacing:certain">${LONG}</p>
    <p style="line-height:1.2 !important" data-expect="spacing:certain">${LONG}</p>
    <p style="letter-spacing:0.05em">not important, readers can override it</p>
    <p style="letter-spacing:0.12em !important">at the threshold</p>
    <p style="letter-spacing:0.2em !important">above the threshold</p>
    <p style="line-height:1 !important">one short line</p>
    <p style="line-height:1.2 !important;white-space:nowrap">${LONG}</p>
    <p style="letter-spacing:0 !important" lang="ar">مرحبا بالعالم وهذا نص عربي طويل</p>
    <p style="word-spacing:0 !important" lang="ja">日本語の文章はスペースを使いません</p>
    <div style="letter-spacing:0 !important"><span>text only in a child</span></div>
    <p style="letter-spacing:0 !important;display:none">hidden</p>
    <p style="line-height:normal !important" data-expect="spacing:certain">${LONG}</p>
    <p style="letter-spacing:0.1em"><span style="letter-spacing:inherit !important">inherits a value the reader can still override</span></p>
    <p style="line-height:1.2"><span style="display:block;line-height:unset !important">${LONG}</span></p>
    <p style="position:absolute;top:-999em;letter-spacing:0.1em !important">moved offscreen</p>
  </section>
`;

describe("text spacing", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags !important spacing below the thresholds and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", [textSpacing]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
