import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  BROKEN,
  CLI,
  closeServer,
  DARK_ONLY,
  docOf,
  envOf,
  FIXED,
  freePort,
  LATE_DATA,
  runCli,
  site,
  TIMEOUT_MS,
} from "./cli-kit";
import { scratch } from "./scratch";

describe.concurrent("pomitka cli in the fix loop", () => {
  it(
    "fails a url fast when nothing listens and says to start the server",
    async () => {
      const port = await freePort();
      const cwd = scratch("pomitka-down-");
      const checked = await runCli(
        ["check", "--json", `http://127.0.0.1:${port}/`],
        cwd
      );
      const doc = JSON.parse(checked.stdout) as {
        reports: { error?: { reason: string; hint?: string } }[];
      };
      const verified = await runCli(["verify"], cwd);
      const line = `nothing answers at 127.0.0.1:${port} yet, waiting up to 10 s for the server`;

      expect({
        code: checked.code,
        error: doc.reports[0]?.error,
        verify: verified.code,
        waits: verified.stderr.split(line).length - 1,
        waiting: checked.stderr.includes(line),
      }).toMatchObject({
        code: 3,
        error: { hint: "start the dev server", reason: "page_error" },
        verify: 3,
        waits: 1,
        waiting: true,
      });
    },
    TIMEOUT_MS
  );

  it(
    "waits for a dev server that starts after the check",
    async ({ onTestFinished }) => {
      const port = await freePort();
      const cwd = scratch("pomitka-starting-");
      const server = createServer((_request, response) => {
        response.setHeader("content-type", "text/html");
        response.end(FIXED);
      });

      onTestFinished(async () => {
        if (server.listening) {
          await closeServer(server);
        }
      });

      const child = spawn(
        process.execPath,
        [CLI, "check", `http://127.0.0.1:${port}/`],
        { cwd, env: envOf() }
      );
      let stderr = "";

      child.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString();

        if (stderr.includes("nothing answers") && !server.listening) {
          server.listen(port, "127.0.0.1");
        }
      });

      const code = await new Promise<number | null>((resolve) => {
        child.on("close", resolve);
      });

      expect({
        code,
        waited: stderr.includes("nothing answers"),
      }).toStrictEqual({ code: 0, waited: true });
    },
    TIMEOUT_MS
  );

  it(
    "checks content that arrives after load",
    async ({ onTestFinished }) => {
      const served = await site(LATE_DATA, onTestFinished);
      const cwd = scratch("pomitka-late-");
      const checked = await runCli(["check", "--json", served.url], cwd);
      const doc = JSON.parse(checked.stdout) as {
        reports: { issues: { rule: string; tier: string }[] }[];
      };

      expect(
        doc.reports[0]?.issues
          .filter((issue) => issue.tier === "certain")
          .map((issue) => issue.rule)
      ).toStrictEqual(["role"]);
    },
    TIMEOUT_MS
  );

  it(
    "lists findings of a page that failed in the last check as still",
    async ({ onTestFinished }) => {
      const state = { status: 503 };
      const server = createServer((_request, response) => {
        response.statusCode = state.status;
        response.setHeader("content-type", "text/html");
        response.end(BROKEN);
      });

      await new Promise<void>((resolve) => {
        server.listen(0, "127.0.0.1", resolve);
      });

      onTestFinished(async () => {
        await closeServer(server);
      });

      const address = server.address();
      const url = `http://127.0.0.1:${typeof address === "object" && address !== null ? address.port : 0}/`;
      const cwd = scratch("pomitka-failed-before-");
      const checked = await runCli(["check", url], cwd);

      state.status = 200;

      const verified = await runCli(["verify", "--json"], cwd);
      const diff = JSON.parse(verified.stdout) as {
        new: unknown[];
        still: { issue: { rule: string } }[];
      };

      expect({
        check: checked.code,
        fresh: diff.new.length,
        still: diff.still.map((entry) => entry.issue.rule).toSorted(),
      }).toStrictEqual({ check: 3, fresh: 0, still: ["contrast", "role"] });
    },
    TIMEOUT_MS
  );

  it(
    "verifies the config routes and the scheme from the config",
    async ({ onTestFinished }) => {
      const served = await site(DARK_ONLY, onTestFinished);
      const cwd = scratch("pomitka-config-verify-");

      writeFileSync(
        path.join(cwd, "pomitka.config.json"),
        JSON.stringify({
          base: served.url,
          routes: ["/", "/settings"],
          scheme: "both",
        })
      );

      const checked = await runCli(["check", "--json", "/settings"], cwd);
      const verified = await runCli(["verify", "--json"], cwd);

      const diff = JSON.parse(verified.stdout) as {
        new: { url: string }[];
        still: { url: string }[];
      };

      expect({
        check: docOf(checked.stdout),
        fresh: diff.new.length,
        still: diff.still.map((entry) => entry.url),
        verify: docOf(verified.stdout),
      }).toMatchObject({
        check: { scheme: "both", summary: { urls: 1 } },
        fresh: 0,
        still: [served.url, `${served.url}settings`],
        verify: { scheme: "both", summary: { urls: 2 } },
      });
    },
    TIMEOUT_MS
  );
});
