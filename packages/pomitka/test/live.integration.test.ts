import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

import { describe, expect, it, onTestFinished } from "vitest";

import { acceptOf, parseFrames, textFrame } from "../src/cli/live/frames";
import type { Doc } from "./live-kit";
import {
  causeOf,
  freePort,
  freshRun,
  LEAK_WINDOW_MS,
  linkOf,
  runCli,
  serveLive,
  state,
  TIMEOUT_MS,
} from "./live-kit";

describe("pomitka now", () => {
  serveLive();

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
