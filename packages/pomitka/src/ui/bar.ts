import { h } from "./dom";
import { iconOf } from "./icons";
import { BAR_EASE as EASE } from "./metrics";
import { moving } from "./motion";

type BarTier = "certain" | "review" | "off";

type BarState = {
  tier: BarTier | null;
  shown: string;
  label: string;
  list: boolean;
  settings: boolean;
};

type Bar = {
  node: HTMLElement;
  update: (state: BarState) => void;
  destroy: () => void;
};

const QUICK_MS = 150;
const ROLL_MS = 300;
const SLOT_MS = 250;
const EXIT_SLOT_MS = 200;
const GEAR_PX = 28;
const BUMP_MS = 150;
const SHOWN = { filter: "blur(0px)", opacity: 1, transform: "translateY(0)" };
const ABOVE = {
  filter: "blur(2px)",
  opacity: 0,
  transform: "translateY(-12px)",
};
const BELOW = { filter: "blur(2px)", opacity: 0, transform: "translateY(8px)" };

const numberOf = (text: string): number =>
  Math.trunc(Number(text.replaceAll(/\D/gu, ""))) || 0;

const settle = (node: Element): void => {
  for (const animation of node.getAnimations()) {
    try {
      animation.commitStyles();
    } catch {
      node.removeAttribute("style");
    }

    animation.cancel();
  }
};

const createBar = (): Bar => {
  const meter = h("span", { "aria-hidden": "true", class: "meter" });
  const digits = h("span", { class: "digits" });
  const chip = h(
    "button",
    {
      class: "count",
      "data-act": "list",
      "data-key": "bar:list",
      type: "button",
    },
    digits,
    meter
  );
  const slot = h("div", { class: "chip-slot" }, chip);
  const gear = h(
    "button",
    {
      "aria-label": "pomitka settings",
      class: "gear",
      "data-act": "settings",
      "data-key": "bar:settings",
      type: "button",
    },
    iconOf("gear", 14)
  );
  const node = h("div", { class: "bar" }, gear);
  let shown = "";
  let changedAt = 0;
  let bumpTimer = 0;
  let slotMotion: Animation | null = null;
  let chipMotion: Animation | null = null;

  const stopChip = (): void => {
    chipMotion?.cancel();
    chipMotion = null;
  };

  const cssWidth = (target: Element): number => {
    const scale = gear.getBoundingClientRect().width / GEAR_PX || 1;

    return target.getBoundingClientRect().width / scale;
  };

  const widthOf = (text: string): number => {
    meter.textContent = text;

    return cssWidth(meter);
  };

  const place = (text: string, animate: boolean): void => {
    const width = `${widthOf(text)}px`;

    if (animate) {
      digits.style.width = width;

      return;
    }

    digits.style.transition = "none";
    digits.style.width = width;
    void digits.offsetWidth;
    digits.style.transition = "";
  };

  const roll = (text: string): void => {
    for (const child of digits.querySelectorAll("[data-leaving]")) {
      if (child.getAnimations().every((a) => a.playState !== "running")) {
        child.remove();
      }
    }

    for (const child of digits.children) {
      if (child instanceof HTMLElement && child.dataset.leaving === undefined) {
        settle(child);
        child.dataset.leaving = "";
        child.setAttribute("aria-hidden", "true");

        child
          .animate([ABOVE], {
            duration: ROLL_MS,
            easing: EASE,
            fill: "forwards",
          })
          .addEventListener("finish", () => {
            child.remove();
          });
      }
    }

    const coming = h("span", { class: "digit" }, text);

    digits.append(coming);
    coming.animate([BELOW, SHOWN], { duration: ROLL_MS, easing: EASE });
  };

  const bump = (): void => {
    clearTimeout(bumpTimer);
    node.dataset.bump = "true";

    bumpTimer = window.setTimeout(() => {
      delete node.dataset.bump;
    }, BUMP_MS);
  };

  const setCount = (text: string, entering: boolean): void => {
    const now = performance.now();
    const quick = now - changedAt < QUICK_MS;
    const before = shown;
    const live = !entering && before !== "" && moving(digits);

    changedAt = now;
    shown = text;
    place(text, live);

    if (!live) {
      digits.replaceChildren(h("span", { class: "digit" }, text));

      return;
    }

    if (quick) {
      const current = [...digits.children].findLast(
        (child) =>
          child instanceof HTMLElement && child.dataset.leaving === undefined
      );

      if (current) {
        current.textContent = text;
      } else {
        digits.append(h("span", { class: "digit" }, text));
      }

      return;
    }

    roll(text);

    if (numberOf(text) > numberOf(before)) {
      bump();
    }
  };

  const openSlot = (from: number): void => {
    slotMotion?.cancel();
    slotMotion = null;

    stopChip();

    if (!moving(slot)) {
      return;
    }

    const target = slot.scrollWidth;

    slot.dataset.moving = "";

    slotMotion = slot.animate(
      [{ width: `${from}px` }, { width: `${target}px` }],
      { duration: SLOT_MS, easing: EASE }
    );

    const start = from / Math.max(1, target);

    chipMotion = chip.animate(
      [
        { opacity: start, transform: `scale(${start})` },
        { offset: 0.6, opacity: 1 },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: SLOT_MS, easing: EASE }
    );

    slotMotion.addEventListener("finish", () => {
      delete slot.dataset.moving;
      slotMotion = null;
    });
  };

  const closeSlot = (): void => {
    if (!slot.isConnected || slot.dataset.closing !== undefined) {
      return;
    }

    if (!moving(slot)) {
      slot.remove();

      return;
    }

    const from = cssWidth(slot);

    slotMotion?.cancel();
    slot.dataset.moving = "";
    slot.dataset.closing = "";

    slotMotion = slot.animate([{ width: `${from}px` }, { width: "0px" }], {
      duration: EXIT_SLOT_MS,
      easing: EASE,
      fill: "forwards",
    });

    stopChip();

    chipMotion = chip.animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { offset: 0.4, opacity: 1 },
        { opacity: 0, transform: "scale(0)" },
      ],
      { duration: EXIT_SLOT_MS, easing: EASE, fill: "forwards" }
    );

    slotMotion.addEventListener("finish", () => {
      if (slot.dataset.closing !== undefined) {
        slot.remove();

        stopChip();

        slotMotion?.cancel();
        slotMotion = null;
        delete slot.dataset.moving;
        delete slot.dataset.closing;
      }
    });
  };

  const update = (state: BarState): void => {
    gear.setAttribute("aria-expanded", String(state.settings));

    if (state.tier === null) {
      closeSlot();

      return;
    }

    const reopening = slot.dataset.closing !== undefined;
    const entering = !slot.isConnected || reopening;
    const from = reopening ? cssWidth(slot) : 0;

    delete slot.dataset.closing;

    if (entering) {
      slotMotion?.cancel();
      slotMotion = null;

      stopChip();
    }

    if (!slot.isConnected) {
      node.prepend(slot);
    }

    chip.dataset.tier = state.tier;
    chip.setAttribute("aria-label", state.label);
    chip.setAttribute("aria-expanded", String(state.list));

    if (state.shown !== shown || entering) {
      setCount(state.shown, entering && !reopening);
    }

    if (entering) {
      openSlot(from);
    }
  };

  const destroy = (): void => {
    clearTimeout(bumpTimer);
    slotMotion?.cancel();
    stopChip();
    node.remove();
  };

  return { destroy, node, update };
};

export type { BarTier };
export { createBar };
