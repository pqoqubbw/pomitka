import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { autocompleteMissing } from "../src/rules/autocomplete-missing";
import { name } from "../src/rules/name";
import { mountCard } from "./card-kit";
import type { CardMount } from "./card-kit";
import { byKey, mountList } from "./list-kit";
import type { ListMount } from "./list-kit";
import { frames, until } from "./ui-kit";

const mounted: (CardMount | ListMount)[] = [];

const focusedKey = (card: CardMount | ListMount): string | undefined =>
  card.shadow.activeElement instanceof HTMLElement
    ? card.shadow.activeElement.dataset.key
    : undefined;

const press = async (key: string): Promise<void> => {
  await userEvent.keyboard(key);
  await frames();
};

describe("card keyboard", () => {
  afterEach(() => {
    for (const card of mounted.splice(0)) {
      card.destroy();
    }

    document.body.innerHTML = "";
  });

  it("steps with arrows, ignores and restores from the keyboard, and closes on Escape", async () => {
    const card = await mountCard('<input id="email" style="width:200px">', [
      name,
      autocompleteMissing,
    ]);
    const el = document.querySelector("#email");

    mounted.push(card);

    if (!el) {
      throw new Error("no field");
    }

    card.ctx.openCard(el, { focus: true });
    await frames();
    expect(focusedKey(card)).toBe("card:spec");

    await press("{ArrowRight}");

    const tip = card.card()?.querySelector(".c-spec > .k-tip");

    expect(
      `${card.card()?.querySelector(".c-pager")?.textContent} ${focusedKey(card)} ${tip ? getComputedStyle(tip).visibility : ""}`
    ).toBe("2 of 2 card:spec visible");

    card.shadow.querySelector<HTMLElement>('[data-key="card:ignore"]')?.focus();
    await press("{Enter}");
    await until(() => focusedKey(card) === "card:restore");
    expect(focusedKey(card)).toBe("card:restore");

    await press("{Enter}");
    await until(() => focusedKey(card) === "card:ignore");
    expect(focusedKey(card)).toBe("card:ignore");

    await press("{Escape}");
    expect(card.card()).toBeNull();
  });

  it("returns focus to the row when the card's element is removed", async () => {
    const ui = await mountList(
      '<main><button type="button" data-f="a"></button><button type="button" data-f="a"></button></main>',
      [["a", "certain"]]
    );
    const [first] = document.querySelectorAll("[data-f=a]");

    mounted.push(ui);
    byKey(ui.shadow, "badge:open").focus();
    await press("{Enter}");
    await press("{ArrowDown}");
    await press("{Enter}");
    await press("{Tab}");

    const inCard = focusedKey(ui);

    first?.remove();
    await until(() => ui.ctx.view().card === null);
    await frames();

    expect([inCard, ui.ctx.view().card, focusedKey(ui)]).toStrictEqual([
      "card:copy",
      null,
      "list:row:certain:a",
    ]);
  });
});
