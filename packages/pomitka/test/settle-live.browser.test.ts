import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src/instance";
import type { Instance } from "../src/instance";
import { skipLink } from "../src/rules/skip-link";
import { target } from "../src/rules/target";
import type { LiveContext } from "../src/types";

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
const stops: (() => void)[] = [];
const RELEASE_POLL = { interval: 50, timeout: 4000 };

type Holds = { open: number; taken: number };

const watchIn = (doc: Document): Holds => {
  const holds: Holds = { open: 0, taken: 0 };
  const ctx = {
    byId: (_el: Element, id: string) => doc.querySelector(`#${id}`),
    doc,
    guard:
      <A extends unknown[]>(handler: (...args: A) => unknown) =>
      (...args: A): void => {
        void handler(...args);
      },
    hold: () => {
      let open = true;

      holds.open += 1;
      holds.taken += 1;

      return () => {
        if (open) {
          open = false;
          holds.open -= 1;
        }
      };
    },
    isOwn: () => false,
    report: () => null,
    win: doc.defaultView ?? window,
  } as unknown as LiveContext;

  stops.push(skipLink.watch?.(ctx) ?? (() => null));

  return holds;
};

const mutated = async (root: Node, change: () => void): Promise<void> => {
  await new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      observer.disconnect();
      resolve();
    });

    observer.observe(root, {
      attributes: true,
      childList: true,
      subtree: true,
    });

    change();
  });
};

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

    for (const stop of stops.splice(0)) {
      stop();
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

  it("waits for a link with a missing target that the app renders after start", async () => {
    const instance = createPomitka({ rules: [skipLink] });

    live.push(instance);

    setTimeout(() => {
      document.body.innerHTML = '<main><a href="#nope">Jump</a></main>';
    }, 0);

    const quiet = await instance.settled(SETTLE_MS);

    expect({
      missing: instance.issues().map((issue) => issue.rule),
      quiet,
    }).toStrictEqual({ missing: ["skip-link-target"], quiet: true });
  });

  it("lets settled go within its window when the page never loads", async () => {
    const frame = document.createElement("iframe");

    document.body.append(frame);

    const doc = frame.contentDocument;

    if (doc === null) {
      throw new Error("frame has no document");
    }

    doc.open();

    const link = doc.createElement("a");

    link.href = "#nope";
    link.textContent = "Jump";
    doc.append(doc.createElement("html"));
    doc.documentElement.append(link);

    try {
      const holds = watchIn(doc);
      const state = doc.readyState;

      await expect.poll(() => holds.open, RELEASE_POLL).toBe(0);

      expect({ state, taken: holds.taken }).toStrictEqual({
        state: "loading",
        taken: 1,
      });
    } finally {
      doc.close();
    }
  });

  it("holds nothing for links that need no wait", async () => {
    document.body.innerHTML =
      '<a href="#">Top</a><a href="#top">Back</a><a href="#here">Here</a><h2 id="here">Here</h2><a href="#/route">Route</a>';

    const holds = watchIn(document);

    await mutated(document.body, () => {
      document.body.insertAdjacentHTML(
        "beforeend",
        '<a href="#later">Later</a><p id="later">Later</p>'
      );
    });

    expect(holds).toStrictEqual({ open: 0, taken: 0 });
  });
});
