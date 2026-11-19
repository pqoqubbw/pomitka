import { DOC } from "../core/doc";
import { attrOf } from "../core/el";
import { microtask } from "../core/native";

type Leave = "page" | "window" | "form";

type LeaveListener = (kind: Leave) => void;

type LeaveWatch = { stop: () => void };

type OpenHook = {
  listeners: Set<() => void>;
  wrappers: WeakSet<object>;
  restore: (() => void) | null;
};

const OPEN_KEY = Symbol.for("pomitka.window-open/1");

const SAME_CONTEXT = new Set(["", "_self", "_top", "_parent", "_blank"]);

const SCRIPT_URL = /^\s*javascript:/iu;

const openHook = (win: Window): OpenHook => {
  const holder: Window & { [OPEN_KEY]?: OpenHook } = win;
  const existing = holder[OPEN_KEY];

  if (existing) {
    return existing;
  }

  const hook: OpenHook = {
    listeners: new Set(),
    restore: null,
    wrappers: new WeakSet(),
  };

  Object.defineProperty(win, OPEN_KEY, {
    configurable: false,
    enumerable: false,
    value: hook,
    writable: false,
  });

  return hook;
};

const wrapOpen = (win: Window, hook: OpenHook): void => {
  const original: unknown = Reflect.get(win, "open");

  if (typeof original !== "function" || hook.wrappers.has(original)) {
    return;
  }

  const wrapped = function wrapped(this: unknown, ...args: unknown[]): unknown {
    for (const listener of hook.listeners) {
      listener();
    }

    return Reflect.apply(original, this, args);
  };

  hook.wrappers.add(wrapped);
  Reflect.set(win, "open", wrapped);

  hook.restore = () => {
    if (Reflect.get(win, "open") === wrapped) {
      Reflect.set(win, "open", original);
    }

    hook.restore = null;
  };
};

const leavesContext = (form: HTMLFormElement, event: SubmitEvent): boolean => {
  const { submitter } = event;
  const method =
    submitter?.getAttribute("formmethod") ?? attrOf(form, "method") ?? "";
  const action =
    submitter?.getAttribute("formaction") ?? attrOf(form, "action") ?? "";
  const target = (
    submitter?.getAttribute("formtarget") ??
    attrOf(form, "target") ??
    ""
  ).toLowerCase();

  if (method.toLowerCase() === "dialog" || SCRIPT_URL.test(action)) {
    return false;
  }

  if (SAME_CONTEXT.has(target)) {
    return true;
  }

  return ![...DOC.querySelectorAll(form.ownerDocument, "iframe, frame")].some(
    (frame) => attrOf(frame, "name") === target
  );
};

const watchLeaving = (win: Window, listener: LeaveListener): LeaveWatch => {
  const doc = win.document;
  const hook = openHook(win);

  const onOpen = (): void => {
    listener("window");
  };

  const onNavigate = (event: NavigateEvent): void => {
    if (
      event.destination.sameDocument ||
      typeof event.downloadRequest === "string"
    ) {
      return;
    }

    const { href } = win.location;

    microtask(() => {
      if (win.navigation.transition === null && win.location.href === href) {
        listener("page");
      }
    });
  };

  const onUnload = (): void => {
    listener("page");
  };

  const onSubmit = (event: SubmitEvent): void => {
    const form = event.target;

    if (!event.isTrusted || !(form instanceof HTMLFormElement)) {
      return;
    }

    microtask(() => {
      if (!event.defaultPrevented && leavesContext(form, event)) {
        listener("form");
      }
    });
  };

  const candidate: unknown = Reflect.get(win, "navigation");
  const navigation =
    typeof candidate === "object" &&
    candidate !== null &&
    typeof Reflect.get(candidate, "addEventListener") === "function" &&
    typeof Reflect.get(candidate, "removeEventListener") === "function"
      ? win.navigation
      : null;

  hook.listeners.add(onOpen);
  wrapOpen(win, hook);
  navigation?.addEventListener("navigate", onNavigate);
  win.addEventListener("beforeunload", onUnload, true);
  win.addEventListener("pagehide", onUnload, true);
  DOC.addEventListener(doc, "submit", onSubmit, true);

  return {
    stop: () => {
      hook.listeners.delete(onOpen);

      if (hook.listeners.size === 0) {
        hook.restore?.();
      }

      navigation?.removeEventListener("navigate", onNavigate);
      win.removeEventListener("beforeunload", onUnload, true);
      win.removeEventListener("pagehide", onUnload, true);
      DOC.removeEventListener(doc, "submit", onSubmit, true);
    },
  };
};

export type { Leave, LeaveWatch };
export { watchLeaving };
