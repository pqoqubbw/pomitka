import { onTestFinished } from "vitest";
import { page, server, userEvent } from "vitest/browser";

import { tagOf } from "../src/core/dom";
import { RULES } from "../src/rules";
import type { Rule, Target } from "../src/types";
import { createEngine } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";
import { replayed } from "./replayed";

const isOwn = (el: Element): boolean => tagOf(el).startsWith("pomitka");

const settled = async (engine: Engine): Promise<void> => {
  await new Promise<void>((resolve) => {
    const unsubscribe = engine.subscribe((_changed, partial) => {
      if (partial !== true) {
        unsubscribe();
        resolve();
      }
    });
  });
};

const instant = (rules: readonly Rule[]): boolean =>
  rules.every((rule) => rule.scope !== "live") &&
  document.body.querySelector("iframe, object, embed") === null &&
  [...document.body.querySelectorAll("img")].every((img) => img.complete);

const UNFINISHED = new Set<Engine>();

const audit = async (
  target: Target,
  rules: readonly Rule[] = RULES,
  throwing: ReadonlySet<string> = new Set()
): Promise<Engine> => {
  for (const engine of UNFINISHED) {
    engine.stop();
  }

  UNFINISHED.clear();

  const errors: unknown[] = [];
  let checked = false;
  const engine = createEngine({
    ignore: [],
    isOwn,
    onError: (_message, error, rule) => {
      if (rule !== undefined && throwing.has(rule)) {
        return;
      }

      if (checked) {
        reportError(error);
      } else {
        errors.push(error);
      }
    },
    root: document.body,
    rules,
    target,
  });
  const done = settled(engine);

  UNFINISHED.add(engine);
  engine.start();

  if (instant(rules)) {
    await engine.flushNow();
  }

  await done;
  await replayed(engine);
  UNFINISHED.delete(engine);

  if (errors.length > 0) {
    engine.stop();
    throw errors[0];
  }

  checked = true;

  return engine;
};

const SHADOW_MARK = "@shadow";

const anchorOf = (el: Element): Element => {
  let node = el;
  let root = node.getRootNode();

  while (root instanceof ShadowRoot) {
    node = root.host;
    root = node.getRootNode();
  }

  return node;
};

const found = (engine: Pick<Engine, "issues">): Map<Element, string[]> => {
  const map = new Map<Element, string[]>();

  for (const issue of engine.issues.values()) {
    const anchor = anchorOf(issue.el);
    const mark = anchor === issue.el ? "" : SHADOW_MARK;
    const list = map.get(anchor) ?? [];

    list.push(`${issue.rule}:${issue.tier}${mark}`);
    map.set(anchor, list);
  }

  return map;
};

const REPLAYS = server.browser !== "webkit";

const ENGINE_EXPECT = `expect${server.browser.charAt(0).toUpperCase()}${server.browser.slice(1)}`;

const expected = (el: Element, target: Target): string[] => {
  const data =
    el instanceof HTMLElement || el instanceof SVGElement
      ? el.dataset
      : undefined;
  const base = (data?.[ENGINE_EXPECT] ?? data?.expect)?.split(" ") ?? [];
  const aaa = target === "aaa" ? (data?.expectAaa?.split(" ") ?? []) : [];

  return [...base, ...aaa].filter((key) => key !== "").toSorted();
};

const labelOf = (el: Element): string =>
  el === document.documentElement || el === document.body
    ? `<${tagOf(el)}>`
    : el.outerHTML;

const mismatches = (
  engine: Pick<Engine, "issues">,
  target: Target
): string[] => {
  const actual = found(engine);
  const checked = new Set<Element>([
    ...document.body.querySelectorAll("section *"),
    ...document.querySelectorAll(
      `[data-expect], [data-expect-aaa], [data-expect-${server.browser}]`
    ),
    ...actual.keys(),
  ]);

  return [...checked].flatMap((el) => {
    const got = (actual.get(el) ?? []).toSorted().join(" ");
    const want = expected(el, target).join(" ");

    return got === want ? [] : [`${labelOf(el)}: got "${got}", want "${want}"`];
  });
};

const TAB_KEY = server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}";

const pressTab = async (): Promise<void> => {
  await userEvent.keyboard(TAB_KEY);
};

const parkPointer = async (): Promise<void> => {
  const corner = document.createElement("div");

  corner.style.cssText =
    "position: fixed; right: 0; bottom: 0; width: 4px; height: 4px";

  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
};

const sleep = async (ms: number): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const heard = async (video: HTMLVideoElement, name: string): Promise<void> => {
  await new Promise<void>((resolve) => {
    video.addEventListener(
      name,
      () => {
        resolve();
      },
      { once: true }
    );
  });
};

const presented = async (video: HTMLVideoElement): Promise<void> => {
  if ("requestVideoFrameCallback" in video) {
    await new Promise<void>((resolve) => {
      video.requestVideoFrameCallback(() => {
        resolve();
      });
    });
  }
};

const soughtTo = async (
  video: HTMLVideoElement,
  time: number
): Promise<void> => {
  const done = Promise.all([heard(video, "seeked"), presented(video)]);

  video.currentTime = time;

  await done;
};

const WINDOW = { height: 896, width: 414 };

const tallWindow = async (height: number): Promise<void> => {
  onTestFinished(async () => {
    await page.viewport(WINDOW.width, WINDOW.height);
  });

  await page.viewport(WINDOW.width, height);
};

const HOME =
  '<a href="/" style="display: block; width: 60px; font: 16px/24px Arial; color: #222; background: #fff">Home</a>';

export {
  audit,
  heard,
  HOME,
  isOwn,
  mismatches,
  parkPointer,
  pressTab,
  REPLAYS,
  settled,
  sleep,
  soughtTo,
  tallWindow,
};
