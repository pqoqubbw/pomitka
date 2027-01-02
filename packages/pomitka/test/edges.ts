import { expect, it } from "vitest";

import { imagesLoading } from "../src/core/pixels";
import { RULES } from "../src/rules";
import type { Rule, Target } from "../src/types";
import { createEngine } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";
import { tableProblems } from "./edge-table";
import { isOwn, settled } from "./helpers";
import { selected } from "./oracle";
import { replayed } from "./replayed";
import { writeReport } from "./report";
import { settle } from "./settle";

type Outcome = "certain" | "review" | "none" | "any" | "safe";

type EdgeCase = {
  name: string;
  html: string;
  expect: Record<string, Outcome>;
  why: string;
  level?: Target;
  setup?: (root: HTMLElement) => void;
};

type Miss = {
  rule: string;
  name: string;
  selector: string;
  expected: Outcome;
  actual: string;
  why: string;
};

const STRICT = true;

const outcomeOf = (tiers: readonly string[]): string => {
  if (tiers.includes("certain")) {
    return "certain";
  }

  return tiers.length > 0 ? "review" : "none";
};

const matches = (expected: Outcome, actual: string): boolean => {
  if (expected === "any") {
    return actual !== "none";
  }

  if (expected === "safe") {
    return actual !== "certain";
  }

  return expected === actual;
};

const attachShadows = (root: ParentNode): void => {
  for (const template of root.querySelectorAll<HTMLTemplateElement>(
    "template[shadowrootmode]"
  )) {
    const host = template.parentElement;

    if (host && !host.shadowRoot) {
      const shadow = host.attachShadow({ mode: "open" });

      shadow.append(template.content.cloneNode(true));
      template.remove();
      attachShadows(shadow);
    }
  }
};

const openModals = (): void => {
  for (const dialog of document.querySelectorAll<HTMLDialogElement>(
    "dialog[data-modal]"
  )) {
    dialog.showModal();
  }
};

const pendingIn = (root: ParentNode): Element[] => [
  ...root.querySelectorAll("iframe[srcdoc]"),
  ...[...root.querySelectorAll<HTMLImageElement>("img[src]")].filter(
    (img) => !img.complete && img.loading !== "lazy"
  ),
  ...[...root.querySelectorAll("*")].flatMap((el) =>
    el.shadowRoot ? pendingIn(el.shadowRoot) : []
  ),
];

const LOADED = new WeakSet<EventTarget>();

const LOAD_TIMEOUT_MS = 10_000;

const markLoaded = (event: Event): void => {
  if (event.target) {
    LOADED.add(event.target);
  }
};

const loaded = async (root: ParentNode): Promise<void> => {
  const pending = pendingIn(root);

  for (const el of pending) {
    el.addEventListener("load", markLoaded, { once: true });
    el.addEventListener("error", markLoaded, { once: true });
  }

  await expect
    .poll(() => pending.filter((el) => !LOADED.has(el)).length, {
      interval: 5,
      timeout: LOAD_TIMEOUT_MS,
    })
    .toBe(0);
};

const find = (selector: string): Element | null => {
  if (selector === "html") {
    return document.documentElement;
  }

  const [first, ...rest] = selector.split(">>>").map((part) => part.trim());
  let found: Element | null = document.querySelector(first ?? "");

  for (const part of rest) {
    found = found?.shadowRoot?.querySelector(part) ?? null;
  }

  return found;
};

const auditNow = async (
  target: Target,
  rules: readonly Rule[]
): Promise<Engine> => {
  await loaded(document.body);

  const engine = createEngine({
    ignore: [],
    isOwn,
    root: document.body,
    rules,
    target,
  });
  const done = settled(engine);

  engine.start();
  await engine.flushNow();
  await done;
  await replayed(engine);

  if (imagesLoading()) {
    await settle(engine);
  }

  return engine;
};

const runEdge = async (ruleId: string, edge: EdgeCase): Promise<Miss[]> => {
  const rule = RULES.find((item) => item.meta.id === ruleId);

  if (!rule) {
    throw new Error(`no rule ${ruleId}`);
  }

  document.body.innerHTML = edge.html;
  attachShadows(document.body);
  edge.setup?.(document.body);
  openModals();

  const engine = await auditNow(edge.level ?? "aa", [rule]);
  const misses: Miss[] = [];

  for (const [selector, expected] of Object.entries(edge.expect)) {
    const el = find(selector);

    if (!el) {
      misses.push({
        actual: "no element",
        expected,
        name: edge.name,
        rule: ruleId,
        selector,
        why: edge.why,
      });

      continue;
    }

    const tiers = [...engine.issues.values()]
      .filter((issue) => issue.el === el && issue.rule === ruleId)
      .map((issue) => issue.tier);
    const actual = outcomeOf(tiers);

    if (!matches(expected, actual)) {
      misses.push({
        actual,
        expected,
        name: edge.name,
        rule: ruleId,
        selector,
        why: edge.why,
      });
    }
  }

  engine.stop();

  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.close();
  }

  document.body.replaceChildren();

  return misses;
};

const edgeSuite = (
  name: string,
  table: Record<string, readonly EdgeCase[]>
): void => {
  const problems = tableProblems(table);

  it(`${name}: every case is well formed`, () => {
    expect(problems).toStrictEqual([]);
  });

  it(`${name}: every edge case`, async () => {
    const misses: Miss[] = [];
    const list = Object.entries(table)
      .filter(([ruleId]) => selected([ruleId]))
      .flatMap(([ruleId, edges]) => edges.map((edge) => ({ edge, ruleId })));
    const total = list.length;

    const step = async (index: number): Promise<void> => {
      const item = list[index];

      if (!item) {
        return;
      }

      misses.push(...(await runEdge(item.ruleId, item.edge)));
      await step(index + 1);
    };

    await step(0);

    await writeReport(`edges-${name}`, { misses, total });

    if (STRICT) {
      expect(misses).toStrictEqual([]);
    } else {
      expect(total).toBeGreaterThan(0);
    }
  }, 600_000);
};

export type { EdgeCase, Outcome };
export { auditNow, edgeSuite };
