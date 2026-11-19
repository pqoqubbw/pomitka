import { DOC } from "./core/doc";
import { isLocalPage } from "./core/local";
import { ownOf } from "./core/own";
import { createPomitka } from "./instance";
import type { Instance, PomitkaOptions } from "./instance";
import { connectBridge } from "./live/bridge";
import type { BridgeOptions } from "./live/bridge";
import { noop } from "./noop";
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
const SUMMARY_EVENT = "pomitka:summary";
const REQUEST_EVENT = "pomitka:request";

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
    id: instanceOptions.id ?? DEFAULT_ID,
    level: instanceOptions.level ?? storedLevel() ?? "aa",
  });

  if (overlay) {
    attachOverlay(instance);
  }

  let summary = "";

  const announce = (): void => {
    if (summary !== "") {
      DOC.dispatchEvent(
        document,
        new CustomEvent(SUMMARY_EVENT, { detail: summary })
      );
    }
  };

  DOC.addEventListener(document, REQUEST_EVENT, announce);

  instance.subscribe((event) => {
    if (event.type === "pass" || event.type === "settled") {
      summary = JSON.stringify({
        ...event.counts,
        checking: event.type === "pass" && event.stats.checking,
        id: instance.id,
        level: instance.level(),
        settled: event.type === "settled",
        version: instance.version,
      });

      announce();
    } else if (event.type === "level") {
      storeLevel(event.level);
    } else if (event.type === "destroy") {
      DOC.removeEventListener(document, REQUEST_EVENT, announce);

      if (SCOPE.pomitka === instance) {
        delete SCOPE.pomitka;
      }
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
