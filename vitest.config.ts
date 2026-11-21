import { readFile } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import path from "node:path";

import { playwright } from "@vitest/browser-playwright";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

const ALL = ["chromium", "firefox", "webkit"] as const;

const BROWSERS = ALL.filter((name) =>
  (process.env.POMITKA_BROWSERS ?? ALL.join(",")).split(",").includes(name)
);

const FOCUS = [
  "packages/*/test/focus*.browser.test.ts",
  "packages/*/test/live-2.browser.test.ts",
  "packages/*/test/review.browser.test.ts",
];

const ORACLES = [
  "packages/*/test/act.browser.test.ts",
  "packages/*/test/act-all-*.browser.test.ts",
  "packages/*/test/axe.browser.test.ts",
  "packages/*/test/gds.browser.test.ts",
  "packages/*/test/ibm.browser.test.ts",
  "packages/*/test/wpt.browser.test.ts",
  "packages/*/test/contrast-oracle.browser.test.ts",
  "packages/*/test/non-text-contrast-oracle.browser.test.ts",
  "packages/*/test/colour-oracle.browser.test.ts",
];

const FIXTURE_PAGES =
  /^\/packages\/pomitka\/test\/(?:act|axe|gds|ibm|wpt)\/[^?#]*\.html$/u;

const serveRaw = async (
  file: string,
  response: ServerResponse,
  next: () => void
): Promise<void> => {
  const html = await readFile(file).catch(() => null);

  if (html === null) {
    next();
    return;
  }

  response.setHeader("content-type", "text/html; charset=utf-8");
  response.end(html);
};

const untouchedFixtures = (): Plugin => ({
  configureServer: (server) => {
    server.middlewares.use((request, response, next) => {
      const url = decodeURIComponent(
        (request.url ?? "").split(/[?#]/u)[0] ?? ""
      );

      if (!FIXTURE_PAGES.test(url) || url.includes("..")) {
        next();

        return;
      }

      void serveRaw(path.join(server.config.root, url), response, next);
    });
  },
  name: "untouched-fixtures",
});

const CHROMIUM_ARGS = ["--js-flags=--expose-gc"];

const browserOptions = () => ({
  enabled: true,
  headless: true,
  instances: BROWSERS.map((browser) =>
    browser === "chromium"
      ? {
          browser,
          provider: playwright({ launchOptions: { args: CHROMIUM_ARGS } }),
        }
      : { browser }
  ),
  provider: playwright(),
});

const SOURCE = process.env.POMITKA_SRC;

const ONLY_RULES = {
  POMITKA_ONLY_RULES: JSON.stringify(process.env.POMITKA_ONLY_RULES ?? ""),
};

const source = () =>
  SOURCE === undefined
    ? { define: ONLY_RULES }
    : {
        define: ONLY_RULES,
        resolve: {
          alias: [{ find: /^\.\.\/src(?=\/|$)/u, replacement: SOURCE }],
        },
        server: { fs: { allow: [SOURCE, import.meta.dirname] } },
      };

const config = defineConfig({
  test: {
    maxWorkers: Number(process.env.POMITKA_WORKERS ?? 3),
    projects: [
      {
        test: {
          environment: "node",
          exclude: ["**/*.browser.test.ts", "**/node_modules/**"],
          include: ["packages/*/test/**/*.test.ts", "apps/*/test/**/*.test.ts"],
          name: "unit",
        },
      },
      {
        ...source(),
        test: {
          browser: browserOptions(),
          exclude: [...FOCUS, ...ORACLES, "**/node_modules/**"],
          include: ["packages/*/test/**/*.browser.test.ts"],
          name: "browser",
        },
      },
      {
        ...source(),
        test: {
          browser: browserOptions(),
          fileParallelism: false,
          include: FOCUS,
          name: "focus",
        },
      },
      {
        ...source(),
        plugins: [untouchedFixtures()],
        test: {
          browser: browserOptions(),
          fileParallelism: false,
          include: ORACLES,
          name: "oracle",
        },
      },
    ],
  },
});

export default config;
