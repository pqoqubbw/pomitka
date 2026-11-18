import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import { parseArgs } from "../src/cli/args";
import { createClient } from "../src/cli/cdp";
import type { Socket } from "../src/cli/cdp";
import { findBinary, flagsFor, majorOf } from "../src/cli/chrome";
import type { Locate, Platform } from "../src/cli/chrome";
import {
  allOf,
  findConfig,
  parseConfig,
  stateRootOf,
  urlsOf,
} from "../src/cli/config";
import {
  diffRuns,
  exitCodeOf,
  formatDiff,
  formatRun,
  guardDiff,
  nextCarried,
  withCarried,
} from "../src/cli/format";
import type { Run } from "../src/cli/format";
import { applyInit, formatPlan, planInit } from "../src/cli/init";
import { overlayText } from "../src/cli/run";
import type { IssueJson, Report } from "../src/report/json";

const issueOf = (patch: Partial<IssueJson>): IssueJson => ({
  component: [],
  data: {},
  element: 'button "Save"',
  fix: { text: "fix it" },
  headline: "Text contrast is 2.1:1, needs 4.5:1",
  id: "a1",
  level: "aa",
  markup: "<button>Save</button>",
  rect: { height: 10, width: 10, x: 0, y: 0 },
  rule: "contrast",
  selector: "main > button",
  text: "Save",
  tier: "certain",
  wcag: "1.4.3",
  ...patch,
});

const reportOf = (issues: IssueJson[], url = "http://x.test/"): Report => ({
  at: "2026-01-01T00:00:00.000Z",
  colorScheme: "light",
  counts: {
    certain: issues.filter((issue) => issue.tier === "certain").length,
    review: issues.filter((issue) => issue.tier === "review").length,
  },
  issues,
  level: "aa",
  schema: "pomitka/1",
  stats: { checked: 1, checking: false, ms: 1, passes: 1 },
  unchecked: 0,
  url,
  version: "0.0.0",
  viewport: { height: 800, width: 1280 },
});

const runOf = (issues: IssueJson[], complete = true): Run => ({
  complete,
  report: reportOf(issues),
});

describe(parseArgs, () => {
  it("parses check flags and urls", () => {
    expect(
      parseArgs([
        "check",
        "localhost:3000",
        "--level",
        "aaa",
        "--json",
        "--all",
        "--limit=5",
      ])
    ).toStrictEqual({
      all: true,
      json: true,
      kind: "check",
      level: "aaa",
      limit: 5,
      urls: ["localhost:3000"],
    });
  });

  it("parses verify and help", () => {
    expect(parseArgs(["verify", "--against", "a.json"])).toStrictEqual({
      against: "a.json",
      kind: "verify",
    });

    expect(parseArgs([])).toStrictEqual({ kind: "help" });
    expect(parseArgs(["--version"])).toStrictEqual({ kind: "version" });
  });

  it("parses init", () => {
    expect(parseArgs(["init"])).toStrictEqual({
      install: true,
      kind: "init",
      yes: false,
    });

    expect(
      parseArgs(["init", "--yes", "--no-install", "--level=aaa"])
    ).toStrictEqual({ install: false, kind: "init", level: "aaa", yes: true });

    expect(parseArgs(["init", "--json"]).kind).toBe("error");
    expect(parseArgs(["check", "--yes"]).kind).toBe("error");
  });

  it("rejects bad input", () => {
    expect(parseArgs(["nope"]).kind).toBe("error");
    expect(parseArgs(["check", "--level", "b"]).kind).toBe("error");
    expect(parseArgs(["check", "--limit", "0"]).kind).toBe("error");
  });

  it("rejects missing values, unknown flags and verify urls", () => {
    expect(parseArgs(["check", "--limit"]).kind).toBe("error");
    expect(parseArgs(["check", "--what"]).kind).toBe("error");
    expect(parseArgs(["verify", "http://x.test"]).kind).toBe("error");
  });
});

describe("config", () => {
  it("finds the config from a nested directory", () => {
    const root = mkdtempSync(path.join(tmpdir(), "pomitka-config-"));
    const nested = path.join(root, "a", "b");

    mkdirSync(nested, { recursive: true });

    writeFileSync(
      path.join(root, "pomitka.config.json"),
      JSON.stringify({ base: "http://localhost:3000", level: "aaa" })
    );

    expect(findConfig(nested)?.config).toStrictEqual({
      base: "http://localhost:3000",
      level: "aaa",
    });
  });

  it("validates fields", () => {
    expect(() => parseConfig('{"level":"b"}')).toThrow("level");
    expect(() => parseConfig('{"routes":[1]}')).toThrow("routes");

    expect(parseConfig('{"$schema":"x","all":true}')).toStrictEqual({
      all: true,
    });
  });

  it("builds urls from arguments or base and routes", () => {
    const config = { base: "localhost:3000", routes: ["/", "/pricing"] };

    expect(urlsOf(["example.test/a"], {})).toStrictEqual([
      "http://example.test/a",
    ]);

    expect(urlsOf(["/x"], config)).toStrictEqual(["http://localhost:3000/x"]);

    expect(urlsOf([], config)).toStrictEqual([
      "http://localhost:3000/",
      "http://localhost:3000/pricing",
    ]);

    expect(urlsOf([], {})).toStrictEqual([]);
  });

  it("keeps the base subpath and treats bare words as routes", () => {
    const config = { base: "https://x.com/docs", routes: ["/pricing", "a/b"] };

    expect(urlsOf([], config)).toStrictEqual([
      "https://x.com/docs/pricing",
      "https://x.com/docs/a/b",
    ]);

    expect(urlsOf(["pricing", "/"], config)).toStrictEqual([
      "https://x.com/docs/pricing",
      "https://x.com/docs/",
    ]);

    expect(urlsOf(["other.test", "localhost:3000"], config)).toStrictEqual([
      "http://other.test/",
      "http://localhost:3000/",
    ]);
  });

  it("rejects an invalid base or url", () => {
    expect(() => urlsOf([], { base: "http://" })).toThrow("config base");
    expect(() => urlsOf(["http://"], {})).toThrow("url");
  });

  it("lets the config turn on all", () => {
    expect(allOf(false, { all: true })).toBeTruthy();
    expect(allOf(false, {})).toBeFalsy();
    expect(allOf(true, { all: false })).toBeTruthy();
  });

  it("stops climbing at a git root", () => {
    const root = mkdtempSync(path.join(tmpdir(), "pomitka-git-"));
    const repo = path.join(root, "repo");
    const nested = path.join(repo, "src");

    mkdirSync(path.join(repo, ".git"), { recursive: true });
    mkdirSync(nested, { recursive: true });
    writeFileSync(path.join(root, "pomitka.config.json"), "{}");

    expect(findConfig(nested)).toBeNull();

    writeFileSync(path.join(repo, "pomitka.config.json"), '{"level":"aaa"}');

    expect(findConfig(nested)?.config.level).toBe("aaa");
  });

  it("puts state next to the found config, else in cwd", () => {
    const found = { config: {}, path: "/a/b/pomitka.config.json" };

    expect(stateRootOf("/a/b/c", found)).toBe("/a/b");
    expect(stateRootOf("/a/b/c", null)).toBe("/a/b/c");
  });
});

type FakeSocket = Socket & { sent: string[] };

const fakeSocket = (readyState: 0 | 1 | 2 | 3): FakeSocket => {
  const sent: string[] = [];

  return {
    addEventListener: () => {},
    close: () => {},
    readyState,
    send: (data: unknown) => {
      sent.push(String(data));
    },
    sent,
  };
};

const failureOf = async (promise: Promise<unknown>): Promise<unknown> => {
  try {
    await promise;

    return null;
  } catch (error) {
    return error;
  }
};

describe(createClient, () => {
  it("rejects at once when the socket is not open", async () => {
    const socket = fakeSocket(3);
    const cdp = createClient(socket);

    await expect(cdp.send("Page.enable")).rejects.toThrow("closed");
    expect(socket.sent).toStrictEqual([]);
  });

  it("times out a call and a long call separately", async () => {
    vi.useFakeTimers();

    const cdp = createClient(fakeSocket(1), {
      longTimeoutMs: 200,
      timeoutMs: 100,
    });
    const short = failureOf(cdp.send("Page.enable"));
    const long = failureOf(
      cdp.send("Runtime.evaluate", { awaitPromise: true })
    );

    await vi.advanceTimersByTimeAsync(100);

    await expect(short).resolves.toStrictEqual(
      new Error("Page.enable timed out after 0.1 s")
    );

    await vi.advanceTimersByTimeAsync(100);

    await expect(long).resolves.toStrictEqual(
      new Error("Runtime.evaluate timed out after 0.2 s")
    );

    vi.useRealTimers();
  });
});

describe(formatRun, () => {
  const certain = issueOf({ id: "c1" });
  const review = issueOf({ id: "r1", rule: "name", tier: "review" });

  it("lists certain issues and hides review without all", () => {
    const text = formatRun([runOf([certain, review])], { all: false });

    expect(text).toContain("contrast");
    expect(text).not.toContain("~ name");
    expect(text).toContain("fix them, then run: npx pomitka verify");
  });

  it("marks review with all, caps with limit, flags incomplete", () => {
    expect(formatRun([runOf([certain, review])], { all: true })).toContain(
      "~ name"
    );

    expect(
      formatRun([runOf([certain, review])], { all: true, limit: 1 })
    ).toContain("+1 more");

    expect(formatRun([runOf([], false)], { all: false })).toContain(
      "incomplete"
    );
  });
});

describe(diffRuns, () => {
  it("splits fixed, still, new and unstable", () => {
    const gone = issueOf({ id: "g" });
    const kept = issueOf({ id: "k" });
    const fresh = issueOf({ id: "n" });
    const flaky = issueOf({ id: "f" });
    const before = reportOf([gone, kept]);
    const first = reportOf([kept, fresh, flaky]);
    const second = reportOf([kept, fresh]);
    const diff = diffRuns([before], [first], [second]);

    expect(diff.fixed.map((entry) => entry.issue.id)).toStrictEqual(["g"]);
    expect(diff.still.map((entry) => entry.issue.id)).toStrictEqual(["k"]);
    expect(diff.added.map((entry) => entry.issue.id)).toStrictEqual(["n"]);
    expect(diff.unstable.map((entry) => entry.issue.id)).toStrictEqual(["f"]);
    expect(formatDiff(diff, [runOf([kept, fresh])])).toContain("fixed 1");
  });
});

describe(guardDiff, () => {
  it("moves hidden and removed elements out of fixed", () => {
    const hid = issueOf({ id: "h" });
    const cut = issueOf({ id: "c" });
    const real = issueOf({ id: "r" });
    const diff = diffRuns([reportOf([hid, cut, real])], [], []);
    const guarded = guardDiff(diff, [
      {
        ...runOf([]),
        hidden: [
          { how: 'aria-hidden="true"', id: "h" },
          { how: "removed", id: "c" },
        ],
      },
    ]);

    expect(guarded.fixed.map((entry) => entry.issue.id)).toStrictEqual(["r"]);

    expect(guarded.hidden.map((entry) => entry.how)).toStrictEqual([
      'aria-hidden="true"',
    ]);

    expect(guarded.removed.map((entry) => entry.issue.id)).toStrictEqual(["c"]);

    const text = formatDiff(guarded, [runOf([])]);

    expect(
      [
        "hidden 1",
        'hidden with aria-hidden="true"',
        "removed 1",
        "does not count as a fix",
      ].filter((part) => !text.includes(part))
    ).toStrictEqual([]);
  });
});

describe(withCarried, () => {
  it("adds carried findings to their page once", () => {
    const old = issueOf({ id: "h" });
    const report = reportOf([
      issueOf({ id: "k" }),
      issueOf({ id: "h", tier: "review" }),
    ]);
    const carried = [
      { issue: old, url: report.url },
      { issue: old, url: "http://other.test/" },
    ];
    const [merged] = withCarried([report], carried);

    expect(merged?.issues.map((issue) => issue.id)).toStrictEqual([
      "k",
      "h",
      "h",
    ]);

    expect(withCarried([merged ?? report], carried)[0]?.issues).toHaveLength(3);
  });
});

describe(exitCodeOf, () => {
  it("maps outcomes to exit codes", () => {
    expect(exitCodeOf({ certain: 0, incomplete: false })).toBe(0);
    expect(exitCodeOf({ certain: 2, incomplete: true })).toBe(1);
    expect(exitCodeOf({ certain: 0, incomplete: true })).toBe(5);
    expect(exitCodeOf({ certain: 0, hidden: 1, incomplete: false })).toBe(1);
  });
});

const projectOf = (files: Record<string, string>): string => {
  const dir = mkdtempSync(path.join(tmpdir(), "pomitka-init-"));

  mkdirSync(path.join(dir, ".git"));

  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), content);
  }

  return dir;
};

const INIT = { install: true, level: "aa", skill: "# skill\n" } as const;

describe(planInit, () => {
  it("finds a next app, its layout, port and package manager", () => {
    const dir = projectOf({
      "package.json": JSON.stringify({
        dependencies: { next: "16.0.0" },
        scripts: { dev: "next dev -p 4000" },
      }),
      "pnpm-lock.yaml": "",
      "src/app/layout.tsx": "",
    });
    const plan = planInit(dir, INIT);

    expect({
      base: plan.base,
      file: plan.snippet.file,
      framework: plan.framework,
      install: plan.install,
    }).toStrictEqual({
      base: "http://localhost:4000",
      file: "src/app/layout.tsx",
      framework: "next",
      install: ["pnpm", "add", "-D", "pomitka"],
    });
  });

  it("finds a vite app and skips the install when pomitka is there", () => {
    const dir = projectOf({
      "package.json": JSON.stringify({
        devDependencies: { pomitka: "0.0.0", vite: "7.0.0" },
      }),
      "src/main.ts": "",
    });
    const plan = planInit(dir, INIT);

    expect([
      plan.framework,
      plan.base,
      plan.install,
      plan.snippet.file,
    ]).toStrictEqual(["vite", "http://localhost:5173", null, "src/main.ts"]);
  });

  it("falls back to plain html without a package.json", () => {
    const plan = planInit(projectOf({ "index.html": "" }), INIT);

    expect([plan.framework, plan.manager, plan.install]).toStrictEqual([
      "plain",
      null,
      null,
    ]);

    expect(formatPlan(plan, "/")).toContain("no package.json here");
  });
});

describe("init detection", () => {
  it("reads ports from PORT, vite config and the package manager field", () => {
    const next = planInit(
      projectOf({
        "package.json": JSON.stringify({
          dependencies: { next: "16.0.0" },
          packageManager: "yarn@4.5.0",
          scripts: { dev: "PORT=4100 next dev" },
        }),
        "pnpm-lock.yaml": "",
      }),
      INIT
    );
    const vite = planInit(
      projectOf({
        "package.json": JSON.stringify({ devDependencies: { vite: "7.0.0" } }),
        "vite.config.ts": "export default { server: { port: 4321 } }",
      }),
      INIT
    );

    expect([next.base, next.manager, vite.base]).toStrictEqual([
      "http://localhost:4100",
      "yarn",
      "http://localhost:4321",
    ]);
  });

  it("refuses a workspace root", () => {
    const plan = planInit(
      projectOf({ "package.json": "{}", "pnpm-workspace.yaml": "" }),
      INIT
    );

    expect(plan.framework).toBe("workspace");
    expect(formatPlan(plan, "/")).toContain("inside the app folder");
  });
});

const ids = (entries: readonly { issue: { id: string } }[]): string[] =>
  entries.map((entry) => entry.issue.id);

describe(nextCarried, () => {
  it("keeps other pages and flickers, drops what this run settled", () => {
    const here = "http://x.test/";
    const there = "http://y.test/";
    const carried = [
      { issue: issueOf({ id: "a" }), url: here },
      { issue: issueOf({ id: "b" }), url: here },
      { issue: issueOf({ id: "c" }), url: there },
    ];
    const diff = {
      ...diffRuns([], [], []),
      hidden: [{ how: "inert", issue: issueOf({ id: "d" }), url: here }],
      unstable: [{ issue: issueOf({ id: "b" }), url: here }],
    };

    expect(
      ids(nextCarried(carried, diff, new Set([here]), false))
    ).toStrictEqual(["b", "c", "d"]);

    expect(
      ids(nextCarried(carried, diff, new Set([here]), true))
    ).toStrictEqual(["a", "b", "c", "d"]);
  });
});

describe(applyInit, () => {
  it("writes the config and skill but never overwrites", () => {
    const dir = projectOf({ "pomitka.config.json": "{}" });
    const plan = planInit(dir, { ...INIT, install: false });

    expect(applyInit(plan, dir)).toBe(0);

    expect([
      readFileSync(path.join(dir, "pomitka.config.json"), "utf-8"),
      readFileSync(path.join(dir, ".claude/skills/pomitka/SKILL.md"), "utf-8"),
    ]).toStrictEqual(["{}", "# skill\n"]);
  });
});

describe(overlayText, () => {
  it("keeps the error and the user's frames, drops library frames", () => {
    const text = [
      "Unexpected token (2:15)",
      "> 2 | const broken = ;",
      "    at parse (/app/node_modules/@babel/parser/lib/index.js:1:1)",
      "    at node:internal/process/task_queues:95:5",
      "    at load (/app/src/load.ts:3:1)",
    ].join("\n");

    expect(overlayText(text).split("\n")).toStrictEqual([
      "Unexpected token (2:15)",
      "> 2 | const broken = ;",
      "    at load (/app/src/load.ts:3:1)",
    ]);
  });
});

const locateOf = (
  platform: Platform,
  files: readonly string[],
  extra: Partial<Locate> = {}
): Locate => {
  const set = new Set(files);

  return {
    env: {},
    exists: (file) => set.has(file),
    home: "/home/u",
    list: (dir) =>
      [...set]
        .filter((file) => file.startsWith(`${dir}/`))
        .map((file) => file.slice(dir.length + 1).split("/")[0] ?? "")
        .filter((name, index, all) => all.indexOf(name) === index),
    platform,
    which: () => null,
    ...extra,
  };
};

describe(findBinary, () => {
  it("prefers CHROME_PATH, then the installed browser", () => {
    const chrome =
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

    expect(
      findBinary(
        locateOf("darwin", [chrome, "/x/chrome"], {
          env: { CHROME_PATH: "/x/chrome" },
        })
      )
    ).toBe("/x/chrome");

    expect(findBinary(locateOf("darwin", [chrome]))).toBe(chrome);
  });

  it("takes the newest complete playwright chromium", () => {
    const root = "/home/u/.cache/ms-playwright";
    const old = `${root}/chromium-1100/chrome-linux/chrome`;
    const fresh = `${root}/chromium-1200/chrome-linux64/chrome`;
    const broken = `${root}/chromium-1300/chrome-linux64/chrome`;

    expect(
      findBinary(
        locateOf("linux", [
          old,
          `${root}/chromium-1100/INSTALLATION_COMPLETE`,
          fresh,
          `${root}/chromium-1200/INSTALLATION_COMPLETE`,
          broken,
        ])
      )
    ).toBe(fresh);
  });

  it("finds browsers on the path on linux and in program files on windows", () => {
    expect(
      findBinary(
        locateOf("linux", ["/usr/bin/chromium"], {
          which: (name) => (name === "chromium" ? "/usr/bin/chromium" : null),
        })
      )
    ).toBe("/usr/bin/chromium");

    const edge = "C:/PF86/Microsoft/Edge/Application/msedge.exe";

    expect(
      findBinary(
        locateOf("win32", [edge], { env: { "PROGRAMFILES(X86)": "C:/PF86" } })
      )
    ).toBe(edge);
  });

  it("returns null when nothing is installed", () => {
    expect(findBinary(locateOf("darwin", []))).toBeNull();
  });
});

describe(flagsFor, () => {
  it("uses a pipe, a fresh profile and no keychain", () => {
    const flags = flagsFor("/x/chrome", "/tmp/p", {
      platform: "darwin",
      sandbox: true,
    });

    expect(flags).toContain("--remote-debugging-pipe");
    expect(flags).toContain("--user-data-dir=/tmp/p");
    expect(flags).toContain("--use-mock-keychain");
    expect(flags).toContain("--headless=new");
    expect(flags).not.toContain("--no-sandbox");
  });

  it("drops the sandbox only when asked and skips headless for the shell", () => {
    const flags = flagsFor("/x/chrome-headless-shell", "/tmp/p", {
      platform: "linux",
      sandbox: false,
    });

    expect(flags).toContain("--no-sandbox");
    expect(flags).toContain("--disable-dev-shm-usage");
    expect(flags).not.toContain("--headless=new");
  });

  it("reads the major version", () => {
    expect(majorOf("HeadlessChrome/131.0.6778.33")).toBe(131);
    expect(majorOf("")).toBe(0);
  });
});
