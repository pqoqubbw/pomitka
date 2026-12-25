import { afterEach, describe, expect, it } from "vitest";

import { start } from "../src";
import type { Instance } from "../src";
import { wait } from "../src/live/keyboard";
import { EVAL_MS } from "../src/rules/auto-advance";
import type { Change, Issue } from "../src/types";

const ROWS = 2000;
const GC_ROUNDS = 4;

const RELEASE = { interval: 200, timeout: 10_000 };

const FADE_STEP_MS = 100;

const live: Instance[] = [];

const CAN_COLLECT = typeof globalThis.gc === "function";

const collect = async (round = 0): Promise<void> => {
  if (round < GC_ROUNDS) {
    await globalThis.gc?.({ execution: "async", type: "major" });
    await collect(round + 1);
  }
};

const released = async (
  refs: readonly WeakRef<Element>[]
): Promise<boolean[]> => {
  await collect();

  return refs.map((ref) => ref.deref() === undefined);
};

const section = (id: string): { host: HTMLElement; bad: HTMLElement } => {
  const host = document.createElement("section");

  host.id = id;

  for (let index = 0; index < ROWS; index += 1) {
    const row = document.createElement("div");

    row.textContent = `row ${index}`;
    host.append(row);
  }

  const bad = document.createElement("span");

  bad.style.color = "#ccc";
  bad.textContent = "low contrast inside a big subtree";
  host.prepend(bad);
  document.body.append(host);

  return { bad, host };
};

const issuesIn = (changes: readonly Change[]): Issue[] =>
  changes.flatMap((change) => [
    ...change.added,
    ...change.changed,
    ...change.resolved,
  ]);

const watch = (): { changes: Change[]; instance: Instance } => {
  const changes: Change[] = [];
  const instance = start({ force: true, id: "leak" });

  live.push(instance);

  instance.subscribe((event) => {
    if (event.type === "change") {
      changes.push(event.change);
    }
  });

  return { changes, instance };
};

const PROBE = "[data-probe]";

const flagged = (instance: Instance): boolean =>
  instance
    .issues()
    .some((issue) => issue.el.isConnected && issue.el.matches(PROBE));

const recolor = (color: string): void => {
  const probe = document.querySelector<HTMLElement>(PROBE);

  if (probe) {
    probe.style.color = color;
  }
};

const removeSection = async (
  fixFirst: boolean
): Promise<{ changes: Change[]; gone: WeakRef<Element>[] }> => {
  const { changes, instance } = watch();

  await instance.settled();

  const { bad, host } = section(fixFirst ? "fixed" : "removed");
  const gone = [new WeakRef<Element>(host), new WeakRef<Element>(bad)];

  bad.dataset.probe = "";

  await expect.poll(() => flagged(instance), RELEASE).toBe(true);

  if (fixFirst) {
    recolor("#000");
    await expect.poll(() => flagged(instance), RELEASE).toBe(false);
  }

  document.querySelector("section")?.remove();
  await expect.poll(() => instance.issues().length, RELEASE).toBe(0);
  await instance.settled();

  expect(
    issuesIn(changes).some((issue) => issue.el.matches(`section ${PROBE}`))
  ).toBe(false);

  return { changes, gone };
};

const removeTracked = async (): Promise<WeakRef<Element>[]> => {
  const { instance } = watch();

  await instance.settled();

  const { bad, host } = section("tracked");
  const gone = [new WeakRef<Element>(host), new WeakRef<Element>(bad)];

  await instance.settled();

  bad.className = "shown";
  await wait(0);
  await wait(EVAL_MS);

  host.remove();
  await instance.settled();

  return gone;
};

describe.runIf(CAN_COLLECT)("removed subtrees", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("are let go once a fixed finding inside them is removed", async () => {
    const { changes, gone } = await removeSection(true);

    expect(issuesIn(changes).every((issue) => !issue.el.isConnected)).toBe(
      true
    );

    await expect
      .poll(async () => await released(gone), RELEASE)
      .toStrictEqual([true, true]);
  });

  it("are let go when they are removed with a finding still open", async () => {
    const { gone } = await removeSection(false);

    await expect
      .poll(async () => await released(gone), RELEASE)
      .toStrictEqual([true, true]);
  });

  it("are let go after a live rule started tracking them", async () => {
    const gone = await removeTracked();

    await expect
      .poll(async () => await released(gone), RELEASE)
      .toStrictEqual([true, true]);
  });

  it("are let go when removed while a script still fades them", async () => {
    const { instance } = watch();

    document.body.innerHTML =
      '<main><p id="kept" style="color:#777">kept</p><p id="gone" style="color:#777">gone</p></main>';

    const rows = [...document.querySelectorAll<HTMLElement>("main p")];
    const timer = window.setInterval(() => {
      for (const row of rows) {
        if (row.isConnected) {
          row.style.opacity = row.style.opacity === "0.6" ? "1" : "0.6";
        }
      }
    }, FADE_STEP_MS);

    try {
      await instance.settled();

      const refs = [
        new WeakRef<Element>(rows.splice(1, 1)[0] ?? document.body),
      ];

      document.querySelector("#gone")?.remove();

      await expect
        .poll(async () => await released(refs), RELEASE)
        .toStrictEqual([true]);
    } finally {
      window.clearInterval(timer);
    }
  });

  it("do not keep removed siblings alive through each other", async () => {
    const { instance } = watch();

    document.body.innerHTML =
      '<main><p id="a">a</p><p id="b">b</p><p id="c">c</p><p id="d">d</p></main>';

    await instance.settled();

    const kept = document.querySelector("#a");
    const refs = [...document.querySelectorAll("#b, #c")].map(
      (el) => new WeakRef(el)
    );

    for (const selector of ["#a", "#b", "#c"]) {
      document.querySelector(selector)?.remove();
      await wait(0);
    }

    await instance.settled();

    await expect
      .poll(async () => await released(refs), RELEASE)
      .toStrictEqual([true, true]);

    expect(kept?.isConnected).toBe(false);
  });
});
