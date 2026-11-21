import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { pointerCancel } from "../src/rules/pointer-cancel";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const ACTION_MS = 1200;
const LONG = 60_000;

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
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

let engine: Engine | null = null;

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  engine = await audit("aa", rules);

  return engine;
};

const clickAll = async (selectors: readonly string[]): Promise<void> => {
  for (const selector of selectors) {
    await userEvent.click(element(selector));
    await pause(ACTION_MS);
  }
};

const settledTo = async (current: Engine): Promise<void> => {
  await expect.poll(() => mismatches(current, "aa"), POLL).toStrictEqual([]);
};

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
  engine?.stop();
  engine = null;
  document.body.replaceChildren();
  document.head.querySelector("style[data-test]")?.remove();
  window.navigation.removeEventListener("navigate", guard);
  window.open = nativeOpen;
  history.replaceState(null, "", startUrl);
});

describe("pointer cancel", () => {
  it(
    "flags a page load, window or submit on the down event",
    async () => {
      const current = await run(
        `<section>
          <button id="down" onpointerdown="location.href = '/pressed.html'" data-expect="pointer-cancel:certain">down</button>
          <a id="mouse" href="#mouse" onmousedown="window.open('/popup')" data-expect="pointer-cancel:certain">mouse</a>
          <form action="/sent"><button id="send" type="button" onmousedown="this.form.requestSubmit()" data-expect="pointer-cancel:certain">send</button></form>
          <div id="route" role="link" tabindex="0" onpointerdown="history.pushState(null, '', '?route=1')" data-expect="pointer-cancel:review">route</div>
        </section>`,
        [pointerCancel]
      );

      await clickAll(["#down", "#mouse", "#send", "#route"]);
      await settledTo(current);

      expect(attempts).toContain("/pressed.html");
      expect(attempts).toContain("/sent");
      expect(opened).toStrictEqual(["/popup"]);
    },
    LONG
  );

  it(
    "stays quiet on actions that wait for the up event",
    async () => {
      const current = await run(
        `<section>
          <button id="click" onclick="location.href = '/clicked.html'">click</button>
          <a id="link" href="/linked.html">link</a>
          <button id="up" onpointerup="window.open('/up')">up</button>
          <button id="state" onpointerdown="history.replaceState(null, '', '?scroll=1')">state</button>
          <input id="range" type="range" aria-label="volume" onpointerdown="this.value = 80">
          <div id="drag" draggable="true" onpointerdown="this.dataset.held = 'yes'">drag me</div>
          <form action="/form"><button id="submit">submit</button></form>
        </section>`,
        [pointerCancel]
      );

      await clickAll(["#click", "#link", "#up", "#state", "#range", "#drag", "#submit"]);
      await settledTo(current);

      expect(attempts).toContain("/clicked.html");
      expect(attempts).toContain("/form");
      expect(opened).toStrictEqual(["/up"]);
    },
    LONG
  );
});
