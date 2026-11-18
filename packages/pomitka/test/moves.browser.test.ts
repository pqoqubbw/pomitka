import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { RULES } from "../src/rules";
import { contrast } from "../src/rules/contrast";
import type { Rule } from "../src/types";

const ROWS = 30;
const FAINT_EVERY = 7;

const live: Instance[] = [];

const spy = (
  id: string,
  local: boolean
): { rule: Rule; seen: () => number } => {
  let count = 0;

  return {
    rule: {
      check: (el) => {
        if (el.localName === "tr") {
          count += 1;
        }

        return null;
      },
      meta: {
        family: "test",
        help: id,
        id,
        label: id,
        level: "a",
        local,
        title: id,
        wcag: "0.0.0",
      },
      scope: "element",
    },
    seen: () => count,
  };
};

const table = (): HTMLTableSectionElement => {
  const rows = Array.from(
    { length: ROWS },
    (_, index) =>
      `<tr data-row="${index}"><td>${index}</td><td${index % FAINT_EVERY === 0 ? ' style="color:#ccc"' : ""}>row ${index}</td><td><a href="/rows/${index}">open</a></td></tr>`
  ).join("");

  document.body.innerHTML = `<main><table style="font: 9px/11px sans-serif"><thead><tr><th>id</th><th>name</th><th>link</th></tr></thead><tbody>${rows}</tbody></table></main>`;

  const body = document.querySelector("tbody");

  if (!body) {
    throw new Error("fixture is missing its table body");
  }

  return body;
};

const shuffle = (body: HTMLTableSectionElement): void => {
  const rows = [...body.rows];

  for (const [index, row] of rows.entries()) {
    if (index % 2 === 0) {
      body.prepend(row);
    } else {
      body.append(row);
    }
  }
};

const make = (rules: readonly Rule[]): Instance => {
  const instance = createPomitka({ rules });

  live.push(instance);

  return instance;
};

const fresh = async (rules: readonly Rule[]): Promise<string[]> => {
  const instance = make(rules);

  await instance.settled();

  const out = instance.json().map((issue) => JSON.stringify(issue));

  instance.destroy();

  return out;
};

const keys = (instance: Instance): string[] =>
  instance.json().map((issue) => JSON.stringify(issue));

const settledAfter = async (
  instance: Instance,
  change: () => void
): Promise<void> => {
  const before = instance.stats().passes;

  change();
  await expect.poll(() => instance.stats().passes).toBeGreaterThan(before);
  await instance.settled();
};

describe("moved rows", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.head.querySelector("style[data-test]")?.remove();
    document.body.replaceChildren();
  });

  it("rerun only the rules that depend on position", async () => {
    const body = table();
    const local = spy("spy-local", true);
    const placed = spy("spy-placed", false);
    const instance = make([local.rule, placed.rule]);

    await instance.settled();

    const localBefore = local.seen();
    const placedBefore = placed.seen();

    await settledAfter(instance, () => {
      shuffle(body);
    });

    expect(local.seen()).toBe(localBefore);
    expect(placed.seen()).toBe(placedBefore + ROWS);
  });

  it("recheck moved rows whose own content changed in the same batch", async () => {
    const body = table();
    const local = spy("spy-local", true);
    const instance = make([local.rule]);

    await instance.settled();

    const before = local.seen();

    await settledAfter(instance, () => {
      const [first] = body.rows;

      if (first) {
        first.dataset.touched = "yes";
        body.append(first);
      }
    });

    expect(local.seen()).toBe(before + 1);
  });

  it("keep findings and their order equal to a fresh audit", async () => {
    const body = table();
    const instance = make(RULES);

    await instance.settled();

    for (let round = 0; round < 3; round += 1) {
      await settledAfter(instance, () => {
        shuffle(body);
      });
    }

    const after = keys(instance);

    instance.destroy();

    expect(after.length).toBeGreaterThan(0);
    await expect(fresh(RULES)).resolves.toStrictEqual(after);
  });

  it("recheck everything when the page styles rows by position", async () => {
    const body = table();
    const style = document.createElement("style");

    style.dataset.test = "";

    style.textContent =
      "tbody tr:nth-child(odd) td:first-child { color: #ccc }";

    document.head.append(style);

    const instance = make([contrast]);

    await instance.settled();

    await settledAfter(instance, () => {
      shuffle(body);
    });

    const after = keys(instance);

    instance.destroy();

    const audited = await fresh([contrast]);

    expect(audited.toSorted()).toStrictEqual(after.toSorted());
  });
});
