import { NATIVE_PROMISE } from "../core/native";

type FocusListener = (el: Element) => void;

type KeyboardFocus = { stop: () => void };

type InputCounter = { count: () => number; stop: () => void };

const SETTLE_CAP_MS = 1000;

const focusTarget = (event: Event): Element | null => {
  const [first] = event.composedPath();

  return first instanceof Element ? first : null;
};

const onKeyboardFocus = (
  isOwn: (el: Element) => boolean,
  listener: FocusListener,
  type: "focus" | "focusin" = "focusin"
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
  document.addEventListener(type, onFocus, true);

  return {
    stop: () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener(type, onFocus, true);
    },
  };
};

const INPUT_EVENTS = ["keydown", "pointerdown", "mousedown", "touchstart"];

const countInput = (): InputCounter => {
  let total = 0;

  const onInput = (): void => {
    total += 1;
  };

  for (const name of INPUT_EVENTS) {
    document.addEventListener(name, onInput, true);
  }

  return {
    count: () => total,
    stop: () => {
      for (const name of INPUT_EVENTS) {
        document.removeEventListener(name, onInput, true);
      }
    },
  };
};

const nextFrame = async (): Promise<void> => {
  await new NATIVE_PROMISE<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const wait = async (ms: number): Promise<void> => {
  await new NATIVE_PROMISE<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const settle = async (nodes: readonly Element[]): Promise<boolean> => {
  const running = nodes.flatMap((node) => node.getAnimations());
  const finished = NATIVE_PROMISE.allSettled(
    running.map(async (animation) => await animation.finished)
  ).then(() => true);
  const done = await NATIVE_PROMISE.race([
    finished,
    wait(SETTLE_CAP_MS).then(() => false),
  ]);

  await nextFrame();
  await nextFrame();

  return done;
};

export type { InputCounter, KeyboardFocus };
export { countInput, focusTarget, nextFrame, onKeyboardFocus, settle, wait };
