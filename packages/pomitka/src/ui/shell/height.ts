import { LAYOUT, heightMs } from "../metrics";
import { moving } from "../motion";

type Height = {
  readonly resize: (
    now: Element | null,
    changed: boolean,
    instant: boolean
  ) => void;
};

const measure = (el: HTMLElement): number =>
  Number(getComputedStyle(el).height.slice(0, -2)) || 0;

const createHeight = (): Height => {
  let sizing: Animation | null = null;
  let sized: HTMLElement | null = null;
  let height = 0;

  const resize = (
    now: Element | null,
    changed: boolean,
    instant: boolean
  ): void => {
    if (!(now instanceof HTMLElement)) {
      sized = null;
      height = 0;

      return;
    }

    if (!changed && sized === now) {
      return;
    }

    const live = sizing?.playState === "running";
    const before = live ? measure(now) : height;

    sizing?.cancel();
    sizing = null;
    delete now.dataset.sizing;

    const after = measure(now);

    height = after;

    if (
      sized !== now ||
      Math.abs(after - before) < 0.5 ||
      instant ||
      !moving(now)
    ) {
      sized = now;

      return;
    }

    const motion = now.animate(
      [{ height: `${before}px` }, { height: `${after}px` }],
      { duration: heightMs(after - before), easing: LAYOUT }
    );

    const settle = (): void => {
      if (sizing === motion) {
        sizing = null;
        delete now.dataset.sizing;
      }
    };

    sizing = motion;
    now.dataset.sizing = "true";
    motion.addEventListener("finish", settle);
    motion.addEventListener("cancel", settle);
  };

  return { resize };
};

export type { Height };
export { createHeight };
