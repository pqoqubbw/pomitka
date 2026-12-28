import { afterEach, describe, expect, it } from "vitest";

import { targetBlank } from "../src/rules/target-blank";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const ICON =
  '<svg aria-hidden="true" class="lucide lucide-external-link h-4 w-4" viewBox="0 0 24 24"><path d="M15 3h6v6"/></svg>';

const FIXTURE = `
  <section lang="en" id="fail">
    <a data-expect="target-blank:certain" href="https://example.com" target="_blank">Docs</a>
    <a data-expect="target-blank:certain" href="/docs" target="_BLANK" rel="noopener noreferrer">Docs</a>
    <a data-expect="target-blank:certain" href="https://example.com" target="_blank" class="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">GitHub ${ICON}</a>
    <a data-expect="target-blank:certain" href="https://example.com" target="_blank" class="MuiLink-root MuiTypography-root">Read more</a>
    <a data-expect="target-blank:certain" href="https://example.com" target="_blank" aria-label="GitHub">${ICON}</a>
    <div lang="en-GB"><a data-expect="target-blank:certain" href="https://example.com" target="_blank">Shop</a></div>
  </section>
  <section lang="en" id="other-tip">
    <a data-expect="target-blank:certain" href="https://example.com" target="_blank" class="tip" data-tip="Copy">Docs</a>
  </section>
  <section lang="en" id="pass">
    <a href="https://example.com" target="_blank">Docs <span class="sr-only">(opens in a new tab)</span></a>
    <a href="https://example.com" target="_blank" aria-label="GitHub, opens in new window">${ICON}</a>
    <a href="https://example.com" target="_blank">Docs (new tab)</a>
    <a href="https://example.com" target="_blank">Docs (opens in a separate window)</a>
    <a href="https://example.com" target="_blank">Docs, in another tab</a>
    <a href="https://example.com" target="_blank" title="Opens in a new tab">Docs</a>
    <a href="https://example.com" target="_blank" aria-describedby="newtab">Docs</a>
    <style>.tip::after { content: attr(data-tip); display: none } .tip:focus::after { display: block }</style>
    <a href="https://example.com" target="_blank" class="tip" data-tip="Opens in a new tab">Docs</a>
    <style>.quoted::after { content: open-quote "Opens in a new tab" close-quote; display: none } .quoted:focus::after { display: block }</style>
    <a href="https://example.com" target="_blank" class="quoted">Docs</a>
    <span id="newtab" hidden>Opens a new window</span>
    <a href="https://example.com" target="_self">Docs</a>
    <a href="https://example.com" target="frame">Docs</a>
    <a href="https://example.com">Docs</a>
    <a target="_blank">No href</a>
    <a href="/report.pdf" target="_blank" download>Report</a>
    <a href="mailto:hi@example.com" target="_blank">Email us</a>
    <a href="tel:+100" target="_blank">Call</a>
    <a href="javascript:void(0)" target="_blank">Script</a>
    <form target="_blank" action="/x"><button>Send</button></form>
    <div lang="de"><a href="https://example.com" target="_blank">Dokumentation</a></div>
    <div lang=""><a href="https://example.com" target="_blank">Unknown</a></div>
  </section>
  <section id="no-lang">
    <a href="https://example.com" target="_blank">No language</a>
  </section>
`;

const RULES = [targetBlank];

describe("target-blank", () => {
  let engine: Engine | null = null;
  const originalLang = document.documentElement.getAttribute("lang");

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();

    if (originalLang === null) {
      document.documentElement.removeAttribute("lang");
    } else {
      document.documentElement.lang = originalLang;
    }
  });

  it("flags new-tab links whose name does not say so", async () => {
    document.documentElement.removeAttribute("lang");
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("stays silent at AA, where 3.2.5 does not apply", async () => {
    document.documentElement.removeAttribute("lang");
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(engine.issues.size).toBe(0);
  });

  it("clears when the name starts saying new tab", async () => {
    document.documentElement.lang = "en";
    document.body.innerHTML = `<section><a id="l" href="https://example.com" target="_blank">Docs</a></section>`;
    engine = await audit("aaa", RULES);

    expect(engine.issues.size).toBe(1);

    document
      .querySelector("#l")
      ?.setAttribute("aria-label", "Docs, opens in a new tab");

    await expect.poll(() => engine?.issues.size).toBe(0);
  });
});
