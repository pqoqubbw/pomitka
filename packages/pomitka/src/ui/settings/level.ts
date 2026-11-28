import { h } from "../dom";
import {
  DIP_AT,
  DIP_PX,
  EASE,
  FADE_OUT,
  FAST,
  GROW,
  LAYOUT,
  ROLL_PX,
  SHRINK,
  SLOW,
} from "../metrics";
import { calm, fades } from "../motion";

type Live = {
  readonly width: number;
  readonly y: number;
  readonly opacity: number;
};

type Roll = {
  readonly from: string;
  readonly down: boolean;
  readonly live: Live;
};

type Level = {
  readonly grab: (from: string, down: boolean) => void;
  readonly skip: () => void;
  readonly hold: () => readonly Element[];
  readonly play: (held: readonly Element[]) => void;
};

const CHIP = ".s-chip:not([data-locked])";
const WORD = ".s-word:not(.s-ghost)";
const GHOST = ".s-ghost";

const shift = (y: number): string => `translateY(${y}px)`;

const stop = (node: Element | null | undefined): void => {
  for (const motion of node?.getAnimations() ?? []) {
    motion.cancel();
  }
};

const liveOf = (chip: HTMLElement): Live => {
  const word = chip.querySelector(WORD);

  if (!word || word.getAnimations().length === 0) {
    return { opacity: 1, width: chip.getBoundingClientRect().width, y: 0 };
  }

  const style = getComputedStyle(word);

  return {
    opacity: Number(style.opacity),
    width: chip.getBoundingClientRect().width,
    y:
      style.transform === "none"
        ? 0
        : new DOMMatrixReadOnly(style.transform).m42,
  };
};

const settle = (chip: HTMLElement | null): void => {
  stop(chip);
  stop(chip?.querySelector(WORD));

  for (const path of chip?.querySelectorAll(".s-arrows path") ?? []) {
    stop(path);
  }
};

const createLevel = (chipOf: () => HTMLElement | null): Level => {
  let pending: Roll | "skip" | null = null;

  const grab = (from: string, down: boolean): void => {
    const chip = chipOf();

    pending =
      chip?.matches(CHIP) === true
        ? { down, from, live: liveOf(chip) }
        : "skip";
  };

  const skip = (): void => {
    pending = "skip";
  };

  const hold = (): readonly Element[] => {
    const ghosts = [...(chipOf()?.querySelectorAll(GHOST) ?? [])];

    for (const ghost of ghosts) {
      ghost.remove();
    }

    return ghosts;
  };

  const play = (held: readonly Element[]): void => {
    const roll = pending;
    const chip = chipOf();

    pending = null;

    if (roll === null && chip) {
      chip.append(...held);

      return;
    }

    settle(chip);

    const word = chip?.querySelector<HTMLElement>(WORD);

    if (roll === null || roll === "skip" || !chip || !word || !fades(chip)) {
      return;
    }

    const ghost = h(
      "span",
      { "aria-hidden": "true", class: "s-word s-ghost" },
      roll.from
    );
    const fade = { duration: FAST, easing: FADE_OUT };

    chip.append(...held, ghost);

    if (calm()) {
      word.animate([{ opacity: 0 }, { opacity: 1 }], fade);

      ghost
        .animate([{ opacity: roll.live.opacity }, { opacity: 0 }], fade)
        .addEventListener("finish", () => {
          ghost.remove();
        });

      return;
    }

    const sign = roll.down ? 1 : -1;
    const { width } = chip.getBoundingClientRect();
    const travel = { duration: SLOW, easing: EASE };

    ghost.animate([{ opacity: roll.live.opacity }, { opacity: 0 }], {
      ...fade,
      fill: "forwards",
    });

    ghost
      .animate(
        [
          { transform: shift(roll.live.y) },
          { transform: shift(sign * ROLL_PX) },
        ],
        travel
      )
      .addEventListener("finish", () => {
        ghost.remove();
      });

    word.animate([{ opacity: 0 }, { opacity: 1 }], fade);

    word.animate(
      [{ transform: shift(-sign * ROLL_PX) }, { transform: shift(0) }],
      travel
    );

    chip.querySelectorAll(".s-arrows path")[roll.down ? 1 : 0]?.animate(
      [
        { easing: EASE, offset: 0, transform: shift(0) },
        { easing: EASE, offset: DIP_AT, transform: shift(sign * DIP_PX) },
        { offset: 1, transform: shift(0) },
      ],
      SLOW
    );

    if (Math.abs(width - roll.live.width) >= 0.5) {
      chip.animate(
        [{ width: `${roll.live.width}px` }, { width: `${width}px` }],
        {
          duration: width > roll.live.width ? GROW : SHRINK,
          easing: LAYOUT,
        }
      );
    }
  };

  return { grab, hold, play, skip };
};

export type { Level };
export { createLevel };
