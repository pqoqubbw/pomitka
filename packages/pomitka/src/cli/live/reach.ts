import { existsSync, readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import nodePath from "node:path";

import { isLoopbackHost } from "../../live/wire";

type Blocker =
  | { kind: "host"; url: string; local: string | null }
  | { kind: "down"; url: string }
  | { kind: "csp"; url: string; where: "header" | "meta" };

type Diagnosis = {
  blocker: Blocker | null;
  relay: boolean;
  https: boolean;
  container: boolean;
};

const PROBE_MS = 3000;
const LOOPBACK_NAMES = ["localhost", "127.0.0.1", "[::1]"];

const aliasesOf = (origin: string): string[] => {
  try {
    const url = new URL(origin);

    return LOOPBACK_NAMES.includes(url.hostname)
      ? LOOPBACK_NAMES.map((name) => {
          url.hostname = name;

          return url.origin;
        })
      : [origin];
  } catch {
    return [origin];
  }
};

const VITE_CONFIGS = ["ts", "mts", "cts", "js", "mjs", "cjs"].map(
  (extension) => `vite.config.${extension}`
);
const BODY_CHARS = 524_288;
const CONTAINER_MARKS = ["/.dockerenv", "/run/.containerenv"];
const ANY_HOST = new Set(["0.0.0.0", "[::]"]);
const MAX_HOPS = 3;
const REDIRECT_MIN = 300;
const REDIRECT_MAX = 399;
const SCHEME_SOURCE = /^[a-z][\d+.a-z-]*:$/u;
const HOST_SOURCE =
  /^(?:(?<scheme>[a-z][\d+.a-z-]*):\/\/)?(?<host>\*|[^:/]+)(?::(?<port>\*|\d+))?(?:\/.*)?$/u;
const META_TAG = /<meta\b[^>]*>/giu;
const CSP_EQUIV = /http-equiv\s*=\s*["']?content-security-policy["'\s/>]/iu;
const CONTENT_ATTR =
  /\bcontent\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/iu;
const ENTITIES: Record<string, string> = {
  "&#39;": "'",
  "&amp;": "&",
  "&apos;": "'",
  "&quot;": '"',
};
const ENTITY = /&(?:#39|amp|apos|quot);/gu;

const localOf = (url: string): string | null => {
  try {
    const parsed = new URL(url);

    if (isLoopbackHost(parsed.hostname)) {
      return parsed.href;
    }

    const own = Object.values(networkInterfaces()).flatMap((list) =>
      (list ?? []).map((entry) =>
        entry.family === "IPv6" ? `[${entry.address}]` : entry.address
      )
    );

    if (!ANY_HOST.has(parsed.hostname) && !own.includes(parsed.hostname)) {
      return null;
    }

    parsed.hostname = "localhost";

    return parsed.href;
  } catch {
    return null;
  }
};

const mayAllow = (source: string, port: number): boolean => {
  const value = source.toLowerCase();

  if (value === "*" || value === "ws:" || value === "http:") {
    return true;
  }

  if (value.startsWith("'") || SCHEME_SOURCE.test(value)) {
    return false;
  }

  const groups = HOST_SOURCE.exec(value)?.groups;

  if (groups === undefined) {
    return true;
  }

  const { host = "", port: wanted, scheme } = groups;

  return (
    (scheme === undefined || scheme === "ws" || scheme === "http") &&
    (host === "*" || host === "127.0.0.1") &&
    (wanted === "*" || wanted === String(port))
  );
};

const policyBlocks = (policy: string, port: number): boolean => {
  const directives = new Map<string, string[]>();

  for (const part of policy.split(";")) {
    const [raw, ...sources] = part.trim().split(/\s+/u);
    const name = raw?.toLowerCase() ?? "";

    if (name !== "" && !directives.has(name)) {
      directives.set(name, sources);
    }
  }

  const sources =
    directives.get("connect-src") ?? directives.get("default-src");

  return (
    sources !== undefined &&
    !sources.some((source) => source !== "" && mayAllow(source, port))
  );
};

const metaPolicies = (html: string): string[] =>
  [...html.matchAll(META_TAG)].flatMap(([tag]) => {
    if (!CSP_EQUIV.test(tag)) {
      return [];
    }

    const groups = CONTENT_ATTR.exec(tag)?.groups;
    const content = groups?.double ?? groups?.single;

    return content === undefined
      ? []
      : [content.replaceAll(ENTITY, (entity) => ENTITIES[entity] ?? entity)];
  });

const bodyOf = async (response: Response): Promise<string> => {
  const type = response.headers.get("content-type") ?? "";

  if (!type.includes("html")) {
    return "";
  }

  const text = await response.text();

  return text.slice(0, BODY_CHARS);
};

const refused = (error: unknown): boolean => {
  const cause: unknown =
    error instanceof Error && "cause" in error ? error.cause : undefined;

  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    cause.code === "ECONNREFUSED"
  );
};

const landing = async (url: string, hops: number): Promise<Response | null> => {
  const response = await fetch(url, {
    headers: { accept: "text/html" },
    redirect: "manual",
    signal: AbortSignal.timeout(PROBE_MS),
  });

  if (response.status < REDIRECT_MIN || response.status > REDIRECT_MAX) {
    return response;
  }

  const next = new URL(response.headers.get("location") ?? "", url);

  return hops < MAX_HOPS && next.origin === new URL(url).origin
    ? await landing(next.href, hops + 1)
    : null;
};

const probe = async (url: string, port: number): Promise<Blocker | null> => {
  try {
    const response = await landing(url, 0);

    if (response === null) {
      return null;
    }

    const header = response.headers.get("content-security-policy") ?? "";

    if (header.split(",").some((policy) => policyBlocks(policy, port))) {
      return { kind: "csp", url, where: "header" };
    }

    const html = await bodyOf(response);

    return metaPolicies(html).some((policy) => policyBlocks(policy, port))
      ? { kind: "csp", url, where: "meta" }
      : null;
  } catch (error) {
    return refused(error) ? { kind: "down", url } : null;
  }
};

const viaVite = (roots: readonly string[]): boolean =>
  roots.some((root) =>
    VITE_CONFIGS.some((name) => {
      try {
        return readFileSync(nodePath.join(root, name), "utf-8").includes(
          "pomitka/vite"
        );
      } catch {
        return false;
      }
    })
  );

const diagnose = async (
  urls: readonly string[],
  port: number,
  roots: readonly string[]
): Promise<Diagnosis> => {
  const [url] = urls;
  const container = CONTAINER_MARKS.some((mark) => existsSync(mark));
  const relay = viaVite(roots);

  if (url === undefined) {
    return { blocker: null, container, https: false, relay };
  }

  const loopback = isLoopbackHost(new URL(url).hostname);

  return {
    blocker: loopback
      ? await probe(url, port)
      : { kind: "host", local: localOf(url), url },
    container,
    https: url.startsWith("https:"),
    relay,
  };
};

export type { Blocker, Diagnosis };
export { aliasesOf, diagnose, localOf, policyBlocks };
