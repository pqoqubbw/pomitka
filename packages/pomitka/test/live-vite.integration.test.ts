import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "playwright";
import { afterAll, describe, expect, it } from "vitest";

type Result = { code: number | null; stdout: string; stderr: string };

type Doc = {
  exit: number;
  live: { rev: number; diff?: { fixed: string[] } };
  reports: { issues: { rule: string }[] }[];
};

const CLI = path.resolve(import.meta.dirname, "../dist/cli.js");
const DIST = path.resolve(import.meta.dirname, "../dist");
const TIMEOUT_MS = 180_000;
const PORT = 7900 + Math.floor(Math.random() * 90);
const DIR = mkdtempSync(path.join(tmpdir(), "pv-"));
const CWD = mkdtempSync(path.join(tmpdir(), "pomitka-vite-"));
const ROOT = mkdtempSync(path.join(tmpdir(), "pomitka-vite-app-"));

process.env.POMITKA_LIVE_DIR = DIR;
process.env.POMITKA_LIVE_PORT = String(PORT);

const ENV = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) =>
        !["CI", "CLAUDECODE", "AI_AGENT", "GITHUB_ACTIONS"].includes(name)
    )
  ),
  POMITKA_LIVE_DIR: DIR,
  POMITKA_LIVE_PORT: String(PORT),
};

const runCli = async (args: string[]): Promise<Result> =>
  await new Promise<Result>((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd: CWD,
      env: ENV,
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

const state: { close: (() => Promise<void>) | null } = { close: null };

describe("pomitka now through vite", () => {
  afterAll(async () => {
    await runCli(["live", "--stop"]);
    await state.close?.();
  });

  it(
    "reads the tab over the dev server without touching the live port",
    async () => {
      writeFileSync(
        path.join(ROOT, "index.html"),
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>vite</title></head><body><main><button id="save"></button></main><script type="module" src="/main.js"></script></body></html>'
      );

      writeFileSync(
        path.join(ROOT, "main.js"),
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
        root: ROOT,
        server: { host: "localhost", port: 0 },
      });

      await server.listen();

      const browser = await chromium.launch();

      state.close = async () => {
        await browser.close();
        await server.close();
      };

      const url = server.resolvedUrls?.local[0] ?? "";
      const page = await browser.newPage();
      const errors: string[] = [];

      page.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(message.text());
        }
      });

      await page.goto(url);

      const first = docOf(await runCli(["now", "--json"]));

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

          setTimeout(resolve, 500);
        });

        forged.addEventListener("error", () => {
          resolve();
        });
      });

      forged.close();

      const afterForgery = docOf(await runCli(["now", "--json"]));

      await page.evaluate(() => {
        const button = document.querySelector("#save");

        if (button) {
          button.textContent = "save";
        }
      });

      const fixedRaw = await runCli([
        "now",
        "--json",
        "--after",
        String(first.live.rev),
      ]);

      const fixed = docOf(fixedRaw);

      await runCli(["live", "--stop"]);

      await page.evaluate(() => {
        const button = document.querySelector("#save");

        if (button) {
          button.textContent = "";
        }
      });

      const back = await runCli(["now", "--json"]);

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
        forged: afterForgery.reports[0]?.issues.some(
          (issue) => issue.rule === "forged"
        ),
      }).toStrictEqual({
        back: [1, ["name"]],
        errors: [],
        first: [1, ["name"]],
        fixed: [0, 1],
        forged: false,
      });
    },
    TIMEOUT_MS
  );
});
