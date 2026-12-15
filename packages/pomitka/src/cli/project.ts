import { createHmac, randomBytes } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import nodePath from "node:path";

import { CONFIG_NAME } from "./config";
import { cacheRoot } from "./login";
import { DIR_MODE, isRecord, parseJson } from "./util";

type Env = Readonly<Record<string, string | undefined>>;

type Project = { id: string; kind: string };

const PROJECT_PATH = "/__pomitka/project";
const KEY_FILE = "project.key";
const KEY_BYTES = 32;
const KEY_MODE = 0o600;
const KEY = /^[\da-f]{64}$/u;
const ID_LENGTH = 16;
const ID = /^[\da-f]{16}$/u;
const KIND = /^[a-z]{1,16}$/u;

const realOf = (dir: string): string => {
  try {
    return realpathSync.native(dir);
  } catch {
    return nodePath.resolve(dir);
  }
};

const readKey = (file: string): string | null => {
  try {
    const stat = lstatSync(file);

    if (!stat.isFile()) {
      return null;
    }

    const key = readFileSync(file, "utf-8").trim();

    return KEY.test(key) ? key : null;
  } catch {
    return null;
  }
};

const projectKeyOf = (env: Env): string | null => {
  const dir = cacheRoot(env);
  const file = nodePath.join(dir, KEY_FILE);
  const known = readKey(file);

  if (known !== null) {
    return known;
  }

  try {
    mkdirSync(dir, { mode: DIR_MODE, recursive: true });

    writeFileSync(file, randomBytes(KEY_BYTES).toString("hex"), {
      flag: "wx",
      mode: KEY_MODE,
    });
  } catch {
    return readKey(file);
  }

  return readKey(file);
};

const projectIdOf = (dir: string, key: string): string =>
  createHmac("sha256", key)
    .update(realOf(dir))
    .digest("hex")
    .slice(0, ID_LENGTH);

const configDirOf = (from: string): string | null => {
  const dir = nodePath.resolve(from);

  if (existsSync(nodePath.join(dir, CONFIG_NAME))) {
    return dir;
  }

  if (existsSync(nodePath.join(dir, ".git")) || dir === homedir()) {
    return null;
  }

  const parent = nodePath.dirname(dir);

  return parent === dir ? null : configDirOf(parent);
};

const projectOfRoot = (root: string, env: Env): Project | null => {
  const key = projectKeyOf(env);

  return key === null
    ? null
    : {
        id: projectIdOf(configDirOf(root) ?? nodePath.resolve(root), key),
        kind: "vite",
      };
};

const parseProject = (text: string): Project | null => {
  const value = parseJson(text);

  return isRecord(value) &&
    typeof value.id === "string" &&
    ID.test(value.id) &&
    typeof value.kind === "string" &&
    KIND.test(value.kind)
    ? { id: value.id, kind: value.kind }
    : null;
};

export type { Project };
export { PROJECT_PATH, parseProject, projectIdOf, projectKeyOf, projectOfRoot };
