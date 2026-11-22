import { afterEach, describe, expect, it, vi } from "vitest";

import { attachOverlay, createPomitka } from "../src";
import type { Instance } from "../src";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import type { Shown } from "../src/ui/overlay";

const model = new Map<Element, Shown>();
const CALLS = { apply: 0, set: 0 };

vi.mock(import("../src/ui/overlay"), () => ({
  createOverlay: () => ({
    applyShown: (groups: Shown[], removed: Element[]) => {
      CALLS.apply += 1;

      for (const el of removed) {
        model.delete(el);
      }

      for (const group of groups) {
        model.set(group.el, group);
      }
    },
    boxOf: () => null,
    chipAt: () => null,
    destroy: () => {},
    dock: () => false,
    layerKind: () => "page",
    pick: () => null,
    refresh: () => {},
    request: () => {},
    setHover: () => {},
    setLook: () => {},
    setShown: (groups: Shown[]) => {
      CALLS.set += 1;
      model.clear();

      for (const group of groups) {
        model.set(group.el, group);
      }
    },
    stats: () => ({ items: 0, merged: 0, rings: 0 }),
  }),
}));

const COUNT = 120;

const live: Instance[] = [];

const expected = (instance: Instance): string[] => {
  const groups = new Map<Element, { tier: string; rules: string[] }>();

  for (const issue of instance.issues()) {
    if (issue.el.isConnected) {
      const group = groups.get(issue.el) ?? { rules: [], tier: issue.tier };

      group.rules.push(issue.rule);

      if (issue.tier === "certain") {
        group.tier = "certain";
      }

      groups.set(issue.el, group);
    }
  }

  return [...groups].map(
    ([el, group]) =>
      `${el.id} ${group.tier} ${group.rules.toSorted().join(",")}`
  );
};

const shown = (): string[] =>
  [...model.values()]
    .filter((group) => group.el.isConnected)
    .map(
      (group) =>
        `${group.el.id} ${group.tier} ${group.issues
          .map((issue) => issue.rule)
          .toSorted()
          .join(",")}`
    );

const chipsOf = (id: string): string[] =>
  [...model.values()]
    .find((group) => group.el.id === id)
    ?.chips.map((chip) => `${chip.icon} ${chip.text}`) ?? [];

const settle = async (instance: Instance): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, 60);
  });

  await instance.settled();
};

describe("overlay glue", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    model.clear();
    document.body.replaceChildren();
  });

  it("patches the shown groups from each change and matches a rebuild", async () => {
    let markup = "";

    for (let i = 0; i < COUNT; i += 1) {
      markup +=
        i % 3 === 0
          ? `<div id="d${i}" role="buton"><button id="b${i}"></button></div>`
          : `<button id="b${i}"></button>`;
    }

    document.body.innerHTML = `<main>${markup}</main>`;

    const instance = createPomitka({ rules: [name, role] });

    live.push(instance);

    const detach = attachOverlay(instance);

    await settle(instance);

    expect(shown().toSorted()).toStrictEqual(expected(instance).toSorted());

    const steps: (() => void)[] = [
      () => {
        document.querySelector("#b1")?.setAttribute("aria-label", "one");
      },
      () => {
        document.querySelector("#b4")?.remove();
        document.querySelector("#d6")?.setAttribute("role", "button");
      },
      () => {
        document.querySelector("#b1")?.removeAttribute("aria-label");

        document
          .querySelector("main")
          ?.append(document.createElement("button"));
      },
      () => {
        document.querySelector("#d9")?.remove();
        document.querySelector("#b7")?.append("named");
      },
      () => {
        const fresh = document.createElement("button");

        fresh.id = "fresh";
        document.querySelector("#b2")?.replaceWith(fresh);
      },
    ];

    for (const step of steps) {
      step();
      await settle(instance);

      expect(shown().toSorted()).toStrictEqual(expected(instance).toSorted());
    }

    expect(CALLS.apply).toBeGreaterThan(0);

    detach();
  });

  it("keeps findings answered fine as ignored and shows bugs as certain", async () => {
    document.body.innerHTML = `<main><div id="t" role="text">hi</div><div id="u" role="text">yo</div></main>`;

    const instance = createPomitka({ rules: [role] });

    live.push(instance);

    const detach = attachOverlay(instance);

    await settle(instance);

    expect(shown().toSorted()).toStrictEqual([
      "t review role",
      "u review role",
    ]);

    const idOf = (id: string): string =>
      instance.json().find((issue) => issue.selector.includes(id))?.id ?? "";

    expect(instance.answer(idOf("#t"), "fine")).toBeTruthy();
    expect(instance.answer(idOf("#u"), "bug")).toBeTruthy();
    await settle(instance);

    expect([shown().toSorted(), chipsOf("t")]).toStrictEqual([
      ["t review role", "u certain role"],
      ["ignored Ignored"],
    ]);

    instance.answer(idOf("#t"), null);
    await settle(instance);

    expect(shown().toSorted()).toStrictEqual([
      "t review role",
      "u certain role",
    ]);

    detach();
  });
});
