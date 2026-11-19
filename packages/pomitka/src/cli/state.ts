import { spawnSync } from "node:child_process";
import {
  chmodSync,
  closeSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from "node:fs";
import type { Stats } from "node:fs";
import nodePath from "node:path";

import { failWith } from "./failure";

const STATE_DIR = ".pomitka";
const DIR_MODE = 0o700;
const FILE_MODE = 0o600;
const IGNORE_ALL = "*\n";
const SHARED_MODE = 0o644;

const statOf = (path: string): Stats | null => {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
};

const ownUid = (): number | null =>
  typeof process.getuid === "function" ? process.getuid() : null;

const refuse = (path: string, why: string): Error =>
  failWith({
    details: [`remove ${path} and run the command again`],
    headline: `can't use ${path}: ${why}.`,
    reason: "config",
  });

const writeAtomic = (
  path: string,
  content: string,
  mode: number = FILE_MODE
): void => {
  const temp = `${path}.${process.pid}.${Date.now()}.tmp`;
  const fd = openSync(temp, "wx", mode);

  try {
    writeSync(fd, content);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }

  try {
    renameSync(temp, path);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
};

const stateDir = (root: string): string => {
  const dir = nodePath.resolve(root, STATE_DIR);
  const stat = statOf(dir);

  if (stat === null) {
    mkdirSync(dir, { mode: DIR_MODE });
  } else if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw refuse(dir, "it is not a plain folder");
  } else {
    const uid = ownUid();

    if (uid !== null && stat.uid !== uid) {
      throw refuse(dir, "another user owns it");
    }

    chmodSync(dir, DIR_MODE);
  }

  const ignore = nodePath.join(dir, ".gitignore");
  const ignoreStat = statOf(ignore);

  if (ignoreStat === null || !ignoreStat.isFile()) {
    if (ignoreStat !== null) {
      rmSync(ignore, { force: true, recursive: true });
    }

    writeAtomic(ignore, IGNORE_ALL);
  }

  return dir;
};

const writeState = (root: string, name: string, content: string): void => {
  writeAtomic(nodePath.join(stateDir(root), name), content);
};

const readState = (path: string): string => {
  const stat = lstatSync(path);

  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw refuse(path, "it is not a plain file");
  }

  return readFileSync(path, "utf-8");
};

const TRACK_TIMEOUT_MS = 3000;

const trackedState = (root: string): boolean => {
  const result = spawnSync("git", ["ls-files", "--", STATE_DIR], {
    cwd: root,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: TRACK_TIMEOUT_MS,
  });

  return result.status === 0 && result.stdout.trim() !== "";
};

export {
  SHARED_MODE,
  STATE_DIR,
  readState,
  stateDir,
  trackedState,
  writeAtomic,
  writeState,
};
