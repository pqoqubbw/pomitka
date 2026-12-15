import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import type { IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";
import nodePath from "node:path";

import { isLoopback } from "./auth";
import type { Failure } from "./failure";
import { flagOf } from "./meta";
import { PROJECT_PATH, parseProject } from "./project";
import type { Project } from "./project";
import { isRecord, parseJson } from "./util";

type Seen = { up: false } | { up: true; project: Project | null };

type Look = (origin: string) => Promise<Seen>;

type Guard = {
  id: string;
  root: string;
  base: string | null;
  urls: readonly string[];
  named?: readonly string[];
  command: (base: string) => string;
  look?: Look;
  lock?: string | null;
};

type Verdict = {
  origin: string;
  other?: Project;
  own?: string;
  lock?: string;
};

type Guarded = {
  blocked: Map<string, Failure>;
  notes: Map<string, string>;
  warnings: string[];
};

const SEE_MS = 2500;
const MAX_BODY = 1024;
const OK = 200;
const NEAR = 10;
const MAX_PORT = 65_535;
const LOCK_FILES = [".next/dev/lock", ".next/lock"];
const STORYBOOK_PORTS = new Set([6006, 6007]);
const WEB_URL = /^https?:\/\//iu;
const BASE_FLAG = "--base";

const KNOWN_PORTS: readonly number[] = [
  ...Array.from({ length: 11 }, (_, index) => 3000 + index),
  ...Array.from({ length: 8 }, (_, index) => 5173 + index),
  ...Array.from({ length: 5 }, (_, index) => 4321 + index),
  4173,
  4200,
  8000,
  8080,
  8788,
];

const originOf = (url: string): string | null => {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
};

const portOf = (url: URL): number =>
  Number(url.port) || (url.protocol === "https:" ? 443 : 80);

const samePort = (one: string, two: string): boolean => {
  const a = new URL(one);
  const b = new URL(two);

  return a.protocol === b.protocol && portOf(a) === portOf(b);
};

const seeServer: Look = async (origin) =>
  await new Promise<Seen>((resolve) => {
    const url = new URL(PROJECT_PATH, origin);
    const { host, hostname } = url;
    const unknown: Seen = { project: null, up: true };

    if (hostname.endsWith(".localhost")) {
      url.hostname = "localhost";
    }

    const settle = (seen: Seen): void => {
      clearTimeout(timer);
      resolve(seen);
    };

    const onResponse = (response: IncomingMessage): void => {
      let body = "";

      if (response.statusCode !== OK) {
        response.destroy();
        settle({ project: null, up: true });

        return;
      }

      response.setEncoding("utf-8");

      response.on("data", (chunk: string) => {
        body += chunk;

        if (body.length > MAX_BODY) {
          response.destroy();
          settle(unknown);
        }
      });

      response.on("end", () => {
        settle({ project: parseProject(body), up: true });
      });
    };

    const options = { headers: { host } };
    const sent =
      url.protocol === "https:"
        ? httpsRequest(
            url,
            { ...options, rejectUnauthorized: false, servername: hostname },
            onResponse
          )
        : httpRequest(url, options, onResponse);
    const timer = setTimeout(() => {
      sent.destroy();
      settle(unknown);
    }, SEE_MS);

    sent.on("error", (error) => {
      settle(
        isRecord(error) && error.code === "ECONNREFUSED"
          ? { up: false }
          : unknown
      );
    });

    sent.end();
  });

const alive = (pid: unknown): boolean => {
  if (typeof pid !== "number" || !Number.isInteger(pid) || pid <= 0) {
    return false;
  }

  try {
    process.kill(pid, 0);

    return true;
  } catch (error) {
    return isRecord(error) && error.code === "EPERM";
  }
};

const nextLockOf = (root: string): string | null => {
  for (const file of LOCK_FILES) {
    let text = "";

    try {
      text = readFileSync(nodePath.join(root, file), "utf-8");
    } catch {
      continue;
    }

    const info = parseJson(text);

    if (!isRecord(info) || !alive(info.pid)) {
      continue;
    }

    const origin =
      typeof info.appUrl === "string" ? originOf(info.appUrl) : null;

    if (origin !== null && isLoopback(origin)) {
      return origin;
    }
  }

  return null;
};

const nearbyOf = (origin: string): string[] => {
  const url = new URL(origin);
  const port = portOf(url);
  const ports = [
    ...Array.from({ length: NEAR }, (_, index) => port + index + 1),
    ...KNOWN_PORTS,
  ].filter(
    (each) => each !== port && each <= MAX_PORT && !STORYBOOK_PORTS.has(each)
  );

  return [...new Set(ports)].map(
    (each) => `${url.protocol}//${url.hostname}:${each}`
  );
};

const searchOwn = async (
  origin: string,
  id: string,
  look: Look
): Promise<string | null> => {
  const candidates = nearbyOf(origin);
  const seen = await Promise.all(
    candidates.map(async (candidate) => await look(candidate))
  );
  const index = seen.findIndex(
    (each) => each.up && each.project !== null && each.project.id === id
  );

  return index === -1 ? null : (candidates[index] ?? null);
};

const otherFailure = (
  input: Guard,
  url: string,
  own: string | null
): Failure => {
  const { host } = new URL(url);

  return {
    details: [
      "pomitka/vite there serves another project folder",
      own === null
        ? "start this project's dev server, or pass --base with its url"
        : `this project's dev server answers at ${own}`,
    ],
    headline: `can't check ${url}: the server at ${host} runs another project.`,
    reason: "wrong_server",
    ...(own === null
      ? { hint: "start this project's dev server" }
      : { next: input.command(own), server: own }),
  };
};

const movedFailure = (input: Guard, url: string, own: string): Failure => ({
  details: [`nothing answers at ${new URL(url).host}`],
  headline: `can't check ${url}: this project's dev server runs at ${own}.`,
  next: input.command(own),
  reason: "wrong_server",
  server: own,
});

const answers = async (look: Look, origin: string): Promise<boolean> => {
  const seen = await look(origin);

  return seen.up;
};

const verdictOf = async (
  input: Guard,
  origin: string,
  context: { id: string; lock: string | null; look: Look }
): Promise<Verdict> => {
  const { id, lock, look } = context;
  const seen = await look(origin);
  const elsewhere = lock !== null && !samePort(lock, origin) ? lock : null;

  if (seen.up && (seen.project === null || seen.project.id === id)) {
    const noted =
      seen.project === null &&
      elsewhere !== null &&
      origin === input.base &&
      (await answers(look, elsewhere));

    return noted ? { lock: elsewhere, origin } : { origin };
  }

  const own = elsewhere ?? (await searchOwn(origin, id, look));

  return {
    origin,
    ...(own === null ? {} : { own }),
    ...(seen.up && seen.project !== null ? { other: seen.project } : {}),
  };
};

const loopbackOf = (urls: readonly string[]): string[] => [
  ...new Set(
    urls.flatMap((url) => {
      const origin = originOf(url);

      return origin !== null && isLoopback(origin) ? [origin] : [];
    })
  ),
];

const namedWarnings = async (
  origins: readonly string[],
  id: string,
  look: Look
): Promise<string[]> => {
  const seen = await Promise.all(
    origins.map(async (origin) => ({ origin, seen: await look(origin) }))
  );

  return seen.flatMap(({ origin, seen: each }) =>
    each.up && each.project !== null && each.project.id !== id
      ? [
          `pomitka/vite at ${new URL(origin).host} serves another project folder. checking it anyway, since you named it.`,
        ]
      : []
  );
};

const guardServers = async (input: Guard): Promise<Guarded> => {
  const look = input.look ?? seeServer;
  const { id } = input;
  const lock = input.lock === undefined ? nextLockOf(input.root) : input.lock;
  const origins = loopbackOf(input.urls);
  const named = loopbackOf(input.named ?? []).filter(
    (origin) => !origins.includes(origin)
  );
  const warnings = namedWarnings(named, id, look);
  const verdicts = await Promise.all(
    origins.map(
      async (origin) => await verdictOf(input, origin, { id, lock, look })
    )
  );
  const blocked = new Map<string, Failure>();
  const notes = new Map<string, string>();

  for (const { lock: note, origin, other, own } of verdicts) {
    for (const url of input.urls) {
      if (originOf(url) !== origin) {
        continue;
      }

      if (note !== undefined) {
        notes.set(url, note);
      }

      if (other !== undefined) {
        blocked.set(url, otherFailure(input, url, own ?? null));
      } else if (own !== undefined) {
        blocked.set(url, movedFailure(input, url, own));
      }
    }
  }

  return { blocked, notes, warnings: await warnings };
};

const baseArgs = (args: readonly string[], server: string): string[] => {
  const out: string[] = [];
  const seen = { positional: false, route: false };

  for (const [index, arg] of args.entries()) {
    const previous = args[index - 1] ?? "";
    const value =
      previous.startsWith("-") &&
      !previous.includes("=") &&
      flagOf(previous)?.value !== undefined;

    if (previous === BASE_FLAG || arg.startsWith(`${BASE_FLAG}=`)) {
      continue;
    }

    if (index === 0 || arg.startsWith("-") || value) {
      if (arg !== BASE_FLAG) {
        out.push(arg);
      }

      continue;
    }

    seen.positional = true;

    if (WEB_URL.test(arg)) {
      const url = new URL(arg);

      out.push(
        isLoopback(url.origin)
          ? `${server}${url.pathname}${url.search}${url.hash}`
          : arg
      );
    } else {
      seen.route = true;
      out.push(arg);
    }
  }

  return seen.route || !seen.positional ? [...out, BASE_FLAG, server] : out;
};

export type { Guard, Guarded, Look, Seen };
export { baseArgs, guardServers, nearbyOf, nextLockOf, seeServer };
