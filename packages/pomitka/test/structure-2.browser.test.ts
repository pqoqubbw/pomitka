import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { ariaChildren } from "../src/rules/aria-children";
import { autocomplete } from "../src/rules/autocomplete";
import { bodyHidden } from "../src/rules/body-hidden";
import { dl } from "../src/rules/dl";
import { emptyHeading, RETYPE_MS } from "../src/rules/empty-heading";
import { marquee } from "../src/rules/marquee";
import { metaRefresh } from "../src/rules/meta-refresh";
import { tdHeaders } from "../src/rules/td-headers";
import type { Issue, RuleContext, Target } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const MARQUEE_WAIT_MS = 12_000;

const AUTOCOMPLETE_FIXTURE = `
  <section>
    <input autocomplete="email work" data-expect="autocomplete:certain">
    <input autocomplete="home name" data-expect="autocomplete:certain">
    <input autocomplete="given_name" data-expect="autocomplete:certain">
    <input autocomplete="givenName" data-expect="autocomplete:certain">
    <input autocomplete="postalcode" data-expect="autocomplete:certain">
    <input autocomplete="tel_national" data-expect="autocomplete:certain">
    <input autocomplete="street-adress" data-expect="autocomplete:certain">
    <input autocomplete="webauthn" data-expect="autocomplete:certain">
    <input autocomplete="shipping section-a street-address" data-expect="autocomplete:certain">
    <input autocomplete="username email" data-expect="autocomplete:certain">
    <input autocomplete="email webauthn username" data-expect="autocomplete:certain">
    <select autocomplete="Country_Name" data-expect="autocomplete:certain"><option>a</option></select>
    <textarea autocomplete="streetaddress" data-expect="autocomplete:certain"></textarea>
    <input autocomplete="phone" data-expect="autocomplete:review">
    <input autocomplete="emial" data-expect="autocomplete:review">
    <input autocomplete="address-line4" data-expect="autocomplete:review">
    <input autocomplete="date" data-expect="autocomplete:review">
    <input autocomplete="text" data-expect="autocomplete:review">
    <input autocomplete="test" data-expect="autocomplete:review">
    <input autocomplete="shipping" data-expect="autocomplete:review">
    <input autocomplete="Email">
    <input autocomplete="nope">
    <input autocomplete="off">
    <input autocomplete="on">
    <input autocomplete="none">
    <input autocomplete="chrome-off">
    <input autocomplete="new-email">
    <input autocomplete="new-password">
    <input autocomplete="one-time-code">
    <input autocomplete="section-x billing work tel">
    <input autocomplete="username webauthn">
    <input autocomplete="  ">
    <input type="tel" autocomplete="email">
    <input type="number" autocomplete="email" data-expect="autocomplete:certain">
    <input type="email" autocomplete="tel" data-expect="autocomplete:certain">
    <input type="number" autocomplete="postal-code">
    <input type="email" autocomplete="username">
    <input disabled autocomplete="emial">
    <input disabled autocomplete="given_name">
    <fieldset disabled><input autocomplete="given_name"></fieldset>
    <input readonly autocomplete="given_name">
    <input type="hidden" autocomplete="xx">
    <input type="submit" autocomplete="given_name">
    <input type="checkbox" autocomplete="given_name">
    <input style="display:none" autocomplete="given_name">
    <div hidden><input autocomplete="given_name"></div>
    <select autocomplete="country"><option>a</option></select>
    <textarea autocomplete="street-address"></textarea>
    <div autocomplete="given_name">not a field</div>
  </section>
`;

const HEADERS_FIXTURE = `
  <section>
    <span id="dup-h"></span>
    <table>
      <tr><th id="h">H</th><th id="h2">H2</th><td id="d">D</td></tr>
      <tr>
        <td headers="nope" data-expect="td-headers:certain">1</td>
        <td headers="other-h" data-expect="td-headers:certain">2</td>
        <td id="c" headers="c" data-expect="td-headers:certain">3</td>
        <td headers="h nope" data-expect="td-headers:review">4</td>
        <td id="c2" headers="h c2" data-expect="td-headers:review">5</td>
        <td headers="">6</td>
        <td headers="d">7</td>
        <td headers=" h  h2 ">8</td>
        <th headers="h">9</th>
        <td headers="dup-h-cell">10</td>
        <td><table><tr><td headers="h" data-expect="td-headers:certain">nested</td></tr></table></td>
      </tr>
      <tr><td id="dup-h-cell">x</td><td><span id="inner-span">s</span></td><td headers="inner-span" data-expect="td-headers:certain">11</td></tr>
    </table>
    <table><tr><th id="other-h">other</th></tr></table>
    <table role="presentation"><tr><td headers="nope">layout</td></tr></table>
    <table role="none"><tr><td headers="nope">layout</td></tr></table>
    <table style="display:none"><tr><td headers="nope">hidden</td></tr></table>
    <table aria-hidden="true"><tr><td headers="nope">aria hidden</td></tr></table>
    <table><tr><th id="dup-h">dup</th></tr><tr><td headers="dup-h">dup ok</td></tr></table>
    <table role="grid"><tr><th id="g">G</th></tr><tr><td headers="ghost" data-expect="td-headers:certain">grid</td></tr></table>
  </section>
`;

const CHILDREN_FIXTURE = `
  <section>
    <div role="tablist" data-expect="aria-children:review"><div role="tab">A</div><button>+</button></div>
    <div role="list" data-expect="aria-children:certain"><a href="#x">x</a></div>
    <div role="listbox" data-expect="aria-children:review"><div><div role="option">a</div></div><div role="tab">t</div></div>
    <div role="menu" data-expect="aria-children:review"><div role="menuitem">a</div><div role="option">b</div></div>
    <div role="tree" data-expect="aria-children:certain"><div role="listitem">x</div></div>
    <div role="grid" data-expect="aria-children:review"><div role="row"><div role="gridcell">a</div></div><div role="cell">loose</div></div>
    <div role="row" data-expect="aria-children:review"><input type="checkbox" aria-label="pick"><div role="gridcell">a</div></div>
    <div role="menu" aria-owns="owned-link" data-expect="aria-children:review"><div role="menuitem">a</div></div>
    <a id="owned-link" href="#o">owned</a>
    <div role="menu"><div role="menuitem">a</div><div role="separator"></div><div role="group"><div role="menuitemcheckbox" aria-checked="false">c</div></div></div>
    <div role="menubar"><hr><div role="menuitem">a</div></div>
    <div role="listbox"></div>
    <div role="list"></div>
    <div role="listbox" aria-busy="true"><a href="#b">busy</a></div>
    <div aria-busy="true"><div role="list"><a href="#bb">busy ancestor</a></div></div>
    <div role="listbox"><div><div role="option">a</div></div><div role="group"><div role="option">b</div></div></div>
    <div role="list"><a href="#h" aria-hidden="true" tabindex="-1">x</a></div>
    <div role="list"><div style="display:contents"><div role="listitem">contents</div></div></div>
    <div role="list"><span hidden><a href="#hid">hidden</a></span></div>
    <div role="list" style="display:none"><a href="#n">x</a></div>
    <div role="list" data-expect="aria-children:review">just text <span>and a span</span></div>
    <div role="list" data-expect="aria-children:review"><span>Item 1</span></div>
    <div role="grid"><div role="row" data-expect="aria-children:review"><span>Item 1</span></div></div>
    <div role="menu" data-expect="aria-children:review"><div role="group"><span role="menuitem">a</span><div role="group"><span role="treeitem">b</span></div></div></div>
    <select role="menu" aria-label="m" data-expect="aria-children:review"><option>a</option><option>b</option></select>
    <div role="menu"><div role="group"><div>Label</div><div role="menuitem">a</div><div role="group"><div role="menuitemradio" aria-checked="true">r</div></div></div></div>
    <div role="listbox"><div>No results</div></div>
    <div role="listbox"><div role="group"><div role="presentation">Fruit</div><div role="option">apple</div></div></div>
    <ul role="list"><li>a</li><div><li>b</li></div></ul>
    <ul role="menu"><li role="none"><a href="#m" role="menuitem">ok</a></li></ul>
    <div role="table"><div role="rowgroup"><div role="row"><span role="cell">x</span><span role="columnheader">y</span></div></div></div>
    <table role="grid"><caption>c</caption><colgroup><col></colgroup><thead><tr><th>h</th></tr></thead><tbody><tr><td>x</td></tr></tbody></table>
    <div role="tablist"><div role="tab">a</div><script></script><template><a href="#t">t</a></template></div>
    <div role="feed"><article>post</article></div>
    <ul role="listbox" data-expect="aria-children:review"><li>Header</li><li role="option">a</li></ul>
    <ul role="listbox" data-expect="aria-children:review"><li><a href="#q">link in li</a></li></ul>
    <div role="tablist" data-expect="aria-children:review"><my-tab>A</my-tab></div>
    <div role="listbox" data-expect="aria-children:review"><div role="option">a</div><div role="separator"></div></div>
    <div role="listbox" data-expect="aria-children:review"><div role="progressbar" aria-label="loading"></div></div>
    <div role="tablist" data-expect="aria-children:review"><div role="tab">a</div><div role="button">+</div></div>
    <div role="list" data-expect="aria-children:review"><h3>group</h3><div role="listitem">x</div></div>
    <div role="tablist" data-expect="aria-children:certain"><my-tab>A</my-tab><a href="#c">certain wins</a></div>
  </section>
`;

const DL_FIXTURE = `
  <section>
    <div><dt data-expect="dl:review">term</dt></div>
    <dd data-expect="dl:review">loose</dd>
    <dl data-expect="dl:review"><p>stray</p><dt>a</dt><dd>b</dd></dl>
    <dl><div><div><dt data-expect="dl:review">double</dt></div></div></dl>
    <dl><div role="group"><dt data-expect="dl:review">role on div</dt></div></dl>
    <dl><dt>a</dt><dd>b</dd></dl>
    <dl><div><dt>a</dt><dd>b</dd></div></dl>
    <dl><div role="presentation"><dt>a</dt><dd>b</dd></div><div role="none"><dt>c</dt><dd>d</dd></div></dl>
    <dl><script></script><template><p>x</p></template><dt>a</dt></dl>
    <dl><p hidden>hidden</p><dt>a</dt></dl>
    <dl role="list"><p>role on dl</p></dl>
    <x-host><dt>custom parent</dt></x-host>
    <div><dt role="term">with role</dt></div>
    <div><dt hidden>hidden</dt></div>
  </section>
`;

const MARQUEE_FIXTURE = `
  <section>
    <marquee data-expect="marquee:certain">breaking news ticker</marquee>
    <marquee loop="-1" data-expect="marquee:certain">negative loop is endless</marquee>
    <marquee scrollamount="0">still</marquee>
    <marquee loop="2" data-expect="marquee:review">twice</marquee>
    <marquee behavior="slide" data-expect="marquee:review">slides</marquee>
    <marquee onmouseover="this.stop()" data-expect="marquee:review">pauses on hover</marquee>
    <marquee hidden>hidden</marquee>
    <marquee style="display:none">none</marquee>
    <details><summary>s</summary><marquee>closed</marquee></details>
    <marquee></marquee>
  </section>
`;

const AA_FAIL = "2.2.1:a:certain";

const AAA_FAILS = ["2.2.4:aaa:certain", "3.2.5:aaa:certain"];

const REFRESH_CASES: readonly [Target, string[], string[]][] = [
  ["aa", ["30"], [AA_FAIL]],
  ["aaa", ["30"], [AA_FAIL, ...AAA_FAILS]],
  ["aa", ["5.9; url=/next"], [AA_FAIL]],
  ["aa", ["1800;url=/logout"], [AA_FAIL]],
  ["aa", ["5, URL='next'"], [AA_FAIL]],
  ["aa", [" 5 ; url = next"], [AA_FAIL]],
  ["aa", ["72000"], [AA_FAIL]],
  ["aa", ["72001"], []],
  ["aaa", ["72001"], AAA_FAILS],
  ["aa", ["x", "5"], [AA_FAIL]],
  ["aa", ["x", "0"], []],
  ["aaa", ["x", "0"], []],
  ["aa", ["0", "5"], []],
  ["aaa", ["0", "5"], []],
  ...(["aa", "aaa"] as const).flatMap((target) =>
    ["0; url=/new", "0", ".5", "abc", "-1", "", "5x"].map(
      (content): [Target, string[], string[]] => [target, [content], []]
    )
  ),
];

const keysOf = (engine: Engine, el: Element): string[] =>
  [...engine.issues.values()]
    .filter((issue) => issue.el === el)
    .map((issue) => `${issue.rule}:${issue.wcag ?? ""}:${issue.tier}`)
    .toSorted();

const refreshIn = (target: Target, ...markup: string[]): string[] => {
  const doc = document.implementation.createHTMLDocument("inert");

  doc.head.innerHTML = '<base href="https://example.com/a/">';
  doc.body.innerHTML = markup.join("");

  const ctx = { doc, target } as unknown as RuleContext;
  const findings = metaRefresh.check?.(doc.documentElement, ctx) ?? [];

  return (Array.isArray(findings) ? findings : [findings])
    .map((item) => `${item.wcag}:${item.level}:${item.tier}`)
    .toSorted();
};

const refresh = (target: Target, ...contents: string[]): string[] =>
  refreshIn(
    target,
    ...contents.map(
      (content) =>
        `<meta http-equiv="Refresh" content="${content.replaceAll('"', "&quot;")}">`
    )
  );

describe("structure rules, batch 2", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.body.removeAttribute("aria-hidden");
    delete document.body.dataset.expect;

    for (const meta of document.querySelectorAll("meta[http-equiv]")) {
      meta.remove();
    }
  });

  it("flags invalid autocomplete values only when certain", async () => {
    document.body.innerHTML = AUTOCOMPLETE_FIXTURE;
    engine = await audit("aa", [autocomplete]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("suggests the field name for near misses", async () => {
    document.body.innerHTML = AUTOCOMPLETE_FIXTURE;
    engine = await audit("aa", [autocomplete]);

    const issueOf = (selector: string): Issue | undefined =>
      [...(engine?.issues.values() ?? [])].find(
        (issue) => issue.el === document.querySelector(selector)
      );
    const near = issueOf('[autocomplete="given_name"]');
    const order = issueOf('[autocomplete="email work"]');

    expect(near && autocomplete.fix?.(near).code).toBe(
      'autocomplete="given-name"'
    );

    expect(order && autocomplete.fix?.(order).code).toBe(
      'autocomplete="work email"'
    );
  });

  it("resolves td headers against the cells of the same table", async () => {
    document.body.innerHTML = HEADERS_FIXTURE;
    engine = await audit("aa", [tdHeaders]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("flags wrong owned children only when interactive or structural", async () => {
    document.body.innerHTML = CHILDREN_FIXTURE;
    engine = await audit("aa", [ariaChildren]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("sends description list problems to review", async () => {
    document.body.innerHTML = DL_FIXTURE;
    engine = await audit("aa", [dl]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("stays quiet while a script types a heading again (aicerts.ai)", async () => {
    document.body.innerHTML = `
      <h2 id="typed">Get certified</h2>
      <h2 id="cursor"><span>We build</span><span aria-hidden="true">|</span></h2>
      <h2 id="hidden"><span>Real results</span></h2>
      <h2 id="empty"></h2>`;

    engine = await audit("aa", [emptyHeading]);

    const failing = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ el, tier }) =>
        [el.id, tier].join(":")
      );

    const before = failing();

    document.querySelector("#typed")?.replaceChildren();
    document.querySelector("#cursor span")?.replaceChildren();
    document.querySelector("#hidden span")?.setAttribute("aria-hidden", "true");
    await engine.flushNow();

    expect([before, failing().toSorted()]).toStrictEqual([
      ["empty:certain"],
      ["empty:certain", "hidden:certain"],
    ]);
  });

  it("flags a heading that stays empty after a script cleared it", async () => {
    document.body.innerHTML = `
      <h2 id="cleared">Orders</h2>
      <h2 id="label" aria-label="Orders"></h2>
      <h2 id="logo">Acme</h2>`;

    engine = await audit("aa", [emptyHeading]);

    const failing = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ el }) => el.id).toSorted();

    document.querySelector("#cleared")?.replaceChildren();
    document.querySelector("#label")?.removeAttribute("aria-label");
    document.querySelector("#logo")?.replaceChildren(new Image());
    document.querySelector("#logo img")?.setAttribute("alt", "");
    await engine.flushNow();

    const before = failing();

    await expect
      .poll(failing, { timeout: RETYPE_MS * 2 })
      .toStrictEqual(["cleared", "label", "logo"]);

    expect(before).toStrictEqual(["label", "logo"]);
  });

  it.each([
    [
      "aria-hidden",
      (word: Element): void => {
        word.setAttribute("aria-hidden", "true");
      },
    ],
    [
      "display: none",
      (word: Element): void => {
        word.setAttribute("style", "display: none");
      },
    ],
  ])("rechecks a heading once %s hides its text", async (_, hide) => {
    document.body.innerHTML = `
      <h2 id="plain"><span class="word">Results</span></h2>
      <h2 id="linked"><a href="#x"><span class="word">Results</span></a></h2>`;

    engine = await audit("aa", [emptyHeading]);

    const found = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ el }) => el.id).toSorted();

    const before = found();

    for (const word of document.querySelectorAll(".word")) {
      hide(word);
    }

    await engine.flushNow();

    expect([before, found()]).toStrictEqual([[], ["linked", "plain"]]);
  });

  it("rechecks a heading once text arrives in an element inside it", async () => {
    document.body.innerHTML = `<h2><span></span></h2>`;
    engine = await audit("aa", [emptyHeading]);

    const before = engine.issues.size;

    document.querySelector("h2 span")?.append("Results");
    await engine.flushNow();

    expect([before, engine.issues.size]).toStrictEqual([1, 0]);
  });

  it("flags aria-hidden on body as certain", async () => {
    document.body.innerHTML = "<section><p>page</p></section>";
    document.body.setAttribute("aria-hidden", "TRUE");
    document.body.dataset.expect = "body-hidden:certain";
    engine = await audit("aa", [bodyHidden]);

    expect(keysOf(engine, document.body)).toStrictEqual([
      "body-hidden::certain",
    ]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
    engine.stop();
    document.body.setAttribute("aria-hidden", "false");
    engine = await audit("aa", [bodyHidden]);
    expect(keysOf(engine, document.body)).toStrictEqual([]);
  });

  it("flags timed refreshes at AA and AAA", () => {
    const cases = REFRESH_CASES.map(([target, contents]) =>
      refresh(target, ...contents)
    );

    expect(cases).toStrictEqual(REFRESH_CASES.map((item) => item[2]));
  });

  it("uses the first valid refresh meta, in body too, but not in noscript", () => {
    expect(
      refreshIn(
        "aa",
        '<p>x</p><meta http-equiv="REFRESH" content="9; url=/later">'
      )
    ).toStrictEqual([AA_FAIL]);

    expect(
      refreshIn(
        "aa",
        '<noscript><meta http-equiv="refresh" content="5"></noscript>'
      )
    ).toStrictEqual([]);

    expect(
      refreshIn("aa", '<meta http-equiv="refresh">', '<meta http-equiv="x">')
    ).toStrictEqual([]);
  });

  it("reports a timed refresh on the page through the engine", async () => {
    const meta = document.createElement("meta");

    meta.content = "72000";
    meta.httpEquiv = "Refresh";
    document.head.append(meta);
    engine = await audit("aa", [metaRefresh]);

    expect(keysOf(engine, document.documentElement)).toStrictEqual([
      "meta-refresh:2.2.1:certain",
    ]);

    const [issue] = [...engine.issues.values()];

    expect(issue && metaRefresh.value?.(issue)).toBe("refresh 72000 s");
    engine.stop();
    meta.content = "72001";
    engine = await audit("aa", [metaRefresh]);
    expect(keysOf(engine, document.documentElement)).toStrictEqual([]);
    engine.stop();
    engine = await audit("aaa", [metaRefresh]);

    expect(keysOf(engine, document.documentElement)).toStrictEqual([
      "meta-refresh:2.2.4:certain",
      "meta-refresh:3.2.5:certain",
    ]);
  });

  it(
    "flags a marquee that keeps moving for 5 s and clears it once it stops",
    async () => {
      document.body.innerHTML = MARQUEE_FIXTURE;

      const hidden = document.querySelector<HTMLElement>("marquee[hidden]");

      if (hidden && server.browser === "chromium") {
        hidden.dataset.expect = "marquee:review";
      }

      const live = await audit("aa", [marquee]);
      const endless = document.querySelector<HTMLElement>("marquee");

      engine = live;
      expect(endless && keysOf(live, endless)).toStrictEqual([]);

      await expect
        .poll(() => mismatches(live, "aa"), {
          interval: 250,
          timeout: MARQUEE_WAIT_MS,
        })
        .toStrictEqual([]);

      endless?.setAttribute("scrollamount", "0");

      await expect
        .poll(() => (endless ? keysOf(live, endless) : ["missing"]), {
          interval: 250,
          timeout: 4000,
        })
        .toStrictEqual([]);
    },
    MARQUEE_WAIT_MS + 8000
  );

  it(
    "sends a marquee to review when the page has a control that may pause it",
    async () => {
      document.body.innerHTML =
        '<section><marquee>ticker text</marquee><button type="button">pause</button></section>';

      const live = await audit("aa", [marquee]);
      const el = document.querySelector<HTMLElement>("marquee");

      engine = live;

      await expect
        .poll(() => (el ? keysOf(live, el) : []), {
          interval: 250,
          timeout: MARQUEE_WAIT_MS,
        })
        .toStrictEqual(["marquee::review"]);
    },
    MARQUEE_WAIT_MS + 5000
  );
});
