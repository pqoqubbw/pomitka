import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import path from "node:path";

import { chromium } from "playwright";
import { describe, expect, it, onTestFinished } from "vitest";

import { scratch } from "./scratch";

type Result = { code: number | null; stdout: string; stderr: string };

type Doc = {
  exit: number;
  live: { rev: number; diff?: { fixed: string[] } };
  reports: { issues: { rule: string }[] }[];
};

const CLI = path.resolve(import.meta.dirname, "../dist/cli.js");
const DIST = path.resolve(import.meta.dirname, "../dist");
const TIMEOUT_MS = 180_000;

const freePort = async (): Promise<number> =>
  await new Promise<number>((resolve, reject) => {
    const probe = createServer();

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
const BASE_ENV = Object.fromEntries(
  Object.entries(process.env).filter(
    ([name]) =>
      !["CI", "CLAUDECODE", "AI_AGENT", "GITHUB_ACTIONS"].includes(name)
  )
);

type Run = { cwd: string; env: Record<string, string | undefined> };

const freshRun = async (): Promise<Run> => {
  const port = await freePort();
  const dir = scratch("pv-");

  process.env.POMITKA_LIVE_DIR = dir;
  process.env.POMITKA_LIVE_PORT = String(port);

  return {
    cwd: scratch("pomitka-vite-"),
    env: {
      ...BASE_ENV,
      POMITKA_LIVE_DIR: dir,
      POMITKA_LIVE_PORT: String(port),
    },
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

const docOf = (result: Result): Doc => JSON.parse(result.stdout) as Doc;

const requireVite = createRequire(
  path.resolve(import.meta.dirname, "../../../apps/playground/package.json")
);

const FORGED_DELIVERY_MS = 500;

describe("pomitka now through vite", () => {
  it(
    "reads the tab over the dev server without touching the live port",
    async () => {
      const elsewhere = await freshRun();
      const root = scratch("pomitka-vite-app-");
      const run = { ...elsewhere, cwd: root };

      writeFileSync(
        path.join(root, "index.html"),
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>vite</title></head><body><main><button id="save"></button></main><script type="module" src="/main.js"></script></body></html>'
      );

      writeFileSync(
        path.join(root, "main.js"),
        'import { start } from "pomitka";\n\nstart();\n'
      );

      const vite = (await import(requireVite.resolve("vite"))) as {
        createServer: (config: unknown) => Promise<{
          listen: () => Promise<unknown>;
          close: () => Promise<void>;
          resolvedUrls: { local: string[] } | null;
        }>;
      };
      const { pomitka } = (await import(path.join(DIST, "vite.js"))) as {
        pomitka: () => unknown;
      };
      const server = await vite.createServer({
        configFile: false,
        logLevel: "silent",
        plugins: [pomitka()],
        resolve: { alias: { pomitka: path.join(DIST, "index.js") } },
        root,
        server: { host: "localhost", port: 0 },
      });

      await server.listen();

      const browser = await chromium.launch();

      onTestFinished(async () => {
        await runCli(run, ["live", "--stop"]);
        await browser.close();
        await server.close();
      });

      const url = server.resolvedUrls?.local[0] ?? "";
      const page = await browser.newPage();
      const errors: string[] = [];

      page.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(message.text());
        }
      });

      await page.goto(url);

      const first = docOf(await runCli(run, ["now", "--json"]));
      const stranger = await runCli(elsewhere, ["now", "--timeout", "2"]);

      const tabId = await page.evaluate(() =>
        sessionStorage.getItem("pomitka:tab")
      );
      const response = await fetch(new URL("/@vite/client", url));
      const client = await response.text();
      const token =
        /const wsToken = "(?<token>[^"]+)"/u.exec(client)?.groups?.token ?? "";
      const forged = new WebSocket(
        `${url.replace("http", "ws")}?token=${token}`,
        {
          headers: { origin: new URL(url).origin },
          protocols: ["vite-hmr"],
        } as unknown as string[]
      );

      await new Promise<void>((resolve) => {
        forged.addEventListener("open", () => {
          forged.send(
            JSON.stringify({
              data: {
                message: {
                  issues: [
                    {
                      headline: "forged",
                      id: "forged",
                      rule: "forged",
                      tier: "certain",
                    },
                  ],
                  seq: 999,
                  settled: true,
                  t: "state",
                },
                tabId,
              },
              event: "pomitka:tab",
              type: "custom",
            })
          );

          setTimeout(resolve, FORGED_DELIVERY_MS);
        });

        forged.addEventListener("error", () => {
          resolve();
        });
      });

      forged.close();

      const afterForgery = docOf(await runCli(run, ["now", "--json"]));

      await page.evaluate(() => {
        const button = document.querySelector("#save");

        if (button) {
          button.textContent = "save";
        }
      });

      const fixedRaw = await runCli(run, [
        "now",
        "--json",
        "--after",
        String(first.live.rev),
      ]);

      const fixed = docOf(fixedRaw);

      await runCli(run, ["live", "--stop"]);

      await page.evaluate(() => {
        const button = document.querySelector("#save");

        if (button) {
          button.textContent = "";
        }
      });

      const back = await runCli(run, ["now", "--json"]);

      expect({
        back: [
          back.code,
          docOf(back).reports[0]?.issues.map((issue) => issue.rule),
        ],
        errors,
        first: [
          first.exit,
          first.reports[0]?.issues.map((issue) => issue.rule),
        ],
        fixed: [fixed.exit, fixed.live.diff?.fixed.length],
        stranger: stranger.code,
        forged: afterForgery.reports[0]?.issues.some(
          (issue) => issue.rule === "forged"
        ),
      }).toStrictEqual({
        back: [1, ["name"]],
        errors: [],
        first: [1, ["name"]],
        fixed: [0, 1],
        forged: false,
        stranger: 2,
      });
    },
    TIMEOUT_MS
  );
});
