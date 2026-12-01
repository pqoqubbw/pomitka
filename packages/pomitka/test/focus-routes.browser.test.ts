import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { wait } from "../src/live/keyboard";
import { consistentHelp } from "../src/rules/consistent-help";
import { consistentIdentification } from "../src/rules/consistent-identification";
import { consistentNavigation } from "../src/rules/consistent-navigation";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const CALM_MS = 400;
const LATE_MS = 1000;
const MARGIN_MS = 50;
const ROUTE_MS = CALM_MS + LATE_MS + MARGIN_MS;
const LONG = 60_000;

const startUrl = location.href;

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const pages = new Map<string, string>();

const show = (path: string): void => {
  history.pushState(null, "", path);
  element("#app").innerHTML = pages.get(path) ?? "";
};

const onClick = (event: MouseEvent): void => {
  const link = (event.target as Element).closest("a[href]");
  const path = link?.getAttribute("href") ?? "";

  if (pages.has(path)) {
    event.preventDefault();
    show(path);
  }
};

const LINK = ([href, name]: readonly [string, string]): string =>
  `<a href="${href}">${name}</a>`;

const NAV = (
  links: readonly (readonly [string, string])[],
  extra = ""
): string => `<nav aria-label="main"${extra}>${links.map(LINK).join("")}</nav>`;

const MAIN: readonly (readonly [string, string])[] = [
  ["/app", "home"],
  ["/app/docs", "docs"],
  ["/app/blog", "blog"],
  ["/app/pricing", "pricing"],
  ["/app/about", "about"],
];

let engine: Engine | null = null;

const run = async (
  start: string,
  routes: Record<string, string>,
  rules: readonly Rule[]
): Promise<Engine> => {
  for (const [path, html] of Object.entries(routes)) {
    pages.set(path, html);
  }

  document.body.innerHTML = '<section id="app"></section>';
  show(start);
  engine = await audit("aa", rules);

  return engine;
};

const go = async (selector: string): Promise<void> => {
  await userEvent.click(element(selector));
  await wait(ROUTE_MS);
  await engine?.flushNow();
};

describe("live consistency across routes", () => {
  beforeEach(async () => {
    await parkPointer();
    document.addEventListener("click", onClick);
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    pages.clear();
    document.removeEventListener("click", onClick);
    document.body.replaceChildren();
    history.replaceState(null, "", startUrl);
  });

  describe("consistent navigation", () => {
    it(
      "reviews a repeated nav whose links change order",
      async () => {
        const current = await run(
          "/app",
          {
            "/app": `<header>${NAV(MAIN)}</header><main><h1>home</h1></main>`,
            "/app/docs": `<header>${NAV(
              [MAIN[0], MAIN[2], MAIN[1], MAIN[3], MAIN[4]].filter(
                (link) => link !== undefined
              ),
              ' data-expect="consistent-navigation:review"'
            )}</header><main><h1>docs</h1></main>`,
          },
          [consistentNavigation]
        );

        await go('a[href="/app/docs"]');

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );

    it(
      "stays quiet on added links, current markers, breadcrumbs and page menus",
      async () => {
        const current = await run(
          "/app",
          {
            "/app": `<header>${NAV(MAIN)}</header><nav aria-label="breadcrumb"><a href="/app">home</a></nav><main><h1>home</h1><nav aria-label="on this page"><a href="#a">a</a><a href="/app/x">x</a></nav></main>`,
            "/app/docs": `<header><nav aria-label="main"><a href="/app">home</a><a href="/app/docs" aria-current="page">docs</a><a href="/app/changelog">changelog</a><a href="/app/blog">blog</a><a href="/app/pricing">pricing</a><a href="/app/about">about</a></nav></header><nav aria-label="breadcrumb"><a href="/app/docs">docs</a><a href="/app">home</a></nav><main><h1>docs</h1><nav aria-label="on this page"><a href="/app/y">y</a><a href="/app/x">x</a></nav></main>`,
          },
          [consistentNavigation]
        );

        await go('a[href="/app/docs"]');

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);

        expect(current.issues.size).toBe(0);
      },
      LONG
    );
  });

  describe("consistent identification", () => {
    it(
      "reviews a repeated link whose name changes",
      async () => {
        const current = await run(
          "/app",
          {
            "/app": `<header>${NAV(MAIN)}<a href="/app/search">search</a><a href="/app/cart">cart (2)</a><a href="/app/news" aria-hidden="true" tabindex="-1">read</a><a href="/app"><img src="data:," alt="acme home"></a></header><main><h1>home</h1><a href="/app/docs" id="go">read the docs</a></main><footer><a href="/app/legal">terms</a></footer>`,
            "/app/docs": `<header>${NAV(MAIN)}<a href="/app/search" data-expect="consistent-identification:review">find</a><a href="/app/cart">cart (3)</a><a href="/app/news" aria-hidden="true" tabindex="-1">latest</a><a href="/app">home</a></header><main><h1>docs</h1><a href="/app/pricing">see plans</a></main><footer><a href="/app/legal">terms of use</a></footer>`,
          },
          [consistentIdentification]
        );

        await go("#go");

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );
  });

  describe("consistent help", () => {
    it(
      "reviews help that moves to another part of the page",
      async () => {
        const current = await run(
          "/app",
          {
            "/app": `<header>${NAV(MAIN)}<a href="/app/contact">contact us</a><a href="mailto:hi@acme.dev">email</a></header><main><h1>home</h1><a href="/app/docs" id="go">docs</a></main><footer><a href="/app/legal">terms</a><a href="/app/help">help center</a></footer>`,
            "/app/docs": `<header>${NAV(MAIN)}<a href="mailto:hi@acme.dev">email</a></header><main><h1>docs</h1><a href="/app/help">help center</a></main><footer><a href="/app/legal">terms</a><a href="/app/contact" data-expect="consistent-help:review">contact us</a><a href="/app/help">help center</a></footer>`,
          },
          [consistentHelp]
        );

        await go("#go");

        await expect
          .poll(() => mismatches(current, "aa"), POLL)
          .toStrictEqual([]);
      },
      LONG
    );
  });
});
