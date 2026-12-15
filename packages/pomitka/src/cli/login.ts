import {
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { homedir } from "node:os";
import nodePath from "node:path";

import { domainMatches, originOf } from "./auth";
import type { CdpClient } from "./cdp";
import { failWith } from "./failure";
import { writeAtomic } from "./state";
import { DIR_MODE, isRecord, sleep, textOf } from "./util";

type Captured = {
  cookies: unknown[];
  origins: {
    origin: string;
    localStorage: { name: string; value: string }[];
  }[];
};

const POLL_MS = 1000;
const LOGIN_TIMEOUT_MS = 600_000;
const MAX_MISSES = 3;
const HASH_LENGTH = 16;

const cacheRoot = (
  env: Readonly<Record<string, string | undefined>>
): string => {
  if (env.POMITKA_CACHE_DIR !== undefined && env.POMITKA_CACHE_DIR !== "") {
    return env.POMITKA_CACHE_DIR;
  }

  if (process.platform === "darwin") {
    return nodePath.join(homedir(), "Library", "Caches", "pomitka");
  }

  if (process.platform === "win32") {
    return nodePath.join(
      env.LOCALAPPDATA ?? nodePath.join(homedir(), "AppData", "Local"),
      "pomitka"
    );
  }

  return nodePath.join(
    env.XDG_CACHE_HOME ?? nodePath.join(homedir(), ".cache"),
    "pomitka"
  );
};

const projectKey = (root: string): string => {
  let real = nodePath.resolve(root);

  try {
    real = realpathSync(root);
  } catch {
    real = nodePath.resolve(root);
  }

  return process
    .getBuiltinModule("node:crypto")
    .createHash("sha256")
    .update(real)
    .digest("hex")
    .slice(0, HASH_LENGTH);
};

const trustPathOf = (
  root: string,
  env: Readonly<Record<string, string | undefined>>
): string =>
  nodePath.join(cacheRoot(env), "trusted", `${projectKey(root)}.json`);

const readTrusted = (
  root: string,
  env: Readonly<Record<string, string | undefined>>
): string[] => {
  try {
    const path = trustPathOf(root, env);
    const stat = lstatSync(path);

    if (!stat.isFile() || stat.isSymbolicLink()) {
      return [];
    }

    const value: unknown = JSON.parse(readFileSync(path, "utf-8"));

    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};

const writeTrusted = (
  root: string,
  env: Readonly<Record<string, string | undefined>>,
  origins: readonly string[]
): void => {
  if (origins.length === 0) {
    return;
  }

  const merged = [...new Set([...readTrusted(root, env), ...origins])];
  const path = trustPathOf(root, env);

  mkdirSync(nodePath.dirname(path), { mode: DIR_MODE, recursive: true });
  writeAtomic(path, `${JSON.stringify(merged)}\n`);
};

const keysPathOf = (
  env: Readonly<Record<string, string | undefined>>
): string =>
  env.POMITKA_LIVE_DIR === undefined || env.POMITKA_LIVE_DIR === ""
    ? nodePath.join(cacheRoot(env), "live", "keys.json")
    : nodePath.join(nodePath.resolve(env.POMITKA_LIVE_DIR), "keys.json");

const savedPathOf = (
  root: string,
  env: Readonly<Record<string, string | undefined>>
): string => {
  const key = projectKey(root);

  return nodePath.join(cacheRoot(env), "sessions", `${key}.json`);
};

const readSaved = (
  root: string,
  env: Readonly<Record<string, string | undefined>>
): string | null => {
  const path = savedPathOf(root, env);

  try {
    const stat = lstatSync(path);

    return stat.isFile() && !stat.isSymbolicLink()
      ? readFileSync(path, "utf-8")
      : null;
  } catch {
    return null;
  }
};

const writeSaved = (
  root: string,
  env: Readonly<Record<string, string | undefined>>,
  captured: Captured
): string => {
  const path = savedPathOf(root, env);

  mkdirSync(nodePath.dirname(path), { mode: DIR_MODE, recursive: true });
  writeAtomic(path, `${JSON.stringify(captured)}\n`);

  return path;
};

const removeSaved = (
  root: string,
  env: Readonly<Record<string, string | undefined>>
): boolean => {
  const path = savedPathOf(root, env);

  try {
    lstatSync(path);
  } catch {
    return false;
  }

  rmSync(path, { force: true });

  return true;
};

const cookiesFor = (origin: string, value: unknown): unknown[] | null => {
  const host = new URL(origin).hostname;
  const list = isRecord(value) ? value.cookies : null;

  return Array.isArray(list)
    ? list.filter(
        (cookie: unknown) =>
          isRecord(cookie) &&
          typeof cookie.domain === "string" &&
          domainMatches(host, cookie.domain)
      )
    : null;
};

const snapshot = async (
  cdp: CdpClient,
  contextId: string,
  sessionId: string,
  origin: string
): Promise<Captured | null> => {
  const cookies = await cdp
    .send("Storage.getCookies", { browserContextId: contextId })
    .catch(() => null);
  const stored = await cdp
    .send(
      "Runtime.evaluate",
      {
        expression: `location.origin === ${JSON.stringify(origin)} ? Object.entries(localStorage) : null`,
        returnByValue: true,
      },
      sessionId
    )
    .catch(() => null);

  const kept = cookiesFor(origin, cookies);

  if (kept === null) {
    return null;
  }

  const value =
    isRecord(stored) && isRecord(stored.result) ? stored.result.value : null;
  const items = Array.isArray(value)
    ? value.flatMap((entry: unknown) =>
        Array.isArray(entry) &&
        typeof entry[0] === "string" &&
        typeof entry[1] === "string"
          ? [{ name: entry[0], value: entry[1] }]
          : []
      )
    : null;

  return {
    cookies: kept,
    origins: items === null ? [] : [{ localStorage: items, origin }],
  };
};

const captureSession = async (
  cdp: CdpClient,
  url: string
): Promise<Captured> => {
  const origin = originOf(url);

  if (origin === null) {
    throw failWith({
      headline: `can't sign in at ${url}: it is not a web address.`,
      reason: "usage",
    });
  }

  const created = await cdp.send("Target.createBrowserContext", {});
  const contextId = textOf(created, "browserContextId");
  const target = await cdp.send("Target.createTarget", {
    browserContextId: contextId,
    url,
  });
  const targetId = textOf(target, "targetId");
  const attached = await cdp.send("Target.attachToTarget", {
    flatten: true,
    targetId,
  });
  const sessionId = textOf(attached, "sessionId");
  let last: Captured = { cookies: [], origins: [] };
  const tab = { open: true };
  const off = cdp.on("Target.detachedFromTarget", (params) => {
    if (isRecord(params) && params.sessionId === sessionId) {
      tab.open = false;
    }
  });
  const deadline = Date.now() + LOGIN_TIMEOUT_MS;
  let misses = 0;

  try {
    while (tab.open && Date.now() < deadline) {
      const taken = await snapshot(cdp, contextId, sessionId, origin);

      misses = taken === null ? misses + 1 : 0;

      if (misses >= MAX_MISSES) {
        break;
      }

      if (taken !== null && tab.open) {
        last =
          taken.origins.length > 0 || last.origins.length === 0
            ? taken
            : { ...taken, origins: last.origins };
      }

      await sleep(POLL_MS);
    }
  } finally {
    off();
  }

  const final = await cdp
    .send("Storage.getCookies", { browserContextId: contextId })
    .catch(() => null);

  await cdp
    .send("Target.disposeBrowserContext", { browserContextId: contextId })
    .catch(() => null);

  const kept = cookiesFor(origin, final);

  return kept === null ? last : { ...last, cookies: kept };
};

export {
  cacheRoot,
  captureSession,
  keysPathOf,
  readSaved,
  readTrusted,
  removeSaved,
  writeSaved,
  writeTrusted,
};
