import { readFileSync } from "node:fs";
import nodePath from "node:path";

type Level = "aa" | "aaa";

type Config = {
  base?: string;
  routes?: string[];
  level?: Level;
  all?: boolean;
};

type Found = { path: string; config: Config };

const CONFIG_NAME = "virka.config.json";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isLevel = (value: unknown): value is Level =>
  value === "aa" || value === "aaa";

const parseConfig = (text: string): Config => {
  const raw: unknown = JSON.parse(text);

  if (!isRecord(raw)) {
    throw new Error("the config must be a json object");
  }

  const { all, base, level, routes } = raw;
  const config: Config = {};

  if (base !== undefined) {
    if (typeof base !== "string") {
      throw new TypeError("config base must be a string");
    }

    config.base = base;
  }

  if (routes !== undefined) {
    if (
      !Array.isArray(routes) ||
      !routes.every((route) => typeof route === "string")
    ) {
      throw new Error("config routes must be an array of strings");
    }

    config.routes = routes;
  }

  if (level !== undefined) {
    if (!isLevel(level)) {
      throw new Error('config level must be "aa" or "aaa"');
    }

    config.level = level;
  }

  if (all !== undefined) {
    if (typeof all !== "boolean") {
      throw new TypeError("config all must be a boolean");
    }

    config.all = all;
  }

  return config;
};

const readIfExists = (path: string): string | null => {
  try {
    return readFileSync(path, "utf-8");
  } catch {
    return null;
  }
};

const findConfig = (from: string): Found | null => {
  const dir = nodePath.resolve(from);
  const file = nodePath.join(dir, CONFIG_NAME);
  const text = readIfExists(file);

  if (text !== null) {
    return { config: parseConfig(text), path: file };
  }

  const parent = nodePath.dirname(dir);

  return parent === dir ? null : findConfig(parent);
};

const withScheme = (value: string): string =>
  /^[a-z][a-z\d+.-]*:\/\//iu.test(value) ? value : `http://${value}`;

const urlsOf = (positional: string[], config: Config): string[] => {
  const base = config.base === undefined ? undefined : withScheme(config.base);

  if (positional.length > 0) {
    return positional.map((value) =>
      base !== undefined && value.startsWith("/")
        ? new URL(value, base).href
        : withScheme(value)
    );
  }

  if (base === undefined) {
    return [];
  }

  const routes = config.routes ?? [];

  return routes.length === 0
    ? [new URL(base).href]
    : routes.map((route) => new URL(route, base).href);
};

export type { Config, Found, Level };
export { CONFIG_NAME, findConfig, parseConfig, urlsOf };
