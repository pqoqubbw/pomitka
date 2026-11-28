import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { wait } from "../src/live/keyboard";
import { RULE_GROUPS } from "../src/ui/category";
import {
  CHECK,
  FIX,
  FIX_TWO,
  IMPROVE,
  bucketsOf,
  byKey,
  cleanup,
  click,
  fineId,
  focusedKey,
  frames,
  headOf,
  keys,
  motion,
  mount,
  need,
  press,
  problemsOf,
  settle,
} from "./focus-list-kit";

describe("list buckets", () => {
  afterEach(cleanup);

  it("opens the most urgent bucket and goes home with the back square", async () => {
    const { shadow } = await mount(`${FIX}${CHECK}${IMPROVE}`);

    await click(need(shadow, "bar:list"));

    expect([
      headOf(shadow),
      problemsOf(shadow),
      shadow.querySelector('[role="tablist"], .tab'),
      need(shadow, "home").getAttribute("aria-label"),
    ]).toStrictEqual([
      "To fix1",
      ["name"],
      null,
      "Back to findings from To fix 1",
    ]);

    await click(need(shadow, "home"));

    expect([
      headOf(shadow),
      bucketsOf(shadow),
      focusedKey(shadow),
      byKey(shadow, "copy-list"),
      byKey(shadow, "home"),
    ]).toStrictEqual([
      "Findings",
      ["certain", "review", "improve"],
      "bucket:certain",
      null,
      null,
    ]);

    await click(need(shadow, "bucket:improve"));

    expect([headOf(shadow), problemsOf(shadow)]).toStrictEqual([
      "To improve1",
      ["video-inline"],
    ]);
  });

  it("moves through the home and the buckets with the keyboard", async () => {
    const { shadow } = await mount(`${FIX}${FIX_TWO}${CHECK}${IMPROVE}`);
    const seen: string[] = [];

    const note = (): void => {
      seen.push(`${headOf(shadow)}@${focusedKey(shadow)}`);
    };

    await press(byKey(shadow, "bar:list"), "{Enter}");
    note();
    await keys("{ArrowLeft}");
    note();
    await keys("{ArrowLeft}");
    note();
    await keys("{ArrowDown}");
    note();
    await keys("{ArrowRight}");
    note();
    await keys("{ArrowLeft}");
    await keys("{ArrowLeft}");
    await keys("{ArrowDown}");
    note();
    await keys("{Enter}");
    note();

    expect(seen).toStrictEqual([
      "To fix2@problem:name",
      "To fix2@problem:name",
      "Findings@bucket:certain",
      "Findings@bucket:review",
      "To check1@problem:role",
      "Findings@bucket:improve",
      "To improve1@problem:video-inline",
    ]);

    await keys("{Escape}");

    expect([
      shadow.querySelector(".list:not(.leaving)"),
      focusedKey(shadow),
    ]).toStrictEqual([null, "bar:list"]);
  });

  it("moves from the back square into the rows and from the last row to Copy prompt", async () => {
    const { shadow } = await mount(`${FIX}${FIX_TWO}${CHECK}`);

    await press(byKey(shadow, "bar:list"), "{Enter}");
    await press(byKey(shadow, "home"), "{ArrowDown}");

    const first = focusedKey(shadow);
    const rows = [
      ...shadow.querySelectorAll<HTMLElement>(".list .rows button"),
    ];

    await press(rows.at(-1) ?? null, "{ArrowDown}");

    expect([first, focusedKey(shadow)]).toStrictEqual([
      "problem:name",
      "copy-list",
    ]);
  });

  it("names the list panel as a dialog", async () => {
    const { shadow } = await mount(FIX);

    await click(need(shadow, "bar:list"));

    const list = need(shadow, "panel:list");

    expect([
      list.getAttribute("role"),
      list.getAttribute("aria-label"),
    ]).toStrictEqual(["dialog", "Findings"]);
  });

  it("says every check is off instead of nothing to fix", async () => {
    const { shadow } = await mount(FIX, { off: new Set(RULE_GROUPS) });

    await click(need(shadow, "bar:list"));

    expect(
      [...(shadow.querySelector(".empty .words")?.children ?? [])].map(
        (node) => node.textContent
      )
    ).toStrictEqual(["All checks are off", "Turn them on in settings"]);
  });

  it("returns focus to a row when the card's place is gone after Ignore", async () => {
    const { shadow } = await mount(`${FIX}${CHECK}`);

    await press(byKey(shadow, "bar:list"), "{Enter}");
    await press(byKey(shadow, "home"), "{Enter}");
    await press(byKey(shadow, "bucket:review"), "{Enter}");

    await press(
      shadow.querySelector<HTMLElement>('[data-act="place"]'),
      "{Enter}"
    );

    await press(
      shadow.querySelector<HTMLElement>('[data-act="answer"]'),
      "{Enter}"
    );

    await wait(100);
    await frames();

    const head = headOf(shadow);

    await keys("{Escape}");
    await frames();

    expect([head, focusedKey(shadow)]).toStrictEqual([
      "Findings",
      "bucket:certain",
    ]);
  });

  it("shows the list again when it reopens during its exit", async () => {
    const { shadow } = await mount(FIX);
    const chip = need(shadow, "bar:list");

    await click(chip);
    await motion(shadow);
    await userEvent.click(chip);
    await userEvent.click(chip);
    await motion(shadow);
    await frames();

    const list = shadow.querySelector<HTMLElement>(".list");

    expect([
      list?.classList.contains("leaving"),
      list ? getComputedStyle(list).opacity : "",
      list?.getAnimations().length,
    ]).toStrictEqual([false, "1", 0]);
  });

  it("shows a single bucket without a home", async () => {
    const { shadow } = await mount(`${FIX}${FIX_TWO}`);

    await press(byKey(shadow, "bar:list"), "{Enter}");

    expect([headOf(shadow), byKey(shadow, "home")]).toStrictEqual([
      "To fix2",
      null,
    ]);

    await keys("{ArrowLeft}");
    await keys("{ArrowLeft}");

    expect([headOf(shadow), bucketsOf(shadow)]).toStrictEqual(["To fix2", []]);
  });

  it("shows the empty state when every bucket is at zero", async () => {
    const { instance, shadow } = await mount(FIX);

    await click(need(shadow, "bar:list"));

    expect(headOf(shadow)).toBe("To fix1");

    document.querySelector("#fix")?.setAttribute("aria-label", "fixed");
    await settle(instance);

    expect([
      shadow.querySelector(".top"),
      shadow.querySelector(".empty")?.textContent?.startsWith("Nothing to fix"),
      byKey(shadow, "copy-list"),
    ]).toStrictEqual([null, true, null]);
  });

  it("goes home when the open bucket empties", async () => {
    const { instance, shadow } = await mount(`${FIX}${CHECK}${IMPROVE}`);

    await click(need(shadow, "bar:list"));

    expect(headOf(shadow)).toBe("To fix1");

    document.querySelector("#fix")?.setAttribute("aria-label", "fixed");
    await settle(instance);

    expect([headOf(shadow), bucketsOf(shadow)]).toStrictEqual([
      "Findings",
      ["review", "improve"],
    ]);

    await click(need(shadow, "bucket:review"));
    document.querySelector("#check")?.removeAttribute("role");
    await settle(instance);

    expect([headOf(shadow), byKey(shadow, "home")]).toStrictEqual([
      "To improve1",
      null,
    ]);
  });

  it("copies the open bucket and offers no copy in Ignored", async () => {
    const { instance, shadow } = await mount(`${FIX}${CHECK}${IMPROVE}`);
    const copied: string[] = [];

    vi.spyOn(navigator.clipboard, "writeText").mockImplementation(
      async (text) => {
        copied.push(text);

        await Promise.resolve();
      }
    );

    await click(need(shadow, "bar:list"));
    await click(need(shadow, "copy-list"));
    await click(need(shadow, "home"));
    await click(need(shadow, "bucket:review"));
    await click(need(shadow, "copy-list"));

    expect(
      copied.map((text) => [text.includes("#fix"), text.includes("#check")])
    ).toStrictEqual([
      [true, false],
      [false, true],
    ]);

    expect(instance.answer(fineId(instance, "#check"), "fine")).toBeTruthy();

    await settle(instance);

    expect(bucketsOf(shadow)).toStrictEqual(["certain", "improve", "ignored"]);

    await click(need(shadow, "bucket:ignored"));

    expect([
      headOf(shadow),
      problemsOf(shadow),
      byKey(shadow, "copy-list"),
    ]).toStrictEqual(["Ignored1", ["role"], null]);
  });
});

describe("improve card", () => {
  afterEach(cleanup);

  it("shows the teal badge and ignores and restores an improve finding", async () => {
    const { instance, panel, shadow } = await mount(`${FIX}${IMPROVE}`);

    panel.openCard(document.querySelector("#clip") ?? document.body);
    await frames();

    expect([
      shadow.querySelector('.card .badge[data-kind="improve"]')?.textContent,
      shadow.querySelector('.card .badge[data-kind="unsure"]'),
      shadow.querySelector(".card .answer:not([data-answer]) span")
        ?.textContent,
      shadow.querySelector(".card .answer use")?.getAttribute("href"),
    ]).toStrictEqual([
      "Improve",
      null,
      "Looks fine on your page?",
      "#i-improve",
    ]);

    const key =
      [...shadow.querySelectorAll<HTMLElement>('[data-act="answer"]')]
        .map((node) => node.dataset.key ?? "")
        .find((item) => item.endsWith(":fine")) ?? "";

    await click(need(shadow, key));
    await settle(instance);

    expect(
      shadow.querySelector('.card .answer[data-answer="fine"]')
    ).not.toBeNull();

    await click(need(shadow, "bar:list"));
    await click(need(shadow, "home"));

    expect(bucketsOf(shadow)).toStrictEqual(["certain", "ignored"]);

    await click(need(shadow, key.replace(/:fine$/u, ":undo")));
    await settle(instance);

    expect(bucketsOf(shadow)).toStrictEqual(["certain", "improve"]);
  });
});
