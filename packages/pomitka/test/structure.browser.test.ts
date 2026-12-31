import { afterEach, describe, expect, it, vi } from "vitest";

import { dupId } from "../src/rules/dup-id";
import { headingOrder } from "../src/rules/heading-order";
import { lang } from "../src/rules/lang";
import { langValid } from "../src/rules/lang-valid";
import { list } from "../src/rules/list";
import { requiredParent } from "../src/rules/required-parent";
import { title } from "../src/rules/title";
import { viewportFont } from "../src/rules/viewport-font";
import { zoom } from "../src/rules/zoom";
import { createEngine } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";
import { audit, isOwn, mismatches, settled } from "./helpers";

const POLL = { interval: 20, timeout: 5000 };

const ELEMENT_RULES = [list, dupId, requiredParent, langValid];

const DOCUMENT_RULES = [lang, title, zoom];

const FIXTURE = `
  <section>
    <div><li data-expect="list:certain">in a div</li></div>
    <ul><li>fine</li></ul>
    <ol data-expect="list:review"><div>stray</div><li>fine</li></ol>
    <ul data-expect="list:review"><div style="display:contents"><li>wrapped</li></div></ul>
    <ul data-expect="list:review"><div style="display:contents">stray</div></ul>
    <ul><div style="display:contents"><li data-expect="list:review"><i></i></li></div></ul>
    <ul data-expect="list:review"><x-row><li>one</li><li>two</li></x-row></ul>
    <ul><div><li></li><li></li></div></ul>
    <ul aria-owns="owned-li"><x-row><li data-expect="list:review">owner</li></x-row></ul>
    <div><x-list><li data-expect="list:review">custom list</li></x-list></div>
    <div role="list"><li>aria list</li></div>
    <ul data-expect="list:certain">Rex Mizrach</ul>
    <ul>Loose <li>fine</li></ul>
    <ul>Rex <span><x-items></x-items></span></ul>
    <ul aria-owns="owned-li">All: </ul>
    <ul aria-owns="gone" data-expect="list:certain">Ada Park</ul>
    <ul> · <!-- none --></ul>
    <ul style="display:none">undefined</ul>
    <ul role="group">text in a group</ul>
    <menu>text in a menu</menu>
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

  const fontFlags = async (): Promise<string[]> => {
    engine?.stop();
    engine = await audit("aa", [viewportFont]);

    return [...engine.issues.values()].map((issue) => issue.el.className);
  };

  it("flags exactly the planted element problems", async () => {
    document.body.innerHTML = FIXTURE;
    attachShadows();
    engine = await audit("aa", ELEMENT_RULES);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  const listTiers = (): string[] =>
    [...(engine?.issues.values() ?? [])].map(
      ({ el, tier }) => `${el.localName}:${tier}`
    );

  it("asks about items that sit in the shadow roots of a wrapped list", async () => {
    document.body.innerHTML =
      "<ul><div><x-item></x-item><x-item></x-item></div></ul>";

    for (const host of document.querySelectorAll("x-item")) {
      host.attachShadow({ mode: "open" }).innerHTML = "<li>One</li>";
    }

    engine = await audit("aa", [list]);

    expect(listTiers()).toStrictEqual(["li:review", "li:review"]);
  });

  it("asks about the items once their list takes other items over", async () => {
    document.body.innerHTML =
      '<ul><x-row><li>One</li></x-row></ul><p id="more">Two</p>';

    engine = await audit("aa", [list]);

    expect(listTiers()).toStrictEqual(["ul:review"]);

    document.querySelector("ul")?.setAttribute("aria-owns", "more");
    await engine.flushNow();

    await vi.waitFor(() => {
      expect(listTiers()).toStrictEqual(["li:review"]);
    });
  });

  it("asks about every item behind a wrapper once the list has no words left", async () => {
    document.body.innerHTML =
      '<ul><div style="display: contents"><li id="one">One</li><li id="two"><i></i></li></div></ul>';

    engine = await audit("aa", [list]);

    const asked = (): string[] =>
      [...(engine?.issues.values() ?? [])]
        .map((issue) => issue.el.id || issue.el.localName)
        .toSorted();

    expect(asked()).toStrictEqual(["ul"]);

    document.querySelector("#one")?.replaceChildren();

    await vi.waitFor(() => {
      expect(asked()).toStrictEqual(["one", "two"]);
    });
  });

  it("asks about a list only while a wrapper in it holds items", async () => {
    document.body.innerHTML =
      '<ul id="a" role="list"><div><b>Later</b></div></ul>';

    engine = await audit("aa", [list]);

    const live = engine;
    const wrapper = document.querySelector("#a > div");
    const rows = (): string[] =>
      [...live.issues.values()].map(({ el }) => el.localName);

    expect(rows()).toStrictEqual([]);

    wrapper?.insertAdjacentHTML("beforeend", "<li>One</li><li>Two</li>");

    await expect.poll(rows, POLL).toStrictEqual(["ul"]);

    for (const item of document.querySelectorAll("li")) {
      item.remove();
    }

    await expect.poll(rows, POLL).toStrictEqual([]);
  });

  it("softens its answer about an empty wrapper once items arrive in it", async () => {
    document.body.innerHTML = '<ul><div role="none"><b>Later</b></div></ul>';
    engine = await audit("aa", [list]);

    expect(listTiers()).toStrictEqual(["ul:certain"]);

    document
      .querySelector("ul > div")
      ?.insertAdjacentHTML("beforeend", "<li>One</li><li>Two</li>");

    await expect.poll(listTiers, POLL).toStrictEqual(["ul:review"]);
  });

  it("drops the question about a list once its wrapped items get a role", async () => {
    document.body.innerHTML = '<ul role="list"><div><li>One</li></div></ul>';
    engine = await audit("aa", [list]);

    const live = engine;

    expect(live.issues.size).toBe(1);

    document.querySelector("li")?.setAttribute("role", "listitem");

    await expect.poll(() => live.issues.size, POLL).toBe(0);
  });

  it("leaves the html lang to the document rule when the root is html", async () => {
    document.body.innerHTML =
      '<p>hello</p><p lang="xx" data-expect="lang-valid:certain">unknown</p>';

    document.documentElement.lang = "english";

    engine = createEngine({
      ignore: [],
      isOwn,
      root: document.documentElement,
      rules: [langValid],
      target: "aa",
    });

    const done = settled(engine);

    engine.start();
    await engine.flushNow();
    await done;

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

  it("is only sure about the last viewport meta, which browsers use", async () => {
    document.documentElement.lang = "en";
    document.title = "home";
    setViewport("width=device-width, user-scalable=no");
    setViewport("width=device-width, initial-scale=1");
    await expect(documentRules()).resolves.toStrictEqual(["zoom:review"]);
    engine?.stop();
    setViewport("width=device-width, maximum-scale=1");
    await expect(documentRules()).resolves.toStrictEqual(["zoom:certain"]);
  });

  it("suggests aria-level when the next heading level has no tag", async () => {
    document.body.innerHTML = `<h1>top</h1><h2>section</h2><h3>a</h3><h4>b</h4><h5>c</h5><h6>d</h6><div role="heading" aria-level="8">deep</div><h4>e</h4><h6>f</h6>`;
    engine = await audit("aa", [headingOrder]);

    const codes = [...engine.issues.values()]
      .map((issue) => headingOrder.fix?.(issue).code ?? "")
      .toSorted();

    expect(codes).toStrictEqual(["<h5>", 'aria-level="7"']);
  });

  it("rereads a stylesheet whose rules were swapped in place", async () => {
    const style = document.createElement("style");

    style.textContent = ".first { color: black } .second { color: black }";

    document.body.innerHTML =
      '<p class="first">first paragraph of text</p><p class="second">second paragraph of text</p>';

    document.body.append(style);

    await expect(fontFlags()).resolves.toStrictEqual([]);

    style.sheet?.deleteRule(1);
    style.sheet?.insertRule(".second { font-size: 3vw }", 1);

    await expect(fontFlags()).resolves.toStrictEqual(["second"]);
  });

  it("asks once about the elements one font-size declaration sets, and leaves ignored ones out (bestwaywholesale.co.uk)", async () => {
    document.body.innerHTML =
      '<style>.slide li { font-size: 2vw } .lead { font-size: 3vw }</style><ul class="slide"><li class="skipped" data-pomitka-ignore>One</li><li class="asked">Two</li><li class="more">Three</li><li class="more">Four</li></ul><p class="lead">Lead</p>';

    await expect(fontFlags()).resolves.toStrictEqual(["asked", "lead"]);

    expect(
      [...(engine?.issues.values() ?? [])].map(({ data }) => data?.others)
    ).toStrictEqual([2, 0]);
  });
});
