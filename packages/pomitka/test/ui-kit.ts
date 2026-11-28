import { createPomitka } from "../src";
import type { Instance } from "../src";
import { nextFrame } from "../src/live/keyboard";
import type { Rule } from "../src/types";
import { attachOverlay } from "../src/ui/attach";

type Mounted = {
  readonly instance: Instance;
  readonly shadow: ShadowRoot;
  readonly detach: () => void;
};

const OLD = {
  badge: ".count",
  card: ".card",
  list: ".list",
  row: '[data-act="problem"]',
  settings: ".settings",
  settingsOpener: ".gear",
  ui: ".ui",
} as const;

const NEXT = {
  badge: '[data-act="badge:open"]',
  card: '[data-slice="card"]',
  list: '[data-slice="list"]',
  row: '[data-act="list:row"]',
  settings: '[data-slice="settings"]',
  settingsOpener: '[data-act="badge:open"]',
  ui: ".ui",
} as const;

const SEL: Readonly<Record<keyof typeof OLD, string>> = OLD;

const frames = async (count = 3): Promise<void> => {
  if (count <= 0) {
    return;
  }

  await nextFrame();
  await frames(count - 1);
};

const until = async (check: () => boolean, tries = 100): Promise<boolean> => {
  if (check() || tries <= 0) {
    return check();
  }

  await nextFrame();

  return await until(check, tries - 1);
};

const shadowOf = (): ShadowRoot => {
  const root = document.querySelector("pomitka-root")?.shadowRoot;

  if (!root) {
    throw new Error("pomitka did not mount");
  }

  return root;
};

const find = (root: ShadowRoot, selector: string): HTMLElement => {
  const node = root.querySelector<HTMLElement>(selector);

  if (!node) {
    throw new Error(`no ${selector}`);
  }

  return node;
};

const mountNext = async (
  markup: string,
  rules?: readonly Rule[]
): Promise<Mounted> => {
  document.body.innerHTML = markup;

  const instance = createPomitka(rules ? { rules } : {});
  const detach = attachOverlay(instance, { ui: "next" });

  await instance.settled();
  await frames();

  return {
    detach: () => {
      detach();
      instance.destroy();
    },
    instance,
    shadow: shadowOf(),
  };
};

export type { Mounted };
export { NEXT, OLD, SEL, find, frames, mountNext, shadowOf, until };
