import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { byKey, mountList, texts } from "./list-kit";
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
});
