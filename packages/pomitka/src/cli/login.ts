import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { homedir } from "node:os";
import nodePath from "node:path";

import { originOf } from "./auth";
import { isRecord } from "./cdp";
import type { CdpClient } from "./cdp";
import { failWith } from "./failure";
import { writeAtomic } from "./state";

type Captured = {
  cookies: unknown[];
  origins: {
    origin: string;
    localStorage: { name: string; value: string }[];
  }[];
};

const POLL_MS = 1000;
const LOGIN_TIMEOUT_MS = 600_000;
const DIR_MODE = 0o700;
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

const savedPathOf = (
  root: string,
  env: Readonly<Record<string, string | undefined>>
): string => {
  const real = (() => {
    try {
      return realpathSync(root);
    } catch {
      return nodePath.resolve(root);
    }
  })();
  const key = createHash("sha256")
    .update(real)
    .digest("hex")
    .slice(0, HASH_LENGTH);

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

const sleep = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const hostMatches = (host: string, domain: unknown): boolean => {
  if (typeof domain !== "string") {
    return false;
  }

  const bare = domain.replace(/^\./u, "").toLowerCase();

  return host === bare || host.endsWith(`.${bare}`);
};

const snapshot = async (
  cdp: CdpClient,
  contextId: string,
  sessionId: string,
  origin: string
): Promise<Captured | null> => {
  const host = new URL(origin).hostname;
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

  if (!isRecord(cookies) || !Array.isArray(cookies.cookies)) {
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
    cookies: cookies.cookies.filter(
      (cookie: unknown) => isRecord(cookie) && hostMatches(host, cookie.domain)
    ),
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
  const contextId =
    isRecord(created) && typeof created.browserContextId === "string"
      ? created.browserContextId
      : "";
  const target = await cdp.send("Target.createTarget", {
    browserContextId: contextId,
    url,
  });
  const targetId =
    isRecord(target) && typeof target.targetId === "string"
      ? target.targetId
      : "";
  const attached = await cdp.send("Target.attachToTarget", {
    flatten: true,
    targetId,
  });
  const sessionId =
    isRecord(attached) && typeof attached.sessionId === "string"
      ? attached.sessionId
      : "";
  let last: Captured = { cookies: [], origins: [] };
  const tab = { open: true };
  const off = cdp.on("Target.detachedFromTarget", (params) => {
    if (isRecord(params) && params.sessionId === sessionId) {
      tab.open = false;
    }
  });
  const deadline = Date.now() + LOGIN_TIMEOUT_MS;

  try {
    while (tab.open && Date.now() < deadline) {
      const taken = await snapshot(cdp, contextId, sessionId, origin);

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

  const host = new URL(origin).hostname;
  const final = await cdp
    .send("Storage.getCookies", { browserContextId: contextId })
    .catch(() => null);

  await cdp
    .send("Target.disposeBrowserContext", { browserContextId: contextId })
    .catch(() => null);

  return isRecord(final) && Array.isArray(final.cookies)
    ? {
        ...last,
        cookies: final.cookies.filter(
          (cookie: unknown) =>
            isRecord(cookie) && hostMatches(host, cookie.domain)
        ),
      }
    : last;
};

export type { Captured };
export { captureSession, readSaved, removeSaved, savedPathOf, writeSaved };
