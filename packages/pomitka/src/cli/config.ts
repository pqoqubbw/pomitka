import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import nodePath from "node:path";

import type { Schemes } from "./args";
import { failWith, messageOf } from "./failure";
import { isRecord } from "./util";

type Level = "aa" | "aaa";

type Config = {
  base?: string;
  routes?: string[];
  level?: Level;
  all?: boolean;
  scheme?: Schemes;
};

type Found = { path: string; config: Config; unknown: string[] };

const CONFIG_NAME = "pomitka.config.json";

const KEYS = ["base", "routes", "level", "all", "scheme"] as const;

const KNOWN_KEYS = new Set<string>(["$schema", ...KEYS]);

const PAGE_EXTENSIONS = new Set([
  "asp",
  "aspx",
  "htm",
  "html",
  "jsp",
  "md",
  "php",
  "shtml",
  "txt",
  "xhtml",
  "xml",
]);

const isLevel = (value: unknown): value is Level =>
  value === "aa" || value === "aaa";

const isSchemes = (value: unknown): value is Schemes =>
  value === "light" || value === "dark" || value === "both";

const parseConfig = (text: string): Config => {
  const raw: unknown = JSON.parse(text);

  if (!isRecord(raw)) {
    throw new Error("it must be a json object");
  }

  const { all, base, level, routes, scheme } = raw;
  const config: Config = {};

  if (base !== undefined) {
    if (typeof base !== "string") {
      throw new TypeError("base must be a string");
    }

    config.base = base;
  }

  if (routes !== undefined) {
    if (
      !Array.isArray(routes) ||
      !routes.every((route) => typeof route === "string")
    ) {
      throw new Error("routes must be an array of strings");
    }

    config.routes = routes;
  }

  if (level !== undefined) {
    if (!isLevel(level)) {
      throw new Error('level must be "aa" or "aaa"');
    }

    config.level = level;
  }

  if (all !== undefined) {
    if (typeof all !== "boolean") {
      throw new TypeError("all must be a boolean");
    }

    config.all = all;
  }

  if (scheme !== undefined) {
    if (!isSchemes(scheme)) {
      throw new Error('scheme must be "light", "dark" or "both"');
    }

    config.scheme = scheme;
  }

  return config;
};

const unknownKeys = (text: string): string[] => {
  const raw: unknown = JSON.parse(text);

  return isRecord(raw)
    ? Object.keys(raw).filter((key) => !KNOWN_KEYS.has(key))
    : [];
};

const readIfExists = (path: string): string | null => {
  try {
    return readFileSync(path, "utf-8");
  } catch {
    return null;
  }
};

const readConfig = (file: string, text: string, from: string): Found => {
  try {
    return {
      config: parseConfig(text),
      path: file,
      unknown: unknownKeys(text),
    };
  } catch (error) {
    const syntax = error instanceof SyntaxError;

    throw failWith({
      details: syntax ? [messageOf(error)] : [],
      headline: `can't read ${nodePath.relative(from, file) || file}: ${syntax ? "it is not valid json" : messageOf(error)}.`,
      reason: "config",
    });
  }
};

const findConfig = (from: string, start: string = from): Found | null => {
  const dir = nodePath.resolve(from);
  const file = nodePath.join(dir, CONFIG_NAME);
  const text = readIfExists(file);

  if (text !== null) {
    return readConfig(file, text, nodePath.resolve(start));
  }

  if (existsSync(nodePath.join(dir, ".git")) || dir === homedir()) {
    return null;
  }

  const parent = nodePath.dirname(dir);

  return parent === dir ? null : findConfig(parent, start);
};

const allOf = (flag: boolean, config: Config): boolean =>
  flag || (config.all ?? false);

const stateRootOf = (cwd: string, found: Found | null): string =>
  found === null ? cwd : nodePath.dirname(found.path);

const SCHEME = /^[a-z][a-z\d+.-]*:\/\//iu;

const withScheme = (value: string): string =>
  SCHEME.test(value) ? value : `http://${value}`;

const isPage = (segment: string): boolean =>
  PAGE_EXTENSIONS.has(
    segment.slice(segment.lastIndexOf(".") + 1).toLowerCase()
  );

const isRoute = (value: string): boolean => {
  if (value.startsWith("/")) {
    return true;
  }

  if (SCHEME.test(value) || value.includes(":")) {
    return false;
  }

  const [first = ""] = value.split(/[/?#]/u);

  return !first.includes(".") || isPage(first);
};

const parseUrl = (value: string, label: string): URL => {
  try {
    return new URL(value);
  } catch {
    throw failWith({
      headline: `can't check ${value}: ${label} is not a valid url.`,
      reason: label === "config base" ? "config" : "usage",
    });
  }
};

const joinRoute = (base: URL, route: string): string => {
  const prefix = base.href.endsWith("/") ? base.href : `${base.href}/`;

  return parseUrl(`${prefix}${route.replace(/^\/+/u, "")}`, "the route").href;
};

const baseOverrideOf = (
  flag: string | undefined,
  env: Readonly<Record<string, string | undefined>>
): string | undefined => {
  const fromEnv = env.POMITKA_BASE?.trim() ?? "";

  return flag ?? (fromEnv === "" ? undefined : fromEnv);
};

const withBase = (
  config: Config,
  flag: string | undefined,
  env: Readonly<Record<string, string | undefined>>
): Config => {
  const value = baseOverrideOf(flag, env);

  if (value === undefined) {
    return config;
  }

  const from = flag === undefined ? "POMITKA_BASE" : "--base";

  try {
    const url = new URL(withScheme(value));

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new TypeError(url.protocol);
    }
  } catch {
    throw failWith({
      details: ["use an http or https url, like http://localhost:3000"],
      headline: `can't use ${from} ${value}: it is not a valid url.`,
      reason: flag === undefined ? "config" : "usage",
    });
  }

  return { ...config, base: value };
};

const urlsOf = (positional: string[], config: Config): string[] => {
  const base =
    config.base === undefined
      ? undefined
      : parseUrl(withScheme(config.base), "config base");

  if (positional.length > 0) {
    return positional.map((value) => {
      if (base !== undefined && isRoute(value)) {
        return joinRoute(base, value);
      }

      if (base === undefined && value.startsWith("/")) {
        throw failWith({
          details: [`pass a full url, or set base in ${CONFIG_NAME}`],
          headline: `can't check ${value} without a base url.`,
          reason: "usage",
        });
      }

      return parseUrl(withScheme(value), "it").href;
    });
  }

  if (base === undefined) {
    return [];
  }

  const routes = config.routes ?? [];

  return routes.length === 0
    ? [base.href]
    : routes.map((route) => joinRoute(base, route));
};

export type { Config, Found, Level };
export {
  CONFIG_NAME,
  KEYS,
  allOf,
  baseOverrideOf,
  findConfig,
  isRoute,
  parseConfig,
  stateRootOf,
  urlsOf,
  withBase,
};
