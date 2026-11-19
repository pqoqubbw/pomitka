import { chmodSync, lstatSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import nodePath from "node:path";

import { writeAtomic } from "../state";

type Key = { key: string; origin: string };

const DIR_MODE = 0o700;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const liveDir = (): string => {
  const own = process.env.POMITKA_LIVE_DIR;

  if (own !== undefined && own !== "") {
    return own;
  }

  const name =
    typeof process.getuid === "function"
      ? String(process.getuid())
      : userInfo().username;

  return nodePath.join(tmpdir(), `pomitka-${name}`);
};

const socketPathOf = (dir: string): string =>
  process.platform === "win32"
    ? `\\\\.\\pipe\\pomitka-live-${userInfo().username}`
    : nodePath.join(dir, "live.sock");

const isMissing = (error: unknown): boolean =>
  error instanceof Error && "code" in error && error.code === "ENOENT";

const ensureDir = (dir: string): void => {
  try {
    const stat = lstatSync(dir);

    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`${dir} is not a plain folder`);
    }

    if (typeof process.getuid === "function" && stat.uid !== process.getuid()) {
      throw new Error(`another user owns ${dir}`);
    }

    chmodSync(dir, DIR_MODE);
  } catch (error) {
    if (!isMissing(error)) {
      throw error;
    }

    mkdirSync(dir, { mode: DIR_MODE, recursive: true });
  }
};

const readKeys = (path: string): Map<string, Key> => {
  try {
    const raw: unknown = JSON.parse(readFileSync(path, "utf-8"));

    if (!isRecord(raw)) {
      return new Map();
    }

    return new Map(
      Object.entries(raw).flatMap(([kid, value]): [string, Key][] =>
        isRecord(value) &&
        typeof value.key === "string" &&
        typeof value.origin === "string"
          ? [[kid, { key: value.key, origin: value.origin }]]
          : []
      )
    );
  } catch {
    return new Map();
  }
};

const saveKeys = (path: string, keys: ReadonlyMap<string, Key>): void => {
  writeAtomic(path, `${JSON.stringify(Object.fromEntries(keys))}\n`);
};

export type { Key };
export { ensureDir, isRecord, liveDir, readKeys, saveKeys, socketPathOf };
