import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance, PomitkaOptions } from "../src";
import { cursorLink } from "../src/rules/cursor-link";
import { name } from "../src/rules/name";
import { videoInline } from "../src/rules/video-inline";
import type { Counts, Rule } from "../src/types";
import { createEngine } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";
import { settled } from "./helpers";

const FIXTURE = `
  <section>
    <button id="unnamed"></button>
    <video id="clip" autoplay muted width="160" height="90"></video>
  </section>
`;

const CONFIRMED: Rule = {
  check: (el) =>
    el.localName === "p"
      ? { confirm: true, rule: "confirmed", tier: "improve" }
      : null,
  confirm: (el) => el.id === "kept",
  meta: {
    family: "improve-layout",
    help: "",
    id: "confirmed",
    label: "",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "",
    wcag: "",
  },
  scope: "element",
};

const live: Instance[] = [];

const make = (options: PomitkaOptions = {}): Instance => {
  const instance = createPomitka({ rules: [name, videoInline], ...options });

  live.push(instance);

  return instance;
};

const improveOf = (instance: Instance) =>
  instance.report().issues.filter((issue) => issue.rule === "video-inline");

describe("improve tier", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("counts improve apart from certain and review", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make();
    const seen: Counts[] = [];

    instance.subscribe((event) => {
      if (event.type === "settled") {
        seen.push(event.counts);
      }
    });

    await instance.settled();

    expect(instance.report().counts).toStrictEqual({
      certain: 1,
      improve: 1,
      review: 0,
    });

    expect(seen.at(-1)).toStrictEqual({ certain: 1, improve: 1, review: 0 });
  });

  it("runs the improve rules at aaa too", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make({ level: "aaa" });

    await instance.settled();

    expect(improveOf(instance).map((issue) => issue.selector)).toStrictEqual([
      "#clip",
    ]);
  });

  it("serialises improve findings with their source and no criterion", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make();

    await instance.settled();

    expect(improveOf(instance)).toMatchObject([
      {
        fix: { code: "playsinline" },
        selector: "#clip",
        spec: "platform guideline",
        tier: "improve",
        wcag: "",
      },
    ]);

    expect(improveOf(instance)[0]?.since).toBeUndefined();

    expect(instance.markdown()).toContain(
      "- improve, platform guideline, not a wcag failure"
    );
  });

  it("ignores an improve finding answered fine and refuses bug", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make();

    await instance.settled();

    const [finding] = improveOf(instance);

    expect(instance.answer(finding?.id ?? "", "bug")).toBeFalsy();
    expect(instance.answer(finding?.id ?? "", "fine")).toBeTruthy();
    expect(improveOf(instance)).toMatchObject([{ answered: "fine" }]);

    expect(instance.report().counts).toStrictEqual({
      certain: 1,
      improve: 0,
      review: 0,
    });
  });

  it("keeps improve inside shadow roots and under wcag 2.1", async () => {
    document.body.innerHTML = '<section><div id="host"></div></section>';

    document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" })
      .append(
        Object.assign(document.createElement("video"), {
          autoplay: true,
          height: 90,
          width: 160,
        })
      );

    const now = make();
    const old = make({ id: "old", wcag: "2.1" });

    await Promise.all([now.settled(), old.settled()]);

    for (const instance of [now, old]) {
      expect(
        instance
          .issues()
          .map(({ reason, rule, tier }) => ({ reason, rule, tier }))
      ).toStrictEqual([
        { reason: undefined, rule: "video-inline", tier: "improve" },
      ]);
    }
  });

  it("drops an unconfirmed improve finding instead of turning it into review", async () => {
    document.body.innerHTML =
      '<section><p id="kept">a</p><p id="dropped">b</p></section>';

    const instance = createPomitka({ rules: [CONFIRMED] });

    live.push(instance);
    await instance.settled();

    expect(
      instance.issues().map((issue) => [issue.el.id, issue.tier, issue.confirm])
    ).toStrictEqual([["kept", "improve", undefined]]);
  });
});

const listItem = (id: string): HTMLLIElement => {
  const li = document.createElement("li");

  li.innerHTML = `<a id="${id}" href="/${id}" style="cursor: default">${id}</a>`;

  return li;
};

describe("improve findings on an appending list", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("places new findings in order without walking the rest of the page", async () => {
    const STATIC = 300;

    document.body.innerHTML = `<section><div id="static">${"<p>still</p>".repeat(STATIC)}</div><ul id="list"><li><a id="a1" href="/1" style="cursor: default">1</a></li></ul></section>`;

    const still = new Set(document.querySelectorAll("#static p"));
    let walked = 0;
    const current = createEngine({
      ignore: [],
      isOwn: (el) => {
        if (still.has(el)) {
          walked += 1;
        }

        return el.localName.startsWith("pomitka");
      },
      root: document.body,
      rules: [cursorLink],
      target: "aa",
    });

    engine = current;

    const first = settled(current);

    current.start();
    await first;

    const list = document.querySelector("#list");

    walked = 0;

    for (const id of ["a2", "a3", "a4"]) {
      const next = settled(current);

      list?.append(listItem(id));
      await next;
    }

    const next = settled(current);

    list?.prepend(listItem("a0"));
    await next;

    expect(
      [...current.issues.values()].map((issue) => issue.el.id)
    ).toStrictEqual(["a0", "a1", "a2", "a3", "a4"]);

    expect(walked).toBe(0);
  });
});
