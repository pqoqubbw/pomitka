import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { nextFrame, wait } from "../src/live/keyboard";
import { focusObscured } from "../src/rules/focus-obscured";
import { focusVisible } from "../src/rules/focus-visible";
import type { Target } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer, pressTab } from "./helpers";

const HEADER =
  '<header style="position: fixed; top: 0; left: 0; right: 0; height: 120px; background: rgb(255 255 255); z-index: 10"></header>';

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();

const RECHECK_MS = 300;
const MARGIN_MS = 200;
const POLL = { interval: 50, timeout: 4000 };

const addStyle = (css: string): void => {
  const style = document.createElement("style");

  style.dataset.test = "";
  style.textContent = css;
  document.head.append(style);
};

const tabThrough = async (presses: number): Promise<void> => {
  for (let press = 0; press < presses; press += 1) {
    await pressTab();
    await nextFrame();
    await nextFrame();
    await wait(RECHECK_MS + MARGIN_MS);
  }
};


it("far probe", async () => {
  addStyle(`
    .sep:focus-visible { outline: 2px solid rgb(0 0 255); }
    .wrap:focus-within .far { text-decoration: underline; }
    #vars:focus { outline: none; --ring: red; }
    .box:not(:focus-within) .hint { visibility: hidden; }
    button { outline: none; }
  `);
  document.body.innerHTML = `<span id="start" tabindex="-1"></span><div class="wrap"><div><div><div><div><button id="far">far</button></div></div></div></div><p class="far">status</p></div>
     <button class="sep">a</button>
     <button id="script" onfocus="document.querySelector('#log').dataset.seen = '1'">script</button>
     <button class="sep">b</button>
     <button id="vars">vars</button>
     <button class="sep">c</button>
     <div class="box"><div><div><div><div><button id="within">within</button></div></div></div></div><p class="hint">hint</p></div>
     <button class="sep">d</button>
     <p id="log">log</p>`;
  const engine = await audit("aa", [focusVisible, focusObscured]);
  document.querySelector<HTMLElement>("#start")?.focus();
  const seen: string[] = [String(document.activeElement?.id)];
  for (let press = 0; press < 8; press += 1) {
    await pressTab();
    await nextFrame();
    await nextFrame();
    seen.push(`${document.activeElement?.id || document.activeElement?.className}`);
    await wait(RECHECK_MS + MARGIN_MS);
  }
  await wait(2000);
  const out = `PROBE far ${JSON.stringify(seen)} ${JSON.stringify([...engine.issues.values()].map((i) => [i.el.id, i.rule, i.tier, i.reason]))}`;
  engine.stop();
  throw new Error(out);
});
