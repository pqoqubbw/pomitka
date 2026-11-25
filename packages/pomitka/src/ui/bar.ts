import { h } from "./dom";
import { iconOf } from "./icons";
import {
  BASE,
  CHIP_SCALE,
  EASE,
  FAST,
  GROW,
  LAYOUT,
  QUICK,
  ROLL_BLUR,
  ROLL_EM,
  SHRINK,
} from "./metrics";
import { calm, fades } from "./motion";

type BarTier = "certain" | "review" | "improve" | "off";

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

const GEAR_PX = 28;
const DIGITS_MIN = 10;

type Pose = { opacity: number; scale: number };

const offset = (up: boolean, ahead: boolean): string =>
  `translateY(${(up === ahead ? 1 : -1) * ROLL_EM}em)`;

const away = (travel: string | null): Keyframe =>
  travel === null
    ? { opacity: 0 }
    : { filter: `blur(${ROLL_BLUR}px)`, opacity: 0, transform: travel };

const landed = (travel: boolean): Keyframe =>
  travel
    ? { filter: "blur(0px)", opacity: 1, transform: "translateY(0)" }
    : { opacity: 1 };

const poseOf = (node: Element): Pose => {
  const style = getComputedStyle(node);
  const matrix =
    style.transform === "none" ? null : new DOMMatrixReadOnly(style.transform);

  return { opacity: Number(style.opacity), scale: matrix?.a ?? 1 };
};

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
  let shownText = "";
  let changedAt = 0;
  let tierTimer = 0;
  let slotMotion: Animation | null = null;
  let chipMotion: Animation | null = null;

  let fadeMotion: Animation | null = null;
  let placed = Number.NaN;

  const stopChip = (): void => {
    chipMotion?.cancel();
    chipMotion = null;
    fadeMotion?.cancel();
    fadeMotion = null;
  };

  const stopSlot = (): void => {
    slotMotion?.cancel();
    slotMotion = null;
    delete slot.dataset.moving;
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
    const next = Math.max(DIGITS_MIN, widthOf(text));
    const width = `${next}px`;
    const before = placed;

    placed = next;

    if (animate && !(Math.abs(next - before) < 1)) {
      digits.style.width = width;

      return;
    }

    digits.style.transition = "none";
    digits.style.width = width;
    void digits.offsetWidth;
    digits.style.transition = "";
  };

  const roll = (text: string, up: boolean): void => {
    const travel = !calm();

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
          .animate([away(travel ? offset(up, false) : null)], {
            duration: FAST,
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

    coming.animate([away(travel ? offset(up, true) : null), landed(travel)], {
      duration: travel ? BASE : FAST,
      easing: EASE,
    });
  };

  const setCount = (text: string, entering: boolean): void => {
    const now = performance.now();
    const quick = now - changedAt < QUICK;
    const before = shownText;
    const live = !entering && before !== "" && fades(digits);

    changedAt = now;
    shownText = text;
    place(text, live && !calm());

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

    roll(text, numberOf(text) >= numberOf(before));
  };

  const openSlot = (from: number, pose: Pose): void => {
    stopSlot();
    stopChip();

    if (!fades(slot)) {
      return;
    }

    if (calm()) {
      chipMotion = chip.animate([{ opacity: pose.opacity }, { opacity: 1 }], {
        duration: FAST,
        easing: EASE,
      });

      return;
    }

    const target = cssWidth(slot);

    if (Math.abs(target - from) < 1) {
      return;
    }

    slot.dataset.moving = "";

    slotMotion = slot.animate(
      [{ width: `${from}px` }, { width: `${target}px` }],
      { duration: GROW, easing: LAYOUT }
    );

    const scale = Math.max(CHIP_SCALE, pose.scale);

    chipMotion = chip.animate(
      [{ transform: `scale(${scale})` }, { transform: "scale(1)" }],
      { duration: GROW, easing: EASE }
    );

    fadeMotion = chip.animate(
      [{ opacity: pose.opacity }, { offset: 0.6, opacity: 1 }, { opacity: 1 }],
      { duration: GROW }
    );

    const motion = slotMotion;

    motion.addEventListener("finish", () => {
      if (slotMotion === motion) {
        delete slot.dataset.moving;
        slotMotion = null;
      }
    });
  };

  const closeSlot = (): void => {
    if (!slot.isConnected || slot.dataset.closing !== undefined) {
      return;
    }

    if (!fades(slot)) {
      slot.remove();

      return;
    }

    const from = cssWidth(slot);
    const pose = poseOf(chip);

    stopSlot();
    slot.dataset.closing = "";
    delete chip.dataset.pressed;

    stopChip();

    if (calm()) {
      chipMotion = chip.animate([{ opacity: pose.opacity }, { opacity: 0 }], {
        duration: FAST,
        easing: EASE,
        fill: "forwards",
      });
    } else {
      slot.dataset.moving = "";

      slotMotion = slot.animate([{ width: `${from}px` }, { width: "0px" }], {
        duration: SHRINK,
        easing: LAYOUT,
        fill: "forwards",
      });

      chipMotion = chip.animate(
        [
          { transform: `scale(${pose.scale})` },
          { transform: `scale(${CHIP_SCALE})` },
        ],
        { duration: SHRINK, easing: EASE, fill: "forwards" }
      );

      fadeMotion = chip.animate(
        [
          { opacity: pose.opacity },
          { offset: 0.35, opacity: 0 },
          { opacity: 0 },
        ],
        { duration: SHRINK, fill: "forwards" }
      );
    }

    const ending = slotMotion ?? chipMotion;

    ending.addEventListener("finish", () => {
      if (slot.dataset.closing !== undefined) {
        slot.remove();

        stopChip();
        stopSlot();
        delete slot.dataset.closing;
      }
    });
  };

  const markTier = (tier: BarTier): void => {
    const before = chip.dataset.tier;

    if (before === undefined || before === tier) {
      return;
    }

    clearTimeout(tierTimer);
    chip.dataset.tierChanging = "";

    tierTimer = window.setTimeout(() => {
      delete chip.dataset.tierChanging;
    }, BASE + FAST);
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
    const pose = reopening ? poseOf(chip) : { opacity: 0, scale: CHIP_SCALE };

    delete slot.dataset.closing;

    if (entering) {
      stopSlot();
      stopChip();
    }

    if (!slot.isConnected) {
      node.prepend(slot);
    }

    if (entering) {
      delete chip.dataset.tierChanging;
    } else {
      markTier(state.tier);
    }

    chip.dataset.tier = state.tier;
    chip.setAttribute("aria-label", state.label);
    chip.setAttribute("aria-expanded", String(state.list));

    if (state.shown !== shownText || entering) {
      setCount(state.shown, entering && !reopening);
    }

    if (entering) {
      openSlot(from, pose);
    }
  };

  const destroy = (): void => {
    clearTimeout(tierTimer);
    stopSlot();
    stopChip();
    node.remove();
  };

  return { destroy, node, update };
};

export type { BarTier };
export { createBar };
