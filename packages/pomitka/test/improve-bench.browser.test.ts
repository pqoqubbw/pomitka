import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { cssIndexOf } from "../src/core/css-index";
import { styleOf } from "../src/core/dom";
import { anchorUnderHeader } from "../src/rules/anchor-under-header";
import { colorScheme } from "../src/rules/color-scheme";
import { coveredControl } from "../src/rules/covered-control";
import { cursorDisabled } from "../src/rules/cursor-disabled";
import { cursorLink } from "../src/rules/cursor-link";
import { fakeLink } from "../src/rules/fake-link";
import { forcedFocus } from "../src/rules/forced-focus";
import { forcedIcon } from "../src/rules/forced-icon";
import { hoverShift } from "../src/rules/hover-shift";
import { imgNoSize } from "../src/rules/img-no-size";
import { inputType } from "../src/rules/input-type";
import { inputZoomIos } from "../src/rules/input-zoom-ios";
import { layoutAnimation } from "../src/rules/layout-animation";
import { motionReduced } from "../src/rules/motion-reduced";
import { safeArea } from "../src/rules/safe-area";
import { selectColors } from "../src/rules/select-colors";
import { spellcheckCodes } from "../src/rules/spellcheck-codes";
import { stickyHover } from "../src/rules/sticky-hover";
import { targetBlank } from "../src/rules/target-blank";
import { touchAction } from "../src/rules/touch-action";
import { transitionAll } from "../src/rules/transition-all";
import { userSelect } from "../src/rules/user-select";
import { videoAutoplayMuted } from "../src/rules/video-autoplay-muted";
import { videoInline } from "../src/rules/video-inline";
import { viewport } from "../src/rules/viewport";
import type { Rule, RuleContext } from "../src/types";
import { createDispatch } from "../src/watch/dispatch";

declare const POMITKA_BENCH: string;

const RULES: readonly Rule[] = [
  anchorUnderHeader,
  colorScheme,
  coveredControl,
  cursorDisabled,
  cursorLink,
  fakeLink,
  forcedFocus,
  forcedIcon,
  hoverShift,
  imgNoSize,
  inputType,
  inputZoomIos,
  layoutAnimation,
  motionReduced,
  safeArea,
  selectColors,
  spellcheckCodes,
  stickyHover,
  targetBlank,
  touchAction,
  transitionAll,
  userSelect,
  videoAutoplayMuted,
  videoInline,
  viewport,
];

const ELEMENTS = 5000;
const SHEETS = 50;
const RUNS = 5;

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

const runWhole = (rule: Rule, ctx: RuleContext): void => {
  const root = document.documentElement;

  if (rule.steps) {
    const steps = rule.steps(root, ctx);

    let step = steps.next();

    while (step.done !== true) {
      step = steps.next();
    }

    return;
  }

  rule.check?.(root, ctx);
};

const timePass = (
  elements: readonly Element[],
  rules: readonly Rule[]
): number => {
  const each = rules.filter((rule) => rule.scope === "element");
  const whole = rules.filter(
    (rule) => rule.scope === "document" || rule.scope === "page"
  );
  const dispatch = createDispatch(each);
  const ctx = contextOf();
  let seen = 0;
  const started = performance.now();

  for (const el of elements) {
    seen += styleOf(el).contentVisibility.length;

    for (const rule of dispatch(el)) {
      rule.check?.(el, ctx);
    }
  }

  for (const rule of whole) {
    runWhole(rule, ctx);
  }

  const spent = performance.now() - started;

  return seen < 0 ? 0 : spent;
};

const cost = (elements: readonly Element[], rules: readonly Rule[]): number =>
  timePass(elements, rules) - timePass(elements, []);

describe.skipIf(POMITKA_BENCH !== "1")(
  "improve rules on the synthetic bench page",
  () => {
    const styles: HTMLStyleElement[] = [];

    const freshSheets = (): void => {
      for (const style of styles.splice(0)) {
        style.remove();
      }

      for (let sheet = 0; sheet < SHEETS; sheet += 1) {
        const style = document.createElement("style");

        style.textContent = sheetCss(sheet);
        document.head.append(style);
        styles.push(style);
      }
    };

    afterEach(() => {
      for (const style of styles.splice(0)) {
        style.remove();
      }

      document.body.replaceChildren();
    });

    it("times every improve rule, first and repeat pass", () => {
      freshSheets();
      document.body.innerHTML = bodyHtml();

      const elements = [...document.body.querySelectorAll("*")];
      const restyled = RULES.filter((rule) => rule.meta.inputs !== "dom");
      const coldIndex: number[] = [];

      for (let run = 0; run < RUNS; run += 1) {
        freshSheets();
        timePass(elements, []);

        const started = performance.now();

        cssIndexOf(document.documentElement, contextOf());
        coldIndex.push(performance.now() - started);
      }

      const indexCold = median(coldIndex);
      const coldAll = cost(elements, RULES);
      const warmAll: number[] = [];
      const restyleAll: number[] = [];
      const indexWarm: number[] = [];

      for (let run = 0; run < RUNS; run += 1) {
        warmAll.push(cost(elements, RULES));
        restyleAll.push(cost(elements, restyled));

        const started = performance.now();

        cssIndexOf(document.documentElement, contextOf());
        indexWarm.push(performance.now() - started);
      }

      const rows = RULES.filter((rule) => rule.scope !== "live").map((rule) => {
        const first: number[] = [];
        const repeat: number[] = [];
        const cold: number[] = [];

        for (let run = 0; run < RUNS; run += 1) {
          freshSheets();
          timePass(elements, []);
          cold.push(cost(elements, [rule]));
        }

        for (let run = 0; run < RUNS; run += 1) {
          first.push(cost(elements, [rule]));
          repeat.push(rule.meta.inputs === "dom" ? 0 : cost(elements, [rule]));
        }

        return {
          cold: median(cold),
          first: median(first),
          id: rule.meta.id,
          repeat: median(repeat),
        };
      });

      const lines = rows
        .toSorted((a, b) => b.cold + b.first - a.cold - a.first)
        .map(
          (row) =>
            `${row.id.padEnd(22)} cold ${row.cold.toFixed(1).padStart(6)} first ${row.first.toFixed(1).padStart(6)} repeat ${row.repeat.toFixed(1).padStart(6)}`
        );

      console.info(
        [
          `improve bench ${server.browser} elements ${String(elements.length)}`,
          `index cold ${indexCold.toFixed(1)} warm ${median(indexWarm).toFixed(1)}`,
          `all cold ${coldAll.toFixed(1)} warm ${median(warmAll).toFixed(1)} restyle ${median(restyleAll).toFixed(1)}`,
          ...lines,
        ].join("\n")
      );

      expect(elements.length).toBeGreaterThan(ELEMENTS);
    });
  }
);
