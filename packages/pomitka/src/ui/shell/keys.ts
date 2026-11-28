type Keys = {
  readonly stamp: () => void;
  readonly clear: () => void;
  readonly recent: () => boolean;
};

const KEY_MS = 100;
const FOCUSABLE = 'button:not([tabindex="-1"]), a:not([tabindex="-1"])';
const ACTION_KEYS: ReadonlySet<string> = new Set([
  " ",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ContextMenu",
  "End",
  "Enter",
  "Escape",
  "F10",
  "Home",
  "PageDown",
  "PageUp",
]);

const actionKey = (event: KeyboardEvent): boolean =>
  !event.repeat && ACTION_KEYS.has(event.key);

const createKeys = (): Keys => {
  let at = Number.NEGATIVE_INFINITY;

  return {
    clear: () => {
      at = Number.NEGATIVE_INFINITY;
    },
    recent: () => performance.now() - at < KEY_MS,
    stamp: () => {
      at = performance.now();
    },
  };
};

const moveFocus = (
  now: Element | null,
  scope: string,
  step: number
): boolean => {
  const within = now?.closest(scope);

  if (!within || !(now instanceof HTMLElement)) {
    return false;
  }

  const items = [...within.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const next =
    items[Math.max(0, Math.min(items.length - 1, items.indexOf(now) + step))];

  next?.focus();

  return true;
};

export type { Keys };
export { ACTION_KEYS, FOCUSABLE, actionKey, createKeys, moveFocus };
