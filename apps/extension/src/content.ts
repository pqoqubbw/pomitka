import { RULES, attachOverlay, createPomitka } from "pomitka/core";
import type { Instance, PomitkaEvent } from "pomitka/core";

import {
  LEVEL_KEY,
  PORT_NAME,
  RELEASE_EVENT,
  isTarget,
  isToPage,
  tallyOf,
} from "./protocol";
import type { FromPage, Summary, Target } from "./protocol";

type Running = { stop: () => void };

const KEY = Symbol.for("pomitka.extension");
const OWN_ID = "extension";
const RECONNECT_MS = 500;
const IDLE_TIMEOUT_MS = 1000;
const FRAMES_DELAY_MS = 1000;

const SCOPE: typeof globalThis & { [KEY]?: Running } = globalThis;

const isTop = window === window.top;

const FRAME_RULES = RULES.filter((rule) => rule.meta.topOnly !== true);

const MARK = /^(?<id>[\w-]{1,64})@(?<version>\d{1,4}\.\d{1,4}\.\d{1,6})$/u;

const pageCopyOf = (): string | null => {
  for (const host of document.querySelectorAll("pomitka-root")) {
    const mark = host instanceof HTMLElement ? host.dataset.pomitka : undefined;

    if (mark === undefined) {
      return host.shadowRoot === null ? null : "an older pomitka";
    }

    const parsed = MARK.exec(mark)?.groups;

    if (parsed?.id !== undefined && parsed.id !== OWN_ID) {
      return `pomitka ${parsed.version ?? ""}`;
    }
  }

  return null;
};

const urlOf = (src: string): URL | null => {
  try {
    return new URL(src, location.href);
  } catch {
    return null;
  }
};

const foreignFrames = (): number => {
  if (!isTop) {
    return 0;
  }

  let count = 0;

  for (const frame of document.querySelectorAll("iframe, frame")) {
    const url = urlOf(frame.getAttribute("src") ?? "");

    if (
      url !== null &&
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.origin !== location.origin
    ) {
      count += 1;
    }
  }

  return count;
};

const addsFrame = (records: MutationRecord[]): boolean =>
  records.some((record) =>
    [...record.addedNodes].some(
      (node) =>
        node instanceof Element &&
        (node.matches("iframe, frame") ||
          node.querySelector("iframe, frame") !== null)
    )
  );

const shadowRootOf = (): ((el: Element) => ShadowRoot | null) => {
  const open = chrome.dom?.openOrClosedShadowRoot;

  return typeof open === "function"
    ? (el) => (el instanceof HTMLElement ? open(el) : null)
    : (el) => el.shadowRoot;
};

const once = async (target: EventTarget, type: string): Promise<void> => {
  await new Promise<void>((resolve) => {
    target.addEventListener(
      type,
      () => {
        resolve();
      },
      { once: true }
    );
  });
};

const ready = async (): Promise<void> => {
  if (Reflect.get(document, "prerendering") === true) {
    await once(document, "prerenderingchange");
  }

  if (document.readyState !== "complete") {
    await once(window, "load");
  }

  await new Promise<void>((resolve) => {
    requestIdleCallback(
      () => {
        resolve();
      },
      { timeout: IDLE_TIMEOUT_MS }
    );
  });
};

const storedLevel = async (): Promise<Target> => {
  try {
    const items = await chrome.storage.local.get(LEVEL_KEY);
    const stored: unknown = items[LEVEL_KEY];

    return isTarget(stored) ? stored : "aa";
  } catch {
    return "aa";
  }
};

const run = (): Running => {
  let instance: Instance | null = null;
  let detach: (() => void) | null = null;
  let port: chrome.runtime.Port | null = null;
  let stopped = false;
  let pageCopy: string | null = null;
  let reconnectTimer = 0;
  let hooksOpen = false;
  let applied: Target = "aa";
  let last: Summary = {
    certain: 0,
    checking: true,
    foreignFrames: foreignFrames(),
    pageCopy: null,
    ready: false,
    review: 0,
    top: isTop,
    type: "summary",
  };

  const post = (message: FromPage): void => {
    try {
      port?.postMessage(message);
    } catch {
      port = null;
    }
  };

  const publish = (next: Partial<Summary>): void => {
    last = {
      ...last,
      ...next,
      foreignFrames: foreignFrames(),
      pageCopy,
    };

    post(last);
  };

  const hookOpen = (): void => {
    hooksOpen = true;
    post({ type: "open" });
  };

  const onEvent = (event: PomitkaEvent): void => {
    if (event.type === "checking") {
      publish({ checking: true });
    } else if (event.type === "pass") {
      publish({
        ...tallyOf(event.counts),
        checking: event.stats.checking,
        ready: last.ready || event.stats.passes > 0,
      });
    } else if (event.type === "settled") {
      publish({ ...tallyOf(event.counts), checking: false, ready: true });
    } else if (event.type === "level" && event.level !== applied) {
      applied = event.level;
      post({ level: event.level, type: "level" });
    }
  };

  const yieldToPage = (copy: string): void => {
    pageCopy = copy;
    detach?.();
    detach = null;
    publish({});
  };

  const startOwn = async (): Promise<void> => {
    const level = await storedLevel();

    if (stopped || instance !== null) {
      return;
    }

    applied = level;

    instance = createPomitka({
      id: OWN_ID,
      level,
      rules: isTop ? RULES : FRAME_RULES,
      shadowRootOf: shadowRootOf(),
    });

    if (instance.destroyed()) {
      publish({ certain: 0, checking: false, ready: true, review: 0 });

      return;
    }

    if (pageCopy === null) {
      detach = attachOverlay(instance, { closed: true });
      hookOpen();
    }

    instance.subscribe(onEvent, { replay: true });
  };

  const resumeOwn = (): void => {
    pageCopy = null;

    if (instance !== null && !instance.destroyed() && detach === null) {
      detach = attachOverlay(instance, { closed: true });
      hookOpen();
    }

    publish({});
    void startOwn();
  };

  let framesTimer = 0;
  const lifetime = new AbortController();

  const watcher = new MutationObserver((records) => {
    const copy = pageCopyOf();

    if (pageCopy === null && copy !== null) {
      yieldToPage(copy);
    } else if (pageCopy !== null && copy === null) {
      resumeOwn();
    }

    if (isTop && framesTimer === 0 && addsFrame(records)) {
      framesTimer = window.setTimeout(() => {
        framesTimer = 0;
        post({ type: "frames" });
      }, FRAMES_DELAY_MS);
    }
  });

  const stop = (): void => {
    if (stopped) {
      return;
    }

    stopped = true;
    window.clearTimeout(reconnectTimer);
    window.clearTimeout(framesTimer);
    watcher.disconnect();
    lifetime.abort();
    detach?.();
    instance?.destroy();
    port?.disconnect();
    port = null;

    if (hooksOpen) {
      window.dispatchEvent(new Event(RELEASE_EVENT));
    }

    if (SCOPE[KEY]?.stop === stop) {
      Reflect.deleteProperty(SCOPE, KEY);
    }
  };

  const onMessage = (message: unknown): void => {
    if (!isToPage(message)) {
      return;
    }

    if (message.type === "stop") {
      stop();
    } else {
      applied = message.level;
      instance?.setLevel(message.level);
    }
  };

  const connect = (): void => {
    if (stopped || port !== null) {
      return;
    }

    try {
      port = chrome.runtime.connect({ name: PORT_NAME });
    } catch {
      stop();

      return;
    }

    port.onMessage.addListener(onMessage);

    port.onDisconnect.addListener(() => {
      port = null;

      if (!stopped) {
        reconnectTimer = window.setTimeout(connect, RECONNECT_MS);
      }
    });

    post(last);

    if (hooksOpen) {
      post({ type: "open" });
    }
  };

  const onPageShow = (event: PageTransitionEvent): void => {
    if (event.persisted) {
      connect();
      publish({});
    }
  };

  const begin = async (): Promise<void> => {
    await ready();

    if (stopped) {
      return;
    }

    const copy = pageCopyOf();

    if (copy !== null) {
      yieldToPage(copy);
    }

    await startOwn();

    watcher.observe(document.documentElement, {
      childList: true,
      subtree: isTop,
    });
  };

  window.addEventListener("pageshow", onPageShow, { signal: lifetime.signal });
  connect();
  void begin();

  return { stop };
};

if (SCOPE[KEY] === undefined && document.documentElement !== null) {
  SCOPE[KEY] = run();
}
