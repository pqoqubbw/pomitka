import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  lstatSync,
  openSync,
  readSync,
  readdirSync,
  realpathSync,
  unlinkSync,
} from "node:fs";
import type { Dirent } from "node:fs";
import nodePath from "node:path";

import { STATE_DIR, readState, writeState } from "./state";
import { isRecord } from "./util";

type Event = Record<string, unknown>;

type Report = {
  at: number;
  certain: number;
  hidden: number;
  paths: ReadonlySet<string>;
};

type Verdict =
  | { kind: "quiet" }
  | { kind: "fix"; certain: number; hidden: number; since: boolean }
  | { kind: "verify" }
  | { kind: "check"; pages: string[] };

type Judge = {
  start: number | null;
  report: Report | null;
  baseline: boolean;
  changed: (since: number) => boolean;
  pages: (since: number, checked: ReadonlySet<string>) => string[];
};

const HEAD_BYTES = 65_536;
const SAFE_PATH = /^[\w./@+-]+$/u;
const MAX_ENTRIES = 20_000;
const TIMESTAMP = /"timestamp"\s*:\s*"(?<at>\d{4}-\d\d-\d\dT[^"]+)"/u;
const UI_FILE =
  /\.(?:[cm]?[jt]sx?|vue|svelte|astro|html?|css|scss|sass|less|mdx)$/u;
const SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  "build",
  "out",
  "coverage",
  "playwright-report",
  "test-results",
  "storybook-static",
]);
const GENERATED = /^next-env\.d\.ts$|\.timestamp-|\.gen\.[cm]?[jt]sx?$/u;
const MAX_CANDIDATES = 200;
const GIT_MS = 3000;

const parseEvent = (input: string): Event => {
  try {
    const value: unknown = JSON.parse(input);

    return isRecord(value) ? value : {};
  } catch {
    return {};
  }
};

const looping = (event: Event): boolean =>
  event.stop_hook_active === true ||
  (typeof event.loop_count === "number" && event.loop_count > 0);

const SESSION_FILE = /^session-[0-9a-f]{16}\.json$/u;
const MAX_SESSIONS = 20;

const startsSession = (event: Event): boolean =>
  event.hook_event_name === "SessionStart" ||
  event.hook_event_name === "sessionStart";

const sessionFileOf = (event: Event): string | null => {
  const id = [event.session_id, event.conversation_id].find(
    (value) => typeof value === "string" && value !== ""
  );

  return typeof id === "string"
    ? `session-${createHash("sha256").update(id).digest("hex").slice(0, 16)}.json`
    : null;
};

const mtimeOf = (path: string): number => {
  try {
    return lstatSync(path).mtimeMs;
  } catch {
    return 0;
  }
};

const pruneSessions = (root: string): void => {
  const dir = nodePath.join(root, STATE_DIR);
  const files = (() => {
    try {
      return readdirSync(dir).filter((name) => SESSION_FILE.test(name));
    } catch {
      return [];
    }
  })();

  for (const name of files
    .toSorted(
      (a, b) => mtimeOf(nodePath.join(dir, b)) - mtimeOf(nodePath.join(dir, a))
    )
    .slice(MAX_SESSIONS)) {
    try {
      unlinkSync(nodePath.join(dir, name));
    } catch {
      continue;
    }
  }
};

type Baseline = { start: number; keys: Set<string> };

const writeBaseline = (
  root: string,
  event: Event,
  keys: ReadonlySet<string>,
  now: number = Date.now()
): void => {
  const name = sessionFileOf(event);

  if (
    name === null ||
    (event.source !== "resume" &&
      mtimeOf(nodePath.join(root, STATE_DIR, name)) > 0)
  ) {
    return;
  }

  writeState(
    root,
    name,
    `${JSON.stringify({ keys: [...keys], start: now })}\n`
  );

  pruneSessions(root);
};

const readBaseline = (root: string, event: Event): Baseline | null => {
  const name = sessionFileOf(event);

  if (name === null) {
    return null;
  }

  try {
    const raw: unknown = JSON.parse(
      readState(nodePath.join(root, STATE_DIR, name))
    );

    return isRecord(raw) &&
      typeof raw.start === "number" &&
      Array.isArray(raw.keys)
      ? {
          keys: new Set(raw.keys.filter((key) => typeof key === "string")),
          start: raw.start,
        }
      : null;
  } catch {
    return null;
  }
};

const headOf = (path: string): string => {
  const fd = openSync(path, "r");

  try {
    const buffer = Buffer.alloc(HEAD_BYTES);
    const read = readSync(fd, buffer, 0, HEAD_BYTES, 0);

    return buffer.subarray(0, read).toString("utf-8");
  } finally {
    closeSync(fd);
  }
};

const sessionStartOf = (event: Event): number | null => {
  const path = event.transcript_path;

  if (typeof path !== "string" || path === "") {
    return null;
  }

  try {
    const stat = lstatSync(path);

    if (!stat.isFile()) {
      return null;
    }

    const at = TIMESTAMP.exec(headOf(path))?.groups?.at;
    const stamped = at === undefined ? Number.NaN : Date.parse(at);
    const starts = [stamped, stat.birthtimeMs].filter(
      (value) => Number.isFinite(value) && value > 0
    );

    return starts.length === 0 ? null : Math.min(...starts);
  } catch {
    return null;
  }
};

const ignoredOf = (root: string, files: readonly string[]): Set<string> => {
  const result = spawnSync("git", ["check-ignore", "--stdin"], {
    cwd: root,
    encoding: "utf-8",
    input: files.join("\n"),
    stdio: ["pipe", "pipe", "ignore"],
    timeout: GIT_MS,
  });

  return new Set(
    result.status === 0
      ? result.stdout.split("\n").map((line) => nodePath.resolve(root, line))
      : []
  );
};

const changedSince = (root: string, since: number): boolean => {
  const queue = [root];
  const found: string[] = [];
  let seen = 0;

  while (
    queue.length > 0 &&
    seen < MAX_ENTRIES &&
    found.length < MAX_CANDIDATES
  ) {
    const dir = queue.shift() ?? root;
    let entries: Dirent[] = [];

    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      seen += 1;

      if (entry.name.startsWith(".") || GENERATED.test(entry.name)) {
        continue;
      }

      const path = nodePath.join(dir, entry.name);

      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) {
          queue.push(path);
        }
      } else if (
        entry.isFile() &&
        UI_FILE.test(entry.name) &&
        mtimeOf(path) > since
      ) {
        found.push(path);
      }
    }
  }

  if (found.length === 0) {
    return false;
  }

  const ignored = ignoredOf(root, found);

  return found.some((file) => !ignored.has(file));
};

const judgeHook = (judge: Judge): Verdict => {
  const { start, report } = judge;

  if (start === null) {
    return { kind: "quiet" };
  }

  if (report === null || report.at < start) {
    return judge.changed(start)
      ? { kind: "check", pages: judge.pages(start, new Set()) }
      : { kind: "quiet" };
  }

  const pages = judge.pages(start, report.paths);

  if (judge.changed(report.at)) {
    return pages.length > 0 ? { kind: "check", pages } : { kind: "verify" };
  }

  if (report.certain > 0) {
    return {
      certain: report.certain,
      hidden: report.hidden,
      kind: "fix",
      since: judge.baseline,
    };
  }

  return pages.length > 0 ? { kind: "check", pages } : { kind: "quiet" };
};

const trimmed = (path: string): string => {
  const bare = path.replace(/\/+$/u, "");

  return bare === "" ? "/" : bare;
};

const decoded = (path: string): string => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

const pathOf = (url: string, base?: string): string => {
  try {
    const path = trimmed(decoded(new URL(url).pathname));
    const prefix =
      base === undefined ? "/" : trimmed(decoded(new URL(base).pathname));

    if (prefix === "/" || (path !== prefix && !path.startsWith(`${prefix}/`))) {
      return path;
    }

    return trimmed(path.slice(prefix.length));
  } catch {
    return url;
  }
};

const agentDirOf = (event: Event): string | null => {
  if (typeof event.cwd === "string" && event.cwd !== "") {
    return event.cwd;
  }

  const roots = event.workspace_roots;

  return Array.isArray(roots) && typeof roots[0] === "string" ? roots[0] : null;
};

const realOf = (path: string): string => {
  try {
    return realpathSync(path);
  } catch {
    return nodePath.resolve(path);
  }
};

const runnerOf = (event: Event, root: string): string => {
  const from = agentDirOf(event);
  const rel =
    from === null ? "" : nodePath.relative(realOf(from), realOf(root));
  const target = nodePath.isAbsolute(rel)
    ? rel
    : rel.split(nodePath.sep).join("/");

  return `${rel === "" ? "" : `cd ${SAFE_PATH.test(target) ? target : `"${target}"`} && `}npx --no-install pomitka`;
};

const plural = (count: number, one: string, many: string): string =>
  count === 1 ? one : many;

const MAX_PAGES = 5;

const pagesText = (pages: readonly string[]): string => {
  const shown = pages.slice(0, MAX_PAGES).join(", ");
  const more = pages.length - MAX_PAGES;

  return more > 0 ? `${shown} and ${more} more` : shown;
};

const reasonOf = (verdict: Verdict, run: string): string => {
  if (verdict.kind === "verify") {
    return `pomitka: ui files changed after the last check. run ${run} verify and fix every certain issue it lists.`;
  }

  if (verdict.kind === "check") {
    return verdict.pages.length === 0
      ? `pomitka: ui files changed in this session, but no check ran. run ${run} check and fix every certain issue it lists.`
      : `pomitka: pages changed in this session that no check covered: ${pagesText(verdict.pages)}. add any that are missing to routes in pomitka.config.json, run ${run} check and fix every certain issue it lists.`;
  }

  if (verdict.kind !== "fix") {
    return "";
  }

  const { certain, hidden } = verdict;
  const hiding =
    hidden === 0
      ? ""
      : ` ${hidden} of them ${plural(hidden, "was", "were")} hidden instead of fixed; undo the hiding.`;
  const what = verdict.since
    ? `${certain} new certain accessibility ${plural(certain, "issue", "issues")} since this session started`
    : `${certain} certain accessibility ${plural(certain, "issue", "issues")} on the pages it checked`;

  return `pomitka: the last check still has ${what}.${hiding} fix ${plural(certain, "it", "them")} in the source, then run ${run} verify.`;
};

const hookOutput = (event: Event, reason: string): string =>
  `${JSON.stringify(
    event.hook_event_name === "stop"
      ? { followup_message: reason }
      : { decision: "block", reason }
  )}\n`;

export type { Baseline, Event, Report, Verdict };
export {
  changedSince,
  hookOutput,
  judgeHook,
  looping,
  mtimeOf,
  parseEvent,
  pathOf,
  readBaseline,
  reasonOf,
  runnerOf,
  sessionStartOf,
  startsSession,
  writeBaseline,
};
