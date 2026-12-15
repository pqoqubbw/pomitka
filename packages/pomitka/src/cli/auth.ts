import { readFileSync, realpathSync } from "node:fs";
import nodePath from "node:path";

import { isLoopbackHost } from "../live/wire";
import { failWith } from "./failure";
import { isRecord } from "./util";

type Cookie = {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires?: number;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "Strict" | "Lax" | "None";
};

type Storage = { origin: string; items: [string, string][] };

type Auth = {
  cookies: Cookie[];
  storage: Storage[];
  headers: Map<string, Record<string, string>>;
  origins: Set<string>;
  source: string;
};

type AuthInput = {
  state?: string;
  saved?: string;
  stdin?: () => Promise<string>;
  urls: readonly string[];
  trusted: readonly string[];
  root: string;
  env: Readonly<Record<string, string | undefined>>;
};

const HEADER_NAME = /^[!#$%&'*+.^_`|~\w-]+$/u;

const FORBIDDEN_HEADERS = new Set([
  "host",
  "cookie",
  "content-length",
  "connection",
  "transfer-encoding",
]);

const SAME_SITE = new Set(["Strict", "Lax", "None"]);

const originOf = (value: string): string | null => {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:"
      ? url.origin
      : null;
  } catch {
    return null;
  }
};

const hostOf = (origin: string): string => new URL(origin).hostname;

const isLoopback = (origin: string): boolean => isLoopbackHost(hostOf(origin));

const listOf = (value: string | undefined): string[] =>
  (value ?? "").split(/[\s,]+/u).flatMap((item) => {
    const origin = item === "" ? null : originOf(item);

    return origin === null ? [] : [origin];
  });

const authFail = (headline: string, details: string[] = []): Error =>
  failWith({ details, headline, reason: "config" });

const domainMatches = (host: string, domain: string): boolean => {
  const bare = domain.replace(/^\./u, "").toLowerCase();

  return host === bare || host.endsWith(`.${bare}`);
};

const isSameSite = (value: unknown): value is NonNullable<Cookie["sameSite"]> =>
  typeof value === "string" && SAME_SITE.has(value);

const cookieOf = (value: unknown): Cookie | null => {
  if (
    !isRecord(value) ||
    typeof value.name !== "string" ||
    typeof value.value !== "string" ||
    typeof value.domain !== "string" ||
    value.domain === ""
  ) {
    return null;
  }

  const cookie: Cookie = {
    domain: value.domain,
    name: value.name,
    path: typeof value.path === "string" ? value.path : "/",
    value: value.value,
  };

  if (typeof value.expires === "number" && value.expires > 0) {
    cookie.expires = value.expires;
  }

  if (typeof value.httpOnly === "boolean") {
    cookie.httpOnly = value.httpOnly;
  }

  if (typeof value.secure === "boolean") {
    cookie.secure = value.secure;
  }

  if (isSameSite(value.sameSite)) {
    cookie.sameSite = value.sameSite;
  }

  return cookie;
};

const storageOf = (value: unknown): Storage | null => {
  if (!isRecord(value) || typeof value.origin !== "string") {
    return null;
  }

  const origin = originOf(value.origin);
  const list = Array.isArray(value.localStorage) ? value.localStorage : [];
  const items = list.flatMap((item: unknown): [string, string][] =>
    isRecord(item) &&
    typeof item.name === "string" &&
    typeof item.value === "string"
      ? [[item.name, item.value]]
      : []
  );

  return origin === null ? null : { items, origin };
};

const parseState = (text: string, shown: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    throw authFail(
      `can't read the storage state from ${shown}: it is not json.`,
      ["pass a playwright storage state: { cookies, origins }"]
    );
  }
};

const readStateFile = (path: string, root: string): string => {
  let real = "";

  try {
    real = realpathSync(nodePath.resolve(root, path));
  } catch {
    throw authFail(`can't read the storage state at ${path}: no such file.`);
  }

  const base = realpathSync(root);

  if (real !== base && !real.startsWith(`${base}${nodePath.sep}`)) {
    throw authFail(
      `can't use the storage state at ${path}: it is outside this project.`,
      ["keep it inside the project, or pipe it with --storage-state -"]
    );
  }

  return readFileSync(real, "utf-8");
};

const jsonOf = (text: string): unknown => {
  try {
    const value: unknown = JSON.parse(text);

    return value;
  } catch {
    return null;
  }
};

const headersOf = (
  env: AuthInput["env"],
  origins: ReadonlySet<string>
): Map<string, Record<string, string>> => {
  const map = new Map<string, Record<string, string>>();
  const raw = env.POMITKA_HEADERS;
  let shared: Record<string, string> = {};

  if (raw !== undefined && raw !== "") {
    const parsed = jsonOf(raw);

    if (!isRecord(parsed)) {
      throw authFail("can't read POMITKA_HEADERS: it is not a json object.", [
        'use {"name": "value"}',
      ]);
    }

    shared = Object.fromEntries(
      Object.entries(parsed).flatMap(([name, value]) =>
        typeof value === "string" &&
        HEADER_NAME.test(name) &&
        !FORBIDDEN_HEADERS.has(name.toLowerCase())
          ? [[name, value]]
          : []
      )
    );
  }

  const bypass = env.VERCEL_AUTOMATION_BYPASS_SECRET;

  for (const origin of origins) {
    const headers = { ...shared };

    if (
      bypass !== undefined &&
      bypass !== "" &&
      hostOf(origin).endsWith(".vercel.app")
    ) {
      headers["x-vercel-protection-bypass"] = bypass;
      headers["x-vercel-set-bypass-cookie"] = "true";
    }

    if (Object.keys(headers).length > 0) {
      map.set(origin, headers);
    }
  }

  return map;
};

const authOf = async (input: AuthInput): Promise<Auth | null> => {
  const { env } = input;
  const listed = new Set(listOf(env.POMITKA_AUTH_ORIGINS));
  const trusted = new Set([
    ...input.trusted.flatMap((value) => {
      const origin = originOf(value);

      return origin === null ? [] : [origin];
    }),
    ...listed,
  ]);
  const origins = new Set(
    input.urls.flatMap((url) => {
      const origin = originOf(url);

      return origin !== null && (isLoopback(origin) || trusted.has(origin))
        ? [origin]
        : [];
    })
  );
  const wantsState = input.state !== undefined || input.saved !== undefined;
  const headers = headersOf(
    env,
    new Set(
      [...origins].filter((origin) => isLoopback(origin) || listed.has(origin))
    )
  );

  if (!wantsState && headers.size === 0) {
    return null;
  }

  if (env.GITHUB_EVENT_NAME === "pull_request_target") {
    throw authFail("can't use a session under pull_request_target.", [
      "code from the pull request could read it",
      "run the check from a pull_request workflow instead",
    ]);
  }

  let raw: unknown = { cookies: [], origins: [] };
  let source = "the headers from the environment";

  if (input.state === undefined && input.saved !== undefined) {
    raw = parseState(input.saved, "pomitka login");
    source = "the session saved by pomitka login";
  } else if (input.state === "-") {
    raw = parseState(await (input.stdin?.() ?? Promise.resolve("")), "stdin");
    source = "the storage state from stdin";
  } else if (input.state !== undefined) {
    raw = parseState(readStateFile(input.state, input.root), input.state);
    source = `the storage state in ${input.state}`;
  }

  if (!isRecord(raw)) {
    throw authFail("can't read the storage state: it is not an object.");
  }

  const hosts = [...origins].map((origin) => hostOf(origin));
  const cookies = (Array.isArray(raw.cookies) ? raw.cookies : []).flatMap(
    (value: unknown) => {
      const cookie = cookieOf(value);

      return cookie !== null &&
        hosts.some((host) => domainMatches(host, cookie.domain))
        ? [cookie]
        : [];
    }
  );
  const storage = (Array.isArray(raw.origins) ? raw.origins : []).flatMap(
    (value: unknown) => {
      const entry = storageOf(value);

      return entry !== null && origins.has(entry.origin) ? [entry] : [];
    }
  );

  if (origins.size === 0) {
    throw authFail("can't send a session to these urls.", [
      "pomitka only signs in on localhost and on full urls you pass on the command line",
      "list other hosts in POMITKA_AUTH_ORIGINS",
    ]);
  }

  return { cookies, headers, origins, source, storage };
};

const secretsOf = (auth: Auth | null): string[] =>
  auth === null
    ? []
    : [
        ...auth.cookies.map((cookie) => cookie.value),
        ...auth.storage.flatMap((entry) =>
          entry.items.map(([, value]) => value)
        ),
        ...[...auth.headers.values()].flatMap((headers) =>
          Object.values(headers)
        ),
      ].filter((value) => value.length >= 4);

export type { Auth };
export { authOf, domainMatches, isLoopback, originOf, secretsOf };
