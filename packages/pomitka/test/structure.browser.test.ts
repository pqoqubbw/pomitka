import { afterEach, describe, expect, it } from "vitest";

import { dupId } from "../src/rules/dup-id";
import { lang } from "../src/rules/lang";
import { langValid } from "../src/rules/lang-valid";
import { list } from "../src/rules/list";
import { requiredParent } from "../src/rules/required-parent";
import { title } from "../src/rules/title";
import { zoom } from "../src/rules/zoom";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const ELEMENT_RULES = [list, dupId, requiredParent, langValid];

const DOCUMENT_RULES = [lang, title, zoom];

const FIXTURE = `
  <section>
    <div><li data-expect="list:certain">in a div</li></div>
    <ul><li>fine</li></ul>
    <ol data-expect="list:certain"><div>stray</div><li>fine</li></ol>
    <ul data-expect="list:review"><div style="display:contents"><li data-expect="list:review">wrapped</li></div></ul>
    <div role="list"><li>aria list</li></div>
    <div id="slotted-host"><li>slotted</li></div>
    <div><li id="owned-li">owned</li></div>
    <ul aria-owns="owned-li"></ul>
    <ul><li>item</li><script></script><template></template></ul>
    <ul><li>x</li><div aria-hidden="true">decoration</div></ul>
    <div aria-hidden="true"><li>hidden item</li></div>
  </section>
  <section>
    <span id="dup"></span><span id="dup"></span>
    <button aria-labelledby="dup" data-expect="dup-id:review">x</button>
    <span id="unique"></span>
    <button aria-labelledby="unique">x</button>
    <label for="dup" data-expect="dup-id:review">x</label>
  </section>
  <section>
    <div role="tab" data-expect="aria-parent:certain">alone</div>
    <div role="menu"><div role="tab" data-expect="aria-parent:certain">wrong</div></div>
    <div role="tablist"><div role="tab">ok</div></div>
    <div role="list"><div aria-live="polite"><div role="listitem" data-expect="aria-parent:review">live wrapper</div></div></div>
    <div role="tablist"><div><span role="tab">through generics</span></div></div>
    <div role="list"><div style="display:contents"><div role="listitem">contents</div></div></div>
    <ul role="menu"><li role="none"><a href="#a" role="menuitem">ok</a></li></ul>
    <ul role="menu"><li><a href="#b" role="menuitem">implicit li</a></li></ul>
    <div role="tablist" aria-owns="owned-tab"></div>
    <div role="tab" id="owned-tab">owned</div>
    <x-wrap><div role="tab">custom element</div></x-wrap>
    <div aria-busy="true"><div role="row">busy</div></div>
    <table><tr role="row"><td role="cell">a</td><th role="columnheader">b</th></tr></table>
    <div role="grid"><div role="rowgroup"><div role="row"><div role="gridcell">c</div></div></div></div>
    <div id="slot-tab-host"><div role="tab">slotted tab</div></div>
    <div aria-hidden="true"><div role="tab">hidden tab</div></div>
  </section>
  <section>
    <p lang="">empty is fine</p>
    <p lang="en-US">region</p>
    <p lang="zh-Hant-TW">script and region</p>
    <p lang="yue">three letters</p>
    <p lang="xx" data-expect="lang-valid:certain">unknown</p>
    <p lang="english" data-expect="lang-valid:certain">word</p>
    <p lang="en_US" data-expect="lang-valid:certain">underscore</p>
    <p>no lang</p>
  </section>
`;

const attachShadows = (): void => {
  const host = document.querySelector("#slotted-host");
  const tabHost = document.querySelector("#slot-tab-host");

  host?.attachShadow({ mode: "open" }).append(
    Object.assign(document.createElement("ul"), {
      innerHTML: "<slot></slot>",
    })
  );

  tabHost?.attachShadow({ mode: "open" }).append(
    Object.assign(document.createElement("div"), {
      innerHTML: "<slot></slot>",
      role: "tablist",
    })
  );
};

const setViewport = (content: string): void => {
  const meta = document.createElement("meta");

  meta.name = "viewport";
  meta.content = content;
  document.head.append(meta);
};

describe("structure rules", () => {
  let engine: Engine | null = null;
  const originalLang = document.documentElement.getAttribute("lang");
  const originalTitle = document.title;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();

    if (originalLang === null) {
      document.documentElement.removeAttribute("lang");
    } else {
      document.documentElement.lang = originalLang;
    }

    document.title = originalTitle;

    for (const meta of document.querySelectorAll('meta[name="viewport"]')) {
      meta.remove();
    }
  });

  const documentRules = async (): Promise<string[]> => {
    engine = await audit("aa", DOCUMENT_RULES);

    return [...engine.issues.values()]
      .filter((issue) => issue.el === document.documentElement)
      .map((issue) => `${issue.rule}:${issue.tier}`)
      .toSorted();
  };

  it("flags exactly the planted element problems", async () => {
    document.body.innerHTML = FIXTURE;
    attachShadows();
    engine = await audit("aa", ELEMENT_RULES);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("accepts a valid page", async () => {
    document.documentElement.lang = "en-US";
    document.title = "home";
    setViewport("width=device-width, initial-scale=1, maximum-scale=5");
    await expect(documentRules()).resolves.toStrictEqual([]);
  });

  it("flags a missing or empty page language", async () => {
    document.title = "home";
    document.documentElement.removeAttribute("lang");
    await expect(documentRules()).resolves.toStrictEqual(["lang:certain"]);
    engine?.stop();
    document.documentElement.lang = "";
    await expect(documentRules()).resolves.toStrictEqual(["lang:certain"]);
  });

  it("flags invalid page languages but accepts three-letter codes", async () => {
    document.title = "home";
    document.documentElement.lang = "xx";
    await expect(documentRules()).resolves.toStrictEqual(["lang:certain"]);
    engine?.stop();
    document.documentElement.lang = "yue";
    await expect(documentRules()).resolves.toStrictEqual([]);
  });

  it("flags a missing title", async () => {
    document.documentElement.lang = "en";
    document.title = "  ";
    await expect(documentRules()).resolves.toStrictEqual(["title:certain"]);
  });

  it("flags viewports that block zoom", async () => {
    document.documentElement.lang = "en";
    document.title = "home";
    setViewport("width=device-width, user-scalable=no");
    await expect(documentRules()).resolves.toStrictEqual(["zoom:certain"]);
    engine?.stop();
    document.head.querySelector('meta[name="viewport"]')?.remove();
    setViewport("width=device-width, maximum-scale=1.0");
    await expect(documentRules()).resolves.toStrictEqual(["zoom:certain"]);
  });
});
