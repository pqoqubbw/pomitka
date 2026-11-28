import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { wait } from "../src/live/keyboard";
import { createBar } from "../src/ui/bar";
import type { BarTier } from "../src/ui/bar";
import { cssText } from "../src/ui/styles";
import { busyView } from "../src/ui/views";
import {
  CHECK,
  FIX,
  FIX_TWO,
  byKey,
  cleanup,
  frames,
  keys,
  motion,
  mount,
  need,
  press,
  settle,
} from "./focus-list-kit";

type Sampler = { stop: () => number[] };

const keyframesOf = (node: Element): Keyframe[] =>
  node
    .getAnimations()
    .flatMap((animation) =>
      animation.effect instanceof KeyframeEffect
        ? animation.effect.getKeyframes()
        : []
    );

const sample = (read: () => number | null): Sampler => {
  const seen: number[] = [];
  let on = true;

  const tick = (): void => {
    const value = read();

    if (value !== null) {
      seen.push(value);
    }

    if (on) {
      requestAnimationFrame(tick);
    }
  };

  requestAnimationFrame(tick);

  return {
    stop: () => {
      on = false;

      return seen;
    },
  };
};

const opacityOf = (node: Element | null): number | null =>
  node === null ? null : Number(getComputedStyle(node).opacity);

const reduceMotion = (): void => {
  const original = globalThis.matchMedia.bind(globalThis);

  vi.spyOn(globalThis, "matchMedia").mockImplementation((query) => {
    const list = original(query);

    return query.includes("prefers-reduced-motion")
      ? Object.assign(Object.create(list) as MediaQueryList, { matches: true })
      : list;
  });
};

describe("panel motion", () => {
  afterEach(cleanup);

  it("opens and closes the list from the keyboard without motion", async () => {
    const { shadow } = await mount(FIX);

    await press(byKey(shadow, "bar:list"), "{Enter}");

    const list = need(shadow, "panel:list");
    const opened = [
      list.getAnimations().length,
      getComputedStyle(list).opacity,
    ];

    await keys("{Escape}");

    expect([opened, shadow.querySelector(".list")]).toStrictEqual([
      [0, "1"],
      null,
    ]);
  });

  it("scales the list in and out when the pointer opens and closes it", async () => {
    const { shadow } = await mount(FIX);
    const chip = need(shadow, "bar:list");

    await userEvent.click(chip);
    await frames(1);

    const [from] = keyframesOf(need(shadow, "panel:list"));

    await motion(shadow);
    await userEvent.click(chip);
    await frames(1);

    const leaving = shadow.querySelector(".list.leaving");
    const out = leaving ? keyframesOf(leaving) : [];

    expect([
      String(from?.opacity),
      from?.transform,
      out.length > 0,
    ]).toStrictEqual(["0", "scale(0.97)", true]);
  });

  it.each([
    ["full motion", false, 60],
    ["reduced motion", true, 40],
  ])(
    "reopens a closing list from where its exit is under %s",
    async (_, reduced, at) => {
      if (reduced) {
        reduceMotion();
      }

      const { shadow } = await mount(FIX);
      const chip = need(shadow, "bar:list");

      await userEvent.click(chip);
      await motion(shadow);
      await userEvent.click(chip);
      await frames(1);

      const leaving = shadow.querySelector(".list.leaving");

      for (const animation of leaving?.getAnimations() ?? []) {
        animation.pause();
        animation.currentTime = at;
      }

      const paused = opacityOf(leaving) ?? 0;
      const sampler = sample(() => {
        const list = shadow.querySelector(".list:not(.leaving)");

        return list === null ? null : opacityOf(list);
      });

      await userEvent.click(chip);
      await motion(shadow);

      const seen = sampler.stop();

      expect([
        paused > 0.2 && paused < 0.9,
        seen.length > 2,
        Math.min(...seen) >= paused - 0.01,
        seen.at(-1),
      ]).toStrictEqual([true, true, true, 1]);
    }
  );

  it("fades the list without moving it under reduced motion", async () => {
    reduceMotion();

    const { shadow } = await mount(FIX);
    const chip = need(shadow, "bar:list");

    await userEvent.click(chip);
    await frames(1);

    const opening = keyframesOf(need(shadow, "panel:list"));

    await motion(shadow);
    await userEvent.click(chip);
    await frames(1);

    const leaving = shadow.querySelector(".list.leaving");
    const closing = leaving ? keyframesOf(leaving) : [];

    expect([
      opening.length > 0,
      closing.length > 0,
      [...opening, ...closing].filter((frame) => "transform" in frame),
    ]).toStrictEqual([true, true, []]);
  });
});

describe("count motion", () => {
  afterEach(cleanup);

  it("rolls the count up when it grows and down when it shrinks", async () => {
    const { instance, shadow } = await mount(FIX);
    const digits = shadow.querySelector(".digits");
    const rolls: string[] = [];
    const seen = new WeakSet<Element>();

    const watch = new MutationObserver(() => {
      for (const digit of digits?.children ?? []) {
        const [first] = keyframesOf(digit);

        if (
          digit instanceof HTMLElement &&
          digit.dataset.leaving === undefined &&
          typeof first?.transform === "string" &&
          !seen.has(digit)
        ) {
          seen.add(digit);
          rolls.push(`${digit.textContent}:${first.transform}`);
        }
      }
    });

    if (digits) {
      watch.observe(digits, { childList: true });
    }

    await wait(200);
    document.querySelector("main")?.insertAdjacentHTML("beforeend", FIX_TWO);
    await settle(instance);
    await wait(200);
    document.querySelector("#fix-2")?.remove();
    await settle(instance);
    await motion(shadow);
    watch.disconnect();

    expect(rolls).toStrictEqual([
      "2:translateY(0.3em)",
      "1:translateY(-0.3em)",
    ]);
  });
});

describe("card swap", () => {
  afterEach(cleanup);

  it("keeps the old and new card covering the swap in every frame", async () => {
    const { panel, shadow } = await mount(CHECK);

    panel.openCard(document.querySelector("#check") ?? document.body);
    await frames();
    await motion(shadow);

    const sampler = sample(() => {
      const copy = shadow.querySelector(".swap-copy");

      if (copy === null) {
        return null;
      }

      const veil = opacityOf(shadow.querySelector(".swap-veil")) ?? 0;

      return (opacityOf(copy) ?? 0) + 1 - veil;
    });

    await userEvent.click(
      need(shadow, "card:1").querySelector<HTMLElement>(
        '[data-act="answer"]'
      ) ?? document.body
    );

    await motion(shadow);

    const seen = sampler.stop();

    expect([seen.length > 2, Math.min(...seen) >= 0.9]).toStrictEqual([
      true,
      true,
    ]);
  });
});

describe("busy spinner", () => {
  afterEach(cleanup);

  it("stays hidden for the first 150 ms of a check", async () => {
    const host = document.createElement("pomitka-test");
    const shadow = host.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(cssText(false));
    shadow.adoptedStyleSheets = [sheet];
    shadow.append(busyView("Checking the page"));
    document.body.append(host);

    const row = shadow.querySelector(".busy");
    const icon = shadow.querySelector(".busy .icon");
    const seen = (): string =>
      row && icon
        ? `${getComputedStyle(row).visibility}/${getComputedStyle(icon).visibility}`
        : "";

    await frames(1);

    const early = seen();

    await wait(220);

    const late = seen();

    expect([early, late]).toStrictEqual(["hidden/hidden", "visible/visible"]);
  });
});

const barOf = (): {
  bar: ReturnType<typeof createBar>;
  slot: () => HTMLElement | null;
} => {
  const host = document.createElement("pomitka-test");
  const shadow = host.attachShadow({ mode: "open" });
  const sheet = new CSSStyleSheet();
  const ui = document.createElement("div");
  const bar = createBar();

  sheet.replaceSync(cssText(false));
  shadow.adoptedStyleSheets = [sheet];
  ui.className = "ui";
  ui.append(bar.node);
  shadow.append(ui);
  document.body.append(host);

  return { bar, slot: () => shadow.querySelector(".chip-slot") };
};

const stateOf = (tier: BarTier | null, shown = "12") => ({
  label: "count",
  list: false,
  settings: false,
  shown,
  tier,
});

const settleAll = async (): Promise<void> => {
  await frames(1);

  await Promise.allSettled(
    [
      ...document.getAnimations(),
      ...[...document.querySelectorAll("pomitka-test")].flatMap(
        (host) => host.shadowRoot?.getAnimations() ?? []
      ),
    ]
      .filter(
        (animation) =>
          Number.isFinite(
            animation.effect?.getComputedTiming().endTime ?? Number.NaN
          ) && animation.playState === "running"
      )
      .map(async (animation) => await animation.finished)
  );

  await frames(2);
};

describe("count chip slot", () => {
  afterEach(cleanup);

  it("opens to its resting width without a last-frame jump", async () => {
    const { bar, slot } = barOf();
    const sampler = sample(() => {
      const node = slot();

      return node ? node.getBoundingClientRect().width : null;
    });

    bar.update(stateOf("certain"));
    await settleAll();

    const seen = sampler.stop();
    const rest = slot()?.getBoundingClientRect().width ?? 0;

    expect([
      seen.length > 3,
      Math.max(...seen) <= rest + 0.01,
      seen.every(
        (width, index) => index === 0 || width >= (seen[index - 1] ?? 0) - 0.01
      ),
    ]).toStrictEqual([true, true, true]);

    bar.destroy();
  });

  it("fades the chip out over several frames when it closes", async () => {
    const { bar, slot } = barOf();

    bar.update(stateOf("certain"));
    await settleAll();

    const chip = slot()?.querySelector(".count") ?? null;

    bar.update(stateOf(null));

    const at = (ms: number): number => {
      for (const animation of chip?.getAnimations() ?? []) {
        animation.pause();
        animation.currentTime = ms;
      }

      return opacityOf(chip) ?? 0;
    };

    const seen = [0, 17, 33, 50, 67, 72].map((ms) => at(ms));
    const drops = seen
      .slice(1)
      .map((value, index) => (seen[index] ?? 1) - value);

    expect([seen[0], Math.max(...drops) <= 0.35, seen.at(-1)]).toStrictEqual([
      1,
      true,
      0,
    ]);

    bar.destroy();
  });

  it("drops the moving flag when a close is reopened under reduced motion", async () => {
    const { bar, slot } = barOf();

    bar.update(stateOf("certain"));
    await settleAll();
    bar.update(stateOf(null));
    await frames(1);
    reduceMotion();
    bar.update(stateOf("certain"));
    await settleAll();

    expect(slot()?.dataset.moving).toBeUndefined();

    bar.destroy();
  });

  it("keeps the tier colour transition until it has finished", async () => {
    const { bar, slot } = barOf();

    bar.update(stateOf("certain"));
    await settleAll();
    bar.update(stateOf("review"));

    const chip = slot()?.querySelector<HTMLElement>(".count");

    await wait(170);

    const during = chip?.dataset.tierChanging;

    await wait(200);

    expect([during, chip?.dataset.tierChanging]).toStrictEqual(["", undefined]);

    bar.destroy();
  });
});

describe("motion edge cases", () => {
  afterEach(cleanup);

  it("leaves no frozen style when the keyboard toggles the level during a roll", async () => {
    const { shadow } = await mount(FIX);

    await press(byKey(shadow, "bar:settings"), "{Enter}");

    const row = need(shadow, "main:level");

    await userEvent.click(row);
    row.focus();
    await userEvent.keyboard("{Enter}");
    await frames();
    await motion(shadow);

    const value = shadow.querySelector<HTMLElement>(".slot .value:not(.ghost)");

    expect([
      value?.getAttribute("style") ?? "",
      shadow.querySelectorAll(".ghost").length,
    ]).toStrictEqual(["", 0]);
  });

  it("keeps the swap running when the card renders again mid-swap", async () => {
    const { panel, shadow } = await mount(CHECK);

    panel.openCard(document.querySelector("#check") ?? document.body);
    await frames();
    await motion(shadow);

    const sampler = sample(() => {
      const card = shadow.querySelector<HTMLElement>(".card:not(.swap-copy)");

      if (card?.dataset.swapping === undefined) {
        return null;
      }

      panel.render();

      return shadow.querySelector(".swap-copy") === null ? 0 : 1;
    });

    await userEvent.click(
      need(shadow, "card:1").querySelector<HTMLElement>(
        '[data-act="answer"]'
      ) ?? document.body
    );

    await wait(300);
    await motion(shadow);

    const seen = sampler.stop();

    expect([
      seen.length > 2,
      Math.min(...seen),
      shadow.querySelector("[data-swapping], .swap-copy, .swap-veil"),
      shadow.querySelector(".card .answer")?.textContent?.includes("Ignored"),
    ]).toStrictEqual([true, 1, null, true]);
  });

  it("reopens a closing card from where its exit is", async () => {
    const { panel, shadow } = await mount(CHECK);
    const el = document.querySelector("#check") ?? document.body;

    panel.openCard(el);
    await frames();
    await motion(shadow);

    const card = shadow.querySelector(".card");

    panel.closeCard();
    await frames(1);

    for (const animation of card?.getAnimations() ?? []) {
      animation.pause();
      animation.currentTime = 60;
    }

    const paused = opacityOf(card) ?? 0;

    panel.openCard(el);
    await frames(1);

    const back = shadow.querySelector(".card");
    const first = opacityOf(back) ?? 0;

    await motion(shadow);

    expect([
      back === card,
      paused > 0.2 && paused < 0.9,
      first >= paused - 0.01,
      shadow.querySelectorAll(".card").length,
    ]).toStrictEqual([true, true, true, 1]);
  });

  it("drops a closing card when another card opens", async () => {
    const { panel, shadow } = await mount(`${CHECK}${FIX}`);

    panel.openCard(document.querySelector("#check") ?? document.body);
    await frames();
    await motion(shadow);
    panel.closeCard();
    await frames(1);
    panel.openCard(document.querySelector("#fix") ?? document.body);
    await frames(1);

    expect(shadow.querySelectorAll(".card.leaving")).toHaveLength(0);
  });

  it("presses only on the primary button and releases off the node", async () => {
    const { shadow } = await mount(FIX);
    const chip = need(shadow, "bar:list");

    const down = (button: number): void => {
      chip.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button,
          composed: true,
          isPrimary: true,
        })
      );
    };

    down(2);

    const right = chip.dataset.pressed;

    down(0);

    const left = chip.dataset.pressed;

    document.body.dispatchEvent(
      new PointerEvent("pointerup", { bubbles: true, composed: true })
    );

    expect([right, left, chip.dataset.pressed]).toStrictEqual([
      undefined,
      "",
      undefined,
    ]);
  });

  it("animates a card opened right after a modifier key", async () => {
    const { panel, shadow } = await mount(CHECK);

    need(shadow, "bar:list").focus();
    await userEvent.keyboard("{Shift}");
    panel.openCard(document.querySelector("#check") ?? document.body);
    await frames(1);

    expect(
      shadow.querySelector(".card")?.getAnimations().length ?? 0
    ).toBeGreaterThan(0);
  });
});
