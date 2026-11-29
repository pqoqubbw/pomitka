import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { playwright } from "@vitest/browser-playwright";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";

import { ORACLE_FILE } from "./scripts/shared.ts";

const ALL = ["chromium", "firefox", "webkit"] as const;

const BROWSERS = ALL.filter((name) =>
  (process.env.POMITKA_BROWSERS ?? ALL.join(",")).split(",").includes(name)
);

const TESTS = "packages/pomitka/test";

const FOCUS_FILE = /^(?:focus.*|live-2|review)\.browser\.test\.ts$/u;

const FOCUS = readdirSync(path.join(import.meta.dirname, TESTS))
  .filter((name) => FOCUS_FILE.test(name))
  .toSorted()
  .map((name) => `${TESTS}/${name}`);

const ORACLES = readdirSync(path.join(import.meta.dirname, TESTS))
  .filter((name) => ORACLE_FILE.test(name))
  .toSorted()
  .map((name) => `${TESTS}/${name}`);

const BENCH = ["packages/*/test/*-bench.browser.test.ts"];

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

const HELD_IMAGE = /^\/__pomitka\/(?<verb>hold|release)\/(?<key>[\w-]+)$/u;

const HELD_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="16"></svg>';

const serveHeld = (response: ServerResponse): void => {
  response.setHeader("content-type", "image/svg+xml");
  response.setHeader("cache-control", "no-store");
  response.end(HELD_SVG);
};

const heldImages = (): Plugin => {
  const held = new Map<string, ServerResponse>();
  const released = new Set<string>();

  return {
    configureServer: (server) => {
      server.middlewares.use((request, response, next) => {
        const { key = "", verb } =
          HELD_IMAGE.exec(request.url ?? "")?.groups ?? {};

        if (verb === "hold") {
          if (released.delete(key)) {
            serveHeld(response);
          } else {
            held.set(key, response);
          }

          return;
        }

        if (verb !== "release") {
          next();

          return;
        }

        const image = held.get(key);

        held.delete(key);

        if (image) {
          serveHeld(image);
        } else {
          released.add(key);
        }

        response.end();
      });
    },
    name: "held-images",
  };
};

const CHROMIUM_ARGS = ["--js-flags=--expose-gc"];

type Step =
  | readonly ["move", number, number, number?]
  | readonly ["down" | "up"]
  | readonly ["press", string]
  | readonly ["wait", number];

const pointer: BrowserCommand<[readonly Step[]]> = async (context, steps) => {
  if (context.provider.name !== "playwright") {
    throw new Error("pointer needs playwright");
  }

  const frame = await context.frame();
  const element = await frame.frameElement();
  const box = await element.boundingBox();
  const width = await frame.evaluate(() => innerWidth);
  const scale = (box?.width ?? width) / width;
  const { keyboard, mouse } = context.page;

  const run = async (step: Step): Promise<void> => {
    if (step[0] === "move") {
      await mouse.move(
        (box?.x ?? 0) + step[1] * scale,
        (box?.y ?? 0) + step[2] * scale,
        { steps: step[3] ?? 1 }
      );
    } else if (step[0] === "down") {
      await mouse.down();
    } else if (step[0] === "up") {
      await mouse.up();
    } else if (step[0] === "press") {
      await keyboard.press(step[1]);
    } else {
      await sleep(step[1]);
    }
  };

  const from = async (index: number): Promise<void> => {
    const step = steps[index];

    if (step !== undefined) {
      await run(step);
      await from(index + 1);
    }
  };

  await from(0);
};

const media: BrowserCommand<[{ forcedColors: "active" | "none" }]> = async (
  context,
  options
) => {
  if (context.provider.name !== "playwright") {
    throw new Error("media needs playwright");
  }

  await context.page.emulateMedia(options);
};

const PARALLEL_FOCUS = BROWSERS.filter((browser) => browser !== "firefox");
const SOLO_FOCUS = BROWSERS.filter((browser) => browser === "firefox");

const browserOptions = (
  engines: readonly (typeof ALL)[number][] = BROWSERS
) => ({
  commands: { media, pointer },
  enabled: true,
  headless: true,
  instances: engines.map((browser) =>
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
  POMITKA_BENCH: JSON.stringify(process.env.POMITKA_BENCH ?? ""),
  POMITKA_ONLY_RULES: JSON.stringify(process.env.POMITKA_ONLY_RULES ?? ""),
};

const SCAN = {
  entries: ["**/*.html", "!packages/*/test/{act,axe,gds,ibm,wpt}/**"],
};

const source = () =>
  SOURCE === undefined
    ? { define: ONLY_RULES, optimizeDeps: SCAN }
    : {
        define: ONLY_RULES,
        optimizeDeps: SCAN,
        resolve: {
          alias: [{ find: /^\.\.\/src(?=\/|$)/u, replacement: SOURCE }],
        },
        server: { fs: { allow: [SOURCE, import.meta.dirname] } },
      };

const config = defineConfig({
  test: {
    maxWorkers: Number(process.env.POMITKA_WORKERS ?? 6),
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
        plugins: [heldImages()],
        test: {
          browser: browserOptions(),
          exclude: [...FOCUS, ...ORACLES, ...BENCH, "**/node_modules/**"],
          include: ["packages/*/test/**/*.browser.test.ts"],
          name: "browser",
        },
      },
      ...(PARALLEL_FOCUS.length > 0
        ? [
            {
              ...source(),
              test: {
                browser: browserOptions(PARALLEL_FOCUS),
                include: FOCUS,
                name: "focus",
              },
            },
          ]
        : []),
      ...(SOLO_FOCUS.length > 0
        ? FOCUS.map((file) => ({
            ...source(),
            test: {
              browser: browserOptions(SOLO_FOCUS),
              include: [file],
              name: `focus-alone-${path.basename(file, ".browser.test.ts")}`,
            },
          }))
        : []),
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
      {
        ...source(),
        test: {
          browser: browserOptions(),
          fileParallelism: false,
          include: BENCH,
          name: "bench",
        },
      },
    ],
  },
});

export default config;
