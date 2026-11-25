import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { routeTitle } from "../src/rules/route-title";
import { timedRedirect } from "../src/rules/timed-redirect";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const LONG = 60_000;
const MARGIN_MS = 50;
const CALM_MS = 400;
const LATE_MS = 1000;
const ROUTE_MS = CALM_MS + LATE_MS + MARGIN_MS;
const NETWORK_CHECK_MS = 100;
const LAST_TIMER_MS = 1800;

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

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id || issue.el.localName}:${issue.rule}:${issue.tier}`
    )
    .toSorted();

const startUrl = location.href;
const startTitle = document.title;

const ROUTE = (url: string, heading: string, title = ""): string =>
  `history.pushState(null, '', '${url}'); document.getElementById('heading').textContent = '${heading}';${title}`;

const timers: number[] = [];

const later = (ms: number, task: () => void): void => {
  timers.push(window.setTimeout(task, ms));
};

const attempts: string[] = [];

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

const clickOn = async (selector: string): Promise<void> => {
  await userEvent.click(element(selector));
  await pause(ROUTE_MS);
};

describe("live timing and route checks", () => {
  beforeEach(async () => {
    await parkPointer();
    window.navigation.addEventListener("navigate", guard);
  });

  afterEach(() => {
    for (const id of timers) {
      clearTimeout(id);
      clearInterval(id);
    }

    timers.length = 0;
    attempts.length = 0;
    window.navigation.removeEventListener("navigate", guard);
    document.head.querySelector("style[data-test]")?.remove();
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    history.replaceState(null, "", startUrl);
    document.title = startTitle;
  });

  describe("route title", () => {
    it(
      "asks about a route whose heading changes but whose title does not",
      async () => {
        document.title = "acme";

        const current = await run(
          `<h1 id="heading">home</h1>
           <button id="go" onclick="${ROUTE("/docs/install", "install")}">install</button>`,
          [routeTitle]
        );

        await userEvent.click(element("#go"));

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["heading:route-title:review"]);
      },
      LONG
    );

    it(
      "stays quiet when the title follows, or the route is a hash, query or tab",
      async () => {
        document.title = "acme";

        const current = await run(
          `<h1 id="heading">home</h1>
           <button id="sync" onclick="${ROUTE("/docs/a", "page a", "document.title = 'page a | acme';")}">a</button>
           <button id="late" onclick="${ROUTE("/docs/b", "page b", "setTimeout(() => { document.title = 'page b | acme'; }, 500);")}">b</button>
           <button id="hash" onclick="${ROUTE("#faq", "faq")}">faq</button>
           <button id="query" onclick="${ROUTE("?page=2", "results page 2")}">next</button>
           <button id="tab" onclick="history.pushState(null, '', '/settings/billing')">billing</button>
           <button id="same" onclick="${ROUTE("/settings/team", "results page 2")}">team</button>`,
          [routeTitle]
        );

        for (const id of [
          "#sync",
          "#late",
          "#hash",
          "#query",
          "#tab",
          "#same",
        ]) {
          await clickOn(id);
        }

        await current.flushNow();

        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });

  describe("timed redirect", () => {
    it(
      "asks about a script that moves the page on by itself",
      async () => {
        performance.clearResourceTimings();

        const current = await run("<p>your session ends soon</p>", [
          timedRedirect,
        ]);

        later(1500, () => {
          location.href = "/expired";
        });

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["html:timed-redirect:review"]);

        expect(attempts).toStrictEqual(["/expired"]);
      },
      LONG
    );

    it(
      "asks about a client route that changes by itself",
      async () => {
        performance.clearResourceTimings();

        const current = await run("<p>step one</p>", [timedRedirect]);

        later(1500, () => {
          history.pushState(null, "", "/step-two");
        });

        await expect
          .poll(() => findings(current), POLL)
          .toStrictEqual(["html:timed-redirect:review"]);
      },
      LONG
    );

    it(
      "stays quiet after a click, a response, a hash or a filter",
      async () => {
        performance.clearResourceTimings();

        const current = await run(
          `<button id="save" onclick="setTimeout(() => { location.href = '/saved' }, 600)">save</button>`,
          [timedRedirect]
        );

        const began = performance.now();

        later(1200, () => {
          void fetch(location.href).then(() => {
            location.href = "/after-fetch";

            return null;
          });
        });

        later(1400, () => {
          location.hash = "#later";
        });

        later(1600, () => {
          history.pushState(null, "", "?page=2");
        });

        later(LAST_TIMER_MS, () => {
          history.replaceState(null, "", location.pathname);
        });

        await expect.poll(() => attempts, POLL).toStrictEqual(["/after-fetch"]);

        await pause(
          Math.max(began + LAST_TIMER_MS - performance.now(), 0) +
            NETWORK_CHECK_MS +
            MARGIN_MS
        );

        await userEvent.click(element("#save"));

        await expect
          .poll(() => attempts, POLL)
          .toStrictEqual(["/after-fetch", "/saved"]);

        await pause(NETWORK_CHECK_MS + MARGIN_MS);
        await current.flushNow();

        expect(attempts).toStrictEqual(["/after-fetch", "/saved"]);
        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });
});
