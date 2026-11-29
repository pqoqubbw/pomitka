import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { byKey, ignore, mountList, texts } from "./list-kit";
import type { ListMount } from "./list-kit";
import { frames, until } from "./ui-kit";

const mounted: ListMount[] = [];

const mount = async (
  ...args: Parameters<typeof mountList>
): Promise<ListMount> => {
  const ui = await mountList(...args);

  mounted.push(ui);
  ui.ctx.setOpen("list");
  await frames();

  return ui;
};

const buttons = (spec: string, count: number): string =>
  Array.from(
    { length: count },
    () => `<button type="button" data-f="${spec}"></button>`
  ).join("");

const els = (spec: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-f~="${spec}"]`),
];

const row = (ui: ListMount, key: string): HTMLElement =>
  byKey(ui.shadow, `list:row:${key}`);

const settle = async (ui: ListMount): Promise<void> => {
  await ui.instance.settled();
  await frames();
};

describe("findings list", () => {
  afterEach(() => {
    for (const ui of mounted.splice(0)) {
      ui.destroy();
    }

    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("shows a tab per tier with findings, counts elements and puts the biggest rule first", async () => {
    const ui = await mount(
      `<main>${buttons("b", 1)}${buttons("a b", 3)}${buttons("c", 2)}</main>`,
      [
        ["b", "certain"],
        ["a", "certain", "targets"],
        ["c", "improve", "improve-touch"],
      ]
    );

    expect([
      texts(ui.shadow, '[role="tab"]'),
      texts(ui.shadow, '[role="tab"][aria-selected="true"]'),
      texts(ui.shadow, '[data-act="list:row"]'),
      ui.shadow.querySelector('[data-act="list:copy"]') !== null,
    ]).toStrictEqual([
      ["To fix 7", "Improve 2"],
      ["To fix 7"],
      ["Rule b, 4", "Rule a, 3"],
      true,
    ]);
  });

  it("steps through the rule's elements, wraps, and halos all of them while selected", async () => {
    const ui = await mount(
      `<main>${buttons("a", 3)}${buttons("b", 1)}</main>`,
      [
        ["a", "certain"],
        ["b", "certain"],
      ]
    );
    const targets = els("a");
    const visited: (Element | null)[] = [];

    for (let step = 0; step < 4; step += 1) {
      await userEvent.click(row(ui, "certain:a"));
      await frames();
      visited.push(ui.ctx.card()?.el ?? null);
    }

    expect([
      visited,
      ui.ctx.card()?.from,
      ui.ctx.card()?.rule,
      ui.ctx.view().halo,
      row(ui, "certain:a").getAttribute("aria-current"),
      row(ui, "certain:a").querySelector(".l-next")?.textContent,
      ui.shadow.querySelector('[role="status"]')?.textContent,
    ]).toStrictEqual([
      [targets[0], targets[1], targets[2], targets[0]],
      "list",
      "a",
      targets,
      "true",
      "Next2 of 3",
      "Rule a, 1 of 3",
    ]);
  });

  it("counts the next step from what is left when an element is fixed while the card is open", async () => {
    const ui = await mount(`<main>${buttons("a", 4)}</main>`, [
      ["a", "certain"],
    ]);
    const [first, , third] = els("a");

    await userEvent.click(row(ui, "certain:a"));

    if (third) {
      delete third.dataset.f;
    }

    await settle(ui);

    expect([
      ui.ctx.card()?.el === first,
      texts(ui.shadow, '[data-act="list:row"]'),
      row(ui, "certain:a").querySelector(".l-next")?.textContent,
    ]).toStrictEqual([true, ["Rule a, 3"], "Next2 of 3"]);
  });

  it("drops the selection and its halo when the card closes or another card opens", async () => {
    const ui = await mount(`<main>${buttons("a", 2)}</main>`, [
      ["a", "certain"],
    ]);

    await userEvent.click(row(ui, "certain:a"));
    await userEvent.unhover(row(ui, "certain:a"));
    await frames();
    ui.ctx.openCard(els("a")[1] as Element);
    await frames();

    const fromCanvas = [
      row(ui, "certain:a").hasAttribute("aria-current"),
      ui.ctx.view().halo.length,
    ];

    await userEvent.click(row(ui, "certain:a"));
    await userEvent.unhover(row(ui, "certain:a"));
    await frames();
    ui.ctx.closeCard();
    await frames();

    expect([
      fromCanvas,
      row(ui, "certain:a").hasAttribute("aria-current"),
      ui.ctx.view().halo.length,
    ]).toStrictEqual([[false, 0], false, 0]);
  });

  it("folds ignored findings per rule and shows a tier of only ignored ones without a fold or footer", async () => {
    const ui = await mount(
      `<main>${buttons("r", 2)}${buttons("s", 1)}</main>`,
      [
        ["r", "review"],
        ["s", "review"],
      ]
    );
    const [first, second] = els("r");

    ignore(ui.instance, first as Element, "r");
    await settle(ui);

    const folded = [
      texts(ui.shadow, '[data-act="list:row"]'),
      byKey(ui.shadow, "list:fold").getAttribute("aria-expanded"),
    ];

    await userEvent.click(byKey(ui.shadow, "list:fold"));
    await frames();

    const unfolded = [
      texts(ui.shadow, '[role="group"] [data-act="list:row"]'),
      row(ui, "review:r:ignored").querySelector<HTMLElement>(".k-tile")?.dataset
        .hollow,
    ];

    ignore(ui.instance, second as Element, "r");
    ignore(ui.instance, els("s")[0] as Element, "s");
    await settle(ui);

    expect([
      folded,
      unfolded,
      texts(ui.shadow, '[role="tab"]'),
      texts(ui.shadow, ".l-head"),
      ui.shadow.querySelector('[data-act="list:fold"]'),
      ui.shadow.querySelector('[data-act="list:copy"]'),
    ]).toStrictEqual([
      [["Rule r, 1", "Rule s, 1"], "false"],
      [["Rule r, 1, ignored"], ""],
      ["To check 0"],
      ["2 ignored"],
      null,
      null,
    ]);
  });

  it("closes itself when the last finding is fixed while it is open", async () => {
    const ui = await mount(`<main>${buttons("a", 1)}</main>`, [
      ["a", "certain"],
    ]);

    for (const el of els("a")) {
      delete el.dataset.f;
    }

    await settle(ui);
    await until(() => ui.shadow.querySelector('[data-slice="list"]') === null);

    expect([
      ui.ctx.open(),
      ui.shadow.querySelector('[data-slice="list"]'),
    ]).toStrictEqual(["none", null]);
  });

  it("stops at half the viewport on a half row and keeps the footer", async () => {
    const specs = Array.from(
      { length: 40 },
      (_, index) => [`r${index}`, "certain"] as const
    );
    const ui = await mount(
      `<main>${specs.map(([id]) => buttons(id, 1)).join("")}</main>`,
      specs
    );
    const body = byKey(ui.shadow, "list:body");
    const panel = byKey(ui.shadow, "list:root");

    expect([
      (body.clientHeight - 4 - 16) % 32,
      body.scrollHeight > body.clientHeight,
      panel.offsetHeight <= Math.round(innerHeight / 2),
      ui.shadow.querySelector('[data-act="list:copy"]') !== null,
    ]).toStrictEqual([0, true, true, true]);
  });

  it("fits a 320 px viewport with the badge inset on both sides", async () => {
    const ui = await mount(`<main>${buttons("a", 2)}</main>`, [
      ["a", "certain"],
    ]);

    try {
      await page.viewport(320, 256);
      await frames();

      const list = byKey(ui.shadow, "list:root");

      for (const motion of list.getAnimations()) {
        motion.finish();
      }

      const box = list.getBoundingClientRect();

      expect([box.left, box.right]).toStrictEqual([16, 304]);
    } finally {
      await page.viewport(414, 896);
    }
  });

  it("copies every open finding of every tier, never the ignored ones", async () => {
    const write = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    const ui = await mount(
      `<main>${buttons("a", 1)}${buttons("r", 2)}</main>`,
      [
        ["a", "certain"],
        ["r", "review"],
      ]
    );

    ignore(ui.instance, els("r")[0] as Element, "r");
    await settle(ui);
    await userEvent.click(byKey(ui.shadow, "list:copy"));

    await vi.waitFor(() => {
      expect(write).toHaveBeenCalledOnce();
    });

    const [text = ""] = write.mock.calls[0] ?? [];

    expect([
      text.includes("rule a"),
      text.split("rule r").length - 1,
    ]).toStrictEqual([true, 1]);
  });
});
