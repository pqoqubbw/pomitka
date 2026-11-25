import { afterEach, describe, expect, it } from "vitest";

import { cursorLink } from "../src/rules/cursor-link";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FIXTURE = `
  <section id="fail">
    <a data-expect="cursor-link:improve" href="/a" style="cursor: default">default</a>
    <a data-expect="cursor-link:improve" href="/b" style="cursor: text">text</a>
    <a data-expect="cursor-link:improve" href="/c" class="cursor-default text-sm underline" style="cursor: default">tailwind</a>
    <a data-expect="cursor-link:improve" href="/d" role="link" style="cursor: default">role link</a>
    <a data-expect="cursor-link:improve" href="/e" aria-current="false" style="cursor: default">not current</a>
  </section>
  <section id="pass">
    <a href="/f">plain</a>
    <a href="/g" style="cursor: pointer">pointer</a>
    <a href="/h" style="cursor: auto">auto</a>
    <div style="cursor: default"><a href="/i">inside default</a></div>
    <div style="cursor: text"><a href="/j">inside text</a></div>
    <a href="/k" style="cursor: help">help</a>
    <a href="/l" style="cursor: not-allowed" aria-disabled="true">disabled</a>
    <a href="/m" aria-disabled="true" style="cursor: default">aria-disabled</a>
    <a href="/n" aria-current="page" class="cursor-default" style="cursor: default">current page</a>
    <a href="/o" role="tab" style="cursor: default">tab</a>
    <a href="/p" style="cursor: default; pointer-events: none">inert link</a>
    <a style="cursor: default">no href</a>
    <a name="anchor" style="cursor: text">named anchor</a>
    <a class="MuiLink-root MuiTypography-root" href="/q" style="cursor: pointer">mui</a>
    <a href="/r" style="cursor: default; display: none">hidden</a>
    <div class="tiptap ProseMirror" contenteditable="true" style="cursor: text"><p>see <a href="/t" rel="noopener" style="cursor: text">docs</a> and <a href="/u" style="cursor: default">more</a></p></div>
    <div contenteditable="plaintext-only"><a href="/v" style="cursor: default">plain</a></div>
    <a href="/w" contenteditable="true" style="cursor: text">editable link</a>
    <svg width="40" height="20"><a href="/s" style="cursor: default"><text x="0" y="15">svg</text></a></svg>
  </section>
`;

const RULES = [cursorLink];

describe("cursor-link", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags links with a plain cursor and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("follows the cursor set from script", async () => {
    document.body.innerHTML = '<section><a id="l" href="/x">link</a></section>';
    engine = await audit("aa", RULES);

    const link = document.querySelector<HTMLElement>("#l");

    if (!link) {
      throw new Error("missing fixture");
    }

    link.style.cursor = "default";

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].map((i) => i.data))
      .toStrictEqual([{ cursor: "default" }]);

    link.style.cursor = "";

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
