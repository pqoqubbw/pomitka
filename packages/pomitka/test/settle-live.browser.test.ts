import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src/instance";
import type { Instance } from "../src/instance";
import { skipLink } from "../src/rules/skip-link";
import { target } from "../src/rules/target";

const SETTLE_MS = 6000;
const ROWS = 30;

const INBOX = `<main>
  <a href="#missing-a">Archive</a>
  <div id="inbox" style="height: 200px; overflow: auto">
    ${Array.from({ length: ROWS }, (_, index) => `<div style="display: flex; height: 44px; align-items: center"><span style="flex: 1">Row ${index}</span><button type="button" aria-label="star" style="width: 20px; height: 20px">*</button></div>`).join("")}
  </div>
  <a href="#missing-b">Labels</a>
</main>`;

const live: Instance[] = [];

const keysOf = (instance: Instance): string[] =>
  instance
    .issues()
    .map((issue) => issue.key)
    .toSorted();

const scrollTo = async (scroller: Element, top: number): Promise<void> => {
  const done = new Promise<void>((resolve) => {
    scroller.addEventListener(
      "scroll",
      () => {
        resolve();
      },
      { once: true }
    );
  });

  scroller.scrollTop = top;
  await done;
};

describe("settled with live rules", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("waits for missing link targets, so scrolling a list changes no finding", async () => {
    document.body.innerHTML = INBOX;

    const scroller = document.querySelector("#inbox");
    const instance = createPomitka({ rules: [skipLink, target] });

    live.push(instance);

    const quiet = [await instance.settled(SETTLE_MS)];
    const atLoad = keysOf(instance);
    const missing = instance
      .issues()
      .filter((issue) => issue.rule === "skip-link-target").length;

    if (scroller === null) {
      throw new Error("fixture has no scroller");
    }

    await scrollTo(scroller, scroller.scrollHeight);
    quiet.push(await instance.settled(SETTLE_MS));

    const scrolled = keysOf(instance);

    await scrollTo(scroller, 0);
    quiet.push(await instance.settled(SETTLE_MS));

    expect({ back: keysOf(instance), missing, quiet, scrolled }).toStrictEqual({
      back: atLoad,
      missing: 2,
      quiet: [true, true, true],
      scrolled: atLoad,
    });
  });
});
