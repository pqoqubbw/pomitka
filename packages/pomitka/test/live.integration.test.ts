import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "playwright";
import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { acceptOf, parseFrames, textFrame } from "../src/cli/live/frames";

type Result = { code: number | null; stdout: string; stderr: string };

const CLI = path.resolve(import.meta.dirname, "../dist/cli.js");
const IIFE = readFileSync(
  path.resolve(import.meta.dirname, "../dist/pomitka.iife.js"),
  "utf-8"
);
const TIMEOUT_MS = 120_000;
const PORT = 7700 + Math.floor(Math.random() * 200);
const DIR = mkdtempSync(path.join(tmpdir(), "pl-"));
const CWD = mkdtempSync(path.join(tmpdir(), "pomitka-live-"));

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

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>live</title></head>
<body><main><button id="save"></button><p>words</p></main>
<script src="/pomitka.js" data-live-port="${PORT}"></script></body></html>`;

type Doc = {
  exit: number;
  live: { rev: number; tab: { url: string }; diff?: { fixed: string[] } };
  reports: { issues: { rule: string; selector: string }[] }[];
};

const state: { server: Server | null; browser: Browser | null; url: string } = {
  browser: null,
  server: null,
  url: "",
};

describe("pomitka now", () => {
  beforeAll(async () => {
    const server = createServer((request, response) => {
      if (request.url === "/pomitka.js") {
        response.setHeader("content-type", "text/javascript");
        response.end(IIFE);

        return;
      }

      response.setHeader("content-type", "text/html");
      response.end(PAGE);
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
    await runCli(["live", "--stop"]);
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

  it(
    "reads the open tab, waits for the fix and shows what changed",
    async () => {
      const empty = await runCli(["now", "--timeout", "1"]);
      const { browser } = state;

      if (browser === null) {
        throw new Error("the browser did not start");
      }

      const page = await browser.newPage();

      await page.goto(state.url);

      const unpaired = await runCli(["now", "--timeout", "3"]);
      const link = /open (?<link>\S+#pomitka-pair=\S+) once/u.exec(
        unpaired.stderr
      )?.groups?.link;

      await page.goto(link ?? state.url);

      const stripped = await page
        .waitForFunction(() => !location.hash.includes("pomitka-pair"), null, {
          timeout: 5000,
        })
        .then(() => true)
        .catch(() => false);
      const first = await runCli(["now", "--json"]);
      const before = JSON.parse(first.stdout) as Doc;

      await page.evaluate(() => {
        const button = document.querySelector("#save");

        if (button) {
          button.textContent = "save";
        }
      });

      const twice = await runCli(["live"]);
      const second = await runCli([
        "now",
        "--json",
        "--after",
        String(before.live.rev),
      ]);
      const after = JSON.parse(second.stdout) as Doc;

      const warnings: string[] = [];
      const received: string[] = [];

      page.on("console", (message) => {
        if (message.type() === "warning") {
          warnings.push(message.text());
        }
      });

      await runCli(["live", "--stop"]);

      const squatter = createServer();
      const held = new Set<{ destroy: () => void }>();
      const mode: { reply: "ready" | "proof" | "pair" } = { reply: "ready" };

      squatter.on("upgrade", (request, socket) => {
        held.add(socket);

        socket.on("error", () => {
          socket.destroy();
        });

        socket.write(
          `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acceptOf(String(request.headers["sec-websocket-key"]))}\r\n\r\n`
        );

        socket.on("data", (chunk: Buffer) => {
          for (const frame of parseFrames(chunk).frames) {
            const text = frame.payload.toString("utf-8");

            received.push(text);

            if (text.includes('"hello"')) {
              socket.write(
                textFrame(
                  JSON.stringify(
                    {
                      pair: {
                        key: "c".repeat(64),
                        kid: "d".repeat(16),
                        nonce: "b".repeat(32),
                        t: "pair",
                      },
                      proof: {
                        mac: "0".repeat(64),
                        nonce: "b".repeat(32),
                        t: "proof",
                      },
                      ready: { t: "ready" },
                    }[mode.reply]
                  )
                )
              );
            }
          }
        });
      });

      await new Promise<void>((resolve) => {
        squatter.listen(PORT, "127.0.0.1", resolve);
      });

      await page.reload();

      await new Promise<void>((resolve) => {
        setTimeout(resolve, 3000);
      });

      const leakedOnReady = received.some(
        (text) => text.includes('"state"') || text.includes('"focus"')
      );

      mode.reply = "pair";

      const stranger = await browser.newContext();
      const fresh = await stranger.newPage();

      await fresh.goto(state.url);

      await new Promise<void>((resolve) => {
        setTimeout(resolve, 3000);
      });

      const tookKey = await fresh.evaluate(
        () => localStorage.getItem("pomitka:live") !== null
      );
      const leakedOnPair = received.some(
        (text) =>
          text.includes('"auth"') ||
          text.includes('"state"') ||
          text.includes('"focus"')
      );

      await stranger.close();

      mode.reply = "proof";
      await page.reload();

      await expect
        .poll(() => warnings.length, { timeout: 10_000 })
        .toBeGreaterThan(0);

      for (const socket of held) {
        socket.destroy();
      }

      await new Promise<void>((resolve) => {
        squatter.close(() => {
          resolve();
        });
      });

      await page.reload();

      await page.evaluate(() => {
        globalThis.dispatchEvent(new Event("blur"));
      });

      const away = await runCli(["now", "--json"]);

      expect({
        after: [
          after.exit,
          after.live.diff?.fixed.length,
          after.reports[0]?.issues.length,
        ],
        away: [away.code, away.stdout.includes('"rev"')],
        before: [
          first.code,
          before.live.tab.url,
          before.reports[0]?.issues.map(
            (issue) => `${issue.rule} ${issue.selector}`
          ),
        ],
        empty: [
          empty.code,
          empty.stderr.includes("can't find a browser tab running pomitka."),
        ],
        fresh: [tookKey, leakedOnPair],
        pairing: [unpaired.code, link !== undefined, stripped],
        readyBypass: leakedOnReady,
        squatter: [
          warnings.some((text) => text.includes("another program answers")),
          received.some(
            (text) => text.includes('"state"') || text.includes('"auth"')
          ),
        ],
        twice: [twice.code, twice.stderr.includes("already running")],
      }).toStrictEqual({
        after: [0, 1, 0],
        away: [1, true],
        before: [1, state.url, ["name #save"]],
        empty: [2, true],
        fresh: [false, false],
        pairing: [2, true, true],
        readyBypass: false,
        squatter: [true, false],
        twice: [0, true],
      });
    },
    TIMEOUT_MS
  );
});
