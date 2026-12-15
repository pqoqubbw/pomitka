import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { createServer as createNetServer } from "node:net";
import path from "node:path";

import { chromium } from "playwright";
import type { Browser } from "playwright";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  onTestFinished,
} from "vitest";

import { acceptOf, parseFrames, textFrame } from "../src/cli/live/frames";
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

describe("pomitka now", () => {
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

  it(
    "reads the open tab, waits for the fix and shows what changed",
    async () => {
      const run = await freshRun();

      state.run = run;

      const empty = await runCli(run, ["now", "--timeout", "1"]);
      const { browser } = state;

      if (browser === null) {
        throw new Error("the browser did not start");
      }

      const context = await browser.newContext();

      onTestFinished(async () => {
        await runCli(run, ["live", "--stop"]);
        await context.close();
      });

      const page = await context.newPage();

      await page.goto(state.url);

      const unpaired = await runCli(run, ["now", "--timeout", "3"]);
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
      const first = await runCli(run, ["now", "--json"]);
      const plain = await runCli(run, ["now"]);
      const before = JSON.parse(first.stdout) as Doc;

      await page.evaluate(() => {
        const button = document.querySelector("#save");

        if (button) {
          button.textContent = "save";
        }
      });

      const twice = await runCli(run, ["live"]);
      const second = await runCli(run, [
        "now",
        "--json",
        "--after",
        String(before.live.rev),
      ]);
      const after = JSON.parse(second.stdout) as Doc;

      await runCli(run, ["live", "--stop"]);

      const upgraded = await runCli(run, ["now", "--json"]);

      const warnings: string[] = [];
      const received: string[] = [];

      page.on("console", (message) => {
        if (message.type() === "warning") {
          warnings.push(message.text());
        }
      });

      await runCli(run, ["live", "--stop"]);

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
        squatter.listen(run.port, "127.0.0.1", resolve);
      });

      await page.reload();

      await new Promise<void>((resolve) => {
        setTimeout(resolve, LEAK_WINDOW_MS);
      });

      const leakedOnReady = received.some(
        (text) => text.includes('"state"') || text.includes('"focus"')
      );

      mode.reply = "pair";

      const stranger = await browser.newContext();
      const fresh = await stranger.newPage();

      await fresh.goto(
        `${state.url}reset/9f86d081884c7d659a2feaa0c55ad015a3bf4f1b?token=secret`
      );

      await new Promise<void>((resolve) => {
        setTimeout(resolve, LEAK_WINDOW_MS);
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

      await runCli(run, ["now", "--timeout", "1"]);
      await page.reload();

      await page.evaluate(() => {
        globalThis.dispatchEvent(new Event("blur"));
      });

      const away = await runCli(run, ["now", "--json"]);

      const hellos = received
        .filter((text) => text.includes('"hello"'))
        .map((text) => JSON.parse(text) as { kid?: string; path?: string });

      expect({
        after: [
          after.exit,
          after.live.diff?.fixed.length,
          after.reports[0]?.issues.length,
        ],
        hello: [
          hellos.some((hello) => hello.kid !== undefined),
          hellos
            .filter((hello) => hello.kid !== undefined)
            .every((hello) => hello.path === undefined),
          hellos
            .filter((hello) => hello.kid === undefined)
            .map((hello) => hello.path),
          received.some(
            (text) => text.includes("secret") || text.includes("9f86d081")
          ),
        ],
        away: [away.code, away.stdout.includes('"rev"')],
        upgraded: [upgraded.code, upgraded.stdout.includes('"rev"')],
        text: [
          plain.stdout.startsWith(`tab ${before.live.tab.id} on ${state.url}`),
          plain.stdout.includes("\n  fix: "),
          plain.stderr.includes(
            `pomitka now --tab ${before.live.tab.id} --after ${before.live.rev}`
          ),
        ],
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
        hello: [true, true, [undefined], false],
        away: [1, true],
        upgraded: [0, true],
        text: [true, true, true],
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

  it(
    "keeps removed and closed findings apart from fixed ones and never reads a closed tab",
    async () => {
      const run = await freshRun();

      state.run = run;

      const { browser } = state;

      if (browser === null) {
        throw new Error("the browser did not start");
      }

      const context = await browser.newContext();

      onTestFinished(async () => {
        await runCli(run, ["live", "--stop"]);
        await context.close();
      });

      await runCli(run, ["now", "--timeout", "1"]);

      const page = await context.newPage();

      await page.goto(`${state.url}menu`);

      const pairing: { link: string } = { link: "" };

      await expect
        .poll(
          async () => {
            const unpaired = await runCli(run, ["now", "--timeout", "3"]);

            pairing.link =
              /open (?<link>\S+#pomitka-pair=\S+) once/u.exec(unpaired.stderr)
                ?.groups?.link ?? "";

            return pairing.link !== "";
          },
          { timeout: 20_000 }
        )
        .toBe(true);

      await page.goto(pairing.link);

      await page.waitForFunction(
        () => localStorage.getItem("pomitka:live") !== null,
        null,
        { timeout: 5000 }
      );

      await page.goto(`${state.url}menu`);

      const read = await runCli(run, ["now", "--json"]);
      const first = JSON.parse(read.stdout) as Live;
      const labels = new Map(
        (first.reports[0]?.issues ?? []).map((issue) => [
          issue.id,
          `${issue.rule} ${issue.selector}`,
        ])
      );
      const idOf = (label: string): string =>
        [...labels].find(([, name]) => name === label)?.[0] ?? "";
      const named = (ids: string[] = []): string[] =>
        ids.map((id) => labels.get(id) ?? id).toSorted();

      await page.evaluate((id) => {
        const target: unknown = Reflect.get(globalThis, "pomitka");
        const answer: unknown =
          typeof target === "object" && target !== null
            ? Reflect.get(target, "answer")
            : undefined;

        if (typeof answer === "function") {
          Reflect.apply(answer, target, [id, "bug"]);
        }
      }, idOf("target #save"));

      const marked: { code: number | null; doc: Live | null } = {
        code: null,
        doc: null,
      };

      await expect
        .poll(
          async () => {
            const polled = await runCli(run, ["now", "--json"]);
            const doc = JSON.parse(polled.stdout) as Live;

            marked.code = polled.code;
            marked.doc = doc;

            return doc.live.rev > first.live.rev;
          },
          { timeout: 20_000 }
        )
        .toBe(true);

      const answered = marked.doc;

      if (answered === null) {
        throw new Error("the tab sent no answer");
      }

      await page.evaluate(() => {
        document.querySelector("#pick")?.remove();
        document.querySelector("img")?.remove();

        const save = document.querySelector("#save");

        if (save) {
          save.textContent = "save";
        }
      });

      const args = [
        "now",
        "--tab",
        first.live.tab.id,
        "--after",
        String(answered.live.rev),
      ];
      const after = await runCli(run, [...args, "--json"]);
      const again = await runCli(run, args);
      const found = (JSON.parse(after.stdout) as Live).live.diff;

      await page.close();

      const gone = await runCli(run, ["now", "--json"]);
      const error = JSON.parse(
        gone.stderr.trim().split("\n").at(-1) ?? "{}"
      ) as {
        error?: { reason: string };
      };

      expect({
        after: [
          after.code,
          again.code,
          again.stderr.includes(`pomitka now --tab ${first.live.tab.id}\n`),
        ],
        answered: [
          marked.code,
          answered.reports[0]?.issues
            .filter((issue) => issue.answered !== undefined)
            .map(
              (issue) => `${labels.get(issue.id) ?? ""} ${issue.answered ?? ""}`
            ),
        ],
        diff: found && {
          closed: named(found.closed),
          fixed: named(found.fixed),
          removed: named(found.removed),
          still: found.still.length,
        },
        gone: [gone.code, gone.stdout, error.error?.reason],
      }).toStrictEqual({
        after: [1, 1, true],
        answered: [1, ["target #save bug"]],
        diff: {
          closed: ["name #close", "target #close"],
          fixed: ["name #save", "target #save"],
          removed: [
            "image-alt html > body > main > p > img:nth-of-type(1)",
            "name #close",
            "target #close",
          ],
          still: 1,
        },
        gone: [2, "", "tab_gone"],
      });
    },
    TIMEOUT_MS
  );

  it(
    "points the user at the page and the reason when no tab is connected",
    async () => {
      const run = await freshRun();

      state.run = run;

      const { browser } = state;

      if (browser === null) {
        throw new Error("the browser did not start");
      }

      const context = await browser.newContext();

      onTestFinished(async () => {
        await runCli(run, ["live", "--stop"]);
        await context.close();
      });

      const configure = (config: Record<string, unknown>): void => {
        writeFileSync(
          path.join(run.cwd, "pomitka.config.json"),
          JSON.stringify(config)
        );
      };

      configure({ base: `http://localhost:${await freePort()}` });

      const down = await runCli(run, ["now", "--timeout", "1", "--json"]);

      configure({ base: state.url, routes: ["/locked"] });

      const locked = await runCli(run, ["now", "--timeout", "1", "--json"]);

      configure({ base: state.url, routes: ["/deep/page?x=1"] });

      const first = linkOf(await runCli(run, ["now", "--timeout", "1"]));
      const again = linkOf(await runCli(run, ["now", "--timeout", "1"]));
      const page = await context.newPage();

      await page.goto(first);

      const read = await runCli(run, ["now", "--json"]);
      const other = await context.newPage();

      await other.goto(state.url);

      await expect
        .poll(
          async () => {
            const result = await runCli(run, ["now"]);

            return result.stdout;
          },
          { timeout: 20_000 }
        )
        .toContain("1 more tab of this project is open: tab ");

      const warnings: string[] = [];

      other.on("console", (message) => {
        if (message.type() === "warning") {
          warnings.push(message.text());
        }
      });

      await other.goto(`${state.url}locked`);

      await expect
        .poll(() => warnings.join("\n"), { timeout: 10_000 })
        .toContain("content security policy blocks ws://127.0.0.1:");

      await page.close();
      await other.close();

      const loop = state.url.replace("localhost", "127.0.0.1");
      const looped = await context.newPage();

      await looped.goto(`${loop}deep/page`);

      const asked = { link: "" };

      await expect
        .poll(
          async () => {
            asked.link = linkOf(await runCli(run, ["now", "--timeout", "1"]));

            return asked.link.startsWith(`${loop}deep/page#pomitka-pair=`);
          },
          { timeout: 20_000 }
        )
        .toBe(true);

      await looped.goto(asked.link);

      const viaLoop = await runCli(run, ["now", "--json"]);

      expect({
        again: again === first,
        loop: [viaLoop.code, (JSON.parse(viaLoop.stdout) as Doc).live.tab.url],
        causes: [down.code, causeOf(down), locked.code, causeOf(locked)],
        link: first.startsWith(`${state.url}deep/page?x=1#pomitka-pair=`),
        read: [read.code, (JSON.parse(read.stdout) as Doc).live.tab.url],
      }).toStrictEqual({
        again: true,
        loop: [1, `${loop}deep/page`],
        causes: [2, "server_down", 2, "csp"],
        link: true,
        read: [1, `${state.url}deep/page?x=1`],
      });
    },
    TIMEOUT_MS
  );
});
