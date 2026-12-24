import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { target } from "../src/rules/target";
import type { Issue } from "../src/types";

const COUNT = 240;

const live: Instance[] = [];

const make = (): Instance => {
  const instance = createPomitka({ rules: [target] });

  live.push(instance);

  return instance;
};

const line = (issue: Issue): string =>
  `${issue.el.id} ${issue.tier} ${JSON.stringify(issue.data ?? {})}`;

const lines = (instance: Instance, tier?: string): string[] =>
  instance
    .issues()
    .filter((issue) => tier === undefined || issue.tier === tier)
    .map(line)
    .toSorted();

const ids = (list: string[]): string[] =>
  list.map((entry) => entry.split(" ")[0] ?? "");

const nextPass = async (instance: Instance): Promise<void> => {
  await new Promise<void>((resolve) => {
    const stop = instance.subscribe((event) => {
      if (event.type === "pass") {
        stop();
        resolve();
      }
    });
  });
};

const fresh = async (): Promise<string[]> => {
  const audit = make();

  await audit.settled();

  const found = lines(audit);

  audit.destroy();

  return found;
};

const button = (id: string, width: number): HTMLButtonElement => {
  const el = document.createElement("button");

  el.id = id;
  el.setAttribute("aria-label", id);
  el.style.cssText = `width:${width}px;height:16px;border:0;background:#888`;

  return el;
};

describe("target in the changed area", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("never invents a certain finding and matches a full check once caught up", async () => {
    const grid = document.createElement("main");

    grid.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;width:600px";

    for (let i = 0; i < COUNT; i += 1) {
      grid.append(button(`b${i}`, 14 + (i % 3) * 6));
    }

    document.body.append(grid);

    const instance = make();

    await instance.settled();

    expect(lines(instance, "certain")).toHaveLength(COUNT);

    const steps: (() => void)[] = [
      () => {
        document
          .querySelector<HTMLElement>("#b5")
          ?.style.setProperty("width", "40px");
      },
      () => {
        document.querySelector("#b30")?.remove();
      },
      () => {
        document.querySelector("#b60")?.after(button("n1", 12));
      },
      () => {
        const el = document.querySelector<HTMLElement>("#b90");

        if (el) {
          el.dataset.x = "1";
        }

        document.querySelector("#b91")?.replaceWith(button("n2", 30));
      },
      () => {
        document
          .querySelector<HTMLElement>("#b7")
          ?.style.setProperty("margin-left", "30px");
      },
    ];

    for (const step of steps) {
      const passed = nextPass(instance);

      step();
      await passed;

      const interim = ids(lines(instance, "certain"));
      const audited = await fresh();
      const exact = ids(audited.filter((entry) => entry.includes(" certain ")));

      expect(interim.filter((entry) => !exact.includes(entry))).toStrictEqual(
        []
      );

      await instance.settled();

      expect(lines(instance)).toStrictEqual(await fresh());
    }
  });

  it("keeps a failure in place while the size of the button changes", async () => {
    const row = document.createElement("main");

    row.style.cssText = "display:flex;gap:4px;width:600px";
    row.append(button("dot", 10), button("next", 10), button("last", 10));
    document.body.append(row);

    const instance = make();
    const tiers = new Set<string>();

    await instance.settled();

    instance.subscribe(() => {
      for (const issue of instance.issues()) {
        tiers.add(issue.tier);
      }
    });

    for (const width of [12, 14, 11]) {
      const passed = nextPass(instance);

      document
        .querySelector<HTMLElement>("#dot")
        ?.style.setProperty("width", `${width}px`);

      await passed;
    }

    await instance.settled();

    expect([...tiers]).toStrictEqual(["certain"]);
    expect(lines(instance)).toStrictEqual(await fresh());
  });
});
