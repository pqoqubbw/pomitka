import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { playwright } from "@vitest/browser-playwright";
import type { CDPSession } from "playwright";
import { rolldown } from "rolldown";
import type { PluginContext } from "rolldown";
import type { Plugin, ServerOptions } from "vite";
import { configDefaults, defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";

import { ORACLE_FILE } from "./scripts/shared.ts";
import { hygiene } from "./scripts/test-hygiene.ts";

const ALL = ["chromium", "firefox", "webkit"] as const;

const BROWSERS = ALL.filter((name) =>
  (process.env.POMITKA_BROWSERS ?? ALL.join(",")).split(",").includes(name)
);

const TESTS = "packages/pomitka/test";

const WORKERS = 6;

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

const INVARIANCE_ALL = ["packages/*/test/invariance-all-*.browser.test.ts"];

const FIXTURE_FILES =
  /^\/packages\/pomitka\/test\/(?:act|apg|axe|drawings|gds|ibm|wpt)\/[^?#]+$/u;

const FIXTURE_TYPES: Readonly<Record<string, string>> = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".htm": "text/html; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jfif": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".vtt": "text/vtt; charset=utf-8",
  ".webm": "video/webm",
  ".xhtml": "application/xhtml+xml",
  ".xml": "application/xml",
};

const serveRaw = async (
  file: string,
  response: ServerResponse,
  next: () => void
): Promise<void> => {
  const body = await readFile(file).catch(() => null);

  if (body === null) {
    next();
    return;
  }

  const type = FIXTURE_TYPES[path.extname(file).toLowerCase()];

  if (type !== undefined) {
    response.setHeader("content-type", type);
  }

  response.end(body);
};

const untouchedFixtures = (): Plugin => ({
  configureServer: (server) => {
    server.middlewares.use((request, response, next) => {
      const [pathname = "", query = ""] = (request.url ?? "").split(/[?#]/u);
      const url = decodeURIComponent(pathname);
      const imported = new URLSearchParams(query).has("import");

      if (imported || !FIXTURE_FILES.test(url) || url.includes("..")) {
        next();

        return;
      }

      void serveRaw(path.join(server.config.root, url), response, next);
    });
  },
  name: "untouched-fixtures",
});

const HELD_IMAGE =
  /^\/__pomitka\/(?<verb>hold|open|release|flaky|fickle|reset)\/(?<key>[\w-]+)$/u;

const HELD_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="16"></svg>';

const FLAKY_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="16"><rect width="40" height="16"/></svg>';

const HELD_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAADklEQVR4nGMQQQIMxHEAYbQDwV99vVMAAAAASUVORK5CYII=",
  "base64"
);

const STRIPED_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAUAAAABQCAIAAADnUzvSAAAAyklEQVR42u3YQQkAAAgEQUPYP6MRTCGizEQQ9nFGAmeFE4CAAQEDAgYBAwIGBAwIGAQMCBgQMAgYEDAgYEDAIGBAwMBAwAWcJWAQMLASsBUBnliAgAEBg4ABAQMCBgQMAgYEDAgYBAwIGBAwIGAQMCBgQMCAgEHAgIABAYOAAQEDAgYEDAIGBAwIGBAwCBgQMCBgEDAgYEDAgIBBwICAAQGDgAEBAwIGBAwCBgQMCBgQMAgYEDAgYBAwIGBAwICAQcCAgAEBAwKGDxomYhzw2Fv5WwAAAABJRU5ErkJggg==",
  "base64"
);

const BLACK_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAADElEQVR4nGNgIB0AAAA0AAF2Xq7DAAAAAElFTkSuQmCC",
  "base64"
);

const WHITE_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAD0lEQVR4nGP4jwQYiOMAANuQL9FuRbCyAAAAAElFTkSuQmCC",
  "base64"
);

const GLASS_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR42mMoLy+fiYwZSBcAADkQH+G08isiAAAAAElFTkSuQmCC",
  "base64"
);

const CLEAR_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAADElEQVR42mNgoBwAAABEAAHpHptRAAAAAElFTkSuQmCC",
  "base64"
);

const PNGS: ReadonlyMap<string, Buffer> = new Map([
  ["clear", CLEAR_PNG],
  ["glass", GLASS_PNG],
  ["striped", STRIPED_PNG],
  ["undated", STRIPED_PNG],
]);

const pngFor = (key: string): Buffer =>
  PNGS.get(/-(?<name>[a-z]+)-png$/u.exec(key)?.groups?.name ?? "") ?? HELD_PNG;

const LASTING = "public, max-age=31536000";

const DATED = "Wed, 01 Jan 2020 00:00:00 GMT";

const serveFickle = (
  response: ServerResponse,
  { key, shared, tries }: { key: string; shared: boolean; tries: number }
): void => {
  const rolling = key.endsWith("-rolling");
  const turning = rolling || key.endsWith("-turning");
  const white = shared && (!turning || tries % 2 === 1);

  response.setHeader("content-type", "image/png");

  if (key.endsWith("-shifting")) {
    response.setHeader("cache-control", "no-cache");
    response.setHeader("access-control-allow-origin", "*");
    response.end(tries === 1 ? WHITE_PNG : BLACK_PNG);

    return;
  }

  response.setHeader("cache-control", rolling ? LASTING : "no-store");

  if (shared) {
    response.setHeader("access-control-allow-origin", "*");
  }

  if (turning && !rolling) {
    response.setHeader("last-modified", DATED);
  } else if (key.endsWith("-fresh")) {
    response.setHeader("last-modified", new Date().toUTCString());
  }

  response.end(white ? WHITE_PNG : BLACK_PNG);
};

const serveHeld = (
  response: ServerResponse,
  svg = HELD_SVG,
  key = ""
): void => {
  const png = key.endsWith("-png");
  const lasting = key.endsWith("-lasting-png");

  response.setHeader("content-type", png ? "image/png" : "image/svg+xml");

  if (key.endsWith("-undated-png")) {
    response.end(pngFor(key));

    return;
  }

  response.setHeader("cache-control", lasting ? LASTING : "no-store");

  if (png) {
    if (!lasting) {
      response.setHeader("last-modified", DATED);
    }

    response.end(pngFor(key));
  } else {
    response.end(svg);
  }
};

const keyFor = ({ headers }: IncomingMessage, name: string): string => {
  const copied =
    name.endsWith("-late-striped-png") &&
    headers.origin !== undefined &&
    headers.accept?.startsWith("image/") === true;

  return `${headers["user-agent"] ?? ""} ${copied ? "copy-" : ""}${name}`;
};

const openCount = (waiting: readonly ServerResponse[] = []): string =>
  String(waiting.filter(({ closed }) => !closed).length);

const heldImages = (): Plugin => {
  const held = new Map<string, ServerResponse[]>();
  const released = new Set<string>();
  const tries = new Map<string, number>();
  const reset = (prefix: string): void => {
    for (const [waitingKey, waiting] of held) {
      if (waitingKey.startsWith(prefix)) {
        for (const image of waiting) {
          serveHeld(image, HELD_SVG, waitingKey);
        }

        held.delete(waitingKey);
      }
    }

    for (const done of [...released, ...tries.keys()]) {
      if (done.startsWith(prefix)) {
        released.delete(done);
        tries.delete(done);
      }
    }
  };

  return {
    configureServer: (server) => {
      server.middlewares.use((request, response, next) => {
        const { key: name = "", verb } =
          HELD_IMAGE.exec(request.url ?? "")?.groups ?? {};
        const key = keyFor(request, name);

        if (verb === "flaky") {
          const image = request.headers["sec-fetch-dest"] === "image";
          const count = (tries.get(key) ?? 0) + Number(image);

          tries.set(key, count);

          if (!image || count === 2) {
            response.statusCode = 503;
            response.end();
          } else {
            serveHeld(response, FLAKY_SVG);
          }

          return;
        }

        if (verb === "fickle") {
          const shared = request.headers.origin !== undefined;
          const counts = shared || key.endsWith("-shifting");
          const count = (tries.get(key) ?? 0) + Number(counts);

          tries.set(key, count);
          serveFickle(response, { key, shared, tries: count });

          return;
        }

        if (verb === "hold") {
          if (released.has(key)) {
            serveHeld(response, HELD_SVG, key);
          } else {
            held.set(key, [...(held.get(key) ?? []), response]);
          }

          return;
        }

        if (verb === "open") {
          response.end(openCount(held.get(key)));

          return;
        }

        if (verb === "reset") {
          reset(key);
          response.end();

          return;
        }

        if (verb !== "release") {
          next();

          return;
        }

        for (const image of held.get(key) ?? []) {
          serveHeld(image, HELD_SVG, key);
        }

        held.delete(key);
        released.add(key);
        response.end();
      });
    },
    name: "held-images",
  };
};

const CHROMIUM_ARGS = ["--js-flags=--expose-gc", "--mute-audio"];

const FIREFOX_PREFS = { "media.volume_scale": "0.0" };

type Step =
  | readonly ["move", number, number, number?]
  | readonly ["down" | "up"]
  | readonly ["press", string]
  | readonly ["wait", number];

const placeOf = async (
  context: Parameters<BrowserCommand>[0],
  tries = 3
): Promise<{
  box: { height: number; width: number; x: number; y: number } | null;
  width: number;
}> => {
  try {
    const frame = await context.frame();
    const element = await frame.frameElement();

    return {
      box: await element.boundingBox(),
      width: await frame.evaluate(() => innerWidth),
    };
  } catch (error) {
    if (tries > 1 && String(error).includes("detached")) {
      return await placeOf(context, tries - 1);
    }

    throw error;
  }
};

const pointer: BrowserCommand<[readonly Step[]]> = async (context, steps) => {
  if (context.provider.name !== "playwright") {
    throw new Error("pointer needs playwright");
  }

  const { box, width } = await placeOf(context);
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

const TOUCH_SESSIONS = new WeakMap<object, CDPSession>();

type TouchStep = readonly ["start", number, number] | readonly ["end"];

const touch: BrowserCommand<[readonly TouchStep[]]> = async (
  context,
  steps
) => {
  if (context.provider.name !== "playwright") {
    throw new Error("touch needs playwright");
  }

  const { box, width } = await placeOf(context);
  const scale = (box?.width ?? width) / width;
  const session =
    TOUCH_SESSIONS.get(context.page) ??
    (await context.page.context().newCDPSession(context.page));

  TOUCH_SESSIONS.set(context.page, session);

  const run = async (index: number): Promise<void> => {
    const step = steps[index];

    if (step === undefined) {
      return;
    }

    await session.send("Input.dispatchTouchEvent", {
      touchPoints:
        step[0] === "end"
          ? []
          : [
              {
                x: (box?.x ?? 0) + step[1] * scale,
                y: (box?.y ?? 0) + step[2] * scale,
              },
            ],
      type: step[0] === "start" ? "touchStart" : "touchEnd",
    });
    await run(index + 1);
  };

  await run(0);
};

const media: BrowserCommand<
  [{ colorScheme?: "light" | "dark" | null; forcedColors?: "active" | "none" }]
> = async (context, options) => {
  if (context.provider.name !== "playwright") {
    throw new Error("media needs playwright");
  }

  await context.page.emulateMedia(options);
};

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const external = (url: URL): boolean =>
  (url.protocol === "http:" || url.protocol === "https:") &&
  !LOCAL_HOSTS.has(url.hostname);

const OFFLINE = new WeakSet<object>();

const offline: BrowserCommand = async (context) => {
  if (context.provider.name !== "playwright") {
    throw new Error("offline needs playwright");
  }

  if (OFFLINE.has(context.page)) {
    return;
  }

  OFFLINE.add(context.page);
  await context.page.route(external, async (route) => {
    await route.fulfill({ status: 204 });
  });
};

const PARALLEL_FOCUS = BROWSERS.filter((browser) => browser !== "firefox");
const SOLO_FOCUS = BROWSERS.filter((browser) => browser === "firefox");

const LAUNCH = {
  chromium: { args: CHROMIUM_ARGS },
  firefox: { firefoxUserPrefs: FIREFOX_PREFS },
  webkit: {},
};

const browserOptions = (
  engines: readonly (typeof ALL)[number][] = BROWSERS
) => ({
  commands: { media, offline, pointer, touch },
  enabled: true,
  headless: true,
  instances: engines.map((browser) => ({
    browser,
    provider: playwright({ launchOptions: LAUNCH[browser] }),
  })),
  provider: playwright(),
});

const SOURCE = process.env.POMITKA_SRC;

const ONLY_RULES = {
  POMITKA_BENCH: JSON.stringify(process.env.POMITKA_BENCH ?? ""),
  POMITKA_ONLY_RULES: JSON.stringify(process.env.POMITKA_ONLY_RULES ?? ""),
};

const SCAN = {
  entries: ["**/*.html", "!packages/*/test/{act,apg,axe,gds,ibm,wpt}/**"],
};

const PROBE_URL = /^\/__pomitka\/probe\/(?<name>[\w-]+-probe)\.js$/u;
const PROBES = new Set(["act-probe", "oracle-probe", "wpt-probe"]);
const LOCAL_SOURCE = /^\.\.\/src(?=\/|$)/u;

const probeSource = {
  name: "probe-source",
  resolveId: async function resolveId(
    this: PluginContext,
    id: string,
    importer: string | undefined
  ) {
    if (SOURCE === undefined || !LOCAL_SOURCE.test(id)) {
      return null;
    }

    return await this.resolve(id.replace(LOCAL_SOURCE, SOURCE), importer, {
      skipSelf: true,
    });
  },
};

const bundleProbe = async (name: string): Promise<string> => {
  const bundle = await rolldown({
    input: path.join(import.meta.dirname, TESTS, `${name}.ts`),
    logLevel: "warn",
    platform: "browser",
    plugins: [probeSource],
    transform: {
      define: {
        ...ONLY_RULES,
        "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "test"),
      },
    },
  });
  const { output } = await bundle.generate({ format: "iife" });

  await bundle.close();

  return output[0].code;
};

const BUILT = new Map<string, Promise<string>>();

const serveProbe = async (
  name: string,
  response: ServerResponse
): Promise<void> => {
  const code = BUILT.get(name) ?? bundleProbe(name);

  BUILT.set(name, code);

  try {
    const text = await code;

    response.setHeader("content-type", "text/javascript");
    response.setHeader("cache-control", "max-age=3600");
    response.end(text);
  } catch (error) {
    BUILT.delete(name);
    response.statusCode = 500;
    response.end(String(error));
  }
};

const bundledProbes = (): Plugin => ({
  configureServer: (server) => {
    server.watcher.on("change", () => {
      BUILT.clear();
    });

    server.middlewares.use((request, response, next) => {
      const name = PROBE_URL.exec(request.url ?? "")?.groups?.name ?? "";

      if (!PROBES.has(name)) {
        next();

        return;
      }

      void serveProbe(name, response);
    });
  },
  name: "bundled-probes",
});

const source = (server: ServerOptions = {}) =>
  SOURCE === undefined
    ? { define: ONLY_RULES, optimizeDeps: SCAN, server }
    : {
        define: ONLY_RULES,
        optimizeDeps: SCAN,
        resolve: {
          alias: [{ find: /^\.\.\/src(?=\/|$)/u, replacement: SOURCE }],
        },
        server: { ...server, fs: { allow: [SOURCE, import.meta.dirname] } },
      };

const POINTER_SETUP = "packages/pomitka/test/pointer-setup.ts";

const config = defineConfig({
  test: {
    maxWorkers: Number(process.env.POMITKA_WORKERS ?? WORKERS),
    reporters: [...configDefaults.reporters, hygiene()],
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
          exclude: [
            ...FOCUS,
            ...ORACLES,
            ...BENCH,
            ...INVARIANCE_ALL,
            "**/node_modules/**",
          ],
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
                setupFiles: [POINTER_SETUP],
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
              setupFiles: [POINTER_SETUP],
            },
          }))
        : []),
      {
        ...source({ hmr: { overlay: false } }),
        plugins: [untouchedFixtures(), bundledProbes(), heldImages()],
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
      {
        ...source(),
        test: {
          browser: browserOptions(),
          include: INVARIANCE_ALL,
          name: "invariance-all",
        },
      },
    ],
  },
});

export default config;
