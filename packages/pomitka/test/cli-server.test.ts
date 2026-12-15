import { mkdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { parseArgs } from "../src/cli/args";
import { urlsOf, withBase } from "../src/cli/config";
import { failureOf } from "../src/cli/failure";
import {
  parseProject,
  projectIdOf,
  projectKeyOf,
  projectOfRoot,
} from "../src/cli/project";
import {
  baseArgs,
  guardServers,
  nearbyOf,
  nextLockOf,
} from "../src/cli/server";
import type { Look, Seen } from "../src/cli/server";
import { scratch } from "./scratch";

const OURS = "/work/web";
const THEIRS = "/work/docs";
const KEY = "a".repeat(64);

const reasonOf = (run: () => unknown): string | undefined => {
  try {
    run();
  } catch (error) {
    return failureOf(error)?.reason;
  }

  return undefined;
};

const looking =
  (servers: Readonly<Record<string, string | null>>): Look =>
  async (origin) => {
    await Promise.resolve();

    if (!(origin in servers)) {
      return { up: false } satisfies Seen;
    }

    const dir = servers[origin] ?? null;

    return {
      project:
        dir === null ? null : { id: projectIdOf(dir, KEY), kind: "vite" },
      up: true,
    };
  };

const guard = async (
  servers: Readonly<Record<string, string | null>>,
  extra: { urls?: string[]; lock?: string | null } = {}
) =>
  await guardServers({
    base: "http://localhost:3000",
    command: (server) => `pomitka check --base ${server}`,
    id: projectIdOf(OURS, KEY),
    lock: extra.lock ?? null,
    look: looking(servers),
    root: OURS,
    urls: extra.urls ?? ["http://localhost:3000/", "http://localhost:3000/a"],
  });

describe("project identity", () => {
  it("ids the folder that holds the config with a key kept per user", () => {
    const root = scratch("pomitka-project-");
    const cache = scratch("pomitka-cache-");
    const app = path.join(root, "web");
    const nested = path.join(app, "src", "client");
    const link = path.join(root, "link");

    mkdirSync(nested, { recursive: true });
    mkdirSync(path.join(root, ".git"));
    writeFileSync(path.join(app, "pomitka.config.json"), "{}");
    symlinkSync(app, link);

    const env = { POMITKA_CACHE_DIR: cache };
    const key = projectKeyOf(env) ?? "";

    expect([
      projectKeyOf(env) === key,
      statSync(path.join(cache, "project.key")).mode % 0o1000,
      projectOfRoot(nested, env),
      projectOfRoot(root, env)?.id === projectIdOf(root, key),
      projectIdOf(link, key) === projectIdOf(app, key),
      projectIdOf(app, KEY) === projectIdOf(app, key),
    ]).toStrictEqual([
      true,
      0o600,
      { id: projectIdOf(app, key), kind: "vite" },
      true,
      true,
      false,
    ]);

    expect([
      parseProject(JSON.stringify({ id: projectIdOf(app, key), kind: "vite" })),
      parseProject('{"id":"nope","kind":"vite"}'),
      parseProject("<!doctype html>"),
    ]).toStrictEqual([{ id: projectIdOf(app, key), kind: "vite" }, null, null]);
  });

  it("checks a server that serves this project or says nothing", async () => {
    await expect(
      guard({ "http://localhost:3000": OURS })
    ).resolves.toStrictEqual({
      blocked: new Map(),
      notes: new Map(),
      warnings: [],
    });

    await expect(
      guard({ "http://localhost:3000": null })
    ).resolves.toStrictEqual({
      blocked: new Map(),
      notes: new Map(),
      warnings: [],
    });
  });

  it("refuses another project's server and names this project's", async () => {
    const found = await guard({
      "http://localhost:3000": THEIRS,
      "http://localhost:3002": OURS,
      "http://localhost:3001": null,
    });

    expect(found.blocked.get("http://localhost:3000/a")).toStrictEqual({
      details: [
        "pomitka/vite there serves another project folder",
        "this project's dev server answers at http://localhost:3002",
      ],
      headline:
        "can't check http://localhost:3000/a: the server at localhost:3000 runs another project.",
      next: "pomitka check --base http://localhost:3002",
      reason: "wrong_server",
      server: "http://localhost:3002",
    });

    const alone = await guard({ "http://localhost:3000": THEIRS });

    expect(alone.blocked.get("http://localhost:3000/")).toStrictEqual({
      details: [
        "pomitka/vite there serves another project folder",
        "start this project's dev server, or pass --base with its url",
      ],
      headline:
        "can't check http://localhost:3000/: the server at localhost:3000 runs another project.",
      hint: "start this project's dev server",
      reason: "wrong_server",
    });
  });

  it("points at this project's server when nothing answers at base", async () => {
    const drifted = await guard({ "http://localhost:3001": OURS });
    const locked = await guard({}, { lock: "http://localhost:3005" });
    const empty = await guard({ "http://localhost:3001": THEIRS });

    expect([
      drifted.blocked.get("http://localhost:3000/"),
      locked.blocked.get("http://localhost:3000/")?.server,
      empty.blocked.size,
    ]).toStrictEqual([
      {
        details: ["nothing answers at localhost:3000"],
        headline:
          "can't check http://localhost:3000/: this project's dev server runs at http://localhost:3001.",
        next: "pomitka check --base http://localhost:3001",
        reason: "wrong_server",
        server: "http://localhost:3001",
      },
      "http://localhost:3005",
      0,
    ]);
  });

  it("notes, never refuses, a base away from this project's next dev lock", async () => {
    const proxied = await guard(
      { "http://localhost:3000": null, "http://localhost:3001": null },
      { lock: "http://localhost:3001" }
    );
    const stale = await guard(
      { "http://localhost:3000": null },
      { lock: "http://localhost:3001" }
    );
    const same = await guard(
      { "http://localhost:3000": null },
      { lock: "http://localhost:3000" }
    );
    const loopback = await guard(
      { "http://127.0.0.1:3000": null },
      { lock: "http://localhost:3000", urls: ["http://127.0.0.1:3000/"] }
    );

    expect([proxied, stale, same, loopback]).toStrictEqual([
      {
        blocked: new Map(),
        notes: new Map([
          ["http://localhost:3000/", "http://localhost:3001"],
          ["http://localhost:3000/a", "http://localhost:3001"],
        ]),
        warnings: [],
      },
      { blocked: new Map(), notes: new Map(), warnings: [] },
      { blocked: new Map(), notes: new Map(), warnings: [] },
      { blocked: new Map(), notes: new Map(), warnings: [] },
    ]);
  });

  it("warns, never refuses, when a server you named runs another project", async () => {
    const found = await guardServers({
      base: "http://localhost:3000",
      command: (server) => `pomitka check --base ${server}`,
      id: projectIdOf(OURS, KEY),
      lock: null,
      look: looking({
        "http://localhost:3000": OURS,
        "http://localhost:5174": THEIRS,
        "http://localhost:5175": null,
      }),
      named: ["http://localhost:5174/", "http://localhost:5175/"],
      root: OURS,
      urls: ["http://localhost:3000/"],
    });

    expect(found).toStrictEqual({
      blocked: new Map(),
      notes: new Map(),
      warnings: [
        "pomitka/vite at localhost:5174 serves another project folder. checking it anyway, since you named it.",
      ],
    });
  });

  it("leaves hosts that are not loopback alone", async () => {
    const found = await guard(
      { "https://staging.example.com": THEIRS },
      { urls: ["https://staging.example.com/"] }
    );

    expect(found.blocked.size).toBe(0);
  });

  it("reads the next dev lock only while its process runs", () => {
    const root = scratch("pomitka-lock-");

    mkdirSync(path.join(root, ".next", "dev"), { recursive: true });

    const lock = (pid: number, appUrl: string): void => {
      writeFileSync(
        path.join(root, ".next", "dev", "lock"),
        JSON.stringify({ appUrl, pid, port: 3001 })
      );
    };

    lock(process.pid, "http://localhost:3001");
    const live = nextLockOf(root);

    lock(process.pid, "http://example.com:3001");
    const remote = nextLockOf(root);

    lock(2 ** 22 + 7, "http://localhost:3001");

    expect([live, remote, nextLockOf(root)]).toStrictEqual([
      "http://localhost:3001",
      null,
      null,
    ]);
  });

  it("searches the next ports first, never storybook's", () => {
    const ports = nearbyOf("http://localhost:6000").map(
      (origin) => new URL(origin).port
    );

    expect([
      ports.slice(0, 3),
      ports.includes("6000"),
      ports.includes("6006"),
      ports.includes("6007"),
      ports.includes("5173"),
    ]).toStrictEqual([["6001", "6002", "6003"], false, false, false, true]);
  });
});

describe("base override", () => {
  it("takes --base over POMITKA_BASE over the config", () => {
    const config = { base: "http://localhost:3000", routes: ["/", "/a"] };

    expect([
      urlsOf([], withBase(config, "localhost:3001", { POMITKA_BASE: "x:1" })),
      urlsOf(
        ["/b"],
        withBase(config, undefined, { POMITKA_BASE: "localhost:3002" })
      ),
      urlsOf([], withBase(config, undefined, { POMITKA_BASE: " " })),
    ]).toStrictEqual([
      ["http://localhost:3001/", "http://localhost:3001/a"],
      ["http://localhost:3002/b"],
      ["http://localhost:3000/", "http://localhost:3000/a"],
    ]);
  });

  it("refuses a base that is not a web url", () => {
    expect([
      reasonOf(() => withBase({}, "ftp://x", {})),
      reasonOf(() => withBase({}, undefined, { POMITKA_BASE: "http://" })),
    ]).toStrictEqual(["usage", "config"]);
  });

  it("parses --base and --insecure-localhost for check and verify only", () => {
    expect([
      parseArgs([
        "check",
        "--base",
        "http://localhost:3001",
        "--insecure-localhost",
      ]),
      parseArgs(["verify", "--base=http://localhost:3001"]),
      parseArgs(["now", "--base", "x"]).kind,
    ]).toStrictEqual([
      {
        all: false,
        base: "http://localhost:3001",
        insecure: true,
        kind: "check",
        limit: 0,
        urls: [],
      },
      { all: false, base: "http://localhost:3001", kind: "verify", limit: 0 },
      "error",
    ]);
  });

  it("moves the next: command onto the found server, keeping the other flags", () => {
    const server = "http://localhost:5174";

    expect([
      baseArgs(
        [
          "check",
          "--scheme",
          "both",
          "/pricing",
          "--base",
          "http://localhost:9",
        ],
        server
      ),
      baseArgs(
        [
          "check",
          "http://localhost:5173/a?x=1#h",
          "https://example.com/",
          "--level=aaa",
        ],
        server
      ),
      baseArgs(
        ["verify", "--base=http://localhost:9", "--wcag", "2.1"],
        server
      ),
      baseArgs(["check", "--json"], server),
    ]).toStrictEqual([
      ["check", "--scheme", "both", "/pricing", "--base", server],
      ["check", `${server}/a?x=1#h`, "https://example.com/", "--level=aaa"],
      ["verify", "--wcag", "2.1", "--base", server],
      ["check", "--json", "--base", server],
    ]);
  });
});
