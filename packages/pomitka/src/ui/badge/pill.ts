import { removeNode } from "../../core/dom";
import { createChart } from "../chart";
import { h } from "../dom";
import {
  BASE,
  CHIP_SCALE,
  EASE,
  FADE_OUT,
  FAST,
  GROW,
  LAYOUT,
  QUICK,
  ROLL_PX,
  SHRINK,
  SLOW,
} from "../metrics";
import { calm, cancelAll, fades, rise } from "../motion";
import type { TierId } from "../tiers";

type Count = { readonly tier: TierId | "ignored"; readonly text: string };

type PillEvent =
  | { readonly name: "set"; readonly count: Count; readonly instant: boolean }
  | { readonly name: "clear"; readonly instant: boolean }
  | { readonly name: "gone" };

type Pill = {
  readonly node: HTMLElement;
  readonly hit: HTMLButtonElement;
  readonly set: (count: Count | null, instant: boolean) => void;
};

const numberOf = (text: string): number =>
  Number(text.replaceAll(/\D/gu, "")) || 0;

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

const digitOf = (text: string): HTMLSpanElement =>
  h("span", { class: "b-digit" }, text);

const createPill = (): Pill => {
  const pill = h("span", { class: "b-pill" });
  const hit = h(
    "button",
    {
      "aria-expanded": "false",
      "aria-haspopup": "dialog",
      class: "b-count",
      "data-act": "badge:open",
      "data-key": "badge:open",
      "data-press": true,
      type: "button",
    },
    pill
  );
  const node = h("span", { class: "b-anchor" }, hit);
  let shown = "";
  let changedAt = Number.NEGATIVE_INFINITY;
  let resize: Animation | null = null;

  node.hidden = true;

  const size = (text: string): void => {
    pill.dataset.size = String(text.length);
  };

  const stop = (): void => {
    cancelAll(pill, true);

    for (const child of pill.querySelectorAll("[data-leaving]")) {
      removeNode(child);
    }
  };

  const roll = (text: string, up: boolean): void => {
    const still = calm();
    const travel = up ? -ROLL_PX : ROLL_PX;
    const fade = {
      duration: FAST,
      easing: FADE_OUT,
      fill: "forwards",
    } as const;

    for (const child of pill.children) {
      if (child instanceof HTMLElement && child.dataset.leaving === undefined) {
        settle(child);
        child.dataset.leaving = "";
        const faded = child.animate([{ opacity: 0 }], fade);
        const out = still
          ? faded
          : child.animate([rise(travel)], {
              duration: SLOW,
              easing: EASE,
              fill: "forwards",
            });

        out.addEventListener("finish", () => {
          removeNode(child);
        });
      }
    }

    const coming = digitOf(text);

    pill.append(coming);
    coming.animate([{ opacity: 0 }, { opacity: 1 }], { ...fade, fill: "none" });

    if (!still) {
      coming.animate([rise(-travel), rise(0)], {
        duration: SLOW,
        easing: EASE,
      });
    }
  };

  const reset = (text: string | null): void => {
    stop();
    pill.removeAttribute("style");

    if (text !== null) {
      size(text);
      pill.replaceChildren(digitOf(text));
    }
  };

  const count = (text: string, instant: boolean): void => {
    const now = performance.now();
    const quick = now - changedAt < QUICK;
    const before = shown;

    changedAt = now;

    if (instant || !fades(pill)) {
      reset(text);

      return;
    }

    const from = pill.offsetWidth;

    size(text);
    const current = [...pill.children].findLast(
      (child) =>
        child instanceof HTMLElement && child.dataset.leaving === undefined
    );

    if (quick && current) {
      current.textContent = text;
    } else {
      roll(text, numberOf(text) >= numberOf(before));
    }

    resize?.cancel();
    resize = null;

    const to = pill.offsetWidth;

    if (!calm() && Math.abs(to - from) >= 0.5) {
      resize = pill.animate([{ width: `${from}px` }, { width: `${to}px` }], {
        duration: to > from ? GROW : SHRINK,
        easing: LAYOUT,
      });
    }
  };

  const show = (text: string, instant: boolean, from: number): void => {
    reset(text);
    node.hidden = false;

    if (instant || !fades(pill)) {
      return;
    }

    pill.animate(
      calm()
        ? [{ opacity: from }, { opacity: 1 }]
        : [
            { opacity: from, transform: `scale(${CHIP_SCALE})` },
            { opacity: 1, transform: "none" },
          ],
      { duration: calm() ? FAST : BASE, easing: EASE }
    );
  };

  const chart = createChart<PillEvent>({
    children: {
      hidden: {
        enter: () => {
          shown = "";
          node.hidden = true;
          reset(null);
        },
        on: {
          set: (event) => {
            chart.to("shown", event);
          },
        },
      },
      leaving: {
        enter: () => {
          shown = "";
          settle(pill);

          if (!calm()) {
            pill.animate([{ transform: `scale(${CHIP_SCALE})` }], {
              duration: FAST,
              easing: EASE,
              fill: "forwards",
            });
          }

          pill
            .animate([{ opacity: 0 }], {
              duration: FAST,
              easing: FADE_OUT,
              fill: "forwards",
            })
            .addEventListener("finish", () => {
              chart.send({ name: "gone" });
            });
        },
        on: {
          gone: () => {
            chart.to("hidden");
          },
          set: (event) => {
            chart.to("shown", event);
          },
        },
      },
      shown: {
        enter: (event, from) => {
          if (event?.name !== "set") {
            return;
          }

          show(
            event.count.text,
            event.instant,
            from === "leaving" ? Number(getComputedStyle(pill).opacity) : 0
          );

          shown = event.count.text;
        },
        on: {
          clear: (event) => {
            chart.to(
              event.instant || !fades(pill) ? "hidden" : "leaving",
              event
            );
          },
          set: (event) => {
            if (event.count.text !== shown) {
              count(event.count.text, event.instant);
              shown = event.count.text;
            }
          },
        },
      },
    },
    initial: "hidden",
  });

  const set = (next: Count | null, instant: boolean): void => {
    if (next === null) {
      chart.send({ instant, name: "clear" });

      return;
    }

    pill.dataset.tier = next.tier;
    chart.send({ count: next, instant, name: "set" });
  };

  return { hit, node, set };
};

export { createPill };
