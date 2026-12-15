import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
} from "node:fs";
import nodePath from "node:path";

const PLAYWRIGHT_AUTH = [
  "playwright/.auth",
  ".auth",
  "e2e/.auth",
  "tests/.auth",
];

const PLAYWRIGHT_FILES = [
  "tests/auth.json",
  "e2e/auth.json",
  "playwright/auth.json",
  "auth.json",
  "storageState.json",
  "storage-state.json",
];

const PLAYWRIGHT_CONFIGS = [
  "playwright.config.ts",
  "playwright.config.mts",
  "playwright.config.js",
  "playwright.config.mjs",
  "playwright.config.cjs",
];

const STORAGE_STATE = /storageState\s*:\s*["'`](?<file>[^"'`$]+\.json)["'`]/u;

const within = (root: string, full: string): string | null => {
  const relative = nodePath.relative(root, full);

  return relative === "" ||
    relative.startsWith("..") ||
    nodePath.isAbsolute(relative)
    ? null
    : relative.split(nodePath.sep).join("/");
};

const ownFile = (root: string, file: string): string | null => {
  const shown = within(root, nodePath.resolve(root, file));

  try {
    const real = realpathSync(nodePath.resolve(root, file));

    return shown !== null &&
      within(realpathSync(root), real) !== null &&
      lstatSync(real).isFile()
      ? shown
      : null;
  } catch {
    return null;
  }
};

const configuredState = (root: string): string | null => {
  for (const name of PLAYWRIGHT_CONFIGS) {
    const config = ownFile(root, name);
    const match =
      config === null
        ? null
        : STORAGE_STATE.exec(
            readFileSync(nodePath.join(root, config), "utf-8")
          );
    const named = match?.groups?.file;
    const file = named === undefined ? null : ownFile(root, named);

    if (file !== null) {
      return file;
    }
  }

  return null;
};

const playwrightState = (root: string): string | null => {
  const configured = configuredState(root);

  if (configured !== null) {
    return configured;
  }

  for (const dir of PLAYWRIGHT_AUTH) {
    const path = nodePath.join(root, dir);

    if (existsSync(path)) {
      const file = readdirSync(path)
        .toSorted()
        .find((name) => name.endsWith(".json"));

      if (file !== undefined && ownFile(root, `${dir}/${file}`) !== null) {
        return `${dir}/${file}`;
      }
    }
  }

  return PLAYWRIGHT_FILES.find((file) => ownFile(root, file) !== null) ?? null;
};

export { playwrightState };
