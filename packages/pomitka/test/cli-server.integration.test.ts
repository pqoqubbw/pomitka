import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { createServer as createSecureServer } from "node:https";
import { createRequire } from "node:module";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { BROKEN, docOf, runCli, TIMEOUT_MS } from "./cli-kit";
import { scratch } from "./scratch";

type Vite = { url: string; close: () => Promise<void> };

type Served = { url: string; close: () => Promise<void> };

type CheckDoc = {
  reports: {
    url: string;
    status: string;
    server?: { lock: string; warning: string };
    error?: { reason: string; server?: string; details?: string[] };
  }[];
};

type VerifyDoc = {
  failed: { error: { reason: string; server?: string } }[];
  fixed: unknown[];
  new: unknown[];
  still: { url: string }[];
};

const DIST = path.resolve(import.meta.dirname, "../dist");
const CACHE = scratch("pomitka-cache-");
const MAX_TRIES = 5;

process.env.POMITKA_CACHE_DIR = CACHE;

const requireVite = createRequire(
  path.resolve(import.meta.dirname, "../../../apps/playground/package.json")
);

const project = (): string => {
  const root = scratch("pomitka-app-");

  writeFileSync(path.join(root, "index.html"), BROKEN);
  writeFileSync(path.join(root, "pomitka.config.json"), "{}");

  return root;
};

const startVite = async (root: string, port: number): Promise<Vite | null> => {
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
    root,
    server: { host: "127.0.0.1", port, strictPort: port !== 0 },
  });

  try {
    await server.listen();
  } catch {
    await server.close();

    return null;
  }

  const url = new URL(server.resolvedUrls?.local[0] ?? "").origin;

  return {
    close: async () => {
      await server.close();
    },
    url,
  };
};

const nextDoor = async (
  first: string,
  second: string,
  tries = MAX_TRIES
): Promise<[Vite, Vite]> => {
  const one = await startVite(first, 0);

  if (one === null) {
    throw new Error("vite did not start");
  }

  const two = await startVite(second, Number(new URL(one.url).port) + 1);

  if (two !== null) {
    return [one, two];
  }

  await one.close();

  if (tries <= 1) {
    throw new Error("no two free ports in a row");
  }

  return await nextDoor(first, second, tries - 1);
};

const movedFrom = async (
  root: string,
  port: number,
  tries = MAX_TRIES
): Promise<Vite> => {
  const moved = await startVite(root, port + 1);

  if (moved !== null) {
    return moved;
  }

  if (tries <= 1) {
    throw new Error("no free port after the first server");
  }

  return await movedFrom(root, port + 1, tries - 1);
};

const listening = async (): Promise<Server> => {
  const server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/html" }).end(BROKEN);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "::", resolve);
  });

  return server;
};

const portOfServer = (server: Server): number => {
  const address = server.address();

  return typeof address === "object" && address !== null ? address.port : 0;
};

const closing = async (server: Server): Promise<void> => {
  await new Promise<void>((resolve) => {
    server.close(() => {
      resolve();
    });
  });
};

const nextOf = (stderr: string): string | undefined =>
  stderr.split("\n").find((line) => line.startsWith("next:"));

const reasonOf = (json: string): unknown =>
  (docOf(json) as unknown as CheckDoc).reports[0]?.error?.reason;

const serve = async (secure: {
  key: string;
  cert: string;
}): Promise<Served> => {
  const server = createSecureServer(secure, (_request, response) => {
    response.writeHead(200, { "content-type": "text/html" }).end(BROKEN);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  const bound =
    typeof address === "object" && address !== null ? address.port : 0;

  return {
    close: async () => {
      await new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      });
    },
    url: `https://127.0.0.1:${bound}`,
  };
};

describe.concurrent("pomitka cli picks the server", () => {
  it(
    "refuses another project's vite server at base and checks what you name",
    async () => {
      const cwd = project();
      const [other, own] = await nextDoor(project(), cwd);

      writeFileSync(
        path.join(cwd, "pomitka.config.json"),
        JSON.stringify({ base: other.url, routes: ["/"] })
      );

      try {
        const refused = await runCli(["check", "--json"], cwd);
        const text = await runCli(["check", "--scheme", "light", "/"], cwd);
        const typed = await runCli(["check", "--json", `${other.url}/`], cwd);
        const again = await runCli(["verify", "--json"], cwd);
        const named = await runCli(["check", "--json"], cwd, {
          env: { POMITKA_BASE: own.url },
        });

        const report = (json: string): unknown => {
          const doc = docOf(json) as unknown as CheckDoc;

          return doc.reports.map((each) => [each.url, each.status]);
        };

        expect({
          named: [named.code, report(named.stdout)],
          next: nextOf(text.stderr),
          refused: [
            refused.code,
            (docOf(refused.stdout) as unknown as CheckDoc).reports[0]?.error,
          ],
          typed: [
            typed.code,
            report(typed.stdout),
            typed.stderr.includes("serves another project folder"),
          ],
          again: [
            again.code,
            (docOf(again.stdout) as unknown as VerifyDoc).failed,
            again.stderr.includes("serves another project folder"),
          ],
        }).toStrictEqual({
          named: [1, [[`${own.url}/`, "ok"]]],
          next: `next: npx pomitka check --scheme light / --base ${own.url}`,
          refused: [
            2,
            {
              details: [
                "pomitka/vite there serves another project folder",
                `this project's dev server answers at ${own.url}`,
              ],
              message: `can't check ${other.url}/: the server at ${new URL(other.url).host} runs another project.`,
              reason: "wrong_server",
              server: own.url,
            },
          ],
          typed: [1, [[`${other.url}/`, "ok"]], true],
          again: [1, [], true],
        });
      } finally {
        await other.close();
        await own.close();
      }
    },
    TIMEOUT_MS
  );

  it(
    "checks a *.localhost base and notes next dev running on another port",
    async () => {
      const cwd = project();
      const plain = await listening();
      const locked = await listening();
      const port = portOfServer(plain);
      const lockPort = portOfServer(locked);
      const own = `http://localhost:${lockPort}`;

      mkdirSync(path.join(cwd, ".next", "dev"), { recursive: true });

      writeFileSync(
        path.join(cwd, ".next", "dev", "lock"),
        JSON.stringify({ appUrl: own, pid: process.pid, port: lockPort })
      );

      writeFileSync(
        path.join(cwd, "pomitka.config.json"),
        JSON.stringify({ base: `http://app.localhost:${port}`, routes: ["/"] })
      );

      try {
        const json = await runCli(["check", "--json"], cwd);
        const text = await runCli(["check"], cwd);
        const [report] = (docOf(json.stdout) as unknown as CheckDoc).reports;

        expect({
          code: json.code,
          next: nextOf(text.stderr),
          server: report?.server,
          status: report?.status,
          summed: text.stdout.includes(
            `1 url may not be this project's next server (next dev runs on localhost:${lockPort})`
          ),
          warned: text.stdout.includes(
            `this project's next dev server runs at ${own}, so these findings may be from another app. if that is the app, check it with --base ${own}`
          ),
        }).toStrictEqual({
          code: 1,
          next: "next: npx pomitka verify",
          server: { lock: own, warning: "next_elsewhere" },
          status: "ok",
          summed: true,
          warned: true,
        });
      } finally {
        await Promise.all([closing(plain), closing(locked)]);
      }
    },
    TIMEOUT_MS
  );

  it(
    "asks which project answers before verify and before a page reads it",
    async () => {
      const cwd = project();
      const [first, own] = await nextDoor(cwd, cwd);
      const probe = `${own.url}/__pomitka/project`;

      writeFileSync(
        path.join(cwd, "pomitka.config.json"),
        JSON.stringify({ base: first.url, routes: ["/"] })
      );

      const checked = await runCli(["check"], cwd);

      await first.close();

      const other = await startVite(project(), Number(new URL(first.url).port));

      if (other === null) {
        throw new Error("vite did not start");
      }

      try {
        const plain = await fetch(probe);
        const page = await fetch(probe, {
          headers: { origin: other.url },
        });
        const embedded = await fetch(probe, {
          headers: { "sec-fetch-site": "same-site" },
        });
        const verified = await runCli(["verify", "--json"], cwd);
        const text = await runCli(["verify"], cwd);
        const doc = docOf(verified.stdout) as unknown as {
          failed: { error: { reason: string; server?: string } }[];
          fixed: unknown[];
        };

        expect({
          checked: checked.code,
          next: nextOf(text.stderr),
          plain: [
            plain.status,
            plain.headers.get("access-control-allow-origin"),
          ],
          refused: [page.status, embedded.status],
          verified: [
            verified.code,
            doc.fixed,
            doc.failed.map((entry) => [entry.error.reason, entry.error.server]),
          ],
        }).toStrictEqual({
          checked: 1,
          next: `next: npx pomitka verify --base ${own.url}`,
          plain: [200, null],
          refused: [404, 404],
          verified: [2, [], [["wrong_server", own.url]]],
        });
      } finally {
        await other.close();
        await own.close();
      }
    },
    TIMEOUT_MS
  );

  it(
    "verifies on the server you name with --base after it moved",
    async () => {
      const cwd = project();
      const first = await startVite(cwd, 0);

      if (first === null) {
        throw new Error("vite did not start");
      }

      writeFileSync(
        path.join(cwd, "pomitka.config.json"),
        JSON.stringify({ base: first.url, routes: ["/"] })
      );

      const checked = await runCli(["check"], cwd);

      await first.close();

      const moved = await movedFrom(cwd, Number(new URL(first.url).port));

      try {
        const plain = await runCli(["verify", "--json"], cwd);
        const verified = await runCli(
          ["verify", "--json", "--base", moved.url],
          cwd
        );
        const doc = docOf(verified.stdout) as unknown as VerifyDoc;
        const before = docOf(plain.stdout) as unknown as VerifyDoc;

        expect({
          checked: checked.code,
          plain: [
            plain.code,
            before.failed.map((entry) => [
              entry.error.reason,
              entry.error.server,
            ]),
          ],
          verified: [
            verified.code,
            doc.failed,
            doc.fixed,
            doc.new,
            [...new Set(doc.still.map((entry) => entry.url))],
          ],
        }).toStrictEqual({
          checked: 1,
          plain: [2, [["wrong_server", moved.url]]],
          verified: [1, [], [], [], [`${moved.url}/`]],
        });
      } finally {
        await moved.close();
      }
    },
    TIMEOUT_MS
  );

  it(
    "loads a self-signed loopback server only with --insecure-localhost",
    async (context) => {
      const cwd = scratch("pomitka-cert-");
      const made = spawnSync(
        "openssl",
        [
          "req",
          "-x509",
          "-newkey",
          "rsa:2048",
          "-nodes",
          "-days",
          "1",
          "-subj",
          "/CN=localhost",
          "-keyout",
          path.join(cwd, "key.pem"),
          "-out",
          path.join(cwd, "cert.pem"),
        ],
        { encoding: "utf-8" }
      );

      context.skip(
        made.status !== 0,
        "openssl is needed to make a self-signed certificate"
      );

      const served = await serve({
        cert: readFileSync(path.join(cwd, "cert.pem"), "utf-8"),
        key: readFileSync(path.join(cwd, "key.pem"), "utf-8"),
      });

      try {
        const refused = await runCli(
          ["check", "--json", `${served.url}/`],
          cwd
        );
        const text = await runCli(["check", `${served.url}/`], cwd);
        const allowed = await runCli(
          ["check", "--json", `${served.url}/`],
          cwd,
          { env: { POMITKA_INSECURE_LOCALHOST: "1" } }
        );

        expect({
          allowed: [allowed.code, reasonOf(allowed.stdout)],
          next: nextOf(text.stderr),
          refused: [refused.code, reasonOf(refused.stdout)],
        }).toStrictEqual({
          allowed: [1, undefined],
          next: `next: npx pomitka check ${served.url}/ --insecure-localhost`,
          refused: [2, "untrusted_cert"],
        });
      } finally {
        await served.close();
      }
    },
    TIMEOUT_MS
  );
});
