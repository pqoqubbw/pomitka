import { attachOverlay, createPomitka } from "pomitka/core";
import type { Instance, PomitkaEvent } from "pomitka/core";

import { LEVEL_KEY, PORT_NAME, isRecord, isTarget, isToPage } from "./protocol";
import type { FromPage, Summary, Target, ToPage } from "./protocol";

type Running = { stop: () => void };

const KEY = Symbol.for("pomitka.extension");
const OWN_ID = "extension";
const SUMMARY_EVENT = "pomitka:summary";
const REQUEST_EVENT = "pomitka:request";
const RECONNECT_MS = 500;
const IDLE_TIMEOUT_MS = 1000;
const MAX_COUNT = 99_999;
const FRAMES_DELAY_MS = 1000;

const SCOPE: typeof globalThis & { [KEY]?: Running } = globalThis;

const isTop = window === window.top;

type PageCopy = { id: string | null; label: string };

const MARK = /^(?<id>[\w-]{1,64})@(?<version>\d{1,4}\.\d{1,4}\.\d{1,6})$/u;

const pageCopyOf = (): PageCopy | null => {
  for (const host of document.querySelectorAll("pomitka-root")) {
    const mark = host instanceof HTMLElement ? host.dataset.pomitka : undefined;

    if (mark === undefined) {
      return host.shadowRoot === null
        ? null
        : { id: null, label: "an older pomitka" };
    }

    const parsed = MARK.exec(mark)?.groups;

    if (parsed?.id !== undefined && parsed.id !== OWN_ID) {
      return { id: parsed.id, label: `pomitka ${parsed.version ?? ""}` };
    }
  }

  return null;
};

const foreignFrames = (): number => {
  if (!isTop) {
    return 0;
  }

  let count = 0;

  for (const frame of document.querySelectorAll("iframe, frame")) {
    const src = frame.getAttribute("src") ?? "";

    try {
      const url = new URL(src, location.href);

      if (
        (url.protocol === "http:" || url.protocol === "https:") &&
        url.origin !== location.origin
      ) {
        count += 1;
      }
    } catch {
      count += 0;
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

const clamp = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(MAX_COUNT, Math.max(0, Math.round(value)))
    : 0;

const ready = async (): Promise<void> => {
  if (Reflect.get(document, "prerendering") === true) {
    await new Promise<void>((resolve) => {
      document.addEventListener(
        "prerenderingchange",
        () => {
          resolve();
        },
        { once: true }
      );
    });
  }

  if (document.readyState !== "complete") {
    await new Promise<void>((resolve) => {
      window.addEventListener(
        "load",
        () => {
          resolve();
        },
        { once: true }
      );
    });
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
  let pageCopy: PageCopy | null = null;
  let reconnectTimer = 0;
  let last: Summary = {
    certain: 0,
    checking: true,
    foreignFrames: foreignFrames(),
    pageCopy: null,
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
      pageCopy: pageCopy?.label ?? null,
    };

    post(last);
  };

  const onPageSummary = (event: Event): void => {
    if (!(event instanceof CustomEvent) || typeof event.detail !== "string") {
      return;
    }

    try {
      const detail: unknown = JSON.parse(event.detail);

      if (
        isRecord(detail) &&
        (pageCopy?.id === null || detail.id === pageCopy?.id)
      ) {
        publish({
          certain: clamp(detail.certain),
          checking: detail.checking === true,
          review: clamp(detail.review),
        });
      }
    } catch {
      publish({ checking: false });
    }
  };

  const onEvent = (event: PomitkaEvent): void => {
    if (event.type === "checking") {
      publish({ checking: true });
    } else if (event.type === "pass") {
      publish({ ...event.counts, checking: event.stats.checking });
    } else if (event.type === "settled") {
      publish({ ...event.counts, checking: false });
    }
  };

  const yieldToPage = (copy: PageCopy): void => {
    pageCopy = copy;
    detach?.();
    instance?.destroy();
    detach = null;
    instance = null;
    document.addEventListener(SUMMARY_EVENT, onPageSummary);
    publish({ certain: 0, checking: true, review: 0 });
    document.dispatchEvent(new CustomEvent(REQUEST_EVENT));
  };

  const startOwn = async (): Promise<void> => {
    const level = await storedLevel();

    if (stopped || instance !== null) {
      return;
    }

    instance = createPomitka({
      id: OWN_ID,
      level,
      shadowRootOf: shadowRootOf(),
    });

    detach = attachOverlay(instance);
    instance.subscribe(onEvent, { replay: true });
  };

  const resumeOwn = (): void => {
    pageCopy = null;
    document.removeEventListener(SUMMARY_EVENT, onPageSummary);
    publish({ checking: true });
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
    document.removeEventListener(SUMMARY_EVENT, onPageSummary);
    lifetime.abort();
    detach?.();
    instance?.destroy();
    port?.disconnect();
    port = null;

    if (SCOPE[KEY]?.stop === stop) {
      Reflect.deleteProperty(SCOPE, KEY);
    }
  };

  const onMessage = (message: unknown): void => {
    if (!isToPage(message)) {
      return;
    }

    const command: ToPage = message;

    if (command.type === "stop") {
      stop();
    } else {
      instance?.setLevel(command.level);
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

    if (copy === null) {
      await startOwn();
    } else {
      yieldToPage(copy);
    }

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
