import { afterEach, beforeEach } from "vitest";
import { userEvent } from "vitest/browser";

import { CALM_MS } from "../src/live/action";
import { nextFrame, wait } from "../src/live/keyboard";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const MARGIN_MS = 50;
const LONG = 60_000;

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

const acted = async (): Promise<void> => {
  await quiet(CALM_MS + MARGIN_MS);

  await Promise.all(
    document.getAnimations().map(async (animation) => await animation.finished)
  );

  await nextFrame();
  await nextFrame();
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const addStyle = (css: string): void => {
  const style = document.createElement("style");

  style.dataset.test = "";
  style.textContent = css;
  document.head.append(style);
};

const attempts: string[] = [];
const opened: string[] = [];
const nativeOpen = window.open;
const startUrl = location.href;

const guard = (event: NavigateEvent): void => {
  if (!event.destination.sameDocument) {
    attempts.push(new URL(event.destination.url).pathname);
    event.preventDefault();
  }
};

const state: { engine: Engine | null } = { engine: null };

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  state.engine = await audit("aa", rules);

  return state.engine;
};

const clickAll = async ([
  selector,
  ...rest
]: readonly string[]): Promise<void> => {
  if (selector === undefined) {
    return;
  }

  await userEvent.click(element(selector));
  await acted();
  await clickAll(rest);
};

const useActionPage = (): void => {
  beforeEach(async () => {
    await parkPointer();
    attempts.length = 0;
    opened.length = 0;

    window.open = (url?: string | URL): Window | null => {
      opened.push(String(url));

      return null;
    };

    window.navigation.addEventListener("navigate", guard);
  });

  afterEach(() => {
    state.engine?.stop();
    state.engine = null;
    document.body.replaceChildren();
    document.head.querySelector("style[data-test]")?.remove();
    window.navigation.removeEventListener("navigate", guard);
    window.open = nativeOpen;
    history.replaceState(null, "", startUrl);
  });
};

const TOGGLE =
  "const panel = document.getElementById(this.getAttribute('aria-controls')); panel.hidden = !panel.hidden;";

const TOGGLE_BOTH = `${TOGGLE} this.setAttribute('aria-expanded', String(!panel.hidden));`;

const SELECT_TAB =
  "for (const tab of this.parentElement.children) { document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== this; }";

const TOAST = (html: string): string =>
  `const holder = document.createElement('div'); holder.innerHTML = \`${html}\`; document.querySelector('section').append(holder.firstElementChild);`;

export {
  LONG,
  POLL,
  SELECT_TAB,
  TOAST,
  TOGGLE,
  TOGGLE_BOTH,
  acted,
  addStyle,
  attempts,
  clickAll,
  element,
  opened,
  run,
  useActionPage,
};
