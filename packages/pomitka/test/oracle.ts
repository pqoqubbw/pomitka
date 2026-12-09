import { commands } from "vitest/browser";

import { wait } from "../src/live/keyboard";

type Found = {
  rule: string;
  tier: string;
  reason: string;
  tag: string;
  html: string;
  el: Element;
};

type Page = {
  level: "aa" | "aaa";
  src?: string;
  srcdoc?: string;
  fixture?: string;
};

type Row = Omit<Found, "el">;

declare const POMITKA_ONLY_RULES: string;

const PROBE = "/__pomitka/probe/oracle-probe.js";
const XHTML = "http://www.w3.org/1999/xhtml";
const FRAMES = 4;
const ONLY = new Set(
  POMITKA_ONLY_RULES.split(",").filter((rule) => rule !== "")
);

const NARROWED = ONLY.size > 0;

const selected = (rules: readonly string[]): boolean =>
  ONLY.size === 0 || rules.some((rule) => ONLY.has(rule));
const PROBE_POLL_MS = 25;

const WAIT_MS = 12_000;

const isFound = (value: unknown): value is Found =>
  typeof value === "object" &&
  value !== null &&
  "rule" in value &&
  "tier" in value &&
  "el" in value;

const opened = async (frame: HTMLIFrameElement, page: Page): Promise<void> => {
  await new Promise<void>((resolve) => {
    frame.addEventListener(
      "load",
      () => {
        resolve();
      },
      { once: true }
    );

    if (page.srcdoc === undefined) {
      frame.removeAttribute("srcdoc");
      frame.src = page.src ?? "about:blank";
    } else {
      frame.srcdoc = page.srcdoc;
    }
  });
};

const audited = async (win: Window, doc: Document): Promise<Found[]> => {
  const script = doc.createElementNS(XHTML, "script");

  script.setAttribute("src", PROBE);
  (doc.head ?? doc.documentElement).append(script);

  const started = performance.now();

  for (;;) {
    const probe: unknown = Reflect.get(win, "__oracle");
    const state = typeof probe === "object" && probe !== null ? probe : {};

    if ("error" in state) {
      throw new Error(String(state.error));
    }

    if (
      "result" in state &&
      typeof state.result === "object" &&
      state.result !== null &&
      "issues" in state.result &&
      Array.isArray(state.result.issues)
    ) {
      return [...(state.result.issues as unknown[])].filter(isFound);
    }

    if (performance.now() - started > WAIT_MS) {
      throw new Error("probe timed out");
    }

    await wait(PROBE_POLL_MS);
  }
};

const silence = (frame: HTMLIFrameElement): void => {
  try {
    for (const media of frame.contentDocument?.querySelectorAll<HTMLMediaElement>(
      "video, audio"
    ) ?? []) {
      media.pause();
      media.removeAttribute("src");
      media.load();
    }
  } catch {
    frame.src = "about:blank";
  }
};

const idle: HTMLIFrameElement[] = [];

const FRAME_CSS = "position:absolute;width:1024px;height:768px;border:0;";

const placed = (frame: HTMLIFrameElement): HTMLIFrameElement => {
  frame.dataset.oracle = "";
  frame.style.cssText = FRAME_CSS;

  frame.setAttribute(
    "sandbox",
    "allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
  );

  document.body.append(frame);

  return frame;
};

const withPage = async <T>(
  page: Page,
  inspect: (doc: Document, issues: readonly Found[]) => T
): Promise<T> => {
  const frame = idle.pop() ?? placed(document.createElement("iframe"));

  try {
    await opened(frame, page);

    const win = frame.contentWindow;
    const doc = frame.contentDocument;

    if (!win || !doc) {
      throw new Error("frame did not load");
    }

    Reflect.set(win, "__oracle", {
      fixture: page.fixture,
      level: page.level,
    });

    const issues = await audited(win, doc);

    return inspect(doc, issues);
  } finally {
    silence(frame);
    idle.push(frame);
  }
};

const pooled = async <T, R>(
  items: readonly T[],
  run: (item: T) => Promise<R>,
  limit = FRAMES
): Promise<R[]> => {
  await (commands as unknown as { offline: () => Promise<void> }).offline();

  const results: R[] = Array.from({ length: items.length });
  let next = 0;

  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const index = next;

      next += 1;
      results[index] = await run(items[index] as T);
    }
  };

  await Promise.all(Array.from({ length: limit }, worker));

  return results;
};

const rowOf = ({ rule, tier, reason, tag, html }: Found): Row => ({
  html,
  reason,
  rule,
  tag,
  tier,
});

export type { Found, Page, Row };
export { FRAME_CSS, NARROWED, FRAMES, pooled, rowOf, selected, withPage };
