import { afterEach, describe, expect, it } from "vitest";

import { firstOwnHit } from "../src/core/dom";
import { coveredControl } from "../src/rules/covered-control";
import type { Finding, Rule, RuleContext } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const BOX = "position: relative; display: inline-block; margin: 2px";

const OVER = "position: absolute; inset: 0";

const FIXTURE = `
  <style>
    #covered-fixture button, #covered-fixture input, #covered-fixture a { font: 12px sans-serif; }
  </style>
  <section id="covered-fixture" style="width: 360px; line-height: 1.2">
    <span style="${BOX}"><button data-expect="covered-control:improve">under glass</button><span style="${OVER}"></span></span>
    <span style="${BOX}"><a href="/x" data-expect="covered-control:improve">under panel</a><span style="${OVER}; background: white"></span></span>
    <span style="${BOX}"><input aria-label="email" data-expect="covered-control:improve"><span style="${OVER}; color: gray">you@example.com</span></span>
    <span style="${BOX}"><span role="button" tabindex="0" data-expect="covered-control:improve">roled</span><span style="${OVER}; z-index: 1"></span></span>
    <span style="${BOX}"><button style="position: relative; z-index: 2">lifted</button><span style="${OVER}; z-index: 1"></span></span>
    <span style="${BOX}"><button>passes through</button><span style="${OVER}; pointer-events: none"></span></span>
    <span style="${BOX}"><input id="floating" style="padding-top: 8px"><label for="floating" style="${OVER}; font-size: 10px">name</label></span>
    <label style="${BOX}"><input aria-label="wrapped"><span style="${OVER}"></span></label>
    <span style="${BOX}"><button style="width: 120px">half covered</button><span style="position: absolute; top: 0; bottom: 0; right: 0; width: 30px"></span></span>
    <span style="${BOX}"><input type="checkbox" aria-label="peer" style="position: absolute; opacity: 0; width: 16px; height: 16px; margin: 0"><span style="display: inline-block; width: 16px; height: 16px; border: 1px solid"></span></span>
    <span style="${BOX}"><input type="checkbox" aria-label="sr" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)"><span>sr only</span></span>
    <span style="${BOX}"><button disabled>disabled</button><span style="${OVER}"></span></span>
    <span style="${BOX}" aria-hidden="true"><button tabindex="-1">hidden</button><span style="${OVER}"></span></span>
    <span style="${BOX}"><button role="checkbox" aria-checked="false" aria-label="radix">x</button><input type="checkbox" aria-hidden="true" tabindex="-1" style="position: absolute; pointer-events: none; opacity: 0; margin: 0; transform: translateX(-100%); width: 16px; height: 16px"></span>
    <span style="${BOX}"><svg aria-hidden="true" width="14" height="14" style="position: absolute; left: 6px; top: 4px; pointer-events: none"><circle cx="7" cy="7" r="6"></circle></svg><input aria-label="search" style="padding-left: 24px"></span>
    <span style="${BOX}"><button>opened menu</button><div role="menu" style="${OVER}; background: white"><div role="menuitem">item</div></div></span>
    <span style="${BOX}"><button>tooltip</button><div role="tooltip" style="${OVER}; background: black; color: white">tip</div></span>
    <span style="${BOX}"><button>faded</button><span style="${OVER}; opacity: 0"></span></span>
    <span style="${BOX}; transform: translateZ(0)"><button>under header</button><span style="position: fixed; inset: 0; background: white"></span></span>
    <span style="${BOX}; transform: translateZ(0); width: 140px; height: 24px; vertical-align: top"><span style="position: fixed; inset: 0"><button data-expect="covered-control:improve">pinned under pinned</button></span><span style="position: fixed; inset: 0; z-index: 1"></span></span>
    <span style="display: inline-block; height: 24px; overflow: auto; margin: 2px"><span style="display: block; height: 24px">top</span><button>scrolled away</button></span><span style="display: inline-block; vertical-align: top">next</span>
    <p style="width: 120px; margin: 2px">some words then <a href="/wrap">a link that wraps over lines</a> <strong>and</strong> more</p>
    <div style="position: relative; margin: 2px; width: 200px"><a href="/card" style="display: block">card title</a><button style="position: relative; z-index: 1">card action</button></div>
  </section>
`;

const RULES = [coveredControl];

const ownLayer = (el: Element): boolean => el.localName.startsWith("pomitka");

const transientSteps = function* transientSteps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  const found = (yield* coveredControl.steps?.(root, ctx) ?? []) ?? [];

  document.querySelector("#cover")?.remove();

  return found;
};

const probeSteps = function* probeSteps(): Generator<
  number | undefined,
  Finding[],
  undefined
> {
  yield 1;

  const node = document.querySelector("#p");

  return node
    ? [{ confirm: true, node, rule: "probe-page", tier: "certain" }]
    : [];
};

describe("covered-control", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("flags controls under another element and nothing else", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("runs at aaa too", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aaa", RULES);

    expect(mismatches(engine, "aaa")).toStrictEqual([]);
  });

  it("names the cover in the finding", async () => {
    document.body.innerHTML = `<section><span style="${BOX}"><button id="b">go</button><span class="glass" style="${OVER}"></span></span></section>`;
    engine = await audit("aa", RULES);

    expect(
      [...engine.issues.values()].map((issue) => [
        issue.tier,
        issue.data?.cover,
      ])
    ).toStrictEqual([["improve", "span.glass"]]);
  });

  it("skips everything outside an open modal dialog", async () => {
    document.body.innerHTML = `
      <section>
        <span style="${BOX}"><button>behind</button><span style="${OVER}"></span></span>
        <dialog id="modal"><span style="${BOX}"><button data-expect="covered-control:improve">inside</button><span style="${OVER}"></span></span><button>close</button></dialog>
      </section>
    `;

    document.querySelector<HTMLDialogElement>("#modal")?.showModal();
    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("stays quiet under a transparent backdrop that spans the page", async () => {
    document.body.innerHTML = `
      <section style="position: relative">
        <button>under backdrop</button>
        <div style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh"></div>
      </section>
    `;

    engine = await audit("aa", RULES);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("drops the finding once the cover goes away", async () => {
    document.body.innerHTML = `<section><span style="${BOX}"><button>go</button><span id="cover" style="${OVER}"></span></span></section>`;
    engine = await audit("aa", RULES);

    expect([...engine.issues.values()]).toHaveLength(1);

    document.querySelector("#cover")?.remove();

    await expect
      .poll(() => [...(engine?.issues.values() ?? [])].length, {
        timeout: 4000,
      })
      .toBe(0);
  });

  it("drops an overlap that is gone by the time it is confirmed", async () => {
    document.body.innerHTML = `<section><span style="${BOX}"><button>go</button><span id="cover" style="${OVER}"></span></span></section>`;

    const transient: Rule = { ...coveredControl, steps: transientSteps };

    engine = await audit("aa", [transient]);

    expect([...engine.issues.values()]).toStrictEqual([]);
  });

  it("confirms findings from core page rules too", async () => {
    document.body.innerHTML = '<section><p id="p">text</p></section>';

    const asked: Element[] = [];
    const probe: Rule = {
      confirm: (el) => {
        asked.push(el);

        return "checked again";
      },
      meta: {
        family: "test",
        help: "probe",
        id: "probe-page",
        label: "probe",
        level: "a",
        title: "probe",
        wcag: "0.0.0",
      },
      scope: "page",
      steps: probeSteps,
    };

    engine = await audit("aa", [probe]);

    expect(asked.map((el) => el.id)).toStrictEqual(["p"]);

    expect(
      [...engine.issues.values()].map((issue) => [
        issue.tier,
        issue.reason,
        issue.confirm,
      ])
    ).toStrictEqual([["review", "checked again", undefined]]);
  });

  it("hit-tests past our own layers to the page", () => {
    document.body.innerHTML = `<section><button id="under" style="position: fixed; left: 0; top: 0; width: 60px; height: 30px">go</button><pomitka-layer style="position: fixed; left: 0; top: 0; width: 60px; height: 30px; display: block"></pomitka-layer></section>`;

    expect(firstOwnHit(document, 10, 10, ownLayer)?.id).toBe("under");

    expect(firstOwnHit(document, 10, 10, () => false)?.localName).toBe(
      "pomitka-layer"
    );

    expect(firstOwnHit(document, -5, -5, ownLayer)).toBeNull();
  });
});
