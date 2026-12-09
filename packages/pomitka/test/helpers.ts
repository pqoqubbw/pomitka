import { server, userEvent } from "vitest/browser";

import { tagOf } from "../src/core/dom";
import { RULES } from "../src/rules";
import type { Rule, Target } from "../src/types";
import { createEngine } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";

const isOwn = (el: Element): boolean => tagOf(el).startsWith("pomitka");

const settled = async (engine: Engine): Promise<void> => {
  await new Promise<void>((resolve) => {
    const unsubscribe = engine.subscribe((_changed, partial) => {
      if (partial !== true) {
        unsubscribe();
        resolve();
      }
    });
  });
};

const instant = (rules: readonly Rule[]): boolean =>
  rules.every((rule) => rule.scope !== "live") &&
  document.body.querySelector("iframe, object, embed") === null &&
  [...document.body.querySelectorAll("img")].every((img) => img.complete);

const audit = async (
  target: Target,
  rules: readonly Rule[] = RULES
): Promise<Engine> => {
  const engine = createEngine({
    ignore: [],
    isOwn,
    root: document.body,
    rules,
    target,
  });
  const done = settled(engine);

  engine.start();

  if (instant(rules)) {
    await engine.flushNow();
  }

  await done;

  return engine;
};

const found = (engine: Engine): Map<Element, Set<string>> => {
  const map = new Map<Element, Set<string>>();

  for (const issue of engine.issues.values()) {
    const set = map.get(issue.el) ?? new Set<string>();

    set.add(`${issue.rule}:${issue.tier}`);
    map.set(issue.el, set);
  }

  return map;
};

const expected = (el: HTMLElement, target: Target): string[] => {
  const base = el.dataset.expect?.split(" ") ?? [];
  const aaa = target === "aaa" ? (el.dataset.expectAaa?.split(" ") ?? []) : [];

  return [...base, ...aaa].toSorted();
};

const mismatches = (engine: Engine, target: Target): string[] => {
  const actual = found(engine);

  return [...document.body.querySelectorAll<HTMLElement>("section *")].flatMap(
    (el) => {
      const got = [...(actual.get(el) ?? [])].toSorted().join(" ");
      const want = expected(el, target).join(" ");

      return got === want
        ? []
        : [`${el.outerHTML}: got "${got}", want "${want}"`];
    }
  );
};

const TAB_KEY = server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}";

const pressTab = async (): Promise<void> => {
  await userEvent.keyboard(TAB_KEY);
};

const parkPointer = async (): Promise<void> => {
  const corner = document.createElement("div");

  corner.style.cssText =
    "position: fixed; right: 0; bottom: 0; width: 4px; height: 4px";

  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
};

const sleep = async (ms: number): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

export { audit, isOwn, mismatches, parkPointer, pressTab, settled, sleep };
