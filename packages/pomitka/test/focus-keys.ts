import { afterEach, beforeEach } from "vitest";
import { userEvent } from "vitest/browser";

import { CALM_MS } from "../src/live/action";
import { nextFrame, wait } from "../src/live/keyboard";
import { FOLLOW_MS as COMPOSITE_MS } from "../src/rules/composite-keys";
import { FOLLOW_MS as ESCAPE_MS } from "../src/rules/escape-close";
import { FOLLOW_MS as ACTIVATION_MS } from "../src/rules/key-activation";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const MARGIN_MS = 50;
const LONG = 90_000;

const OBSERVE: MutationObserverInit = {
  attributes: true,
  characterData: true,
  childList: true,
  subtree: true,
};

const quiet = async (ms: number): Promise<void> => {
  const seen = { changed: false };
  const observer = new MutationObserver(() => {
    seen.changed = true;
  });

  observer.observe(document, OBSERVE);
  await wait(ms);
  observer.disconnect();

  if (seen.changed) {
    await quiet(ms);
  }
};

const acted = async (follow = 0): Promise<void> => {
  await quiet(CALM_MS + MARGIN_MS);

  await Promise.all(
    document.getAnimations().map(async (animation) => await animation.finished)
  );

  await nextFrame();
  await nextFrame();

  if (follow > 0) {
    await wait(follow + MARGIN_MS);
  }
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const startUrl = location.href;

const onKey = (): void => {
  document.documentElement.dataset.focusVisible = "";
  document.documentElement.classList.add("js-focus-visible");
};

const onPointer = (): void => {
  delete document.documentElement.dataset.focusVisible;
  document.documentElement.classList.remove("js-focus-visible");
};

const state: { engine: Engine | null } = { engine: null };

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  state.engine = await audit("aa", rules);

  return state.engine;
};

const click = async (selector: string): Promise<void> => {
  await userEvent.click(element(selector), { force: true });
  await acted();
};

const press = async (
  selector: string,
  [key, ...rest]: readonly string[],
  follow: number
): Promise<void> => {
  if (key === undefined) {
    return;
  }

  element(selector).focus();
  await userEvent.keyboard(key);
  await acted(follow);
  await press(selector, rest, follow);
};

const useKeyPage = (): void => {
  beforeEach(async () => {
    await parkPointer();
  });

  afterEach(() => {
    state.engine?.stop();
    state.engine = null;
    document.body.replaceChildren();
    history.replaceState(null, "", startUrl);
  });
};

const ADD =
  "const p = document.createElement('p'); p.textContent = 'opened'; document.getElementById('out').append(p);";

const ROVE = (role: string, keys: string): string =>
  `const items = [...this.querySelectorAll('[role=${role}]')]; const i = items.indexOf(document.activeElement); const d = ${keys}[event.key]; if (d) { event.preventDefault(); const n = items[(i + d + items.length) % items.length]; n.focus(); }`;

const STEP =
  "const d = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (d) { event.preventDefault(); this.setAttribute('aria-valuenow', String(Number(this.getAttribute('aria-valuenow')) + d)); }";

const tabs = (id: string, attrs: string, count = 3): string =>
  `<div id="${id}" role="tablist" aria-label="${id}" ${attrs}>${Array.from({ length: count }, (_, i) => `<button role="tab" id="${id}-${i}" tabindex="${i === 0 ? 0 : -1}" aria-selected="${i === 0}">tab ${i}</button>`).join("")}</div>`;

const ON_KEYS = `if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.click(); }`;

const CLOSE =
  "if (event.key === 'Escape') { this.hidden = true; document.getElementById(this.dataset.trigger).setAttribute('aria-expanded', 'false'); }";

export {
  ACTIVATION_MS,
  ADD,
  CLOSE,
  COMPOSITE_MS,
  ESCAPE_MS,
  LONG,
  ON_KEYS,
  POLL,
  ROVE,
  STEP,
  click,
  element,
  onKey,
  onPointer,
  press,
  run,
  tabs,
  useKeyPage,
};
