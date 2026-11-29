import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { idOf } from "../src/report/json";
import { byKey, ignore, mountList, texts } from "./list-kit";
import type { ListMount } from "./list-kit";
import { frames } from "./ui-kit";

const mounted: ListMount[] = [];

const MARKUP =
  '<main><button type="button" data-f="a"></button><button type="button" data-f="a"></button><button type="button" data-f="r"></button><button type="button" data-f="i"></button></main>';

const mount = async (): Promise<ListMount> => {
  const ui = await mountList(MARKUP, [
    ["a", "certain"],
    ["r", "review"],
    ["i", "improve", "improve-touch"],
  ]);

  mounted.push(ui);

  return ui;
};

const active = (ui: ListMount): string | undefined =>
  ui.shadow.activeElement instanceof HTMLElement
    ? ui.shadow.activeElement.dataset.key
    : undefined;

const press = async (key: string): Promise<void> => {
  await userEvent.keyboard(key);
  await frames();
};

const settle = async (ui: ListMount): Promise<void> => {
  await ui.instance.settled();
  await frames();
};

const openRow = async (ui: ListMount, tab: string, row: string) => {
  byKey(ui.shadow, "badge:open").focus();
  await press("{Enter}");
  byKey(ui.shadow, `list:tab:${tab}`).focus();
  await press("{Enter}");
  byKey(ui.shadow, `list:row:${row}`).focus();
  await press("{Enter}");
  await press("{Tab}");
};

describe("findings list keyboard", () => {
  afterEach(() => {
    for (const ui of mounted.splice(0)) {
      ui.destroy();
    }

    document.body.innerHTML = "";
  });

  it("moves between tabs with arrows, Home and End, one tab stop that wraps", async () => {
    const ui = await mount();

    byKey(ui.shadow, "badge:open").focus();
    await press("{Enter}");

    const seen = [active(ui)];

    for (const key of ["{ArrowRight}", "{ArrowRight}", "{ArrowRight}"]) {
      await press(key);
      seen.push(active(ui));
    }

    await press("{End}");
    seen.push(active(ui));
    await press("{Home}");
    seen.push(active(ui));
    await press("{ArrowLeft}");

    expect([
      seen,
      texts(ui.shadow, '[role="tab"][aria-selected="true"]'),
      texts(ui.shadow, '[role="tab"][tabindex="0"]'),
      texts(ui.shadow, '[data-act="list:row"]'),
    ]).toStrictEqual([
      [
        "list:tab:certain",
        "list:tab:review",
        "list:tab:improve",
        "list:tab:certain",
        "list:tab:improve",
        "list:tab:certain",
      ],
      ["Improve 1"],
      ["Improve 1"],
      ["Rule i, 1"],
    ]);
  });

  it("steps with Enter while focus stays on the row, tabs into the card, and Escape walks back", async () => {
    const ui = await mount();
    const [first, second] = document.querySelectorAll("[data-f=a]");

    byKey(ui.shadow, "badge:open").focus();
    await press("{Enter}");
    await press("{ArrowDown}");

    const row = active(ui);

    await press("{Enter}");

    const opened = [ui.ctx.card()?.el === first, active(ui)];

    await press("{Enter}");

    const stepped = [ui.ctx.card()?.el === second, active(ui)];

    await press("{Tab}");

    const inCard = active(ui);

    await press("{Escape}");

    const closed = [ui.ctx.view().card, active(ui)];

    await press("{Escape}");

    expect([
      row,
      opened,
      stepped,
      inCard,
      closed,
      ui.ctx.open(),
      active(ui),
    ]).toStrictEqual([
      "list:row:certain:a",
      [true, "list:row:certain:a"],
      [true, "list:row:certain:a"],
      "card:copy",
      [null, "list:row:certain:a"],
      "none",
      "badge:open",
    ]);
  });

  it("moves focus to the next row when the focused row's findings go away", async () => {
    const ui = await mountList(
      '<main><button type="button" data-f="a"></button><button type="button" data-f="b"></button><button type="button" data-f="b"></button></main>',
      [
        ["a", "certain"],
        ["b", "certain"],
      ]
    );

    mounted.push(ui);
    byKey(ui.shadow, "badge:open").focus();
    await press("{Enter}");
    byKey(ui.shadow, "list:row:certain:b").focus();

    for (const el of document.querySelectorAll("[data-f=b]")) {
      el.remove();
    }

    await settle(ui);

    expect([ui.ctx.open(), active(ui)]).toStrictEqual([
      "list",
      "list:row:certain:a",
    ]);
  });

  it("returns from the card to the ignored row after Ignore", async () => {
    const ui = await mount();
    const [el] = document.querySelectorAll("[data-f=r]");

    await openRow(ui, "review", "review:r");

    const inCard = active(ui);

    if (el) {
      ignore(ui.instance, el, "r");
    }

    await settle(ui);
    await press("{Escape}");

    expect([inCard, ui.ctx.view().card, active(ui)]).toStrictEqual([
      "card:copy",
      null,
      "list:row:review:r:ignored",
    ]);
  });

  it("returns from the card to the open row after Restore", async () => {
    const ui = await mount();
    const [el] = document.querySelectorAll("[data-f=r]");

    const id = (): string | undefined => {
      const issue = ui.instance.issues().find((item) => item.el === el);

      return issue === undefined ? undefined : idOf(issue);
    };

    if (el) {
      ignore(ui.instance, el, "r");
    }

    await settle(ui);
    await openRow(ui, "review", "review:r:ignored");

    const inCard = active(ui);

    ui.instance.answer(id() ?? "", null);
    await settle(ui);
    await press("{Shift>}{Tab}{/Shift}");

    const back = active(ui);

    await press("{Tab}");
    await press("{Escape}");

    expect([inCard, back, ui.ctx.view().card, active(ui)]).toStrictEqual([
      "card:copy",
      "list:row:review:r",
      null,
      "list:row:review:r",
    ]);
  });

  it("announces the rule when Enter opens its card", async () => {
    const ui = await mount();

    byKey(ui.shadow, "badge:open").focus();
    await press("{Enter}");
    await press("{ArrowDown}");
    await press("{Enter}");

    expect(ui.shadow.querySelector('[role="status"]')?.textContent).toBe(
      "Rule a, 1 of 2"
    );
  });
});
