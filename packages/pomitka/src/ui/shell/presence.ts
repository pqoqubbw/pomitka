import {
  BASE,
  EASE,
  ENTER_SCALE,
  EXIT_SCALE,
  FADE_OUT,
  FAST,
  SLOW,
} from "../metrics";
import { calm, fades } from "../motion";

type Pose = { opacity: number; transform: string };

const LEAVING = new WeakMap<HTMLElement, Animation | null>();

const keyOf = (node: Element | null): string | null =>
  node instanceof HTMLElement ? (node.dataset.key ?? null) : null;

const drop = (node: HTMLElement): void => {
  LEAVING.delete(node);

  for (const animation of node.getAnimations()) {
    animation.cancel();
  }

  node.remove();
  node.inert = false;
  node.classList.remove("leaving");
};

const poseOf = (node: Element): Pose => {
  const style = getComputedStyle(node);

  return {
    opacity: Number(style.opacity || 1),
    transform: style.transform === "" ? "none" : style.transform,
  };
};

const revive = (node: HTMLElement): Pose | null => {
  if (!LEAVING.has(node)) {
    return null;
  }

  const pose = poseOf(node);

  LEAVING.get(node)?.cancel();
  LEAVING.delete(node);

  for (const animation of node.getAnimations()) {
    animation.cancel();
  }

  node.inert = false;
  node.classList.remove("leaving");

  return pose;
};

const reviveAll = (nodes: readonly HTMLElement[]): Map<HTMLElement, Pose> => {
  const revived = new Map<HTMLElement, Pose>();

  for (const node of nodes) {
    const pose = revive(node);

    if (pose !== null) {
      revived.set(node, pose);
    }
  }

  return revived;
};

const enter = (node: HTMLElement, from: Pose | null): void => {
  if (!fades(node)) {
    return;
  }

  if (calm()) {
    node.animate([{ opacity: from?.opacity ?? 0 }, { opacity: 1 }], {
      duration: FAST,
      easing: EASE,
    });

    return;
  }

  node.animate(
    [
      {
        opacity: from?.opacity ?? 0,
        transform: from?.transform ?? `scale(${ENTER_SCALE})`,
      },
      { opacity: 1, transform: "none" },
    ],
    { duration: SLOW, easing: EASE }
  );
};

const freeze = (node: Element): void => {
  for (const animation of node.getAnimations()) {
    try {
      animation.commitStyles();
    } catch {
      node.removeAttribute("style");
    }

    animation.cancel();
  }
};

const leave = (
  node: HTMLElement,
  into: HTMLElement,
  instant: boolean,
  gone: () => void
): void => {
  if (instant || !fades(node)) {
    node.remove();
    gone();

    return;
  }

  const from = poseOf(node);
  const still = calm();

  for (const animation of node.getAnimations()) {
    animation.cancel();
  }

  node.inert = true;
  node.classList.add("leaving");
  LEAVING.set(node, null);
  into.append(node);

  const fade = node.animate([{ opacity: from.opacity }, { opacity: 0 }], {
    duration: still ? FAST : BASE,
    easing: FADE_OUT,
    fill: "forwards",
  });

  if (!still) {
    node.animate(
      [{ transform: from.transform }, { transform: `scale(${EXIT_SCALE})` }],
      { duration: BASE, easing: EASE, fill: "forwards" }
    );
  }

  LEAVING.set(node, fade);

  fade.addEventListener("finish", () => {
    if (LEAVING.get(node) === fade) {
      drop(node);
      gone();
    }
  });
};

const twinOf = (
  away: HTMLElement,
  first: HTMLElement | undefined
): HTMLElement | undefined =>
  first === undefined || keyOf(first) === null
    ? undefined
    : [...away.children].find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement &&
          node !== first &&
          keyOf(node) === keyOf(first)
      );

export type { Pose };
export { drop, enter, freeze, keyOf, leave, poseOf, revive, reviveAll, twinOf };
