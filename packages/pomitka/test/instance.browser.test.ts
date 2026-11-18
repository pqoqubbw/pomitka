import { afterEach, describe, expect, it } from "vitest";

import { attachOverlay, createPomitka, start } from "../src";
import type { Instance, PomitkaEvent } from "../src";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import { title } from "../src/rules/title";

const RULES = [name, role];

const FIXTURE = `
  <section id="one"><button></button></section>
  <section id="two"><div role="buton">x</div></section>
`;

const live: Instance[] = [];

const make = (options: Parameters<typeof createPomitka>[0]): Instance => {
  const instance = createPomitka({ rules: RULES, ...options });

  live.push(instance);

  return instance;
};

const rulesOf = (instance: Instance): string[] =>
  instance
    .issues()
    .map((issue) => issue.rule)
    .toSorted();

describe("instances", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("run side by side on their own roots", async () => {
    document.body.innerHTML = FIXTURE;

    const [first, second] = document.querySelectorAll("section");

    if (!first || !second) {
      throw new Error("fixture is missing its sections");
    }

    const one = make({ root: first });
    const two = make({ root: second });

    await Promise.all([one.settled(), two.settled()]);

    expect(rulesOf(one)).toStrictEqual(["name"]);
    expect(rulesOf(two)).toStrictEqual(["role"]);
    expect(one.destroyed()).toBeFalsy();
    expect(two.destroyed()).toBeFalsy();
  });

  it("replace an instance with the same id", async () => {
    document.body.innerHTML = FIXTURE;

    const first = make({ id: "same" });
    const second = make({ id: "same" });

    await second.settled();

    expect(first.destroyed()).toBeTruthy();
    expect(second.destroyed()).toBeFalsy();
  });

  it("send a snapshot first, then events in order", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make({});
    const events: PomitkaEvent[] = [];

    instance.subscribe(
      (event) => {
        events.push(event);
      },
      { replay: true }
    );

    await expect
      .poll(() => events.some((e) => e.type === "settled"))
      .toBeTruthy();

    expect(events[0]?.type).toBe("snapshot");

    const seqs = events.slice(1).map((event) => event.seq);

    expect(seqs).toStrictEqual(seqs.toSorted((a, b) => a - b));
    expect(new Set(seqs).size).toBe(seqs.length);
    expect(events.some((event) => event.type === "checking")).toBeTruthy();

    const change = events.find((event) => event.type === "change");

    expect(change?.type === "change" && change.counts.certain).toBe(2);
  });

  it("serialise issues and announce the end", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make({});
    const kinds: string[] = [];

    instance.subscribe((event) => {
      kinds.push(event.type);
    });

    await instance.settled();

    const json = instance.json();

    expect(structuredClone(json)).toStrictEqual(json);

    expect(json.map((issue) => issue.rule).toSorted()).toStrictEqual([
      "name",
      "role",
    ]);

    instance.destroy();

    expect(kinds.at(-1)).toBe("destroy");
    expect(instance.destroyed()).toBeTruthy();
  });

  it("do not raise each other forever with two overlays", async () => {
    document.body.innerHTML = FIXTURE;

    const one = make({ id: "one" });
    const two = make({ id: "two" });
    let toggles = 0;

    const count = (): void => {
      toggles += 1;
    };

    document.addEventListener("toggle", count, true);

    const detachOne = attachOverlay(one);
    const detachTwo = attachOverlay(two);
    const dialog = document.createElement("div");

    dialog.setAttribute("popover", "manual");
    document.body.append(dialog);
    dialog.showPopover();

    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });

    document.removeEventListener("toggle", count, true);
    detachOne();
    detachTwo();

    expect(toggles).toBeLessThan(50);
    expect(document.querySelectorAll("pomitka-root")).toHaveLength(0);
  });

  it("leave nothing behind after a strict-mode style remount", async () => {
    document.body.innerHTML = FIXTURE;

    const first = start({ rules: RULES });

    first.destroy();

    const second = start({ rules: RULES });

    live.push(second);
    await second.settled();

    expect(document.querySelectorAll("pomitka-root")).toHaveLength(1);
    expect(rulesOf(second)).toStrictEqual(["name", "role"]);
  });

  it("follow a new body when the page swaps it", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = make({});

    await instance.settled();

    const fresh = document.createElement("body");

    fresh.innerHTML = '<a href="/x"></a>';
    document.body.replaceWith(fresh);

    await expect
      .poll(() => instance.issues().map((issue) => issue.el.localName))
      .toStrictEqual(["a"]);
  });

  it("leave page-wide rules to an instance that covers the page", async () => {
    document.body.innerHTML = FIXTURE;

    const before = document.title;

    document.title = "";

    try {
      const [section] = document.querySelectorAll("section");

      if (!section) {
        throw new Error("fixture is missing its section");
      }

      const scoped = make({ root: section, rules: [title, name] });
      const whole = make({ rules: [title, name] });

      await Promise.all([scoped.settled(), whole.settled()]);

      expect(rulesOf(scoped)).toStrictEqual(["name"]);
      expect(rulesOf(whole)).toContain("title");
    } finally {
      document.title = before;
    }
  });

  it("put the overlay host back when the page removes it", async () => {
    document.body.innerHTML = FIXTURE;

    const instance = start({ rules: RULES });

    live.push(instance);
    await instance.settled();
    document.querySelector("pomitka-root")?.remove();
    instance.rescan();

    await expect
      .poll(() => document.querySelectorAll("pomitka-root").length)
      .toBe(1);
  });

  it("gives window.open back when the last instance stops", async () => {
    document.body.innerHTML = FIXTURE;

    const native = window.open;
    const instance = createPomitka({});

    await instance.settled();

    expect(window.open).not.toBe(native);

    instance.destroy();

    expect(window.open).toBe(native);
  });
});
