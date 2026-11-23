import { afterEach, describe, expect, it, vi } from "vitest";

import { createPomitka, start } from "../src";
import type { Instance } from "../src";
import { RULES } from "../src/rules";
import { name } from "../src/rules/name";
import type { Rule } from "../src/types";

const live: Instance[] = [];

const THROWING: Rule = {
  meta: {
    family: "test",
    help: "throws on start",
    id: "throws-on-start",
    label: "throws",
    level: "a",
    title: "throws",
    wcag: "0.0.0",
  },
  scope: "live",
  watch: () => {
    throw new Error("broken live rule");
  },
};

const liveRule = (id: string, cleanup: () => void): Rule => ({
  meta: { ...THROWING.meta, id },
  scope: "live",
  watch: () => cleanup,
});

const rulesOf = (instance: Instance): string[] =>
  instance
    .issues()
    .map((issue) => issue.rule)
    .toSorted();

describe("hostile pages", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    Reflect.deleteProperty(window, "navigation");
    document.body.replaceChildren();
  });

  it("keeps running when the page replaces window.navigation", async () => {
    Object.defineProperty(window, "navigation", {
      configurable: true,
      value: { current: "home" },
    });

    document.body.innerHTML = "<main><button></button></main>";

    const instance = createPomitka({ rules: RULES });

    live.push(instance);
    await instance.settled();

    expect(rulesOf(instance)).toContain("name");
  });

  it("turns off only the live rule that throws when it starts", async () => {
    document.body.innerHTML = "<main><button></button></main>";

    const logged = vi.spyOn(console, "error").mockReturnValue(undefined);

    try {
      const instance = createPomitka({ rules: [THROWING, name] });

      live.push(instance);
      await instance.settled();

      expect(rulesOf(instance)).toStrictEqual(["name"]);
      expect(String(logged.mock.calls[0]?.[0])).toContain("throws-on-start");

      instance.setLevel("aaa");
      await instance.settled();

      expect(instance.destroyed()).toBeFalsy();
      expect(logged).toHaveBeenCalledOnce();
    } finally {
      logged.mockRestore();
    }
  });

  it("stops every live rule when one cleanup throws", async () => {
    const logged = vi.spyOn(console, "error").mockReturnValue(undefined);
    const stopped: string[] = [];

    try {
      const instance = createPomitka({
        rules: [
          liveRule("first", () => {
            throw new Error("broken cleanup");
          }),
          liveRule("second", () => {
            stopped.push("second");
          }),
        ],
      });

      await instance.settled();
      instance.destroy();

      expect(stopped).toStrictEqual(["second"]);
      expect(instance.destroyed()).toBeTruthy();
      expect(String(logged.mock.calls[0]?.[0])).toContain("first");
    } finally {
      logged.mockRestore();
    }
  });

  it("keeps checking when the page shadows localName on an element", async () => {
    document.body.innerHTML = `<iframe title="ad" srcdoc="<p>x</p>"></iframe><x-ad></x-ad><button></button>`;

    for (const el of document.querySelectorAll("iframe, x-ad")) {
      Object.defineProperty(el, "localName", { get: () => {} });
    }

    const errors: string[] = [];
    const instance = start({ force: true, id: "local-name" });

    live.push(instance);

    instance.subscribe((event) => {
      if (event.type === "error") {
        errors.push(event.message);
      }
    });

    await instance.settled();

    expect([rulesOf(instance), errors]).toStrictEqual([["name"], []]);
  });

  it("keeps drawing when the page swaps out setKeyframes", async () => {
    const original = Object.getOwnPropertyDescriptor(
      KeyframeEffect.prototype,
      "setKeyframes"
    );
    const errors: string[] = [];

    const onError = (event: ErrorEvent): void => {
      errors.push(event.message);
    };

    Reflect.deleteProperty(KeyframeEffect.prototype, "setKeyframes");
    window.addEventListener("error", onError);

    try {
      document.body.innerHTML = `<div id="box" style="height:120px;overflow:auto"><div style="height:600px;width:900px"><button></button></div></div>`;

      const instance = start({ force: true, id: "keyframes" });

      live.push(instance);
      await instance.settled();
      document.querySelector("#box")?.scrollTo(40, 200);
      await instance.settled();

      expect([rulesOf(instance), errors]).toStrictEqual([["name"], []]);
    } finally {
      window.removeEventListener("error", onError);

      if (original) {
        Object.defineProperty(
          KeyframeEffect.prototype,
          "setKeyframes",
          original
        );
      }
    }
  });
});
