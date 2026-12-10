import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { styleOf } from "../src/core/dom";
import { forcedFocus } from "../src/rules/forced-focus";
import { hoverShift } from "../src/rules/hover-shift";
import { motionReduced } from "../src/rules/motion-reduced";
import { selectColors } from "../src/rules/select-colors";
import { stickyHover } from "../src/rules/sticky-hover";
import type { Rule, RuleContext } from "../src/types";
import { createDispatch } from "../src/watch/dispatch";

declare const POMITKA_BENCH: string;

const RULES: readonly Rule[] = [
  forcedFocus,
  hoverShift,
  motionReduced,
  selectColors,
  stickyHover,
];

const ELEMENTS = 5000;
const SHEETS = 50;
const RUNS = 7;
const BUDGET_MS = 15;

const sheetCss = (sheet: number): string => {
  const rules: string[] = [];

  for (let rule = 0; rule < 40; rule += 1) {
    const k = sheet * 40 + rule;

    rules.push(
      `.c${k % 400} { color: rgb(${k % 200}, 40, 60); padding: ${k % 9}px; transition: ${k % 5 === 0 ? "all" : "opacity"} 150ms; }`,
      `.c${k % 400}:hover { background: #eee; ${k % 7 === 0 ? "font-weight: 700;" : ""} }`,
      `.c${k % 400}:focus-visible { box-shadow: 0 0 0 2px blue; }`,
      `@media (min-width: ${600 + (k % 5) * 100}px) { .g${k % 50} > .c${k % 400} { margin: 2px; } }`
    );
  }

  rules.push(
    `@keyframes k${sheet} { from { opacity: 0; } to { opacity: 1; } }`,
    `@media (prefers-reduced-motion: reduce) { .c${sheet} { animation: none; } }`
  );

  return rules.join("\n");
};

const TAGS = [
  (i: number) => `<p class="c${i % 400}">paragraph ${i} with some text</p>`,
  (i: number) => `<a class="c${i % 400}" href="#a${i}">link ${i}</a>`,
  (i: number) => `<button class="c${i % 400}">button ${i}</button>`,
  (i: number) =>
    `<label>field ${i} <input class="c${i % 400}" name="f${i}"></label>`,
  (i: number) =>
    `<img class="c${i % 400}" alt="img ${i}" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="8" height="8">`,
  (i: number) => `<span class="c${i % 400}">span ${i}</span>`,
  (i: number) =>
    `<select class="c${i % 400}" aria-label="s${i}"><option>a</option></select>`,
  (i: number) => `<div class="c${i % 400}"><span>nested ${i}</span></div>`,
];

const bodyHtml = (): string => {
  const groups: string[] = [];
  let count = 0;

  for (let group = 0; count < ELEMENTS; group += 1) {
    const items: string[] = [];

    for (let item = 0; item < 20 && count < ELEMENTS; item += 1) {
      items.push(TAGS[count % TAGS.length]?.(count) ?? "");
      count += 1;
    }

    groups.push(
      `<section class="g${group % 50}"><h2>group ${group}</h2>${items.join("")}</section>`
    );
  }

  return `<main>${groups.join("")}</main>`;
};

const contextOf = (): RuleContext => {
  const memo = new Map<string, unknown>();

  const remember = <T>(key: string, create: () => T): T => {
    if (!memo.has(key)) {
      memo.set(key, create());
    }

    return memo.get(key) as T;
  };

  return {
    byId: () => null,
    doc: document,
    hosts: false,
    isOwn: () => false,
    pass: remember,
    passthrough: new Set(),
    shadowRootOf: (el) => el.shadowRoot,
    slice: remember,
    target: "aa",
    win: window,
  };
};

const median = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

const timePass = (
  elements: readonly Element[],
  rules: readonly Rule[]
): number => {
  const dispatch = createDispatch(rules);
  const ctx = contextOf();
  let seen = 0;
  const started = performance.now();

  for (const el of elements) {
    seen += styleOf(el).contentVisibility.length;

    for (const rule of dispatch(el)) {
      rule.check?.(el, ctx);
    }
  }

  const spent = performance.now() - started;

  return seen < 0 ? 0 : spent;
};

const BENCH_OFF = POMITKA_BENCH !== "1";

describe.skipIf(BENCH_OFF)(
  "css index rules on the synthetic bench page",
  () => {
    const styles: HTMLStyleElement[] = [];

    afterEach(() => {
      for (const style of styles.splice(0)) {
        style.remove();
      }

      document.body.replaceChildren();
    });

    it("keeps the five rules under budget per pass", () => {
      for (let sheet = 0; sheet < SHEETS; sheet += 1) {
        const style = document.createElement("style");

        style.textContent = sheetCss(sheet);
        document.head.append(style);
        styles.push(style);
      }

      document.body.innerHTML = bodyHtml();

      const elements = [...document.body.querySelectorAll("*")];
      const base = timePass(elements, []);
      const cold = timePass(elements, RULES) - base;
      const warm: number[] = [];

      for (let run = 0; run < RUNS; run += 1) {
        warm.push(timePass(elements, RULES) - timePass(elements, []));
      }

      const result = {
        browser: server.browser,
        coldMs: Math.round(cold * 10) / 10,
        elements: elements.length,
        warmMs: Math.round(median(warm) * 10) / 10,
      };

      console.info(`css rules bench ${JSON.stringify(result)}`);

      console.info(
        RULES.map((rule) => {
          const each: number[] = [];

          for (let run = 0; run < RUNS; run += 1) {
            each.push(timePass(elements, [rule]) - timePass(elements, []));
          }

          const dispatch = createDispatch([rule]);
          const ctx = contextOf();
          const hits = elements.filter((el) =>
            dispatch(el).some((one) => one.check?.(el, ctx))
          ).length;

          return `${rule.meta.id} ${median(each).toFixed(1)} (${String(hits)} found)`;
        }).join(", ")
      );

      expect(result.elements).toBeGreaterThan(ELEMENTS);

      expect(server.browser === "chromium" ? median(warm) : 0).toBeLessThan(
        BUDGET_MS
      );
    });
  }
);
