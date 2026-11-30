import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { safeArea } from "../src/rules/safe-area";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const BOTTOM =
  "position: fixed; left: 0; right: 0; bottom: 0; height: 48px; background: white";

const TOP =
  "position: fixed; left: 0; right: 0; top: 0; height: 40px; background: white";

const setViewport = (content: string): void => {
  const meta = document.createElement("meta");

  meta.name = "viewport";
  meta.content = content;
  meta.dataset.test = "safe-area";
  document.head.append(meta);
};

const addStyle = (css: string): void => {
  const style = document.createElement("style");

  style.dataset.test = "safe-area";
  style.textContent = css;
  document.head.append(style);
};

const RULES = [safeArea];

describe("safe-area", () => {
  let engine: Engine | null = null;

  beforeEach(() => {
    setViewport("width=device-width, initial-scale=1, viewport-fit=cover");
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();

    for (const el of document.head.querySelectorAll(
      '[data-test="safe-area"]'
    )) {
      el.remove();
    }

    scrollTo(0, 0);
  });

  it("flags fixed bars on the bottom and top edges that ignore the safe area", async () => {
    addStyle(
      ":root { --spacing: 0.25rem } .pb-4 { padding-bottom: calc(var(--spacing) * 4) } .bottom-0 { bottom: calc(var(--spacing) * 0) }"
    );

    document.body.innerHTML = `
      <section>
        <header style="${TOP}" data-expect="safe-area:improve"><span>site</span></header>
        <nav class="pb-4 bottom-0" style="${BOTTOM}; right: 50%" data-expect="safe-area:improve"><a href="/">home</a></nav>
        <div style="${BOTTOM}; left: 50%; background: transparent" data-expect="safe-area:improve"><button>buy</button></div>
        <button style="position: fixed; right: 16px; bottom: 64px; width: 48px; height: 48px">fab</button>
        <aside style="position: fixed; top: 0; bottom: 0; left: 0; width: 20px; background: gray"></aside>
        <ol style="position: fixed; bottom: 0; right: 0; width: 200px; height: 40px; margin: 0; padding: 16px; list-style: none"></ol>
        <div style="${BOTTOM}; opacity: 0">faded</div>
        <div style="${BOTTOM}; display: none">gone</div>
      </section>
    `;

    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    expect(
      [...engine.issues.values()]
        .map((issue) => String(issue.data?.side))
        .toSorted((a, b) => a.localeCompare(b))
    ).toStrictEqual(["bottom", "bottom", "top"]);
  });

  it("flags a sticky footer stuck to the bottom", async () => {
    document.body.innerHTML = `
      <section>
        <div style="height: 3000px"></div>
        <footer style="position: sticky; bottom: 0; height: 40px; background: white" data-expect="safe-area:improve">total</footer>
      </section>
    `;

    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("flags a sticky header far down the page before it sticks, and leaves a sticky bar inside a scroller alone", async () => {
    document.body.innerHTML = `
      <section>
        <div style="height: 3000px"></div>
        <header style="position: sticky; top: 0; height: 40px; background: white" data-expect="safe-area:improve">later</header>
        <div style="height: 200px; overflow: auto">
          <div style="position: sticky; top: 0; height: 40px; background: white">inner</div>
          <div style="height: 600px"></div>
        </div>
        <div style="height: 3000px"></div>
      </section>
    `;

    scrollTo(0, 0);
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("stays quiet when the bar or something inside it uses the safe area", async () => {
    addStyle(
      ":root { --sab: env(safe-area-inset-bottom) } .pb-safe-var { padding-bottom: var(--sab) }"
    );

    document.body.innerHTML = `
      <section>
        <nav style="${BOTTOM}; right: 75%; padding-bottom: env(safe-area-inset-bottom)">inline</nav>
        <nav style="${BOTTOM}; left: 25%; right: 50%"><div style="padding-bottom: max(8px, env(safe-area-inset-bottom))">child</div></nav>
        <nav class="pb-safe-var" style="${BOTTOM}; left: 50%">var</nav>
      </section>
    `;

    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
    expect([...engine.issues.values()]).toStrictEqual([]);
  });

  it("stays quiet on a shorthand that hides the safe area from its longhands", async () => {
    addStyle(".shorthand { padding: 0 0 env(safe-area-inset-bottom) }");
    document.body.innerHTML = `<section><nav class="shorthand" style="${BOTTOM}">shorthand</nav></section>`;
    engine = await audit("aa", RULES);

    expect([...engine.issues.values()]).toStrictEqual([]);
  });

  it("stays quiet on a page whose css handles the safe area anywhere", async () => {
    addStyle(
      ".elsewhere { padding-bottom: max(12px, env(safe-area-inset-bottom)) }"
    );

    document.body.innerHTML = `<section><nav style="${BOTTOM}">bar</nav></section>`;
    engine = await audit("aa", RULES);

    expect([...engine.issues.values()]).toStrictEqual([]);
  });

  it("stays quiet without viewport-fit=cover", async () => {
    for (const el of document.head.querySelectorAll(
      '[data-test="safe-area"]'
    )) {
      el.remove();
    }

    setViewport("width=device-width, viewport-fit=cover");
    setViewport("width=device-width, initial-scale=1");
    document.body.innerHTML = `<section><nav style="${BOTTOM}">bar</nav></section>`;
    engine = await audit("aa", RULES);

    expect([...engine.issues.values()]).toStrictEqual([]);
  });

  it("leaves sidebars, drawers and tall sheets alone", async () => {
    document.body.innerHTML = `
      <section>
        <aside style="position: fixed; top: 64px; bottom: 0; left: 0; width: 240px; background: white"><a href="/">dashboard</a></aside>
        <div style="position: fixed; top: 64px; bottom: 0; right: 0; width: 60px; background: white"><button>x</button></div>
        <div style="position: fixed; left: 0; right: 0; bottom: 0; height: 60%; background: white">sheet</div>
        <nav style="position: fixed; left: 0; right: 0; top: 0; height: 30vh; background: white" data-expect="safe-area:improve">short header</nav>
      </section>
    `;

    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads viewport-fit from the last viewport meta", async () => {
    for (const el of document.head.querySelectorAll(
      '[data-test="safe-area"]'
    )) {
      el.remove();
    }

    setViewport("width=device-width, initial-scale=1");
    setViewport("width=device-width; viewport-fit = COVER");
    document.body.innerHTML = `<section><nav style="${BOTTOM}" data-expect="safe-area:improve">bar</nav></section>`;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
