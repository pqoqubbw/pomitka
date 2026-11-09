type FocusListener = (el: Element) => void;

type KeyboardFocus = { stop: () => void };

const SETTLE_CAP_MS = 1000;

const focusTarget = (event: Event): Element | null => {
  const [first] = event.composedPath();

  return first instanceof Element ? first : null;
};

const onKeyboardFocus = (
  isOwn: (el: Element) => boolean,
  listener: FocusListener
): KeyboardFocus => {
  let keyboard = false;

  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Tab") {
      keyboard = true;
    }
  };

  const onPointer = (): void => {
    keyboard = false;
  };

  const onFocus = (event: FocusEvent): void => {
    const el = focusTarget(event);

    if (keyboard && el && !isOwn(el) && el.matches(":focus-visible")) {
      listener(el);
    }
  };

  document.addEventListener("keydown", onKey, true);
  document.addEventListener("pointerdown", onPointer, true);
  document.addEventListener("focusin", onFocus, true);

  return {
    stop: () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("focusin", onFocus, true);
    },
  };
};

const nextFrame = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const wait = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const settle = async (nodes: readonly Element[]): Promise<boolean> => {
  const running = nodes.flatMap((node) => node.getAnimations());
  const finished = Promise.allSettled(
    running.map(async (animation) => await animation.finished)
  ).then(() => true);
  const done = await Promise.race([
    finished,
    wait(SETTLE_CAP_MS).then(() => false),
  ]);

  await nextFrame();
  await nextFrame();

  return done;
};

export type { KeyboardFocus };
export { focusTarget, nextFrame, onKeyboardFocus, settle, wait };
