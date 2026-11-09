import { launch } from "chrome-launcher";

type Browser = {
  port: number;
  kill: () => void;
};

const FLAGS: string[] = [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
];

const INSTALL_HELP: string = [
  "virka: no Chrome found",
  "install one with: npx @puppeteer/browsers install chrome-headless-shell@stable",
  "or point CHROME_PATH at an existing Chrome or Chromium binary",
].join("\n");

const launchBrowser = async (): Promise<Browser> => {
  const chrome = await launch({ chromeFlags: FLAGS, handleSIGINT: false });

  return {
    kill: () => {
      chrome.kill();
    },
    port: chrome.port,
  };
};

export type { Browser };
export { INSTALL_HELP, launchBrowser };
