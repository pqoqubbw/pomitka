import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { focusObscured } from "../src/rules/focus-obscured";
import { focusVisible } from "../src/rules/focus-visible";
import type { Target } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const HEADER =
  '<header style="position: fixed; top: 0; left: 0; right: 0; height: 120px; background: rgb(255 255 255); z-index: 10"></header>';

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();

const QUIET_MS = 900;
const POLL = { interval: 50, timeout: 4000 };

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const tabThrough = async (presses: number): Promise<void> => {
  for (let press = 0; press < presses; press += 1) {
    await userEvent.keyboard("{Tab}");
    await pause(QUIET_MS);
  }
};

describe("live focus checks", () => {
  let engine: Engine | null = null;

  const run = async (html: string, target: Target): Promise<Engine> => {
    document.body.innerHTML = `<span id="start" tabindex="-1"></span>${html}`;
    engine = await audit(target, [focusVisible, focusObscured]);
    document.querySelector<HTMLElement>("#start")?.focus();

    return engine;
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.head.querySelector("style[data-test]")?.remove();
  });

  it("asks to check focus that changes nothing", async () => {
    const style = document.createElement("style");

    style.dataset.test = "";

    style.textContent =
      "#styled:focus-visible { outline: none; box-shadow: 0 0 0 3px rgb(0 0 255); }";

    document.head.append(style);

    const current = await run(
      `<button id="bare" style="outline: none">bare</button>
       <button id="native">native</button>
       <button id="styled">styled</button>
       <button id="last">last</button>`,
      "aa"
    );

    await tabThrough(4);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["bare:focus-visible:review"]);
  });

  it("flags focus fully hidden under a fixed header at aa", async () => {
    const current = await run(
      `${HEADER}<button id="under" style="display: block; margin-top: 30px">under</button><button id="clear" style="display: block; margin-top: 200px">clear</button>`,
      "aa"
    );

    await tabThrough(1);

    await expect
      .poll(() => findings(current), POLL)
      .toStrictEqual(["under:focus-obscured:certain"]);
  });

  it("flags partly hidden focus only at aaa", async () => {
    const html = `${HEADER}<button id="half" style="margin-top: 100px; height: 40px">half</button>`;
    const atAa = await run(html, "aa");

    await tabThrough(1);

    expect(findings(atAa)).toStrictEqual([]);

    atAa.stop();
    document.body.replaceChildren();

    const atAaa = await run(html, "aaa");

    await tabThrough(1);

    await expect
      .poll(() => findings(atAaa), POLL)
      .toStrictEqual(["half:focus-obscured:certain"]);
  });

  it("ignores a header that does not paint", async () => {
    const current = await run(
      '<header style="position: fixed; top: 0; left: 0; right: 0; height: 120px"></header><button id="under" style="margin-top: 30px">under</button>',
      "aa"
    );

    await tabThrough(1);

    expect(findings(current)).toStrictEqual([]);
  });
});
