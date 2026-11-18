import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

type Result = { code: number | null; stdout: string; stderr: string };

const CLI = path.resolve(import.meta.dirname, "../dist/cli.js");
const IIFE = path.resolve(import.meta.dirname, "../dist/pomitka.iife.js");
const ASCII_MAX = 0x7f;

const CHROME_PATH = process.env.CHROME_PATH ?? chromium.executablePath();

const TIMEOUT_MS = 120_000;

const page = (body: string): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>fixture</title></head><body><main>${body}</main></body></html>`;

const BROKEN = page(
  '<p style="color:#ccc;background:#fff;font-size:16px">faint words in a paragraph</p><div role="banana">odd</div>'
);

const FIXED = page(
  '<p style="color:#111;background:#fff;font-size:16px">clear words in a paragraph</p><div>odd</div>'
);

const HIDDEN = page(
  '<p aria-hidden="true" style="color:#ccc;background:#fff;font-size:16px">faint words in a paragraph</p><div>odd</div>'
);

const CWD = mkdtempSync(path.join(tmpdir(), "pomitka-cli-"));

const state: {
  cwd: string;
  html: string;
  last: string;
  server: Server | null;
  url: string;
} = {
  cwd: CWD,
  html: BROKEN,
  last: path.join(CWD, ".pomitka", "last.json"),
  server: null,
  url: "",
};

const runCli = async (args: string[], cwd: string): Promise<Result> =>
  await new Promise<Result>((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd,
      env: { ...process.env, CHROME_PATH },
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

describe("pomitka cli", () => {
  beforeAll(async () => {
    const server = createServer((_request, response) => {
      response.setHeader("content-type", "text/html");
      response.end(state.html);
    });

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();

    state.server = server;
    state.url = `http://127.0.0.1:${typeof address === "object" && address !== null ? address.port : 0}/`;
  });

  afterAll(async () => {
    const { server } = state;

    if (server) {
      await new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      });
    }
  });

  it("ships a script tag build that works without a charset", () => {
    const bytes = readFileSync(IIFE);

    expect(bytes.some((byte) => byte > ASCII_MAX)).toBeFalsy();
  });

  it(
    "reports issues and writes the last run",
    async () => {
      const checked = await runCli(["check", state.url], state.cwd);

      expect(checked.code).toBe(1);
      expect(checked.stdout).toContain("contrast");
      expect(checked.stdout).toContain("role");

      const saved: unknown = JSON.parse(readFileSync(state.last, "utf-8"));

      expect(Array.isArray(saved)).toBeTruthy();
    },
    TIMEOUT_MS
  );

  it(
    "verifies the fix",
    async () => {
      state.html = FIXED;

      const verified = await runCli(
        ["verify", "--against", state.last],
        state.cwd
      );

      expect(verified.code).toBe(0);
      expect(verified.stdout).toContain("fixed");
    },
    TIMEOUT_MS
  );

  it(
    "does not count hiding the element as a fix",
    async () => {
      state.html = BROKEN;

      const checked = await runCli(["check", state.url], state.cwd);

      state.html = HIDDEN;

      const hidden = await runCli(["verify"], state.cwd);
      const rechecked = await runCli(["check", state.url], state.cwd);
      const again = await runCli(["verify"], state.cwd);

      state.html = FIXED;

      const fixed = await runCli(["verify"], state.cwd);

      expect([
        checked.code,
        hidden.code,
        rechecked.code,
        again.code,
        fixed.code,
      ]).toStrictEqual([1, 1, 1, 1, 0]);

      expect(`${hidden.stdout}${rechecked.stdout}`).toMatch(
        /hidden with aria-hidden="true"[\s\S]*hidden with aria-hidden="true"/u
      );

      expect(again.stdout).toContain("hidden 1");
      expect(fixed.stdout).toContain("fixed 1");
      expect(fixed.stdout).not.toContain("hidden 1");
    },
    TIMEOUT_MS
  );
});

const INNER = page("<button></button>");

const serveFrames = async (
  routes: Record<string, string>
): Promise<{ server: Server; port: number }> => {
  const server = createServer((request, response) => {
    response.setHeader("content-type", "text/html");
    response.end(routes[request.url ?? "/"] ?? INNER);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();

  return {
    port: typeof address === "object" && address !== null ? address.port : 0,
    server,
  };
};

describe("pomitka cli with frames", () => {
  it(
    "checks same-origin and cross-site frames and names the frame",
    async () => {
      const other = await serveFrames({});
      const outer = await serveFrames({
        "/": page(
          `<iframe src="/inner" title="same"></iframe><iframe src="http://localhost:${other.port}/inner" title="other"></iframe><iframe src="/bare" title="tracker" style="width:0;height:0;border:0"></iframe>`
        ),
        "/bare": "<!doctype html><html><body><p>pixel</p></body></html>",
      });

      try {
        const checked = await runCli(
          ["check", "--json", `http://127.0.0.1:${outer.port}/`],
          mkdtempSync(path.join(tmpdir(), "pomitka-frames-"))
        );
        const [report] = JSON.parse(checked.stdout) as {
          issues: { rule: string; frame?: string }[];
        }[];
        const frames = (report?.issues ?? [])
          .filter((issue) => issue.rule === "name")
          .map((issue) => new URL(issue.frame ?? "about:blank").host)
          .toSorted();

        expect(frames).toStrictEqual([
          `127.0.0.1:${outer.port}`,
          `localhost:${other.port}`,
        ]);

        expect(
          (report?.issues ?? []).filter((issue) =>
            String(issue.frame).endsWith("/bare")
          )
        ).toStrictEqual([]);
      } finally {
        await Promise.all(
          [outer.server, other.server].map(async (server) => {
            await new Promise<void>((resolve) => {
              server.close(() => {
                resolve();
              });
            });
          })
        );
      }
    },
    TIMEOUT_MS
  );
});
