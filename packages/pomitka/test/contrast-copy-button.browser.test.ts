import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const FAIL = "contrast:certain";

const ASK = "contrast:review";

const token = (expects: string, width: number, color = "#032f62"): string =>
  `<span data-expect="${expects}" style="display: inline-block; width: ${width}px; text-align: right; color: ${color}">token</span>`;

const GAP = '<span style="display: inline-block; width: 60px"></span>';

const block = (line: string, button: string, more = "overflow: auto"): string =>
  `<div style="position: relative; width: 300px; background: #fff">
    <div style="${more}; height: 200px"><pre style="width: max-content; margin: 0; padding: 12px; font: 13px/22px monospace">${line}</pre></div>
    <button type="button" aria-label="Copy" style="position: absolute; top: 4px; right: 4px; height: 30px; border: 0; background: rgba(255, 255, 255, 0.8); ${button}"></button>
  </div>`;

const TOKENS = token("", 200) + token("", 160) + token(FAIL, 160, "#999");

describe("code that scrolls under a copy button", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    {
      html: block(TOKENS + GAP, "width: 40px"),
      name: "judges a token by the place where it is clear of the button",
    },
    {
      html: block(`${TOKENS}${GAP}\n`.repeat(20), "width: 40px"),
      name: "judges every line of long code (coss.com)",
    },
    {
      html: block(token("", 200) + token(ASK, 80), "width: 40px"),
      name: "asks about the last token, which ends under the button",
    },
    {
      html: block(token(ASK, 200) + token(ASK, 160), "width: 270px"),
      name: "asks about a token that has no room beside a wide button",
    },
    {
      html: block(
        token("", 200) + token(ASK, 80) + GAP,
        "width: 40px",
        "overflow: hidden"
      ),
      name: "asks about a token the reader cannot scroll to",
    },
  ])("$name", async ({ html }) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("looks through a wrapper that could scroll but has no room to", async () => {
    document.body.innerHTML = block(
      `${TOKENS}${GAP}\n`.repeat(20),
      "width: 40px"
    )
      .replace(
        '<div style="overflow: auto; height: 200px">',
        '<div style="overflow: auto; height: 200px"><div style="overflow: auto; height: 200px">'
      )
      .replace("</pre></div>", "</pre></div></div>");

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps the answers after the code scrolls", async () => {
    document.body.innerHTML = block(TOKENS + GAP, "width: 40px");
    document.querySelector("pre")?.parentElement?.scrollTo(100, 0);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
