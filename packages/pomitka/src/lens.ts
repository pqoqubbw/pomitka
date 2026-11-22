import { isLocalPage } from "./core/local";
import { ownOf } from "./core/own";
import { createPomitka } from "./instance";
import type { Instance, PomitkaOptions } from "./instance";
import { connectBridge } from "./live/bridge";
import type { BridgeOptions } from "./live/bridge";
import { noop } from "./noop";
import { localAnswers } from "./report/answers";
import type { Target } from "./types";
import { attachOverlay } from "./ui/attach";

type StartOptions = PomitkaOptions & {
  overlay?: boolean;
  force?: boolean;
  expose?: boolean;
  live?: boolean | BridgeOptions;
};

const LEVEL_KEY = "pomitka:level";
const DEFAULT_ID = "default";

const SCOPE: typeof globalThis & { pomitka?: Instance } = globalThis;

let warnedRemote = false;

const storedLevel = (): Target | null => {
  try {
    const value = localStorage.getItem(LEVEL_KEY);

    return value === "aa" || value === "aaa" ? value : null;
  } catch {
    return null;
  }
};

const storeLevel = (level: Target): boolean => {
  try {
    localStorage.setItem(LEVEL_KEY, level);

    return true;
  } catch {
    return false;
  }
};

const start = (given: StartOptions = {}): Instance => {
  const options = ownOf(given);

  if (!("showPopover" in HTMLElement.prototype)) {
    console.warn(
      "pomitka needs the popover api, so it stays off in this browser"
    );

    return noop;
  }

  if (options.force !== true && !isLocalPage()) {
    if (!warnedRemote) {
      warnedRemote = true;

      console.info(
        "pomitka stays off on non-local hosts; pass force to run it here"
      );
    }

    return noop;
  }

  const {
    expose = true,
    force: _force,
    live = true,
    overlay = true,
    ...instanceOptions
  } = options;
  const instance = createPomitka({
    ...instanceOptions,
    answers: instanceOptions.answers ?? localAnswers(),
    id: instanceOptions.id ?? DEFAULT_ID,
    level: instanceOptions.level ?? storedLevel() ?? "aa",
  });

  if (overlay) {
    attachOverlay(instance, {
      levelLocked: instanceOptions.level !== undefined,
    });
  }

  instance.subscribe((event) => {
    if (event.type === "level") {
      storeLevel(event.level);
    } else if (event.type === "destroy" && SCOPE.pomitka === instance) {
      delete SCOPE.pomitka;
    }
  });

  if (expose) {
    SCOPE.pomitka = instance;
  }

  if (live !== false) {
    connectBridge(instance, live === true ? {} : live);
  }

  return instance;
};

export type { StartOptions };
export { start };
