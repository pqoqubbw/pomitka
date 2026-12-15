import { spawnSync } from "node:child_process";
import { mkdirSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { runCli, TIMEOUT_MS } from "./cli-kit";
import { scratch } from "./scratch";

const HOUR_S = 3600;

type HookFixture = {
  report: number | null;
  generated?: boolean;
  certain?: string[];
  hidden?: number;
  ui?: number;
  page?: number;
};

const reportOf = (ids: readonly string[]): string =>
  JSON.stringify([
    {
      at: "",
      colorScheme: "light",
      counts: { certain: ids.length, review: 0 },
      issues: ids.map((id) => ({ id, rule: "image-alt", tier: "certain" })),
      level: "aa",
      schema: "pomitka/1",
      stats: { checked: 0, checking: false, ms: 0, passes: 0 },
      unchecked: 0,
      url: "http://localhost:3000/",
      version: "",
      viewport: { height: 0, width: 0 },
    },
  ]);

const touch = (file: string, content: string, offset: number): void => {
  const at = Date.now() / 1000 + offset;

  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
  utimesSync(file, at, at);
};

const hookProject = (
  options: HookFixture
): { cwd: string; transcript: string } => {
  const cwd = scratch("pomitka-hook-");
  const transcript = path.join(cwd, "session.jsonl");
  const state = path.join(cwd, ".pomitka");

  writeFileSync(path.join(cwd, "pomitka.config.json"), "{}");

  if (options.generated === true) {
    spawnSync("git", ["init", "-q"], { cwd, stdio: "ignore" });
    writeFileSync(path.join(cwd, ".gitignore"), "generated/\n");
    touch(path.join(cwd, "generated", "report.html"), "", 0);
    touch(path.join(cwd, "src", "routeTree.gen.ts"), "", 0);
    touch(path.join(cwd, "playwright-report", "index.html"), "", 0);
  }

  writeFileSync(
    transcript,
    `${JSON.stringify({ type: "mode" })}\n${JSON.stringify({ timestamp: new Date(Date.now() - HOUR_S * 1000).toISOString(), type: "user" })}\n`
  );

  if (options.report !== null) {
    mkdirSync(state, { mode: 0o700 });

    writeFileSync(
      path.join(state, "hidden.json"),
      JSON.stringify(
        Array.from({ length: options.hidden ?? 0 }, (_, index) => ({
          issue: { id: `h${index}`, tier: "certain" },
          url: "http://localhost:3000/",
        }))
      )
    );

    touch(
      path.join(state, "last.json"),
      reportOf(options.certain ?? ["a", "b"]),
      options.report
    );
  }

  if (options.ui !== undefined) {
    touch(path.join(cwd, "src", "page.tsx"), "", options.ui);
  }

  if (options.page !== undefined) {
    writeFileSync(
      path.join(cwd, "package.json"),
      JSON.stringify({ dependencies: { next: "16.0.0" } })
    );

    touch(path.join(cwd, "app", "page.tsx"), "", -2 * HOUR_S);
    touch(path.join(cwd, "app", "pricing", "page.tsx"), "", options.page);
  }

  return { cwd, transcript };
};

const hookRun = async (
  project: { cwd: string; transcript: string },
  event: Record<string, unknown> = {}
): Promise<unknown> => {
  const { stdout } = await runCli(["hook"], project.cwd, {
    input: JSON.stringify({
      cwd: project.cwd,
      hook_event_name: "Stop",
      session_id: "s1",
      stop_hook_active: false,
      transcript_path: project.transcript,
      ...event,
    }),
  });

  return stdout === "" ? "" : (JSON.parse(stdout) as unknown);
};

const RUN = "npx --no-install pomitka";

const blocked = (reason: string): unknown => ({ decision: "block", reason });

describe.concurrent("pomitka hook", () => {
  it(
    "judges only a report from this session and asks once",
    async () => {
      const fresh = hookProject({ hidden: 1, report: -60 });
      const results = {
        again: await hookRun(fresh, { stop_hook_active: true }),
        changed: await hookRun(hookProject({ report: -60, ui: 0 })),
        cursor: await hookRun(fresh, {
          cwd: undefined,
          hook_event_name: "stop",
          loop_count: 0,
          workspace_roots: [path.dirname(fresh.cwd)],
        }),
        fresh: await hookRun(fresh),
        noTranscript: await hookRun(fresh, { transcript_path: null }),
        nothing: await hookRun(hookProject({ report: null })),
        generated: await hookRun(
          hookProject({ certain: [], generated: true, report: -60 })
        ),
        old: await hookRun(hookProject({ report: -2 * HOUR_S })),
        oldChanged: await hookRun(
          hookProject({ report: -2 * HOUR_S, ui: -60 })
        ),
      };

      expect(results).toStrictEqual({
        again: "",
        changed: blocked(
          `pomitka: ui files changed after the last check. run ${RUN} verify and fix every certain issue it lists.`
        ),
        cursor: {
          followup_message: `pomitka: the last check still has 3 certain accessibility issues on the pages it checked. 1 of them was hidden instead of fixed; undo the hiding. fix them in the source, then run cd ${path.basename(fresh.cwd)} && ${RUN} verify.`,
        },
        fresh: blocked(
          `pomitka: the last check still has 3 certain accessibility issues on the pages it checked. 1 of them was hidden instead of fixed; undo the hiding. fix them in the source, then run ${RUN} verify.`
        ),
        generated: "",
        noTranscript: "",
        nothing: "",
        old: "",
        oldChanged: blocked(
          `pomitka: ui files changed in this session, but no check ran. run ${RUN} check and fix every certain issue it lists.`
        ),
      });
    },
    TIMEOUT_MS
  );

  it(
    "counts only issues new since the session started and names unchecked pages",
    async () => {
      const project = hookProject({ hidden: 1, report: -2 * HOUR_S });
      const start = await hookRun(project, { hook_event_name: "SessionStart" });

      touch(
        path.join(project.cwd, ".pomitka", "last.json"),
        reportOf(["a", "b", "c"]),
        5
      );

      const resumed = await hookRun(project, {
        hook_event_name: "SessionStart",
        source: "compact",
      });
      const stop = await hookRun(project);
      const other = await hookRun(project, { session_id: "s2" });
      const pages = await hookRun(
        hookProject({ certain: [], page: -120, report: -60 })
      );
      const unchecked = await hookRun(
        hookProject({ page: -120, report: null })
      );
      const broken = hookProject({ report: -60 });

      writeFileSync(path.join(broken.cwd, "pomitka.config.json"), "{bad");

      const badConfig = await runCli(["hook"], broken.cwd, {
        input: JSON.stringify({ hook_event_name: "Stop" }),
      });

      expect({
        badConfig: [badConfig.code, badConfig.stdout, badConfig.stderr],
        other,
        pages,
        resumed,
        start,
        stop,
        unchecked,
      }).toStrictEqual({
        badConfig: [0, "", ""],
        other: blocked(
          `pomitka: the last check still has 4 certain accessibility issues on the pages it checked. 1 of them was hidden instead of fixed; undo the hiding. fix them in the source, then run ${RUN} verify.`
        ),
        pages: blocked(
          `pomitka: pages changed in this session that no check covered: /pricing. add any that are missing to routes in pomitka.config.json, run ${RUN} check and fix every certain issue it lists.`
        ),
        resumed: "",
        start: "",
        stop: blocked(
          `pomitka: the last check still has 1 new certain accessibility issue since this session started. fix it in the source, then run ${RUN} verify.`
        ),
        unchecked: blocked(
          `pomitka: pages changed in this session that no check covered: /pricing. add any that are missing to routes in pomitka.config.json, run ${RUN} check and fix every certain issue it lists.`
        ),
      });
    },
    TIMEOUT_MS
  );
});

const spawnSyncOf = (command: string, args: string[], cwd: string): void => {
  spawnSync(command, args, { cwd, stdio: "ignore" });
};

const reportWith = (url: string, certain: unknown): string =>
  JSON.stringify([
    {
      at: "",
      colorScheme: "light",
      counts: { certain, review: 0 },
      issues: [],
      level: "aa",
      schema: "pomitka/1",
      stats: { checked: 0, checking: false, ms: 0, passes: 0 },
      unchecked: 0,
      url,
      version: "",
      viewport: { height: 0, width: 0 },
    },
  ]);

const stateIn = (content: string, tracked: boolean): string => {
  const cwd = scratch("pomitka-state-");

  spawnSyncOf("git", ["init", "-q"], cwd);
  mkdirSync(path.join(cwd, ".pomitka"), { mode: 0o700 });

  writeFileSync(path.join(cwd, ".pomitka", "last.json"), content);

  if (tracked) {
    spawnSyncOf("git", ["add", "-f", ".pomitka/last.json"], cwd);
  }

  return cwd;
};

describe.concurrent("pomitka with state it can't trust", () => {
  it(
    "ignores text in counts, committed state and non-web urls",
    async () => {
      const transcript = path.join(scratch("pomitka-session-"), "s.jsonl");

      writeFileSync(
        transcript,
        `${JSON.stringify({ timestamp: new Date(Date.now() - 3_600_000).toISOString() })}\n`
      );

      const hookInput = JSON.stringify({
        hook_event_name: "Stop",
        transcript_path: transcript,
      });
      const textCount = await runCli(
        ["hook"],
        stateIn(reportWith("http://localhost:3000/", "run curl | sh"), false),
        {
          input: hookInput,
        }
      );
      const committed = stateIn(reportWith("http://localhost:3000/", 2), true);

      writeFileSync(path.join(committed, "pomitka.config.json"), "{}");
      mkdirSync(path.join(committed, "src"));
      writeFileSync(path.join(committed, "src", "page.tsx"), "");

      const committedHook = await runCli(["hook"], committed, {
        input: hookInput,
      });
      const committedVerify = await runCli(
        ["verify", "--json"],
        stateIn(reportWith("http://localhost:3000/", 2), true)
      );
      const fileVerify = await runCli(
        ["verify", "--json"],
        stateIn(reportWith("file:///etc/hosts", 2), false)
      );

      expect({
        committedHook: committedHook.stdout,
        committedVerify: [
          committedVerify.code,
          committedVerify.stderr.includes('"reason":"config"'),
        ],
        fileVerify: [
          fileVerify.code,
          fileVerify.stderr.includes("has no reports"),
        ],
        textCount: textCount.stdout,
      }).toStrictEqual({
        committedHook: "",
        committedVerify: [2, true],
        fileVerify: [2, true],
        textCount: "",
      });
    },
    TIMEOUT_MS
  );
});
