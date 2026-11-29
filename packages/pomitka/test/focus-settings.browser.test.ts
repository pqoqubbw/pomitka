import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { mountSettings, need } from "./settings-kit";
import { frames } from "./ui-kit";

const cleanups: (() => void)[] = [];

const press = async (key: string): Promise<void> => {
  await userEvent.keyboard(key);
  await frames();
};

const focusedKey = (shadow: ShadowRoot): string | undefined =>
  shadow.activeElement instanceof HTMLElement
    ? shadow.activeElement.dataset.key
    : undefined;

describe("settings keyboard", () => {
  afterEach(() => {
    for (const done of cleanups.splice(0)) {
      done();
    }

    document.body.innerHTML = "";
  });

  it("walks the rows, changes values at once and goes in and out of pages", async () => {
    const { ctx, instance, shadow, destroy } = await mountSettings();

    cleanups.push(destroy);
    need(shadow, "badge:open").focus();
    await press("{Enter}");

    const opened = focusedKey(shadow);

    await press("{ArrowDown}");
    await press("{Enter}");

    const level = [
      focusedKey(shadow),
      instance.level(),
      shadow.querySelectorAll(".s-chip .s-word").length,
      Object.hasOwn(need(shadow, "settings:level").dataset, "pressed"),
    ];

    await press("{ArrowDown}");
    await press(" ");
    await press("{ArrowDown}");
    await press("{ArrowRight}");

    const entered = [focusedKey(shadow), ctx.view().rings];

    await press("{ArrowDown}");
    await press(" ");
    await press("{ArrowLeft}");

    const back = [
      focusedKey(shadow),
      shadow.querySelector(".k-count")?.textContent,
      [...ctx.view().off],
    ];

    await press("{Escape}");

    expect([
      opened,
      level,
      entered,
      back,
      ctx.open(),
      focusedKey(shadow),
    ]).toStrictEqual([
      "settings:theme",
      ["settings:level", "aaa", 1, true],
      ["settings:back", false],
      ["settings:wcag", "6 of 7", ["contrast"]],
      "none",
      "badge:open",
    ]);
  });

  it("keeps focus on a level set in code and tells why it does nothing", async () => {
    const { instance, shadow, destroy } = await mountSettings({
      locked: true,
    });

    cleanups.push(destroy);
    need(shadow, "badge:open").focus();
    await press("{Enter}");
    await press("{ArrowDown}");
    await press("{Enter}");

    expect([
      focusedKey(shadow),
      instance.level(),
      shadow.activeElement?.getAttribute("aria-label"),
    ]).toStrictEqual(["settings:level", "aa", "WCAG level, AA, set in code"]);
  });
});
