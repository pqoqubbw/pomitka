import { readFileSync, readdirSync } from "node:fs";
import type { Dirent } from "node:fs";
import nodePath from "node:path";

import { isRecord } from "./util";

type RouteFile = { route: string; file: string };

const MAX_ROUTES = 10;
const MAX_DEPTH = 8;
const SOURCE = /\.(?:[cm]?[jt]sx?|mdx?)$/u;
const PAGE_FILE = /^page\.(?:[cm]?[jt]sx?|mdx?)$/u;
const ROUTE_GROUP = /^\([^.)][^)]*\)$/u;
const NOT_PAGES = new Set(["404", "500"]);
const NOT_ROUTES = new Set(["api", "test", "spec", "stories"]);
const APP_DIRS = ["app", "src/app"];
const PAGES_DIRS = ["pages", "src/pages"];
const TANSTACK_DIRS = ["src/routes", "app/routes"];
const TANSTACK = [
  "@tanstack/react-router",
  "@tanstack/solid-router",
  "@tanstack/react-start",
  "@tanstack/solid-start",
];

const entriesOf = (dir: string): Dirent[] => {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};

const skipped = (name: string): boolean =>
  name === "api" ||
  name === "node_modules" ||
  /^[._@[]/u.test(name) ||
  name.startsWith("(.");

const appRoutes = (dir: string, route: string, depth: number): RouteFile[] => {
  if (depth > MAX_DEPTH) {
    return [];
  }

  const entries = entriesOf(dir);
  const page = entries.find(
    (entry) => entry.isFile() && PAGE_FILE.test(entry.name)
  );
  const own =
    page === undefined
      ? []
      : [{ file: nodePath.join(dir, page.name), route: route || "/" }];

  return [
    ...own,
    ...entries
      .filter((entry) => entry.isDirectory() && !skipped(entry.name))
      .flatMap((entry) =>
        appRoutes(
          nodePath.join(dir, entry.name),
          ROUTE_GROUP.test(entry.name) ? route : `${route}/${entry.name}`,
          depth + 1
        )
      ),
  ];
};

const pageRoutes = (dir: string, route: string, depth: number): RouteFile[] => {
  if (depth > MAX_DEPTH) {
    return [];
  }

  return entriesOf(dir).flatMap((entry) => {
    const path = nodePath.join(dir, entry.name);

    if (skipped(entry.name)) {
      return [];
    }

    if (entry.isDirectory()) {
      return pageRoutes(path, `${route}/${entry.name}`, depth + 1);
    }

    const name = entry.name.replace(SOURCE, "");

    if (!entry.isFile() || name === entry.name || name.includes(".")) {
      return [];
    }

    if (NOT_PAGES.has(name)) {
      return [];
    }

    return [
      {
        file: path,
        route: name === "index" ? route || "/" : `${route}/${name}`,
      },
    ];
  });
};

const tanstackSegments = (parts: readonly string[]): string[] | null => {
  const segments: string[] = [];

  for (const part of parts) {
    if (/^[$[{-]/u.test(part) || NOT_ROUTES.has(part)) {
      return null;
    }

    if (
      part !== "index" &&
      part !== "route" &&
      !part.startsWith("_") &&
      !ROUTE_GROUP.test(part)
    ) {
      segments.push(part.replace(/_$/u, ""));
    }
  }

  return segments;
};

const tanstackRoutes = (
  dir: string,
  parents: readonly string[],
  depth: number
): RouteFile[] => {
  if (depth > MAX_DEPTH) {
    return [];
  }

  return entriesOf(dir).flatMap((entry) => {
    const path = nodePath.join(dir, entry.name);

    if (entry.name.startsWith("-") || entry.name.startsWith(".")) {
      return [];
    }

    if (entry.isDirectory()) {
      return tanstackRoutes(path, [...parents, entry.name], depth + 1);
    }

    const name = entry.name.replace(SOURCE, "").replace(/\.lazy$/u, "");

    const last = name.split(".").at(-1) ?? "";

    if (!entry.isFile() || name === entry.name || last.startsWith("_")) {
      return [];
    }

    const segments = tanstackSegments([...parents, ...name.split(".")]);

    return segments === null
      ? []
      : [{ file: path, route: `/${segments.join("/")}` }];
  });
};

const depsOf = (cwd: string): Set<string> => {
  try {
    const pkg: unknown = JSON.parse(
      readFileSync(nodePath.join(cwd, "package.json"), "utf-8")
    );

    return isRecord(pkg)
      ? new Set(
          [pkg.dependencies, pkg.devDependencies].flatMap((deps) =>
            isRecord(deps) ? Object.keys(deps) : []
          )
        )
      : new Set();
  } catch {
    return new Set();
  }
};

const routeFilesOf = (cwd: string): RouteFile[] => {
  const deps = depsOf(cwd);
  const next = deps.has("next")
    ? [
        ...APP_DIRS.flatMap((dir) => appRoutes(nodePath.join(cwd, dir), "", 0)),
        ...PAGES_DIRS.flatMap((dir) =>
          pageRoutes(nodePath.join(cwd, dir), "", 0)
        ),
      ]
    : [];
  const tanstack = TANSTACK.some((name) => deps.has(name))
    ? TANSTACK_DIRS.flatMap((dir) =>
        tanstackRoutes(nodePath.join(cwd, dir), [], 0)
      )
    : [];

  return [...next, ...tanstack];
};

const depthOf = (route: string): number =>
  route === "/" ? 0 : route.split("/").length;

const ERROR_PAGE = /^(?:\d{3}|not-found|error|_error|global-error)$/u;

const errorPage = (route: string): boolean =>
  route.split("/").some((segment) => ERROR_PAGE.test(segment));

const routesOf = (cwd: string): string[] => {
  const routes = [
    ...new Set(
      routeFilesOf(cwd)
        .map((found) => found.route)
        .filter((route) => !errorPage(route))
    ),
  ].toSorted((a, b) => depthOf(a) - depthOf(b) || a.localeCompare(b));

  return routes.length === 0 ? ["/"] : routes.slice(0, MAX_ROUTES);
};

export type { RouteFile };
export { routeFilesOf, routesOf };
