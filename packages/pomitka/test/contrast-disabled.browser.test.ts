import { afterEach, describe, expect, it, vi } from "vitest";

import {
  FIRST_QUIET_MS,
  SCRIPT_BUDGET_MS,
  contrast,
} from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, sleep } from "./helpers";

const DISABLED = "the text looks disabled, and inactive components are exempt";

const ANSWER = [`back:review:${DISABLED}`];

const PULSE_MS = 700;

const reasons = (engine: Engine | null): string[] =>
  [...(engine?.issues.values() ?? [])]
    .map((issue) => `${issue.el.id}:${issue.tier}:${issue.reason ?? ""}`)
    .toSorted();

const show = (color: string): HTMLElement | null => {
  document.body.innerHTML = `<button id="back" type="button" style="border:0;background:#fff;font:14px sans-serif;color:${color}">Back</button>`;

  return document.querySelector<HTMLElement>("#back");
};

const turnOff = (back: HTMLElement | null): void => {
  if (back) {
    back.style.opacity = "0.5";
    back.style.pointerEvents = "none";
  }
};

const pulse = (back: HTMLElement | null, high: string): void => {
  if (back) {
    back.style.opacity = back.style.opacity === "0.4" ? high : "0.4";
  }
};

describe("a control that a script fades and closes to the pointer", () => {
  let current: Engine | null = null;

  afterEach(() => {
    current?.stop();
    current = null;
    document.body.replaceChildren();
    document.body.style.pointerEvents = "";
  });

  it.each(["#bbb", "#444"])(
    "looks disabled in %s when it is off before the first check",
    async (color) => {
      turnOff(show(color));
      current = await audit("aa", [contrast]);

      await vi.waitFor(() => {
        expect(reasons(current)).toStrictEqual(ANSWER);
      }, 3000);
    }
  );

  it.each(["#bbb", "#444"])(
    "looks disabled in %s when it is turned off later",
    async (color) => {
      const back = show(color);

      current = await audit("aa", [contrast]);
      turnOff(back);

      await vi.waitFor(() => {
        expect(reasons(current)).toStrictEqual(ANSWER);
      }, 3000);
    }
  );

  it.each(["0.9", "1"])(
    "keeps one answer while a script pulses it up to %s",
    async (high) => {
      const back = show("#444");
      const seen = new Set<string>();

      turnOff(back);
      current = await audit("aa", [contrast]);

      await vi.waitFor(() => {
        expect(reasons(current)).toStrictEqual(ANSWER);
      }, 3000);

      const timer = window.setInterval(() => {
        seen.add(reasons(current).join(";"));
        pulse(back, high);
      }, PULSE_MS);

      await sleep(SCRIPT_BUDGET_MS * 2);
      window.clearInterval(timer);

      expect([...seen]).toStrictEqual(ANSWER);
    },
    20_000
  );

  it("stays quiet while it waits off its place for a reveal", async () => {
    document.body.innerHTML = `<div style="background:#fff;font:14px sans-serif"><section><button id="soon" type="button" style="border:0;background:#fff;color:#444">Soon</button></section></div>`;

    const section = document.querySelector("section");

    if (section) {
      section.style.transform = "translateY(20px)";
      section.style.pointerEvents = "none";
      section.style.opacity = "0.15";
    }

    current = await audit("aa", [contrast]);
    await sleep(FIRST_QUIET_MS);
    await current.flushNow();

    expect(reasons(current)).toStrictEqual([]);
  });

  it.each(["body", "#app"])(
    "is not a link of a page that is locked at %s",
    async (locked) => {
      document.body.innerHTML = `<div id="app"><p style="background:#fff;font:14px sans-serif"><a id="link" href="#x" style="color:#444;opacity:0.5">Terms</a></p></div>`;

      const root = document.querySelector<HTMLElement>(locked);

      if (root) {
        root.style.pointerEvents = "none";
      }

      current = await audit("aa", [contrast]);

      expect(reasons(current)).toStrictEqual(["link:certain:"]);
    }
  );
});
