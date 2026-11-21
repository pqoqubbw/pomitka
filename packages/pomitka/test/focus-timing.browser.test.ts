import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { routeTitle } from "../src/rules/route-title";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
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

const findings = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.rule}:${issue.tier}`)
    .toSorted();

const startUrl = location.href;
const startTitle = document.title;

const ROUTE = (url: string, heading: string, title = ""): string =>
  `history.pushState(null, '', '${url}'); document.getElementById('heading').textContent = '${heading}';${title}`;

let engine: Engine | null = null;

const run = async (html: string, rules: readonly Rule[]): Promise<Engine> => {
  document.body.innerHTML = html;
  engine = await audit("aa", rules);

  return engine;
};

const clickOn = async (selector: string, ms = 1800): Promise<void> => {
  await userEvent.click(element(selector));
  await pause(ms);
};

describe("live timing and route checks", () => {
  beforeEach(async () => {
    await parkPointer();
  });

  afterEach(() => {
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

        await clickOn("#go");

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

        expect(findings(current)).toStrictEqual([]);
      },
      LONG
    );
  });
});
