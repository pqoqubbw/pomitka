import { spawn } from "node:child_process";
import { createServer } from "node:http";
import type { Server } from "node:http";
import path from "node:path";

import { chromium } from "playwright";

type Result = { code: number | null; stdout: string; stderr: string };

type RunOptions = {
  env?: Record<string, string>;
  closeStdout?: boolean;
  input?: string;
};

const CLI = path.resolve(import.meta.dirname, "../dist/cli.js");

const CHROME_PATH = process.env.CHROME_PATH ?? chromium.executablePath();

const TIMEOUT_MS = 120_000;

const CLEARED_VARS = new Set([
  "AI_AGENT",
  "CLAUDECODE",
  "CLAUDE_CODE",
  "CI",
  "GITHUB_ACTIONS",
  "FORCE_COLOR",
  "NO_COLOR",
  "npm_config_user_agent",
]);

const page = (body: string): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>fixture</title></head><body><main>${body}</main></body></html>`;

const BROKEN = page(
  '<p style="color:#ccc;background:#fff;font-size:16px">faint words in a paragraph</p><div role="banana">odd</div>'
);

const FIXED = page(
  '<p style="color:#111;background:#fff;font-size:16px">clear words in a paragraph</p><div>odd</div>'
);

const DARK_ONLY = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>dark</title><style>p{color:#111;background:#fff;font-size:16px}@media (prefers-color-scheme: dark){p{color:#333;background:#000}}</style></head><body><main><p>words in a paragraph</p></main></body></html>`;

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><text x="4" y="24" fill="#ccc">hi</text></svg>';

const envOf = (extra: Record<string, string> = {}): NodeJS.ProcessEnv => ({
  ...Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !CLEARED_VARS.has(name))
  ),
  CHROME_PATH,
  ...extra,
});

const runCli = async (
  args: string[],
  cwd: string,
  options: RunOptions = {}
): Promise<Result> =>
  await new Promise<Result>((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd,
      env: envOf(options.env),
    });
    let stdout = "";
    let stderr = "";

    if (options.input !== undefined) {
      child.stdin.end(options.input);
    }

    if (options.closeStdout === true) {
      child.stdout.destroy();
    } else {
      child.stdout.on("data", (chunk: Buffer) => {
        stdout += chunk.toString();
      });
    }

    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("close", (code) => {
      resolve({ code, stderr, stdout });
    });
  });

type Site = { html: string; url: string };

const closeServer = async (server: Server): Promise<void> => {
  await new Promise<void>((resolve) => {
    server.close(() => {
      resolve();
    });
  });
};

const site = async (
  html: string,
  onTestFinished: (fn: () => Promise<void>) => void
): Promise<Site> => {
  const served: Site = { html, url: "" };
  const server = createServer((request, response) => {
    if (request.url === "/icon.svg") {
      response.setHeader("content-type", "image/svg+xml");
      response.end(SVG);

      return;
    }

    response.setHeader("content-type", "text/html");

    if (request.url === "/404") {
      response.statusCode = 404;
    }

    response.end(served.html);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();

  served.url = `http://127.0.0.1:${typeof address === "object" && address !== null ? address.port : 0}/`;

  onTestFinished(async () => {
    await closeServer(server);
  });

  return served;
};

const LATE_DATA = page(
  '<p>loading</p><script>addEventListener("load", () => { setTimeout(() => { document.querySelector("main").insertAdjacentHTML("beforeend", \'<div role="banana">odd</div>\'); }, 800); });</script>'
);

const docOf = (text: string): { scheme: string; summary: { urls: number } } =>
  JSON.parse(text) as { scheme: string; summary: { urls: number } };

const freePort = async (): Promise<number> => {
  const server = createServer();

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();

  await closeServer(server);

  return typeof address === "object" && address !== null ? address.port : 0;
};

const lastIn = (cwd: string): string => path.join(cwd, ".pomitka", "last.json");

export type { Result, RunOptions, Site };
export {
  BROKEN,
  CHROME_PATH,
  CLI,
  closeServer,
  DARK_ONLY,
  docOf,
  envOf,
  FIXED,
  freePort,
  lastIn,
  LATE_DATA,
  page,
  runCli,
  site,
  TIMEOUT_MS,
};
