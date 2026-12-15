import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import nodePath from "node:path";

import { CONFIG_NAME } from "../config";

type Scope = { root: string; exact: boolean };

const realDir = (dir: string): string => {
  try {
    return realpathSync.native(dir);
  } catch {
    return nodePath.resolve(dir);
  }
};

const configDirOf = (dir: string): string | null => {
  if (existsSync(nodePath.join(dir, CONFIG_NAME))) {
    return dir;
  }

  if (existsSync(nodePath.join(dir, ".git")) || dir === homedir()) {
    return null;
  }

  const parent = nodePath.dirname(dir);

  return parent === dir ? null : configDirOf(parent);
};

const projectOf = (dir: string): string => {
  const real = realDir(dir);

  return configDirOf(real) ?? rootOf(real);
};

const under = (child: string, parent: string): boolean =>
  child.startsWith(`${parent}${nodePath.sep}`);

const ownRepo = (dir: string, top: string): boolean =>
  dir === top ||
  (!existsSync(nodePath.join(dir, ".git")) &&
    ownRepo(nodePath.dirname(dir), top));

const within = (root: string, scope: Scope): boolean =>
  root === scope.root ||
  (!scope.exact && under(root, scope.root) && ownRepo(root, scope.root));

const MARKS = ["package.json", ".git"];

const rootOf = (dir: string): string => {
  const real = realDir(dir);

  const walk = (at: string): string | null => {
    if (MARKS.some((mark) => existsSync(nodePath.join(at, mark)))) {
      return at;
    }

    const parent = nodePath.dirname(at);

    return parent === at || at === homedir() ? null : walk(parent);
  };

  return walk(real) ?? real;
};

const scopeOf = (value: unknown): Scope | undefined =>
  typeof value === "object" &&
  value !== null &&
  "root" in value &&
  "exact" in value &&
  typeof value.root === "string" &&
  value.root !== "" &&
  typeof value.exact === "boolean"
    ? { exact: value.exact, root: value.root }
    : undefined;

export type { Scope };
export { projectOf, realDir, rootOf, scopeOf, within };
