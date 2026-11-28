import { LAYOUT, heightMs } from "../metrics";
import { moving } from "../motion";

type Height = {
  readonly resize: (
    now: Element | null,
    changed: boolean,
    instant: boolean
  ) => void;
};

const createHeight = (settled?: (node: HTMLElement) => void): Height => {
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
    const before = live ? now.offsetHeight : height;

    sizing?.cancel();
    sizing = null;
    delete now.dataset.sizing;

    const after = now.offsetHeight;

    height = after;

    if (
      sized !== now ||
      Math.abs(after - before) < 1 ||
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
        delete now.dataset.sizing;
        settled?.(now);
      }
    };

    sizing = motion;
    now.dataset.sizing = "true";
    motion.addEventListener("finish", settle);
    motion.addEventListener("cancel", settle);
  };

  return { resize };
};

const snapped = (body: HTMLElement, spare: number, row: number): number => {
  let best = 0;

  for (const child of body.children) {
    if (!(child instanceof HTMLElement) || child.offsetHeight < row / 2) {
      continue;
    }

    const cut = child.offsetTop - body.offsetTop + child.offsetHeight / 2;

    if (cut > spare) {
      break;
    }

    best = cut;
  }

  return best > 0 ? best : spare;
};

export type { Height };
export { createHeight, snapped };
