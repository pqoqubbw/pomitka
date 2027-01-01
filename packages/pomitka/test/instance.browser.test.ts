import { afterEach, describe, expect, it, vi } from "vitest";

import { attachOverlay, createPomitka, start } from "../src";
import type { Instance, PomitkaEvent } from "../src";
import { nextFrame } from "../src/live/keyboard";
import { OPEN_EVENT, holdOpen, watchLeaving } from "../src/live/navigation";
import type { Leave } from "../src/live/navigation";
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

  it("stay off with one error event in a document without a body", async () => {
    const { body } = document;
    const events: PomitkaEvent[] = [];
    const earlier = make({ id: "bodyless" });

    body.remove();

    try {
      const instance = createPomitka({ id: "bodyless", rules: RULES });

      instance.subscribe(
        (event) => {
          events.push(event);
        },
        { replay: true }
      );

      attachOverlay(instance);

      expect({
        destroyed: instance.destroyed(),
        earlier: earlier.destroyed(),
        events: events.map((event) => event.type),
        hosts: document.querySelectorAll("pomitka-root").length,
        id: instance.id,
        issues: instance.issues(),
        settled: await instance.settled(),
      }).toStrictEqual({
        destroyed: true,
        earlier: true,
        events: ["snapshot", "error"],
        hosts: 0,
        id: "bodyless",
        issues: [],
        settled: true,
      });
    } finally {
      document.documentElement.append(body);
    }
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
    expect(one.destroyed()).toBe(false);
    expect(two.destroyed()).toBe(false);
  });

  it("replace an instance with the same id", async () => {
    document.body.innerHTML = FIXTURE;

    const first = make({ id: "same" });
    const second = make({ id: "same" });

    await second.settled();

    expect(first.destroyed()).toBe(true);
    expect(second.destroyed()).toBe(false);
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
      .toBe(true);

    expect(events[0]?.type).toBe("snapshot");

    const seqs = events.slice(1).map((event) => event.seq);

    expect(seqs).toStrictEqual(seqs.toSorted((a, b) => a - b));
    expect(new Set(seqs).size).toBe(seqs.length);
    expect(events.some((event) => event.type === "checking")).toBe(true);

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
    expect(instance.destroyed()).toBe(true);
  });

  it("do not raise each other forever with two overlays", async () => {
    document.body.innerHTML = FIXTURE;

    const one = make({ id: "one" });
    const two = make({ id: "two" });
    const dialog = document.createElement("div");
    const raised: string[] = [];
    let shown = false;

    const count = (event: Event): void => {
      if (shown) {
        raised.push(
          event.target instanceof Element ? event.target.localName : ""
        );
      }

      shown ||= event.target === dialog;
    };

    document.addEventListener("toggle", count, true);

    const detachOne = attachOverlay(one);
    const detachTwo = attachOverlay(two);

    dialog.setAttribute("popover", "manual");
    document.body.append(dialog);

    await new Promise((resolve) => {
      dialog.addEventListener("toggle", resolve, { once: true });
      dialog.showPopover();
    });

    await nextFrame();
    await nextFrame();

    document.removeEventListener("toggle", count, true);
    detachOne();
    detachTwo();

    expect(raised).toStrictEqual(["pomitka-root", "pomitka-root"]);
    expect(document.querySelectorAll("pomitka-root")).toHaveLength(0);
  });

  it("start warns once and stays unexposed in a document without a body", () => {
    const { body } = document;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    body.remove();

    try {
      const instance = start({ live: false, rules: RULES });

      expect({
        destroyed: instance.destroyed(),
        exposed: "pomitka" in globalThis,
        hosts: document.querySelectorAll("pomitka-root").length,
        warnings: warn.mock.calls,
      }).toStrictEqual({
        destroyed: true,
        exposed: false,
        hosts: 0,
        warnings: [
          [
            "pomitka found no body on this page yet, so it stays off; call start() after DOMContentLoaded",
          ],
        ],
      });
    } finally {
      warn.mockRestore();
      document.documentElement.append(body);
    }
  });

  it("start prints a rule that failed and was turned off", async () => {
    const failure = new Error("broken rule");
    const print = vi.spyOn(console, "error").mockImplementation(() => {});

    document.body.innerHTML = FIXTURE;

    const instance = start({
      live: false,
      overlay: false,
      rules: [
        {
          check: () => {
            throw failure;
          },
          meta: { ...role.meta, id: "broken" },
          scope: "element",
        },
      ],
    });

    await instance.settled();

    const printed = print.mock.calls;

    print.mockRestore();
    instance.destroy();

    expect(printed).toStrictEqual([
      ["pomitka: rule broken failed and is turned off until reload", failure],
    ]);
  });

  it("start stays off when an old library replaced Element or contains", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const contains = vi
      .spyOn(Node.prototype, "contains")
      .mockReturnValue(false);
    const loose = start({ live: false, rules: RULES });

    contains.mockRestore();
    vi.stubGlobal("Element", vi.fn());

    const swapped = start({ live: false, rules: RULES });

    vi.unstubAllGlobals();
    warn.mockRestore();

    expect([loose, swapped].map(({ destroyed }) => destroyed())).toStrictEqual([
      true,
      true,
    ]);

    expect(document.querySelectorAll("pomitka-root")).toHaveLength(0);
  });

  it("start works when an old library throws on a loose node and a bare listener", () => {
    const listen = vi.spyOn(EventTarget.prototype, "addEventListener");
    const remove = vi
      .spyOn(Element.prototype, "remove")
      .mockImplementation(function removeFrom(this: Element) {
        if (this.parentNode === null) {
          throw new TypeError("no parent");
        }

        this.replaceWith();
      });

    document.body.innerHTML = FIXTURE;

    const instance = start({ rules: RULES });
    const { contexts } = listen.mock;

    listen.mockRestore();
    remove.mockRestore();
    live.push(instance);

    expect(instance.destroyed()).toBe(false);
    expect(contexts).not.toContain(undefined);
    expect(document.querySelectorAll("pomitka-root")).toHaveLength(1);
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

describe("window.open signal", () => {
  const native = window.open;

  afterEach(() => {
    window.open = native;
  });

  it("hears an open signalled from another world", () => {
    const heard: Leave[] = [];
    const leaving = watchLeaving(window, (kind) => {
      heard.push(kind);
    });

    window.dispatchEvent(new Event(OPEN_EVENT));
    leaving.stop();
    window.dispatchEvent(new Event(OPEN_EVENT));

    expect(heard).toStrictEqual(["window"]);
  });

  it("signals each call once through stacked wrappers", () => {
    const calls: string[] = [];

    const stub = (url?: string | URL): Window | null => {
      calls.push(String(url));

      return null;
    };

    const signals: Event[] = [];

    const count = (event: Event): void => {
      signals.push(event);
    };

    window.open = stub;
    window.addEventListener(OPEN_EVENT, count);

    const first = holdOpen(window);
    const inner = window.open;

    window.open = (...args) => inner(...args);

    const second = holdOpen(window);

    window.open("/one");
    second();
    first();
    window.removeEventListener(OPEN_EVENT, count);

    expect(calls).toStrictEqual(["/one"]);
    expect(signals).toHaveLength(1);
  });
});
