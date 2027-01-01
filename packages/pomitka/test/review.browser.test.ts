import { afterEach, describe, expect, it } from "vitest";
import { page, server, userEvent } from "vitest/browser";

import { createPomitka } from "../src";
import { wait } from "../src/live/keyboard";
import { autoplayAudio } from "../src/rules/autoplay-audio";
import { fieldBoundary } from "../src/rules/field-boundary";
import { frameNames } from "../src/rules/frame-names";
import { headerData } from "../src/rules/header-data";
import { invalidMessage } from "../src/rules/invalid-message";
import { justifiedText } from "../src/rules/justified-text";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import { placeholderLabel } from "../src/rules/placeholder-label";
import { positiveTabindex } from "../src/rules/positive-tabindex";
import { reducedMotion } from "../src/rules/reduced-motion";
import { reflow } from "../src/rules/reflow";
import { FIRST_TICK_MS, LATE_MS, skipLink } from "../src/rules/skip-link";
import { unreachableScroller } from "../src/rules/unreachable-scroller";
import { videoCaptions } from "../src/rules/video-captions";
import type { Issue, Rule, Target } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const REVIEW_RULES: readonly Rule[] = [
  autoplayAudio,
  fieldBoundary,
  frameNames,
  headerData,
  invalidMessage,
  justifiedText,
  nonTextContrast,
  placeholderLabel,
  positiveTabindex,
  reducedMotion,
  reflow,
  skipLink,
  unreachableScroller,
  videoCaptions,
];

const POLL = { interval: 100, timeout: 6000 };

const LATE_TARGET_MS = 500;

const NARROW = 320;

const NARROW_HEIGHT = 640;

const WIDE = 414;

const WIDE_HEIGHT = 896;

const LONG_TEXT =
  "Justified text stretches the spaces between words so both edges line up, which leaves uneven gaps that make reading harder for many people. ".repeat(
    3
  );

const TABINDEX_FIXTURE = `
  <section>
    <a href="#home">home</a>
    <div tabindex="3">card</div>
    <button tabindex="1" data-expect="positive-tabindex:review">first</button>
    <a href="#a" tabindex=" 2">link</a>
    <div tabindex="0">zero</div>
    <div tabindex="-1">minus</div>
    <div tabindex="abc">junk</div>
    <button tabindex="2" disabled>disabled</button>
    <div inert><button tabindex="2">inert</button></div>
    <span tabindex="4" style="display:none">hidden</span>
    <div role="tablist"><button role="tab" tabindex="0">a</button><button role="tab" tabindex="-1">b</button></div>
  </section>
`;

const INVALID_FIXTURE = `
  <section>
    <input aria-invalid="true" aria-label="email" data-expect="invalid-without-message:review">
    <input aria-invalid="TRUE" aria-label="name" aria-describedby="empty-hint" data-expect="invalid-without-message:review">
    <span id="empty-hint"></span>
    <input aria-invalid="true" aria-label="code" aria-errormessage="hidden-error" data-expect="invalid-without-message:review">
    <span id="hidden-error" hidden>Code is wrong</span>
    <div role="textbox" aria-invalid="true" aria-label="bio" data-expect="invalid-without-message:review"></div>
    <select aria-invalid="true" aria-label="plan" data-expect="invalid-without-message:review"><option>a</option></select>
    <div>
      <label for="shad-email">Email</label>
      <input id="shad-email" aria-invalid="true" aria-describedby=":r1:-form-item-description :r1:-form-item-message">
      <p id=":r1:-form-item-description">We never share it.</p>
      <p id=":r1:-form-item-message">Enter a valid email address.</p>
    </div>
    <input aria-invalid="true" aria-label="zip" aria-errormessage="zip-error">
    <span id="zip-error">Zip code must have 5 digits</span>
    <label for="pw">Password is required</label><input id="pw" type="password" aria-invalid="true">
    <input aria-invalid="false" aria-label="ok">
    <input aria-invalid="grammar" aria-label="spell">
    <input aria-invalid="true" aria-label="off" disabled>
    <div aria-invalid="true">not a control</div>
    <input type="hidden" aria-invalid="true">
    <form aria-invalid="true"><input aria-label="inner"></form>
  </section>
`;

const PLACEHOLDER_FIXTURE = `
  <section>
    <input placeholder="Search" data-expect="placeholder-label:review">
    <input title="Full name" data-expect="placeholder-label:review">
    <textarea placeholder="Message" data-expect="placeholder-label:review"></textarea>
    <label><input type="email" placeholder="Email" data-expect="placeholder-label:review"></label>
    <input type="search" placeholder="Find" title="Find" data-expect="placeholder-label:review">
    <label for="a1">Email</label><input id="a1" placeholder="you@example.com">
    <input aria-label="Search" placeholder="Search…">
    <div style="position:relative"><input id="float" placeholder=" "><label for="float" style="position:absolute;left:8px;top:4px">Email</label></div>
    <span id="l1">Phone</span><input aria-labelledby="l1" placeholder="555 0100">
    <label><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Search docs</span><input placeholder="Search"></label>
    <label for="cmdk" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Command menu</label><input id="cmdk" placeholder="Type a command or search">
    <input type="checkbox" title="Remember me">
    <input type="submit" title="Send">
    <input type="range" title="Volume">
    <input>
    <input type="hidden" placeholder="x">
    <input placeholder="decoy" aria-hidden="true" tabindex="-1">
    <select title="Country"><option>a</option></select>
  </section>
`;

const VIDEO_FIXTURE = `
  <section>
    <video controls data-expect="video-captions:review"></video>
    <video autoplay data-expect="video-captions:review"></video>
    <video controls data-expect="video-captions:review"><track kind="descriptions" src="d.vtt"></video>
    <video controls muted data-expect="video-captions:review"></video>
    <video autoplay muted loop playsinline></video>
    <video controls><track kind="captions" src="c.vtt" srclang="en"></video>
    <video controls><track src="s.vtt" srclang="en"></video>
    <video controls><track kind="SUBTITLES" src="s.vtt" srclang="en"></video>
    <video></video>
    <video loop></video>
    <video controls style="display:none"></video>
  </section>
`;

const HEADERS_FIXTURE = `
  <section>
    <table>
      <tr><th>A</th><th>B</th><th data-expect="headers-without-data:review">C</th></tr>
      <tr><td>1</td><td>2</td></tr>
    </table>
    <div role="table">
      <div role="row"><span role="columnheader">Name</span><span role="columnheader" data-expect="headers-without-data:review">Extra</span></div>
      <div role="row"><span role="cell">Ann</span></div>
    </div>
    <table><thead><tr><th>Name</th><th>Role</th></tr></thead><tbody><tr><td>Ann</td><td>Admin</td></tr></tbody></table>
    <table><tr><th></th><th>Q1</th></tr><tr><th>Revenue</th><td>1</td></tr></table>
    <table><tr><th>Plan</th><th>Free</th><th>Pro</th></tr><tr><th scope="row">Seats</th><td>1</td><td>5</td></tr></table>
    <table role="presentation"><tr><th>A</th><th>B</th></tr><tr><td>1</td></tr></table>
    <table role="none"><tr><th>A</th><th>B</th></tr><tr><td>1</td></tr></table>
    <table><tr><th>Only</th><th>Row</th></tr></table>
    <table><tr><th>A</th><th>B</th></tr><tr><th>C</th><th>D</th></tr></table>
    <table><tr><th colspan="2">Both</th></tr><tr><td>1</td><td>2</td></tr></table>
    <table><tr><th rowspan="2">Group</th><td>1</td></tr><tr><td>2</td></tr></table>
    <table role="grid"><thead><tr><th>Mo</th><th>Tu</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>
    <table><tr><th scope="row">Total</th><td>9</td></tr><tr><th scope="row">Tax</th><td>1</td></tr></table>
    <table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr><tr><th data-expect="headers-without-data:review">C</th></tr></table>
    <table><thead><tr><th>Name</th><th>Age</th></tr></thead><tbody><tr><td>Ann</td><td>30</td></tr></tbody><tfoot><tr><th>Name</th><th>Age</th></tr></tfoot></table>
    <div role="grid"><div role="row"><div role="columnheader">Mo</div></div><div role="row"><div role="gridcell">1</div></div></div>
    <table><tr><th id="hd-a">Country</th><th id="hd-b" data-expect="headers-without-data:review">Starting with Z</th></tr><tr><td>Zambia</td><td headers="hd-a">Zimbabwe</td></tr></table>
    <table><tr><th id="hd-c">Cities</th><th id="hd-d">Count</th></tr><tr><td>Paris</td></tr><tr><td headers="hd-d">1</td></tr></table>
  </section>
`;

const FRAMES_FIXTURE = `
  <section>
    <iframe title="Chart" srcdoc="<p>one</p>" data-expect="same-frame-names:review"></iframe>
    <iframe title="Chart" srcdoc="<p>two</p>"></iframe>
    <iframe title="Map" srcdoc="<p>same</p>"></iframe>
    <iframe title="Map" srcdoc="<p>same</p>"></iframe>
    <iframe title="Video one" srcdoc="<p>a</p>"></iframe>
    <iframe title="Video two" srcdoc="<p>b</p>"></iframe>
    <iframe srcdoc="<p>c</p>"></iframe>
    <iframe srcdoc="<p>d</p>"></iframe>
    <iframe title="Ad" srcdoc="<p>e</p>"></iframe>
    <iframe title="Ad" srcdoc="<p>f</p>" style="display:none"></iframe>
  </section>
`;

const onHash = (): void => {
  document
    .querySelector(`#user-content-${CSS.escape(location.hash.slice(1))}`)
    ?.scrollIntoView();
};

const SKIP_FIXTURE = `
  <section>
    <a href="#main" data-expect="skip-link-target:review">Skip to content</a>
    <a href="#footer" data-expect="skip-link-target:review">Footer</a>
    <a href="#content">Skip</a>
    <main id="content">content</main>
    <a href="#">Top</a>
    <a href="#/settings">Settings</a>
    <a href="#api/users" data-expect="skip-link-target:review">Users</a>
    <a href="#!/inbox">Inbox</a>
    <a href="#top">Back to top</a>
    <a href="#none">Search on my-auction.co.kr</a>
    <a href="#elementor-action%3Aaction%3Dpopup%3Aopen">Elementor popup</a>
    <a href="#install" data-expect="skip-link-target:review">Install</a>
    <h2 id="user-content-install">Install</h2>
    <a href="#late">Late</a>
    <a href="#old">Named anchor</a>
    <a name="old"></a>
    <a href="#tab-1" role="tab">Tab</a>
    <a href="#panel" aria-controls="panel">Toggle</a>
    <a href="#modal" data-bs-toggle="modal">Modal</a>
    <a href="#gone" hidden>Hidden</a>
    <a href="#caf%C3%A9">Cafe</a>
    <h2 id="café">Café</h2>
  </section>
`;

const FIELD_FIXTURE = `
  <section style="background:#fff;color:#111;padding:8px">
    <input aria-label="Quantity" style="border:1px solid #e5e7eb;background:transparent" data-expect="field-boundary:review">
    <input aria-label="Price" value="12" style="border:1px solid #e5e7eb;background:transparent">
    <textarea aria-label="Note" style="border:1px solid #dddddd;background:#fff" data-expect="field-boundary:review"></textarea>
    <input placeholder="Search" style="border:1px solid #e5e7eb;background:transparent">
    <div><span>Billing email</span><input type="email" style="border:0;background:#f4f4f5"></div>
    <div style="box-shadow:0 0 0 1px #e5e7eb;border-radius:8px;padding:4px;width:220px"><input aria-label="Ask anything" style="border:0;outline:0;background:transparent;width:200px" data-expect="field-boundary:review"></div>
    <div><label for="shad">Name</label><input id="shad" style="border:1px solid #e4e4e7;box-shadow:0 1px 2px rgba(0,0,0,0.05);background:transparent"></div>
    <span id="lbl">Company</span><input aria-labelledby="lbl" style="border:1px solid #e5e7eb">
    <input placeholder="Dark border" style="border:1px solid #767676">
    <input placeholder="Underline" style="border:0;border-bottom:2px solid #333;background:transparent">
    <input placeholder="Filled" style="border:0;background:#6b7280;color:#fff">
    <input placeholder="Ring" style="border:0;box-shadow:0 0 0 1px #6b7280">
    <input placeholder="Inset ring" style="border:0;box-shadow:inset 0 0 0 1px #6b7280">
    <input placeholder="Bare" style="border:0;background:transparent;outline:0">
    <input aria-label="Bare name" style="border:0;background:transparent;outline:0" data-expect="field-boundary:review">
    <div style="position:relative;width:200px;height:40px"><input aria-label="One-time code" style="position:absolute;inset:0;border:0;background:transparent;color:transparent;caret-color:transparent"></div>
    <input placeholder="Off" disabled style="border:1px solid #eeeeee">
    <input placeholder="Read" readonly style="border:1px solid #eeeeee">
    <input placeholder="Default">
    <div style="border:1px solid #6b7280;padding:4px;width:240px"><input placeholder="Wrapped" style="border:0;outline:0;background:transparent;width:200px"></div>
    <div style="background-image:linear-gradient(#fff,#eee)"><input placeholder="On image" style="border:1px solid #eeeeee"></div>
    <input type="checkbox" style="border:1px solid #eeeeee">
  </section>
`;

const SCROLLER_FIXTURE = `
  <section>
    <div id="bare-scroller" style="overflow:auto;height:40px;width:200px"><p>${LONG_TEXT}</p></div>
    <div style="overflow:auto;height:40px;width:200px" tabindex="0"><p>${LONG_TEXT}</p></div>
    <div style="overflow:auto;height:40px;width:200px"><p>${LONG_TEXT}</p><a href="#x">link</a></div>
    <div style="overflow:auto;height:40px;width:200px"><p>${LONG_TEXT}</p><div tabindex="-1">roving</div></div>
    <div style="overflow:auto;height:400px;width:200px"><p>short</p></div>
    <div style="overflow:hidden;height:40px;width:200px"><p>${LONG_TEXT}</p></div>
    <div style="overflow:clip;height:40px;width:200px"><p>${LONG_TEXT}</p></div>
    <div role="listbox" style="overflow:auto;height:40px;width:200px"><div role="option">${LONG_TEXT}</div></div>
    <div id="menu-list" style="overflow:auto;height:40px;width:200px"><p>${LONG_TEXT}</p></div>
    <input aria-controls="menu-list" aria-label="pick">
    <textarea style="height:40px">${LONG_TEXT}</textarea>
    <textarea disabled style="height:40px">${LONG_TEXT}</textarea>
    <select multiple disabled style="height:40px"><option>a</option><option>b</option><option>c</option><option>d</option></select>
    <div aria-activedescendant="opt-1" style="overflow:auto;height:40px;width:200px"><p id="opt-1">${LONG_TEXT}</p></div>
    <div style="overflow:auto;height:40px;width:200px"><div style="height:400px"></div></div>
    <div inert style="overflow:auto;height:40px;width:200px"><p>${LONG_TEXT}</p></div>
  </section>
`;

const JUSTIFY_FIXTURE = `
  <section>
    <p style="text-align:justify;width:220px" data-expect-aaa="justified-text:review">${LONG_TEXT}</p>
    <div style="text-align:justify"><p style="width:220px" data-expect-aaa="justified-text:review">${LONG_TEXT}</p></div>
    <p style="text-align:justify;width:600px">Two short lines at most, here.</p>
    <div style="text-align:justify"><p style="width:600px">short child</p></div>
    <p style="text-align:left;width:220px">${LONG_TEXT}</p>
    <p style="text-align:justify;width:220px;display:none">${LONG_TEXT}</p>
    <span style="text-align:justify">${LONG_TEXT}</span>
  </section>
`;

const MOTION_STYLE = `
  <style>
    @keyframes review-slide { from { transform: translateX(0) } to { transform: translateX(40px) } }
    @keyframes review-spin { to { transform: rotate(360deg) } }
    @keyframes review-pulse { 50% { opacity: .5 } }
  </style>
`;

const MOTION_FIXTURE = `
  <section>
    ${MOTION_STYLE}
    <div style="width:300px;height:40px;animation:review-slide 2s linear infinite" data-expect-aaa="reduced-motion:review">logos</div>
    <div style="width:300px;height:40px;animation:review-slide 8s linear" data-expect-aaa="reduced-motion:review">long</div>
    <div style="width:300px;height:300px;animation:review-spin 1s linear infinite" data-expect-aaa="reduced-motion:review">big spin</div>
    <div style="width:24px;height:24px;animation:review-spin 1s linear infinite"></div>
    <div style="width:300px;height:40px;animation:review-pulse 2s ease infinite">skeleton</div>
    <div style="width:300px;height:40px;animation:review-slide 1s linear">short</div>
    <div style="width:300px;height:40px;animation:review-slide 2s linear infinite paused">paused</div>
  </section>
`;

const TYPICAL_PAGE = `
  <section style="background:#fff;color:#09090b">
    <a href="#main-content" style="position:absolute;left:-9999px">Skip to content</a>
    <header>
      <nav><a href="#features">Features</a> <a href="#pricing">Pricing</a> <a href="/docs">Docs</a> <a href="#">Menu</a></nav>
      <div role="tablist"><button role="tab" aria-selected="true" tabindex="0">Account</button><button role="tab" aria-selected="false" tabindex="-1">Password</button></div>
      <button aria-haspopup="dialog" aria-expanded="false">Open</button>
    </header>
    <main id="main-content">
      <video autoplay muted loop playsinline style="width:200px;height:100px"></video>
      <h2 id="features">Features</h2>
      <p style="max-width:100%">Plain copy that wraps inside its column and never runs wider than the screen.</p>
      <form>
        <div><label for="t-email">Email</label><input id="t-email" type="email" placeholder="m@example.com" aria-invalid="false" aria-describedby="t-email-desc" style="border:1px solid #e4e4e7;border-radius:6px;box-shadow:0 1px 2px rgba(0,0,0,.05);background:transparent;padding:4px 12px;width:100%;box-sizing:border-box"><p id="t-email-desc">We never share it.</p></div>
        <div><label for="t-name">Name</label><input id="t-name" aria-invalid="true" aria-describedby="t-name-msg" style="border:1px solid #ef4444;width:100%;box-sizing:border-box"><p id="t-name-msg">Name is required.</p></div>
        <label style="display:flex;gap:8px"><input type="checkbox"> Remember me</label>
        <div style="position:relative"><label for="t-search" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Search</label><input id="t-search" type="search" placeholder="Search..." style="border:1px solid #e4e4e7;width:100%;box-sizing:border-box"></div>
        <button type="submit">Save</button>
      </form>
      <table style="width:100%"><thead><tr><th>Invoice</th><th>Status</th><th>Amount</th></tr></thead><tbody><tr><td>INV001</td><td>Paid</td><td>$250</td></tr><tr><td>INV002</td><td>Open</td><td>$150</td></tr></tbody></table>
      <div role="status"><svg width="16" height="16" style="animation:review-spin 1s linear infinite"><circle cx="8" cy="8" r="6"></circle></svg> Loading</div>
      <div style="width:200px;height:16px;background:#f4f4f5;animation:review-pulse 2s ease infinite"></div>
      <iframe title="YouTube video player" srcdoc="<p>video</p>" style="width:200px;height:100px"></iframe>
      <h2 id="pricing">Pricing</h2>
      <pre id="typical-code" style="overflow-x:auto;max-width:100%"><code>pnpm dlx shadcn@latest add button card dialog dropdown-menu input label select table tabs</code></pre>
    </main>
  </section>
`;

const keys = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();

const issueOf = (engine: Engine, rule: string): Issue | undefined =>
  [...engine.issues.values()].find((issue) => issue.rule === rule);

const reduceMotion = (matches: boolean): (() => void) => {
  const original = globalThis.matchMedia;

  globalThis.matchMedia = (query: string): MediaQueryList => {
    const real = original.call(globalThis, query);

    if (!query.includes("prefers-reduced-motion")) {
      return real;
    }

    const fake = {
      addEventListener: () => {},
      addListener: () => {},
      dispatchEvent: () => false,
      matches,
      media: real.media,
      onchange: null,
      removeEventListener: () => {},
      removeListener: () => {},
    };

    return fake;
  };

  return () => {
    globalThis.matchMedia = original;
  };
};

describe("review rules, batch D", () => {
  let engine: Engine | null = null;
  let restore: (() => void) | null = null;

  const run = async (
    html: string,
    target: Target,
    rules: readonly Rule[]
  ): Promise<Engine> => {
    document.body.innerHTML = html;
    engine = await audit(target, rules);

    return engine;
  };

  afterEach(async () => {
    engine?.stop();
    engine = null;
    restore?.();
    restore = null;

    for (const media of document.querySelectorAll("audio, video")) {
      if (media instanceof HTMLMediaElement) {
        media.pause();
      }
    }

    document.body.replaceChildren();
    await page.viewport(WIDE, WIDE_HEIGHT);
  });

  it("sends positive tabindex to review", async () => {
    const current = await run(TABINDEX_FIXTURE, "aa", [positiveTabindex]);

    expect(mismatches(current, "aa")).toStrictEqual([]);

    const issue = issueOf(current, "positive-tabindex");

    expect(issue && positiveTabindex.value?.(issue)).toBe("tabindex 1");
  });

  it("leaves the page behind an open modal out of the tab order", async () => {
    document.body.innerHTML =
      '<a href="#x">home</a><dialog aria-label="Plan"><button tabindex="1">first</button></dialog>';

    document.querySelector("dialog")?.showModal();

    const instance = createPomitka({ rules: [positiveTabindex] });

    await instance.settled();

    const found = instance.issues().length;

    instance.destroy();
    expect(found).toBe(0);
  });

  it("drops the question once the positive tabindex is gone", async () => {
    document.body.innerHTML =
      '<a href="#x">home</a><button tabindex="1">first</button>';

    const instance = createPomitka({ rules: [positiveTabindex] });

    await instance.settled();

    const before = instance.issues().length;

    document.querySelector("button")?.setAttribute("tabindex", "0");
    await instance.settled();

    const after = instance.issues().length;

    instance.destroy();
    expect([before, after]).toStrictEqual([1, 0]);
  });

  it("flags invalid fields with no visible message", async () => {
    const current = await run(INVALID_FIXTURE, "aa", [invalidMessage]);

    expect(mismatches(current, "aa")).toStrictEqual([]);
  });

  it("flags fields named only by placeholder or title", async () => {
    const current = await run(PLACEHOLDER_FIXTURE, "aa", [placeholderLabel]);

    expect(mismatches(current, "aa")).toStrictEqual([]);
  });

  it("flags unmuted videos without a captions track", async () => {
    const current = await run(VIDEO_FIXTURE, "aa", [videoCaptions]);

    expect(mismatches(current, "aa")).toStrictEqual([]);
  });

  it("flags header cells that label no data", async () => {
    const current = await run(HEADERS_FIXTURE, "aa", [headerData]);

    expect(mismatches(current, "aa")).toStrictEqual([]);
  });

  it("flags frames that share a name but not a source", async () => {
    const current = await run(FRAMES_FIXTURE, "aa", [frameNames]);

    expect(mismatches(current, "aa")).toStrictEqual([]);

    const issue = issueOf(current, "same-frame-names");

    expect(issue?.data?.count).toBe(2);
  });

  it("names same-named srcdoc frames the same before and after they load", async () => {
    document.body.innerHTML =
      '<iframe id="one" title="Contributors" srcdoc="<p>one</p>"></iframe><iframe id="two" title="Contributors" srcdoc="<p>two</p>"></iframe>';

    const frames = [...document.querySelectorAll("iframe")];
    const loads = frames.map(async (frame) => {
      await new Promise<void>((resolve) => {
        frame.addEventListener("load", () => {
          if (frame.contentDocument?.URL === "about:srcdoc") {
            resolve();
          }
        });
      });
    });
    const ctx = { doc: document, isOwn: () => false, target: "aa" };
    const counts = (): unknown[] =>
      [frameNames.check?.(document.body, ctx as never) ?? []]
        .flat()
        .map((finding) => finding?.data?.count);
    const before = counts();

    await Promise.all(loads);

    expect({ after: counts(), before }).toStrictEqual({
      after: [2],
      before: [2],
    });
  });

  it("groups low contrast field edges by style", async () => {
    const current = await run(FIELD_FIXTURE, "aa", [fieldBoundary]);

    expect(mismatches(current, "aa")).toStrictEqual([]);

    const first = [...current.issues.values()].find(
      (issue) => issue.el.getAttribute("aria-label") === "Quantity"
    );

    expect(first?.data?.others).toBe(1);
    expect(first && fieldBoundary.value?.(first)).toBe("1.23:1");
  });

  it("asks about a field once the hints typed over it stay away (bergzeit.it)", async () => {
    const current = await run(
      '<section style="background:#fff;padding:8px"><span id="hint">Jackets</span><input aria-label="Search" style="border:1px solid #eaeaea;background:#f4f4f4"></section>',
      "aa",
      [fieldBoundary]
    );
    const seen: number[] = [];

    for (const words of ["", "Gloves", ""]) {
      document.querySelector("#hint")?.replaceChildren(words);
      // eslint-disable-next-line no-await-in-loop
      await current.flushNow();
      seen.push(current.issues.size);
    }

    expect(seen).toStrictEqual([0, 0, 0]);

    await expect.poll(() => current.issues.size, POLL).toBe(1);
  });

  it("flags same-page links whose target is still missing after 2 s", async () => {
    document.body.innerHTML = SKIP_FIXTURE;

    const live = await audit("aa", [skipLink]);

    engine = live;
    expect(keys(live)).toStrictEqual([]);

    setTimeout(() => {
      document
        .querySelector("section")
        ?.insertAdjacentHTML("beforeend", '<div id="late">late</div>');
    }, LATE_TARGET_MS);

    await expect.poll(() => mismatches(live, "aa"), POLL).toStrictEqual([]);
    expect(keys(live)).toHaveLength(4);
  });

  it("takes links with a slash for routes when the page has several and none names an id (blueprintjs.com)", async () => {
    const nav = ["core/card", "core/button", "core/dialog"].map(
      (route) => `<a href="#${route}">${route}</a>`
    );

    document.body.innerHTML = `${nav.join("")}<a id="broken" href="#lost">Lost</a>`;
    engine = await audit("aa", [skipLink]);

    const live = engine;

    await expect
      .poll(() => keys(live), POLL)
      .toStrictEqual(["broken:skip-link-target:review"]);
  });

  it("clears user-content links once a click really scrolls to the prefixed id", async () => {
    document.body.innerHTML =
      '<a id="go" href="#usage">Usage</a><div style="height:3000px"></div><h2 id="user-content-usage">Usage</h2><div style="height:3000px"></div>';

    addEventListener("hashchange", onHash);

    try {
      const live = await audit("aa", [skipLink]);

      engine = live;

      await expect.poll(() => keys(live).length, POLL).toBe(1);

      await userEvent.click(page.getByRole("link", { name: "Usage" }));

      await expect.poll(() => keys(live).length, POLL).toBe(0);
    } finally {
      removeEventListener("hashchange", onHash);
      history.replaceState(null, "", location.pathname + location.search);
      scrollTo(0, 0);
    }
  });

  it("clears a hash link once a click handler prevents its default", async () => {
    document.body.innerHTML =
      '<section><a id="opener" href="#dialog-x" data-expect="skip-link-target:review">Open</a></section>';

    const opener = document.querySelector("#opener");

    opener?.addEventListener("click", (event) => {
      event.preventDefault();
    });

    const live = await audit("aa", [skipLink]);

    engine = live;

    await expect.poll(() => mismatches(live, "aa"), POLL).toStrictEqual([]);

    if (opener instanceof HTMLElement) {
      await userEvent.click(opener);
    }

    await expect.poll(() => keys(live), POLL).toStrictEqual([]);
  });

  it("asks once about links that share a missing target, and drops the question when a click on any of them is handled (kontri.pl)", async () => {
    document.body.innerHTML =
      '<section><a id="first" href="#add_favorite">Shirt</a> <a id="second" href="#add_favorite">Coat</a> <a id="third" href="#add_favorite">Hat</a> <a id="other" href="#lost">Lost</a></section>';

    document.querySelector("#third")?.addEventListener("click", (event) => {
      event.preventDefault();
    });

    const live = await audit("aa", [skipLink]);

    engine = live;

    await expect
      .poll(() => keys(live).toSorted(), POLL)
      .toStrictEqual([
        "first:skip-link-target:review",
        "other:skip-link-target:review",
      ]);

    document.querySelector("#first")?.remove();

    await expect
      .poll(() => keys(live).toSorted(), POLL)
      .toStrictEqual([
        "other:skip-link-target:review",
        "second:skip-link-target:review",
      ]);

    await userEvent.click(page.getByRole("link", { name: "Hat" }));

    await expect
      .poll(() => keys(live), POLL)
      .toStrictEqual(["other:skip-link-target:review"]);
  });

  it("asks on the next page about a missing target whose link a script handled on the last one", async () => {
    document.body.innerHTML =
      '<section><a id="old" href="#comments">Comments</a></section>';

    document.querySelector("#old")?.addEventListener("click", (event) => {
      event.preventDefault();
    });

    const live = await audit("aa", [skipLink]);

    engine = live;

    await expect
      .poll(() => keys(live), POLL)
      .toStrictEqual(["old:skip-link-target:review"]);

    await userEvent.click(page.getByRole("link", { name: "Comments" }));

    await expect.poll(() => keys(live), POLL).toStrictEqual([]);

    document.body.innerHTML =
      '<section><a id="new" href="#comments">Comments</a></section>';

    await expect
      .poll(() => keys(live), POLL)
      .toStrictEqual(["new:skip-link-target:review"]);
  });

  it("asks about the next link when the first one with a missing target is ignored", async () => {
    document.body.innerHTML =
      '<section><p data-pomitka-ignore><a id="skipped" href="#lost">One</a></p><p id="box"><a id="first" href="#lost">Two</a></p><a id="second" href="#lost">Three</a></section>';

    const live = await audit("aa", [skipLink]);

    engine = live;

    await expect
      .poll(() => keys(live), POLL)
      .toStrictEqual(["first:skip-link-target:review"]);

    document
      .querySelector("#box")
      ?.toggleAttribute("data-pomitka-ignore", true);

    await expect
      .poll(() => keys(live), POLL)
      .toStrictEqual(["second:skip-link-target:review"]);
  });

  it("reports unreachable scrollers only where the engine skips them", async () => {
    document.body.innerHTML = SCROLLER_FIXTURE;

    const bare = document.querySelector<HTMLElement>("#bare-scroller");

    if (bare && server.browser === "webkit") {
      bare.dataset.expect = "unreachable-scroller:review";
    }

    engine = await audit("aa", [unreachableScroller]);
    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("flags justified text only at AAA", async () => {
    const aa = await run(JUSTIFY_FIXTURE, "aa", [justifiedText]);

    expect(mismatches(aa, "aa")).toStrictEqual([]);
    aa.stop();

    const aaa = await run(JUSTIFY_FIXTURE, "aaa", [justifiedText]);

    expect(mismatches(aaa, "aaa")).toStrictEqual([]);
  });

  it("flags long motion under reduced motion only at AAA", async () => {
    restore = reduceMotion(true);

    const aa = await run(MOTION_FIXTURE, "aa", [reducedMotion]);

    expect(mismatches(aa, "aa")).toStrictEqual([]);
    aa.stop();

    const aaa = await run(MOTION_FIXTURE, "aaa", [reducedMotion]);

    await expect.poll(() => mismatches(aaa, "aaa"), POLL).toStrictEqual([]);
  });

  it("ignores motion when reduced motion is off", async () => {
    restore = reduceMotion(false);

    const current = await run(MOTION_FIXTURE, "aaa", [reducedMotion]);

    await settle(current);
    expect(keys(current)).toStrictEqual([]);
  });

  it("reports the widest element that breaks reflow at 320 px", async () => {
    const html =
      '<section><div id="wide" style="width:600px" data-expect="reflow:review"><span style="display:inline-block;width:500px">child</span></div><pre style="width:900px">code</pre></section>';

    const wide = await run(html, "aa", [reflow]);

    expect(keys(wide)).toStrictEqual([]);
    wide.stop();

    await page.viewport(NARROW, NARROW_HEIGHT);

    const narrow = await run(html, "aa", [reflow]);

    await expect.poll(() => mismatches(narrow, "aa"), POLL).toStrictEqual([]);
  });

  it("reports unbroken text that runs past 320 px", async () => {
    await page.viewport(NARROW, NARROW_HEIGHT);

    const current = await run(
      `<section>
        <p data-expect="reflow:review">supercalifragilisticexpialidocioussupercalifragilisticexpialidocious</p>
        <p style="overflow-wrap:anywhere">https://example.com/a/very/long/unbroken/address/that/does/wrap</p>
      </section>`,
      "aa",
      [reflow]
    );

    await expect.poll(() => mismatches(current, "aa"), POLL).toStrictEqual([]);
  });

  it("ignores exempt overflow at 320 px", async () => {
    await page.viewport(NARROW, NARROW_HEIGHT);

    const current = await run(
      `<section>
        <pre style="width:900px">long code line</pre>
        <table style="width:900px"><tr><td>wide table</td></tr></table>
        <div style="overflow-x:auto"><div style="width:800px">inside a scroller</div></div>
        <canvas width="900" height="10"></canvas>
        <p style="max-width:100%">wraps fine</p>
      </section>`,
      "aa",
      [reflow]
    );

    await settle(current);
    expect(keys(current)).toStrictEqual([]);
  });

  it("stays quiet on a typical component library page", async () => {
    restore = reduceMotion(true);
    document.body.innerHTML = `${MOTION_STYLE}${TYPICAL_PAGE}`;

    const code = document.querySelector<HTMLElement>("#typical-code");

    if (code) {
      code.style.width = "120px";
    }

    if (code && server.browser === "webkit") {
      code.dataset.expect = "unreachable-scroller:review";
    }

    engine = await audit("aaa", REVIEW_RULES);

    const current = engine;

    await wait(LATE_MS + FIRST_TICK_MS);
    await settle(current);
    expect(mismatches(current, "aaa")).toStrictEqual([]);
  });
});
