import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { idOf } from "../src/report/json";
import { ariaAttr } from "../src/rules/aria-attr";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import type { Rule } from "../src/types";
import { createPanel } from "../src/ui/panel";

type Mounted = {
  instance: Instance;
  panel: ReturnType<typeof createPanel>;
  shadow: ShadowRoot;
};

const cleanups: (() => void)[] = [];

const frames = async (count = 3): Promise<void> => {
  for (let index = 0; index < count; index += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
};

const settle = async (instance: Instance): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, 60);
  });

  await instance.settled();
  await frames();
};

const mount = async (
  markup: string,
  rules: readonly Rule[]
): Promise<Mounted> => {
  document.body.innerHTML = `<main>${markup}</main>`;

  const host = document.createElement("pomitka-test");
  const shadow = host.attachShadow({ mode: "open" });
  const root = document.createElement("div");

  shadow.append(root);
  document.body.append(host);

  const instance = createPomitka({ ignore: ["pomitka-test"], rules });
  const panel = createPanel({
    boxOf: () => null,
    dock: () => false,
    instance,
    levelLocked: false,
    onHide: () => {},
    onView: () => {},
    root,
    snap: (value) => value,
    view: {
      card: null,
      corner: "bottom-right",
      halo: [],
      off: new Set(),
      picked: null,
      rings: true,
      theme: "light",
    },
  });

  const unsubscribe = instance.subscribe(panel.render);

  cleanups.push(() => {
    unsubscribe();
    panel.destroy();
    instance.destroy();
  });

  await settle(instance);
  panel.render();
  await frames();

  return { instance, panel, shadow };
};

const looseRule = (id: string): Rule => ({
  check: (el) => (el.id === "loose" ? { rule: id, tier: "review" } : null),
  meta: {
    family: "page",
    help: `${id} help`,
    id,
    label: id,
    level: "aa",
    title: `${id} title`,
    wcag: "4.1.2",
  },
  scope: "element",
});

const byKey = (shadow: ShadowRoot, key: string): HTMLElement | null =>
  shadow.querySelector<HTMLElement>(`[data-key="${key}"]`);

const press = async (node: HTMLElement | null, key: string): Promise<void> => {
  node?.focus();
  await userEvent.keyboard(key);
  await frames();
};

describe("panel keys", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    document.body.replaceChildren();
  });

  it("opens a collapsed problem with ArrowRight", async () => {
    const { shadow } = await mount(
      '<button id="a"></button><button id="b"></button><div id="c" role="buton">x</div>',
      [name, role]
    );

    await press(byKey(shadow, "bar:list"), "{Enter}");

    const rows = [
      ...shadow.querySelectorAll<HTMLElement>('[data-act="problem"]'),
    ];
    const closed = rows.find(
      (row) => row.getAttribute("aria-expanded") === "false"
    );

    expect(rows.length).toBeGreaterThan(1);
    expect(closed).toBeDefined();

    const key = closed?.dataset.key ?? "";

    await press(closed ?? null, "{ArrowRight}");

    expect(byKey(shadow, key)?.getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps an ignored finding on its card page instead of moving it last", async () => {
    const { instance, panel, shadow } = await mount('<div id="loose">x</div>', [
      looseRule("loose-a"),
      looseRule("loose-b"),
    ]);
    const target = document.querySelector("#loose") ?? document.body;

    panel.openCard(target);
    await frames();

    const pager = (): string =>
      shadow.querySelector(".pager [aria-live]")?.textContent ?? "";
    const shown = (): string =>
      shadow.querySelector<HTMLElement>(".finding")?.dataset.key ?? "";
    const before = shown();
    const first = instance
      .issues()
      .find((issue) => `finding:${issue.key}` === before);

    expect([pager(), first?.tier]).toStrictEqual(["1 of 2", "review"]);

    instance.answer(first ? idOf(first) : "", "fine");
    await settle(instance);

    expect([pager(), shown()]).toStrictEqual(["1 of 2", before]);
    expect(byKey(shadow, `answer:${first?.key ?? ""}:undo`)).not.toBeNull();
  });

  it("steps back from a card page that no longer exists", async () => {
    const { instance, panel, shadow } = await mount(
      '<button id="x" role="buton" aria-pressd="true" aria-chekced="true"></button>',
      [name, role, ariaAttr]
    );
    const target = document.querySelector("#x") ?? document.body;

    panel.openCard(target);
    await frames();

    const pager = (): string =>
      shadow.querySelector(".pager [aria-live]")?.textContent ?? "";

    const total = Number(pager().split(" of ")[1]);

    expect(total).toBeGreaterThan(2);

    for (let step = 1; step < total; step += 1) {
      await press(byKey(shadow, "card:next"), "{Enter}");
    }

    expect(pager()).toBe(`${total} of ${total}`);

    target.removeAttribute("aria-pressd");
    target.removeAttribute("aria-chekced");
    await settle(instance);

    const left = Number(pager().split(" of ")[1]);

    expect([left < total, pager()]).toStrictEqual([true, `${left} of ${left}`]);

    await press(byKey(shadow, "card:prev"), "{Enter}");

    expect(pager()).toBe(`${left - 1} of ${left}`);
  });
});
