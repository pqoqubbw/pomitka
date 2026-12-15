import { chmodSync, lstatSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import nodePath from "node:path";

import { writeAtomic } from "../state";
import { DIR_MODE, isRecord } from "../util";

type Key = { key: string; origin: string; at: number; used: boolean };

const PIPE_HASH = 12;

const liveDir = (): string => {
  const own = process.env.POMITKA_LIVE_DIR;

  if (own !== undefined && own !== "") {
    return nodePath.resolve(own);
  }

  const name =
    typeof process.getuid === "function"
      ? String(process.getuid())
      : userInfo().username;

  return nodePath.join(tmpdir(), `pomitka-${name}`);
};

const socketPathOf = (dir: string): string =>
  process.platform === "win32"
    ? `\\\\.\\pipe\\pomitka-live-${userInfo().username}-${process.getBuiltinModule("node:crypto").createHash("sha256").update(dir).digest("hex").slice(0, PIPE_HASH)}`
    : nodePath.join(dir, "live.sock");

const ensureDir = (dir: string): void => {
  try {
    mkdirSync(nodePath.dirname(dir), { mode: DIR_MODE, recursive: true });
    mkdirSync(dir, { mode: DIR_MODE });
  } catch (error) {
    if (!(
      error instanceof Error &&
      "code" in error &&
      error.code === "EEXIST"
    )) {
      throw error;
    }
  }

  const stat = lstatSync(dir);

  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new Error(`${dir} is not a plain folder`);
  }

  if (typeof process.getuid === "function" && stat.uid !== process.getuid()) {
    throw new Error(`another user owns ${dir}`);
  }

  chmodSync(dir, DIR_MODE);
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
          ? [
              [
                kid,
                {
                  at: typeof value.at === "number" ? value.at : 0,
                  key: value.key,
                  origin: value.origin,
                  used: value.used !== false,
                },
              ],
            ]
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
export { ensureDir, liveDir, readKeys, saveKeys, socketPathOf };
