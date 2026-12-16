import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { createServer as createNetServer } from "node:net";
import path from "node:path";

import { chromium } from "playwright";
import type { Browser } from "playwright";
import { afterAll, beforeAll } from "vitest";

import { scratch } from "./scratch";

type Result = { code: number | null; stdout: string; stderr: string };

const CLI = path.resolve(import.meta.dirname, "../dist/cli.js");
const IIFE = readFileSync(
  path.resolve(import.meta.dirname, "../dist/pomitka.iife.js"),
  "utf-8"
);
const TIMEOUT_MS = 120_000;

const BASE_ENV = Object.fromEntries(
  Object.entries(process.env).filter(
    ([name]) =>
      !["CI", "CLAUDECODE", "AI_AGENT", "GITHUB_ACTIONS"].includes(name)
  )
);

type Run = {
  port: number;
  cwd: string;
  env: Record<string, string | undefined>;
};

const freePort = async (): Promise<number> =>
  await new Promise<number>((resolve, reject) => {
    const probe = createNetServer();

    probe.once("error", reject);

    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port =
        typeof address === "object" && address !== null ? address.port : 0;

      probe.close(() => {
        resolve(port);
      });
    });
  });

const freshRun = async (): Promise<Run> => {
  const port = await freePort();

  return {
    cwd: scratch("pomitka-live-"),
    env: {
      ...BASE_ENV,
      POMITKA_LIVE_DIR: scratch("pl-"),
      POMITKA_LIVE_PORT: String(port),
    },
    port,
  };
};

const runCli = async (run: Run, args: string[]): Promise<Result> =>
  await new Promise<Result>((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd: run.cwd,
      env: run.env,
    });
    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("close", (code) => {
      resolve({ code, stderr, stdout });
    });
  });

const pageOf = (
  port: number
): string => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>live</title></head>
<body><main><button id="save"></button><p>words</p></main>
<script src="/pomitka.js" data-live-port="${port}"></script></body></html>`;

const menuOf = (
  port: number
): string => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>menu</title></head>
<body><main><button id="save"></button><div role="dialog" aria-label="Pick" id="pick"><button id="close"></button></div><p><img src="/a.png" width="40" height="40"><img src="/b.png" width="40" height="40"></p></main>
<script src="/pomitka.js" data-live-port="${port}"></script></body></html>`;

type Live = {
  exit: number;
  live: {
    rev: number;
    tab: { id: string };
    diff?: {
      fixed: string[];
      removed: string[];
      closed: string[];
      still: string[];
    };
  };
  reports: {
    issues: { id: string; rule: string; selector: string; answered?: string }[];
  }[];
};

type Doc = {
  exit: number;
  live: {
    rev: number;
    tab: { id: string; url: string };
    diff?: { fixed: string[] };
  };
  reports: { issues: { rule: string; selector: string }[] }[];
};

const state: {
  server: Server | null;
  browser: Browser | null;
  url: string;
  run: Run | null;
} = {
  browser: null,
  run: null,
  server: null,
  url: "",
};

const LEAK_WINDOW_MS = 3000;

const causeOf = (result: Result): string | undefined =>
  (
    JSON.parse(result.stderr.trim().split("\n").at(-1) ?? "{}") as {
      error?: { cause?: string };
    }
  ).error?.cause;
const linkOf = (result: Result): string =>
  /(?<link>http\S+#pomitka-pair=[\d.a-f]+)/u.exec(result.stderr)?.groups
    ?.link ?? "";

const serveLive = (): void => {
  beforeAll(async () => {
    const server = createServer((request, response) => {
      if (request.url === "/pomitka.js") {
        response.setHeader("content-type", "text/javascript");
        response.end(IIFE);

        return;
      }

      response.setHeader("content-type", "text/html");

      if (request.url === "/locked") {
        response.setHeader("content-security-policy", "default-src 'self'");
      }

      response.end(
        request.url === "/menu"
          ? menuOf(state.run?.port ?? 0)
          : pageOf(state.run?.port ?? 0)
      );
    });

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();

    state.server = server;
    state.url = `http://localhost:${typeof address === "object" && address !== null ? address.port : 0}/`;
    state.browser = await chromium.launch();
  });

  afterAll(async () => {
    await state.browser?.close();

    const { server } = state;

    if (server) {
      await new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      });
    }
  });
};

export type { Doc, Live };
export {
  causeOf,
  freePort,
  freshRun,
  LEAK_WINDOW_MS,
  linkOf,
  runCli,
  serveLive,
  state,
  TIMEOUT_MS,
};
