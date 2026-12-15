import { spawn, spawnSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import nodePath from "node:path";
import type { Readable, Writable } from "node:stream";

import { createClient } from "./cdp";
import type { CdpClient, Socket } from "./cdp";
import { failWith, failureOf, messageOf } from "./failure";
import { cacheRoot } from "./login";
import { DIR_MODE, sleep } from "./util";

type Browser = {
  cdp: CdpClient;
  binary: string;
  version: string;
  kill: () => void;
  close: () => Promise<void>;
};

type Platform = "darwin" | "linux" | "win32";

type Env = Record<string, string | undefined>;

type Warn = (text: string) => void;

type Locate = {
  platform: Platform;
  env: Env;
  home: string;
  exists: (file: string) => boolean;
  list: (dir: string) => string[];
  which: (name: string) => string | null;
};

const MIN_MAJOR = 123;
const READY_TIMEOUT_MS = 30_000;
const READY_STEP_MS = 200;
const CLOSED = 3;
const OPEN = 1;
const STDERR_KEEP = 4000;
const KILL_WAIT_MS = 200;

const BASE_FLAGS: readonly string[] = [
  "--remote-debugging-pipe",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--use-mock-keychain",
  "--password-store=basic",
  "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding",
  "--disable-backgrounding-occluded-windows",
  "--disable-features=Translate,OptimizationHints,MediaRouter",
  "--disable-sync",
  "--mute-audio",
];

const INSTALL_COMMAND =
  "@puppeteer/browsers@3.2.7 install chrome-headless-shell@stable";

const SHELL = "chrome-headless-shell";

const BUILD = /^[a-z\d_]+-(?<build>\d+(?:\.\d+)*)$/u;

const PLAIN_PATH = /^[\w./:\\-]+$/u;

const NOT_FOUND = Symbol("pomitka.no-browser");

const MAC_APPS: readonly string[] = [
  "Google Chrome.app/Contents/MacOS/Google Chrome",
  "Chromium.app/Contents/MacOS/Chromium",
  "Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
  "Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "Brave Browser.app/Contents/MacOS/Brave Browser",
];

const LINUX_NAMES: readonly string[] = [
  "google-chrome-stable",
  "google-chrome",
  "chromium",
  "chromium-browser",
  "microsoft-edge",
  "brave-browser",
];

const WINDOWS_APPS: readonly string[] = [
  "Google/Chrome/Application/chrome.exe",
  "Chromium/Application/chrome.exe",
  "Microsoft/Edge/Application/msedge.exe",
  "BraveSoftware/Brave-Browser/Application/brave.exe",
];

const PLAYWRIGHT_BINARIES: Record<Platform, readonly string[]> = {
  darwin: [
    "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
  ],
  linux: ["chrome-linux64/chrome", "chrome-linux/chrome"],
  win32: ["chrome-win64/chrome.exe", "chrome-win/chrome.exe"],
};

const notFound = (): Error =>
  Object.assign(new Error("no browser found"), { [NOT_FOUND]: true });

const isNotFound = (error: unknown): boolean =>
  error instanceof Error && NOT_FOUND in error;

const isHeadlessShell = (binary: string): boolean =>
  nodePath.basename(binary).toLowerCase().includes("headless-shell");

const versionOf = (name: string): number =>
  Number(name.slice(name.lastIndexOf("-") + 1)) || 0;

const playwrightRoot = ({ env, home, platform }: Locate): string => {
  const given = env.PLAYWRIGHT_BROWSERS_PATH;

  if (given !== undefined && given !== "" && given !== "0") {
    return given;
  }

  if (platform === "darwin") {
    return nodePath.join(home, "Library/Caches/ms-playwright");
  }

  return platform === "win32"
    ? nodePath.join(env.LOCALAPPDATA ?? home, "ms-playwright")
    : nodePath.join(home, ".cache/ms-playwright");
};

const fromPlaywright = (locate: Locate): string[] => {
  const root = playwrightRoot(locate);

  return locate
    .list(root)
    .filter((name) => /^chromium-\d+$/u.test(name))
    .toSorted((a, b) => versionOf(b) - versionOf(a))
    .map((name) => nodePath.join(root, name))
    .filter((dir) => locate.exists(nodePath.join(dir, "INSTALLATION_COMPLETE")))
    .flatMap((dir) =>
      PLAYWRIGHT_BINARIES[locate.platform].map((file) =>
        nodePath.join(dir, file)
      )
    );
};

const browsersDir = (env: Env): string =>
  nodePath.join(cacheRoot(env), "browsers");

const quoted = (path: string): string =>
  PLAIN_PATH.test(path) ? path : `"${path}"`;

const installCommand = (env: Env): string =>
  `${INSTALL_COMMAND} --path ${quoted(browsersDir(env))}`;

const buildOf = (name: string): number[] =>
  (BUILD.exec(name)?.groups?.build ?? "").split(".").map(Number);

const newerBuild = (a: string, b: string): number => {
  const left = buildOf(a);
  const right = buildOf(b);

  for (const [index, part] of right.entries()) {
    const diff = part - (left[index] ?? 0);

    if (diff !== 0) {
      return diff;
    }
  }

  return 0;
};

const fromPomitka = (locate: Locate): string[] => {
  const root = nodePath.join(browsersDir(locate.env), SHELL);
  const binary = locate.platform === "win32" ? `${SHELL}.exe` : SHELL;

  return locate
    .list(root)
    .filter((name) => BUILD.test(name))
    .toSorted(newerBuild)
    .flatMap((name) =>
      locate
        .list(nodePath.join(root, name))
        .filter((inner) => inner.startsWith(`${SHELL}-`))
        .map((inner) => nodePath.join(root, name, inner, binary))
    );
};

const fromSystem = (locate: Locate): string[] => {
  const { env, home, platform, which } = locate;

  if (platform === "darwin") {
    return ["/Applications", nodePath.join(home, "Applications")].flatMap(
      (dir) => MAC_APPS.map((app) => nodePath.join(dir, app))
    );
  }

  if (platform === "win32") {
    return [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA]
      .filter((dir): dir is string => dir !== undefined && dir !== "")
      .flatMap((dir) => WINDOWS_APPS.map((app) => nodePath.join(dir, app)));
  }

  return LINUX_NAMES.flatMap((name) => {
    const found = which(name);

    return found === null ? [] : [found];
  });
};

const candidates = (locate: Locate): string[] => {
  const given = locate.env.CHROME_PATH;

  return [
    ...(given !== undefined && given !== "" ? [given] : []),
    ...fromSystem(locate),
    ...fromPlaywright(locate),
    ...fromPomitka(locate),
  ];
};

const findBinary = (locate: Locate): string | null => {
  const given = locate.env.CHROME_PATH;

  if (given !== undefined && given !== "" && !locate.exists(given)) {
    throw failWith({
      details: ["point it at a chrome or chromium binary, or unset it"],
      headline: `can't use CHROME_PATH=${given}: no such file.`,
      reason: "no_browser",
    });
  }

  return candidates(locate).find((file) => locate.exists(file)) ?? null;
};

const listDir = (dir: string): string[] => {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
};

const whichOf = (name: string): string | null => {
  const result = spawnSync("which", [name], { encoding: "utf-8" });

  if (result.error !== undefined) {
    return null;
  }

  const found = (result.stdout ?? "").trim();

  return result.status === 0 && found !== "" ? found : null;
};

const platformOf = (): Platform =>
  process.platform === "darwin" || process.platform === "win32"
    ? process.platform
    : "linux";

const hostLocate = (): Locate => ({
  env: process.env,
  exists: existsSync,
  home: homedir(),
  list: listDir,
  platform: platformOf(),
  which: whichOf,
});

const flagsFor = (
  binary: string,
  profile: string,
  options: {
    platform: Platform;
    sandbox: boolean;
    extra?: readonly string[];
    headed?: boolean;
  }
): string[] => [
  ...(isHeadlessShell(binary) || options.headed === true
    ? []
    : ["--headless=new"]),
  ...BASE_FLAGS,
  `--user-data-dir=${profile}`,
  ...(options.platform === "linux" ? ["--disable-dev-shm-usage"] : []),
  ...(options.sandbox ? [] : ["--no-sandbox"]),
  ...(options.extra ?? []),
  "about:blank",
];

const profileBase = (binary: string): string => {
  if (binary.startsWith("/snap/")) {
    const dir = nodePath.join(cacheRoot(process.env), "profiles");

    mkdirSync(dir, { mode: DIR_MODE, recursive: true });

    return dir;
  }

  return tmpdir();
};

const pipeSocket = (input: Writable, output: Readable): Socket => {
  const messages = new Set<(event: { data: string }) => void>();
  const closes = new Set<() => void>();
  let state = OPEN;
  let buffer = "";

  const closed = (): void => {
    if (state === CLOSED) {
      return;
    }

    state = CLOSED;

    for (const listener of closes) {
      listener();
    }
  };

  const drain = (): void => {
    const end = buffer.indexOf("\0");

    if (end === -1) {
      return;
    }

    const data = buffer.slice(0, end);

    buffer = buffer.slice(end + 1);

    for (const listener of messages) {
      listener({ data });
    }

    drain();
  };

  output.setEncoding("utf-8");

  output.on("data", (chunk: string) => {
    buffer += chunk;
    drain();
  });

  output.on("close", closed);
  output.on("error", closed);
  input.on("error", closed);

  return {
    addEventListener: (
      type: string,
      listener: (event: { data: string }) => void
    ) => {
      if (type === "message") {
        messages.add(listener);
      } else if (type === "close") {
        closes.add(() => {
          listener({ data: "" });
        });
      }
    },
    close: () => {
      input.end();
      closed();
    },
    get readyState() {
      return state;
    },
    send: (data: string) => {
      input.write(`${data}\0`);
    },
  };
};

const signalTree = (child: ChildProcess): boolean => {
  if (child.exitCode !== null || child.pid === undefined) {
    return false;
  }

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"]);

    return false;
  }

  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    child.kill("SIGKILL");
  }

  return true;
};

const killTree = (child: ChildProcess): void => {
  if (signalTree(child)) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, KILL_WAIT_MS);
  }
};

const removeProfile = (profile: string, warn?: Warn): boolean => {
  try {
    rmSync(profile, { force: true, maxRetries: 5, recursive: true });

    return true;
  } catch {
    warn?.(`couldn't remove the browser profile at ${profile}.`);

    return false;
  }
};

const productOf = (value: unknown): string =>
  typeof value === "object" &&
  value !== null &&
  "product" in value &&
  typeof value.product === "string"
    ? value.product
    : "";

const majorOf = (product: string): number =>
  Number(/\/(?<major>\d+)\./u.exec(product)?.groups?.major ?? 0);

const waitReady = async (cdp: CdpClient, deadline: number): Promise<string> => {
  try {
    return productOf(await cdp.send("Browser.getVersion"));
  } catch (error) {
    if (performance.now() > deadline) {
      throw error;
    }

    await sleep(READY_STEP_MS);

    return await waitReady(cdp, deadline);
  }
};

const isWritable = (stream: unknown): stream is Writable =>
  typeof stream === "object" &&
  stream !== null &&
  "write" in stream &&
  typeof stream.write === "function";

const isReadable = (stream: unknown): stream is Readable =>
  typeof stream === "object" &&
  stream !== null &&
  "setEncoding" in stream &&
  typeof stream.setEncoding === "function";

type LaunchOptions = {
  binary?: string;
  flags?: readonly string[];
  warn?: Warn;
  sandboxed?: boolean;
  headed?: boolean;
};

type Spawn = {
  binary: string;
  sandbox: boolean;
  extra: readonly string[];
  warn?: Warn;
  headed?: boolean;
};

const spawnBrowser = async ({
  binary,
  sandbox,
  extra,
  warn,
  headed = false,
}: Spawn): Promise<Browser> => {
  const profile = mkdtempSync(nodePath.join(profileBase(binary), "pomitka-"));
  const child = spawn(
    binary,
    flagsFor(binary, profile, {
      extra,
      headed,
      platform: platformOf(),
      sandbox,
    }),
    {
      detached: process.platform !== "win32",
      stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"],
    }
  );
  const { 2: errors, 3: input, 4: output } = child.stdio;
  let stderr = "";

  if (isReadable(errors)) {
    errors.setEncoding("utf-8");

    errors.on("data", (chunk: string) => {
      stderr = `${stderr}${chunk}`.slice(-STDERR_KEEP);
    });
  }

  const exited = new Promise<void>((resolve) => {
    child.once("close", () => {
      resolve();
    });

    child.once("error", () => {
      resolve();
    });
  });

  const dropProfile = (): void => {
    if (!removeProfile(profile)) {
      void exited.then(() => removeProfile(profile, warn));
    }
  };

  const kill = (): void => {
    killTree(child);
    dropProfile();
  };

  const close = async (): Promise<void> => {
    if (signalTree(child)) {
      await Promise.race([exited, sleep(KILL_WAIT_MS)]);
    }

    dropProfile();
  };

  if (!isWritable(input) || !isReadable(output)) {
    kill();

    throw failWith({
      details: [binary],
      headline: "failed to open the debugging pipe to chrome.",
      reason: "browser_error",
    });
  }

  const cdp = createClient(pipeSocket(input, output));

  const failed = async (): Promise<never> => {
    await exited;

    throw failWith({
      details: [binary],
      headline: "failed to start chrome.",
      reason: "browser_error",
      ...(stderr.trim() === "" ? {} : { debug: stderr.trim() }),
    });
  };

  try {
    const version = await Promise.race([
      waitReady(cdp, performance.now() + READY_TIMEOUT_MS),
      failed(),
    ]);

    return { binary, cdp, close, kill, version };
  } catch (error) {
    cdp.close();
    kill();

    throw failureOf(error) === null
      ? failWith({
          debug: messageOf(error),
          details: [binary],
          headline: "failed to start chrome.",
          reason: "browser_error",
        })
      : error;
  }
};

const isRoot = (): boolean =>
  platformOf() === "linux" && process.getuid?.() === 0;

const isSandboxError = (error: unknown): boolean =>
  (failureOf(error)?.debug ?? "").includes("No usable sandbox");

const noSandbox = (): Error =>
  failWith({
    details: [
      "a page that escapes the renderer could read the session",
      "set POMITKA_NO_SANDBOX=1 to allow it, for example in a container",
    ],
    headline: "can't run chrome without its sandbox while signed in.",
    reason: "browser_error",
  });

const spawnRetried = async (spawning: Spawn): Promise<Browser> => {
  try {
    return await spawnBrowser(spawning);
  } catch (error) {
    if (isSandboxError(error) || failureOf(error)?.reason !== "browser_error") {
      throw error;
    }

    spawning.warn?.("chrome didn't start, so pomitka starts it again.");

    return await spawnBrowser(spawning);
  }
};

const launchBrowser = async (options: LaunchOptions = {}): Promise<Browser> => {
  const binary = options.binary ?? findBinary(hostLocate());

  if (binary === null) {
    throw notFound();
  }

  let browser: Browser | null = null;
  const strict =
    options.sandboxed === true && process.env.POMITKA_NO_SANDBOX !== "1";

  if (strict && isRoot()) {
    throw noSandbox();
  }

  const base = {
    binary,
    extra: options.flags ?? [],
    ...(options.headed === undefined ? {} : { headed: options.headed }),
    ...(options.warn === undefined ? {} : { warn: options.warn }),
  };

  try {
    browser = await spawnRetried({ ...base, sandbox: !isRoot() });
  } catch (error) {
    if (!isSandboxError(error)) {
      throw error;
    }

    if (strict) {
      throw noSandbox();
    }

    options.warn?.(
      "the chrome sandbox is not available here, so chrome runs without one."
    );

    browser = await spawnRetried({ ...base, sandbox: false });
  }

  const major = majorOf(browser.version);

  if (major > 0 && major < MIN_MAJOR) {
    browser.cdp.close();
    browser.kill();

    throw failWith({
      details: [binary, `set CHROME_PATH to chrome ${MIN_MAJOR} or newer`],
      headline: `can't use chrome ${major}: pomitka needs ${MIN_MAJOR} or newer.`,
      reason: "no_browser",
    });
  }

  return browser;
};

export type { Browser, Locate, Platform };
export {
  findBinary,
  flagsFor,
  installCommand,
  isNotFound,
  launchBrowser,
  majorOf,
  profileBase,
};
