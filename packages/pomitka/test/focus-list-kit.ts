import { vi } from "vitest";
import { userEvent } from "vitest/browser";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { nextFrame, wait } from "../src/live/keyboard";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import { videoInline } from "../src/rules/video-inline";
import type { Rule } from "../src/types";
import type { GroupId } from "../src/ui/groups";
import { createPanel } from "../src/ui/panel";
import type { View } from "../src/ui/shell/types";
import { cssText } from "../src/ui/styles";

type Mounted = {
  instance: Instance;
  panel: ReturnType<typeof createPanel>;
  shadow: ShadowRoot;
  views: View[];
};

type MountOptions = {
  rules?: readonly Rule[];
  levelLocked?: boolean;
  off?: ReadonlySet<GroupId>;
};

const RULES: readonly Rule[] = [name, role, videoInline];
const FIX = '<button id="fix"></button>';
const FIX_TWO = '<button id="fix-2"></button>';
const CHECK = '<div id="check" role="text">hi</div>';
const IMPROVE =
  '<video id="clip" autoplay muted width="160" height="90"></video>';

const cleanups: (() => void)[] = [];

const frames = async (count = 3): Promise<void> => {
  if (count <= 0) {
    return;
  }

  await nextFrame();
  await frames(count - 1);
};

const settle = async (instance: Instance): Promise<void> => {
  await wait(60);
  await instance.settled();
  await frames();
};

const mount = async (
  markup: string,
  options: MountOptions = {}
): Promise<Mounted> => {
  document.body.innerHTML = `<main>${markup}</main>`;

  const host = document.createElement("pomitka-test");
  const shadow = host.attachShadow({ mode: "open" });
  const root = document.createElement("div");
  const sheet = new CSSStyleSheet();

  sheet.replaceSync(cssText(false));
  shadow.adoptedStyleSheets = [sheet];
  shadow.append(root);
  document.body.append(host);

  const views: View[] = [];
  const instance = createPomitka({
    ignore: ["pomitka-test"],
    rules: options.rules ?? RULES,
  });
  const panel = createPanel({
    boxOf: () => null,
    dock: () => false,
    instance,
    levelLocked: options.levelLocked === true,
    onHide: () => {
      host.dataset.hidden = "true";
    },
    onView: (view) => {
      views.push(view);
    },
    root,
    snap: (value) => value,
    view: {
      card: null,
      corner: "bottom-right",
      halo: [],
      off: options.off ?? new Set(),
      picked: null,
      rings: true,
      theme: "light",
    },
  });

  const unsubscribe = instance.subscribe(panel.render);

  cleanups.push(() => {
    unsubscribe();
    panel.destroy();
    instance.destroy();
  });

  await settle(instance);
  panel.render();
  await frames();

  return { instance, panel, shadow, views };
};

const byKey = (shadow: ShadowRoot, key: string): HTMLElement | null =>
  shadow.querySelector<HTMLElement>(`[data-key="${key}"]`);

const need = (shadow: ShadowRoot, key: string): HTMLElement => {
  const node = byKey(shadow, key);

  if (node === null) {
    throw new Error(`missing ${key}`);
  }

  return node;
};

const click = async (node: HTMLElement): Promise<void> => {
  await userEvent.click(node);
  await frames();
};

const press = async (node: HTMLElement | null, key: string): Promise<void> => {
  node?.focus();
  await userEvent.keyboard(key);
  await frames();
};

const keys = async (key: string): Promise<void> => {
  await userEvent.keyboard(key);
  await frames();
};

const headOf = (shadow: ShadowRoot): string =>
  shadow.querySelector(".top-row")?.textContent ?? "";

const bucketsOf = (shadow: ShadowRoot): string[] =>
  [...shadow.querySelectorAll<HTMLElement>('[data-act="bucket"]')].map(
    (node) => node.dataset.bucket ?? ""
  );

const focusedKey = (shadow: ShadowRoot): string =>
  shadow.activeElement instanceof HTMLElement
    ? (shadow.activeElement.dataset.key ?? "")
    : "";

const problemsOf = (shadow: ShadowRoot): string[] =>
  [...shadow.querySelectorAll<HTMLElement>('[data-act="problem"]')].map(
    (node) => node.dataset.problem ?? ""
  );

const fineId = (instance: Instance, selector: string): string =>
  instance.json().find((issue) => issue.selector.includes(selector))?.id ?? "";

const trailOf = (shadow: ShadowRoot, key: string): string =>
  byKey(shadow, key)?.querySelector(".trail")?.textContent ?? "";

const valuesOf = (shadow: ShadowRoot): string[] =>
  [
    ...(byKey(shadow, "main:level")?.querySelectorAll(".slot > span") ?? []),
  ].map((node) => node.textContent ?? "");

const rolling = (shadow: ShadowRoot): number => {
  let total = 0;

  for (const node of shadow.querySelectorAll(".slot > span")) {
    total += node.getAnimations().length;
  }

  return total;
};

const switchesOf = (shadow: ShadowRoot): string[] =>
  [...shadow.querySelectorAll<HTMLElement>('[data-act="rule"]')].map(
    (node) => `${node.dataset.category}:${node.getAttribute("aria-checked")}`
  );

const cleanup = (): void => {
  for (const done of cleanups.splice(0)) {
    done();
  }

  vi.restoreAllMocks();
  document.body.replaceChildren();
};

const runningIn = (shadow: ShadowRoot): Animation[] =>
  shadow
    .getAnimations()
    .filter(
      (animation) =>
        animation.playState === "running" &&
        Number.isFinite(
          animation.effect?.getComputedTiming().endTime ?? Number.NaN
        )
    );

const finish = async (shadow: ShadowRoot): Promise<void> => {
  const running = runningIn(shadow);

  if (running.length === 0) {
    return;
  }

  await Promise.allSettled(
    running.map(async (animation) => await animation.finished)
  );

  await frames(1);
  await finish(shadow);
};

const motion = async (shadow: ShadowRoot): Promise<void> => {
  await frames(1);
  await finish(shadow);
  await frames();
};

const rectOf = (node: Element | null): number[] => {
  const box = node?.getBoundingClientRect();

  return box ? [box.top, box.bottom, box.left, box.right] : [];
};

const many = (count: number, html: (index: number) => string): string =>
  Array.from({ length: count }, (_, index) => html(index)).join("");

const LONG = `${many(30, (index) => `<button id="n${index}"></button>`)}${many(15, (index) => `<div id="r${index}" role="buton">r</div>`)}${many(15, (index) => `<div id="a${index}" aria-pressd="true">a</div>`)}`;

const lineDrawn = (node: HTMLElement | null | undefined): boolean => {
  const line = node ? getComputedStyle(node, "::after") : null;

  return line !== null && line.content !== "none" && Number(line.opacity) > 0;
};

const scrollerOf = (shadow: ShadowRoot): HTMLElement => {
  const node = shadow.querySelector<HTMLElement>(".list .scroll");

  if (node === null) {
    throw new Error("missing scroller");
  }

  return node;
};

const linesOf = (shadow: ShadowRoot): string[] => [
  shadow.querySelector<HTMLElement>(".list .cap")?.dataset.line ?? "",
  shadow.querySelector<HTMLElement>(".list .foot")?.dataset.line ?? "",
];

const lines = async (shadow: ShadowRoot, top: number): Promise<string[]> => {
  scrollerOf(shadow).scrollTop = top;
  await wait(120);
  await frames();

  return linesOf(shadow);
};

const peekOf = (shadow: ShadowRoot): string => {
  const body = shadow.querySelector<HTMLElement>(".list .rows");
  const limit = Number(scrollerOf(shadow).style.maxHeight.replace("px", ""));
  const rows = [...(body?.children ?? [])].filter(
    (row): row is HTMLElement => row instanceof HTMLElement
  );
  const top = body?.offsetTop ?? 0;
  const cut = rows.find(
    (row) =>
      row.offsetHeight >= 16 &&
      row.offsetTop - top < limit &&
      row.offsetTop - top + row.offsetHeight > limit
  );

  if (cut === undefined) {
    return `no cut at ${limit}`;
  }

  return Math.abs(limit - (cut.offsetTop - top) - cut.offsetHeight / 2) < 1
    ? "half"
    : `${limit - (cut.offsetTop - top)} of ${cut.offsetHeight}`;
};

export {
  CHECK,
  FIX,
  FIX_TWO,
  IMPROVE,
  LONG,
  bucketsOf,
  byKey,
  cleanup,
  click,
  fineId,
  focusedKey,
  frames,
  headOf,
  keys,
  lineDrawn,
  lines,
  linesOf,
  motion,
  mount,
  need,
  peekOf,
  press,
  problemsOf,
  rectOf,
  rolling,
  scrollerOf,
  settle,
  switchesOf,
  trailOf,
  valuesOf,
};
