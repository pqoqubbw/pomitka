import nodePath from "node:path";

import { Launcher, launch } from "chrome-launcher";

type Browser = {
  port: number;
  kill: () => void;
};

const HEADLESS_FLAG = "--headless=new";

const FLAGS: string[] = [
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--use-mock-keychain",
  "--password-store=basic",
];

const INSTALL_HELP: string = [
  "pomitka: no Chrome found",
  "install one with: npx @puppeteer/browsers install chrome-headless-shell@stable",
  "or point CHROME_PATH at an existing Chrome or Chromium binary",
].join("\n");

const NOT_FOUND_CODES = new Set([
  "ERR_LAUNCHER_NOT_INSTALLED",
  "ERR_LAUNCHER_PATH_NOT_SET",
  "ENOENT",
]);

const isNotFound = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  typeof error.code === "string" &&
  NOT_FOUND_CODES.has(error.code);

const isHeadlessShell = (binary: string | undefined): boolean =>
  binary !== undefined &&
  nodePath.basename(binary).toLowerCase().includes("headless-shell");

const flagsFor = (binary: string | undefined): string[] =>
  isHeadlessShell(binary) ? FLAGS : [HEADLESS_FLAG, ...FLAGS];

const binaryOf = (): string | undefined => {
  const given = process.env.CHROME_PATH;

  if (given !== undefined && given !== "") {
    return given;
  }

  try {
    return Launcher.getFirstInstallation();
  } catch {
    return undefined;
  }
};

const launchBrowser = async (): Promise<Browser> => {
  const chrome = await launch({
    chromeFlags: flagsFor(binaryOf()),
    handleSIGINT: false,
  });

  return {
    kill: () => {
      chrome.kill();
    },
    port: chrome.port,
  };
};

export type { Browser };
export { INSTALL_HELP, flagsFor, isNotFound, launchBrowser };
