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

const SEL = {
  badge: '[data-act="badge:open"]',
  card: '[data-slice="card"]',
  list: '[data-slice="list"]',
  logo: '[data-act="badge:settings"]',
  row: '[data-act="list:row"]',
  settings: '[data-slice="settings"]',
  ui: ".ui",
} as const;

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

const mount = async (
  markup: string,
  rules?: readonly Rule[]
): Promise<Mounted> => {
  document.body.innerHTML = markup;

  const instance = createPomitka(rules ? { rules } : {});
  const detach = attachOverlay(instance);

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
export { SEL, find, frames, mount, until };
