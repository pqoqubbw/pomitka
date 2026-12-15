import { existsSync, lstatSync, readFileSync } from "node:fs";
import nodePath from "node:path";
import { setTimeout as wait } from "node:timers/promises";

import { LIVE_PORT, isTabId } from "../live/wire";
import type { Report } from "../report/json";
import { globalsOf, parseArgs } from "./args";
import type { Parsed, Schemes } from "./args";
import { authOf, isLoopback, originOf, secretsOf } from "./auth";
import type { Auth } from "./auth";
import type { CdpClient } from "./cdp";
import { installCommand, isNotFound, launchBrowser } from "./chrome";
import type { Browser } from "./chrome";
import {
  CONFIG_NAME,
  KEYS,
  allOf,
  findConfig,
  stateRootOf,
  baseOverrideOf,
  isRoute,
  urlsOf,
  withBase,
} from "./config";
import type { Config, Found, Level } from "./config";
import type { Scope } from "./coverage";
import {
  EXIT_CLEAN,
  EXIT_INTERRUPT,
  EXIT_ISSUES,
  EXIT_OF,
  EXIT_TERMINATE,
  failWith,
  failureOf,
  messageOf,
} from "./failure";
import type { Failure } from "./failure";
import {
  certainOf,
  checkJson,
  diffRuns,
  exitCodeOf,
  formatDiff,
  formatRun,
  githubDiff,
  githubRun,
  guardDiff,
  isEntry,
  labelsOf,
  nextCarried,
  probesOf,
  statusOf,
  verifyJson,
  withCarried,
} from "./format";
import type { Entry, Meta, View } from "./format";
import { playwrightState } from "./found";
import {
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
} from "./hook";
import {
  formatPlan,
  formatResult,
  install,
  keptLevel,
  planInit,
  portClash,
  quoted,
  writeFiles,
} from "./init";
import { adviceOf } from "./live/advice";
import { liveDir, socketPathOf } from "./live/keys";
import { realDir, rootOf } from "./live/project";
import type { Scope as Project } from "./live/project";
import { aliasesOf, diagnose, localOf } from "./live/reach";
import type { Diagnosis } from "./live/reach";
import {
  ask,
  ensureService,
  invitesOf,
  pairedOf,
  reachable,
} from "./live/reader";
import { startService } from "./live/service";
import {
  closedLine,
  diffLine,
  goneLines,
  isFound,
  isMissing,
  PAGE_NOTE,
  liveExit,
  liveNext,
  liveRun,
  movedLine,
  othersLine,
  outdatedLine,
  truncatedLine,
  liveJson,
  settledOf,
  tabLine,
} from "./live/view";
import {
  captureSession,
  keysPathOf,
  readSaved,
  readTrusted,
  removeSaved,
  writeSaved,
  writeTrusted,
} from "./login";
import { flagOf, renderHelp } from "./meta";
import { LOCAL_RUNNER, installedAt, modeOf } from "./mode";
import { createOutput } from "./output";
import type { Output } from "./output";
import { projectIdOf, projectKeyOf } from "./project";
import { routeFilesOf } from "./routes";
import { SERVER_WAIT_MS, isReport, mergePasses } from "./run";
import type { AuditOptions, Phase, Run } from "./run";
import { auditSchemes, onlyInOf, schemeText, schemesOf } from "./scheme";
import { baseArgs, guardServers } from "./server";
import { samePage, sameSite, shownUrl } from "./signin";
import { STATE_DIR, readState, trackedState, writeState } from "./state";
import { LAST_FILE, emptyReport, isRecord } from "./util";

type Check = Extract<Parsed, { kind: "check" }>;

type Verify = Extract<Parsed, { kind: "verify" }>;

type Login = Extract<Parsed, { kind: "login" }>;

type Now = Extract<Parsed, { kind: "now" }>;

type Live = Extract<Parsed, { kind: "live" }>;

type Init = Extract<Parsed, { kind: "init" }>;

type Context = { argv: readonly string[]; cwd: string; output: Output };

type Settled = {
  runs: readonly Run[];
  raw: readonly Report[];
  carried: readonly Entry[];
  diff: ReturnType<typeof guardDiff>;
  checked: ReadonlySet<string>;
  incomplete: boolean;
  certain: number;
};

const WEB_URL = /^https?:\/\//iu;
const HIDDEN_FILE = ".pomitka/hidden.json";
const PACKAGE_URL = new URL("../package.json", import.meta.url);
const SKILL_URL = new URL("../skills/pomitka/SKILL.md", import.meta.url);
const STILL_MS = 15_000;
const STDIN_WAIT_MS = 120_000;
const MS_PER_SECOND = 1000;
const GATED = new Set([
  "auth_required",
  "redirected",
  "untrusted_cert",
  "wrong_server",
]);
const PLAIN_ARG = /^[\w./@:+,=-]+$/u;
const TYPICAL_SECONDS = 10;
const INSECURE_SWITCH = "--allow-insecure-localhost";
const INSECURE_FLAG = "--insecure-localhost";

const state: {
  browser: Browser | null;
  launching: Promise<Browser> | null;
} = { browser: null, launching: null };

const versionOf = (): string => {
  const raw: unknown = JSON.parse(readFileSync(PACKAGE_URL, "utf-8"));

  return typeof raw === "object" &&
    raw !== null &&
    "version" in raw &&
    typeof raw.version === "string"
    ? raw.version
    : "unknown";
};

const shutdown = (): void => {
  state.browser?.cdp.close();
  state.browser?.kill();
  state.browser = null;
};

const closeBrowser = async (): Promise<void> => {
  state.browser?.cdp.close();
  await state.browser?.close();
  state.browser = null;
};

const readLast = (file: string, own = true): Report[] => {
  const raw: unknown = JSON.parse(
    own ? readState(file) : readFileSync(file, "utf-8")
  );

  if (!Array.isArray(raw) || !raw.every((item) => isReport(item))) {
    throw new TypeError("it is not a pomitka report list");
  }

  return raw;
};

const writeJson = (root: string, file: string, value: unknown): void => {
  writeState(
    root,
    nodePath.basename(file),
    `${JSON.stringify(value, null, 2)}\n`
  );
};

const readHidden = (root: string): Entry[] => {
  if (trackedState(root)) {
    return [];
  }

  try {
    const raw: unknown = JSON.parse(
      readState(nodePath.resolve(root, HIDDEN_FILE))
    );

    return Array.isArray(raw) ? raw.filter((item) => isEntry(item)) : [];
  } catch {
    return [];
  }
};

const readPrior = (root: string): Report[] => {
  if (trackedState(root)) {
    return [];
  }

  try {
    return readLast(nodePath.resolve(root, LAST_FILE));
  } catch {
    return [];
  }
};

const writeHidden = (root: string, entries: readonly Entry[]): void => {
  writeJson(
    root,
    HIDDEN_FILE,
    entries.map(({ issue, url }) => ({ issue, url }))
  );
};

const lastOf = (runs: readonly Run[], prior: readonly Report[]): Report[] =>
  runs.map((run) =>
    run.error === undefined
      ? run.report
      : (prior.find((report) => report.url === run.url) ?? run.report)
  );

const noBrowser = (dlx: string): Failure => ({
  details: ["install one, or set CHROME_PATH to a chrome or chromium binary"],
  headline: "can't find chrome.",
  next: `${dlx} ${installCommand(process.env)}`,
  reason: "no_browser",
});

const startBrowser = async (
  output: Output,
  options: { headed?: boolean; sandboxed: boolean; flags?: string[] }
): Promise<Browser> => {
  output.progress(`starting chrome${output.glyphs.more}`);

  const launching = launchBrowser({ ...options, warn: output.warn });

  state.launching = launching;

  try {
    state.browser = await launching;
  } catch (error) {
    throw isNotFound(error) ? failWith(noBrowser(output.mode.dlx)) : error;
  } finally {
    state.launching = null;
  }

  output.debug(`chrome ${state.browser.version} at ${state.browser.binary}`);

  return state.browser;
};

const withBrowser = async <T>(
  output: Output,
  work: (cdp: CdpClient) => Promise<T>,
  auth: Auth | null = null,
  insecure = false
): Promise<T> => {
  const browser = await startBrowser(output, {
    sandboxed: auth !== null,
    ...(insecure ? { flags: [INSECURE_SWITCH] } : {}),
  });

  try {
    return await work(browser.cdp);
  } finally {
    await closeBrowser();
    output.stop();
  }
};

const tracker = (
  output: Output,
  label: (url: string) => string,
  verb: string,
  suffix = ""
): ((phase: Phase, url: string) => void) => {
  const { more } = output.glyphs;
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const waited = new Set<string>();

  return (phase, url) => {
    const name = label(url);

    if (phase !== "checking") {
      clearTimeout(timers.get(url));
      timers.delete(url);
    }

    if (phase === "loading") {
      output.progress(
        `${verb} ${name}${suffix}${more}`,
        `${verb} ${url}${suffix}`
      );

      const timer = setTimeout(() => {
        const still = `still ${verb} ${name}. most pages finish within ${TYPICAL_SECONDS} s.`;

        output.progress(still, still);
      }, STILL_MS);

      timer.unref();
      timers.set(url, timer);
    } else if (phase === "waiting") {
      const { host, origin } = new URL(url);

      if (!waited.has(origin)) {
        waited.add(origin);

        const text = `nothing answers at ${host} yet, waiting up to ${SERVER_WAIT_MS / MS_PER_SECOND} s for the server${more}`;

        output.progress(text, text);
      }
    } else if (phase === "checking") {
      output.progress(`checking ${name}${more}`);
    }
  };
};

const viewOf = (
  output: Output,
  options: { all: boolean; limit: number },
  urls: readonly string[]
): View => ({
  all: options.all,
  glyphs: output.glyphs,
  label: labelsOf(urls),
  limit: options.limit,
  paint: output.paint,
});

const printJson = (output: Output, value: unknown): void => {
  output.out(
    `${JSON.stringify(value, null, output.mode.pretty ? 2 : undefined)}\n`
  );
};

const render = (
  output: Output,
  forms: { text: () => string; github: () => string; json: () => unknown }
): void => {
  const { format } = output.mode;

  if (format === "json") {
    printJson(output, forms.json());
  } else {
    output.out(format === "github" ? forms.github() : forms.text());
  }
};

const ignoreError = (error: unknown): unknown => error;

const PIPE_HELP =
  "pipe it in: node your-login-script.mjs | pomitka check --storage-state -";

const stdinFailure = (headline: string, command: string): Error =>
  failWith({
    details: [PIPE_HELP],
    headline,
    next: `node your-login-script.mjs | ${command} --storage-state -`,
    reason: "usage",
  });

const readStdin = async (piped: boolean, command: string): Promise<string> => {
  if (!piped) {
    throw stdinFailure("can't read a storage state from a terminal.", command);
  }

  const chunks: Buffer[] = [];
  const { stdin } = process;
  const reader = stdin[Symbol.asyncIterator]();
  const quiet = new AbortController();
  const seconds = Number(process.env.POMITKA_STDIN_SECONDS);
  const waitMs =
    Number.isFinite(seconds) && seconds > 0
      ? seconds * MS_PER_SECOND
      : STDIN_WAIT_MS;
  const pending = reader.next();

  pending.catch(ignoreError);

  const first = await Promise.race([
    pending,
    wait(waitMs, null, { signal: quiet.signal }).catch(() => null),
  ]);

  quiet.abort();

  if (first === null) {
    stdin.destroy();

    throw stdinFailure(
      `can't read a storage state from stdin: nothing arrived in ${waitMs / MS_PER_SECOND} s.`,
      command
    );
  }

  const rest = { [Symbol.asyncIterator]: () => reader };

  const add = (chunk: unknown): void => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  };

  if (first.done !== true) {
    add(first.value);

    for await (const chunk of rest) {
      add(chunk);
    }
  }

  const text = Buffer.concat(chunks).toString("utf-8");

  if (text.trim() === "") {
    throw stdinFailure(
      "can't read a storage state from stdin: it was empty.",
      command
    );
  }

  return text;
};

const sessionOf = async (
  output: Output,
  input: {
    state?: string;
    urls: readonly string[];
    trusted: readonly string[];
    command: string;
  },
  root: string
): Promise<Auth | null> => {
  const saved =
    input.state === undefined && !output.mode.ci
      ? readSaved(root, process.env)
      : null;
  const auth = await authOf({
    env: process.env,
    root,
    stdin: async () =>
      await readStdin(
        output.mode.piped,
        `${output.mode.runner} pomitka ${input.command}`
      ),
    trusted: input.trusted,
    urls: input.urls,
    ...(input.state === undefined ? {} : { state: input.state }),
    ...(saved === null ? {} : { saved }),
  }).catch((error: unknown) => {
    if (saved !== null && input.state === undefined) {
      return null;
    }

    throw error;
  });

  if (saved !== null && auth !== null) {
    output.note("using the session saved by pomitka login.");
  }

  output.hide(secretsOf(auth));

  return auth;
};

const shellArg = (value: string): string =>
  PLAIN_ARG.test(value) ? value : `'${value.replaceAll("'", "'\\''")}'`;

const withSession = (line: string, source: string | undefined): string => {
  if (source === undefined) {
    return line;
  }

  return source === "-"
    ? `node your-login-script.mjs | ${line} --storage-state -`
    : `${line} --storage-state ${shellArg(source)}`;
};

const isGated = (run: Run): boolean => run.error?.reason === "auth_required";

const formOnly = (run: Run): boolean =>
  run.error?.signIn?.signals.every((signal) => signal === "login_form") ===
  true;

const providersOnly = (runs: readonly Run[]): boolean => {
  const gated = runs.filter((run) => isGated(run));

  return (
    gated.length > 0 &&
    gated.every(
      (run) =>
        run.error?.signIn?.form === "providers" ||
        run.error?.signIn?.form === "identifier"
    )
  );
};

type Again = {
  command: string;
  source?: string | undefined;
  insecure?: boolean | undefined;
};

const signInNext = (
  output: Output,
  root: string,
  again: Again,
  auth: Auth | null,
  runs: readonly Run[]
): void => {
  const { runner } = output.mode;
  const { command, source } = again;
  const found = playwrightState(root);
  const first = runs.find((run) => isGated(run))?.url ?? "";

  if (
    auth !== null &&
    source !== undefined &&
    runs.filter((run) => isGated(run)).every(formOnly)
  ) {
    output.next(withSession(`${runner} pomitka ${command}`, source));
  } else if (auth !== null && source !== undefined) {
    output.warn(
      `${auth.source} did not sign this page in. it may have expired: make a fresh one the way it was made, then check again.`
    );

    output.next(withSession(`${runner} pomitka ${command}`, source));
  } else if (readSaved(root, process.env) !== null) {
    output.warn(
      "the session saved by pomitka login did not sign this page in. it may have expired."
    );

    output.next(`${runner} pomitka login`);
  } else if (auth === null && found !== null) {
    output.next(
      `${runner} pomitka ${command} --storage-state ${shellArg(found)}`
    );
  } else if (providersOnly(runs)) {
    output.note(
      "the sign-in page offers only provider buttons or an email-first form, so a script can't sign in. if the page is open in a browser where pomitka runs, use pomitka now; otherwise sign in once by hand with pomitka login."
    );

    output.next(`${runner} pomitka login ${shellArg(first)}`.trimEnd());
  } else {
    output.next(
      `node your-login-script.mjs | ${runner} pomitka ${command} --storage-state -`
    );
  }
};

const withoutState = (argv: readonly string[]): string[] =>
  argv.filter(
    (arg, index) =>
      !arg.startsWith("--storage-state") &&
      argv[index - 1] !== "--storage-state"
  );

const retryOf = (
  command: string,
  runs: readonly Run[],
  failed: readonly Run[]
): string => {
  const [name, ...rest] = command.split(" ");

  if (
    name !== "check" ||
    failed.length === 0 ||
    failed.length === runs.length
  ) {
    return command;
  }

  const kept = rest.filter((arg, index) => {
    const previous = rest[index - 1] ?? "";

    return (
      arg.startsWith("-") ||
      (previous.startsWith("-") &&
        !previous.includes("=") &&
        flagOf(previous)?.value !== undefined)
    );
  });

  return ["check", ...kept, ...failed.map((run) => shellArg(run.url))].join(
    " "
  );
};

const withInsecure = (command: string, on: boolean | undefined): string =>
  on === true ? `${command} ${INSECURE_FLAG}` : command;

const insecureOf = (flag: boolean | undefined): boolean =>
  flag === true || process.env.POMITKA_INSECURE_LOCALHOST === "1";

const baseOriginOf = (config: Config): string | null => {
  if (config.base === undefined) {
    return null;
  }

  const [base] = urlsOf([], { base: config.base });

  return base === undefined ? null : originOf(base);
};

type Move = { from: string; to: string } | null;

const movedTo = (url: string, move: Move): string => {
  if (move === null || !WEB_URL.test(url)) {
    return url;
  }

  const moved = new URL(url);

  return moved.origin === move.from
    ? `${move.to}${moved.pathname}${moved.search}${moved.hash}`
    : url;
};

const movedReport = (report: Report, origin: Move): Report => ({
  ...report,
  url: movedTo(report.url, origin),
  ...(report.landed === undefined
    ? {}
    : { landed: movedTo(report.landed, origin) }),
});

const targetOf = (flag: string | undefined, config: Config): string | null =>
  baseOverrideOf(flag, process.env) === undefined ? null : baseOriginOf(config);

const configOf = (found: Found | null): Config => found?.config ?? {};

const lastBaseOf = (
  raw: readonly Report[],
  config: Config
): string | undefined => {
  const origins = raw
    .map((report) => report.url)
    .filter((url) => WEB_URL.test(url))
    .flatMap((url) => originOf(url) ?? []);
  const own = baseOriginOf(config);

  return own !== null && origins.includes(own)
    ? own
    : origins.find((origin) => isLoopback(origin));
};

const moveOf = (
  raw: readonly Report[],
  config: Config,
  to: string | null
): Move => {
  const from = lastBaseOf(raw, config);

  return to === null || from === undefined || from === to ? null : { from, to };
};

const movedBefore = (
  raw: readonly Report[],
  carried: readonly Entry[],
  origin: Move
): { raw: Report[]; carried: Entry[] } => ({
  carried: carried.map((entry) => ({
    ...entry,
    url: movedTo(entry.url, origin),
  })),
  raw: raw.map((report) => movedReport(report, origin)),
});

const nextWithBase =
  (
    context: Context,
    source: string | undefined
  ): ((server: string) => string) =>
  (server) =>
    withSession(
      `${context.output.mode.runner} pomitka ${baseArgs(
        withoutState(context.argv),
        server
      )
        .map((arg) => shellArg(arg))
        .join(" ")}`,
      source
    );

const blockedRun = (
  url: string,
  error: Failure,
  shape: { level: Level; scheme: Schemes }
): Run => ({
  complete: false,
  error,
  report: emptyReport(url, {
    at: new Date().toISOString(),
    colorScheme: shape.scheme === "dark" ? "dark" : "light",
    level: shape.level,
  }),
  seconds: 0,
  url,
});

type Gate = { pending: string[]; merge: (audited: readonly Run[]) => Run[] };

const gateOf = async (
  output: Output,
  input: {
    found: Found | null;
    root: string;
    config: Config;
    urls: readonly string[];
    guarded: readonly string[];
    label: (url: string) => string;
    command: (server: string) => string;
    shape: { level: Level; scheme: Schemes };
  }
): Promise<Gate> => {
  const key =
    input.found === null || input.urls.length === 0
      ? null
      : projectKeyOf(process.env);
  const guarded =
    key === null
      ? {
          blocked: new Map<string, Failure>(),
          notes: new Map<string, string>(),
          warnings: [],
        }
      : await guardServers({
          base: baseOriginOf(input.config),
          command: input.command,
          id: projectIdOf(input.root, key),
          named: input.urls.filter((url) => !input.guarded.includes(url)),
          root: input.root,
          urls: input.guarded,
        });

  for (const warning of guarded.warnings) {
    output.warn(warning);
  }

  const pending = input.urls.filter((url) => !guarded.blocked.has(url));

  return {
    merge: (audited) =>
      input.urls.flatMap((url) => {
        const error = guarded.blocked.get(url);
        const run =
          error === undefined ? audited[pending.indexOf(url)] : undefined;

        if (error !== undefined) {
          return [blockedRun(url, error, input.shape)];
        }

        const lock = guarded.notes.get(url);

        if (run === undefined) {
          return [];
        }

        return [
          {
            ...run,
            report: {
              ...run.report,
              ...(lock === undefined
                ? {}
                : { server: { lock, warning: "next_elsewhere" as const } }),
              ...(input.guarded.includes(url) ? {} : { named: true as const }),
            },
          },
        ];
      }),
    pending,
  };
};

const pendingOr = async <T>(
  gate: Gate,
  empty: T,
  work: () => Promise<T>
): Promise<T> => (gate.pending.length === 0 ? empty : await work());

const ownNext = (
  failed: readonly Run[],
  retry: string,
  line: (command: string) => string
): string | undefined =>
  failed.some((run) => run.error?.reason === "untrusted_cert")
    ? line(withInsecure(retry, true))
    : failed.find((run) => run.error?.next !== undefined)?.error?.next;

const cleanNext = (
  output: Output,
  runs: readonly Run[],
  issues: boolean,
  context: { again: Again; line: (command: string) => string }
): void => {
  const { again, line } = context;

  if (issues) {
    output.next(line(withInsecure("verify", again.insecure)));
  } else if (runs.some((run) => statusOf(run) === "incomplete")) {
    output.next(line(again.command));
  }
};

const nextAfter = (
  output: Output,
  runs: readonly Run[],
  exit: number,
  again: Again,
  signIn: { auth: Auth | null; root: string }
): void => {
  const { runner } = output.mode;
  const line = (command: string): string =>
    withSession(`${runner} pomitka ${command}`, again.source);
  const failed = runs.filter((run) => run.error !== undefined);
  const retry = { ...again, command: retryOf(again.command, runs, failed) };

  if (runs.some((run) => isGated(run))) {
    signInNext(output, signIn.root, retry, signIn.auth, runs);
  } else if (failed.length > 0) {
    const broken = failed.filter(
      (run) => run.error?.reason !== "redirected" && run.error?.rerun !== false
    );
    const rerun = retryOf(again.command, runs, broken);
    const hint = failed.find((run) => run.error?.hint !== undefined)?.error
      ?.hint;
    const own = ownNext(failed, retry.command, line);
    const [only] = runs;
    const landed = only?.error?.landed;

    if (own !== undefined) {
      output.next(own);
    } else if (broken.length === 0) {
      if (
        runs.length === 1 &&
        signIn.auth === null &&
        landed !== undefined &&
        !landed.includes(":token") &&
        only !== undefined &&
        sameSite(only.url, landed)
      ) {
        output.next(line(`check ${shellArg(landed)}`));
      }
    } else {
      output.next(
        hint === undefined ? line(rerun) : `${hint}, then ${line(rerun)}`
      );
    }
  } else {
    cleanNext(output, runs, exit === EXIT_ISSUES, { again, line });
  }
};

const settle = (root: string, done: Settled): number => {
  const { runs } = done;

  writeJson(root, LAST_FILE, lastOf(runs, done.raw));

  writeHidden(
    root,
    nextCarried(done.carried, done.diff, done.checked, done.incomplete)
  );

  return exitCodeOf({
    certain: done.certain,
    failed: runs.filter(
      (run) => run.error !== undefined && !GATED.has(run.error.reason)
    ).length,
    hidden: done.diff.hidden.length,
    incomplete: done.incomplete,
    signIn: runs.filter(
      (run) => run.error !== undefined && GATED.has(run.error.reason)
    ).length,
  });
};

const metaOf = (
  exit: number,
  scope: Scope,
  scheme: Schemes,
  limit: number
): Meta => ({
  coverage: scope,
  exit,
  level: scope.level,
  limit,
  scheme,
  version: versionOf(),
});

const noteMoved = (output: Output, runs: readonly Run[]): void => {
  for (const run of runs) {
    const { landed } = run.report;

    if (run.error === undefined && run.moved === true && landed !== undefined) {
      output.warn(`checked ${landed} (redirected from ${run.report.url})`);
    }
  }
};

const debugFaults = (output: Output, runs: readonly Run[]): void => {
  for (const run of runs) {
    for (const fault of run.faults ?? []) {
      output.debug(`${run.url}: ${fault.message}: ${fault.detail}`);
    }
  }
};

const runCheck = async (
  parsed: Check,
  found: Found | null,
  root: string,
  context: Context
): Promise<number> => {
  const { output } = context;
  const config = withBase(found?.config ?? {}, parsed.base, process.env);
  const urls = urlsOf(parsed.urls, config);

  if (urls.length === 0) {
    throw failWith({
      details: [`pass one, or add base and routes to ${CONFIG_NAME}`],
      headline: "can't check without a url.",
      next: `${output.mode.runner} pomitka check http://localhost:3000`,
      reason: "usage",
    });
  }

  const level = parsed.level ?? config.level ?? "aa";
  const scheme: Schemes = parsed.scheme ?? config.scheme ?? "light";
  const scope: Scope = { level, wcag: parsed.wcag ?? "2.2" };
  const view: View = {
    ...viewOf(
      output,
      { all: allOf(parsed.all, config), limit: parsed.limit },
      urls
    ),
    coverage: scope,
  };
  const carried = readHidden(root);
  const raw = readPrior(root);
  const wanted = new Set(urls);
  const prior = withCarried(raw, carried).filter((report) =>
    wanted.has(report.url)
  );
  const trusted = [
    ...parsed.urls.filter((value) => value.includes("://")),
    ...(parsed.base === undefined ? [] : urlsOf([], { base: parsed.base })),
  ];
  const auth = await sessionOf(
    output,
    {
      command: withoutState(context.argv).join(" "),
      trusted,
      urls,
      ...(parsed.storageState === undefined
        ? {}
        : { state: parsed.storageState }),
    },
    root
  );

  if (auth !== null) {
    writeTrusted(
      root,
      process.env,
      [...auth.origins].filter((origin) => !isLoopback(origin))
    );
  }

  const options: Omit<AuditOptions, "scheme"> = {
    auth,
    label: view.label,
    level,
    ...(parsed.wcag === undefined ? {} : { wcag: parsed.wcag }),
    phase: tracker(output, view.label, "checking", schemeText(scheme)),
    probes: probesOf(prior),
  };
  const insecure = insecureOf(parsed.insecure);
  const gate = await gateOf(output, {
    command: nextWithBase(context, parsed.storageState),
    config,
    found,
    guarded:
      baseOverrideOf(parsed.base, process.env) === undefined
        ? urls.filter(
            (_, index) =>
              parsed.urls.length === 0 || isRoute(parsed.urls[index] ?? "")
          )
        : [],
    label: view.label,
    root,
    shape: { level, scheme },
    urls,
  });
  const runs = gate.merge(
    gate.pending.length === 0
      ? []
      : await withBrowser(
          output,
          async (cdp) =>
            await auditSchemes(
              cdp,
              gate.pending,
              { ...options, insecure },
              scheme
            ),
          auth,
          insecure
        )
  );
  const ok = runs.filter((run) => run.error === undefined);
  const checked = new Set(ok.map((run) => run.url));
  const reports = ok.map((run) => run.report);
  const incomplete = runs.some((run) => statusOf(run) === "incomplete");

  debugFaults(output, runs);

  const diff = guardDiff(
    diffRuns(
      prior.filter((report) => checked.has(report.url)),
      reports,
      reports
    ),
    ok
  );

  const exit = settle(root, {
    carried,
    certain: certainOf(reports),
    checked,
    diff,
    incomplete,
    raw,
    runs,
  });
  const meta = metaOf(exit, scope, scheme, parsed.limit);

  render(output, {
    github: () => githubRun(runs, diff.hidden, view),
    json: () => checkJson(runs, diff.hidden, meta),
    text: () => formatRun(runs, diff.hidden, view),
  });

  noteMoved(output, runs);

  nextAfter(
    output,
    runs,
    exit,
    {
      command: withoutState(context.argv).join(" "),
      insecure: parsed.insecure === true,
      source: parsed.storageState,
    },
    { auth, root }
  );

  return exit;
};

const readBefore = (file: string, shown: string, runner: string): Report[] => {
  try {
    return readLast(file, shown === LAST_FILE);
  } catch (error) {
    const missing =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT";
    const why =
      error instanceof SyntaxError ? "it is not valid json" : messageOf(error);

    throw failWith({
      details:
        missing && shown === LAST_FILE ? [`${LAST_FILE} is missing`] : [],
      headline:
        missing && shown === LAST_FILE
          ? "can't verify without an earlier check."
          : `couldn't read ${shown}: ${missing ? "no such file" : why}.`,
      next: `${runner} pomitka check`,
      reason: "usage",
    });
  }
};

const configUrls = (config: Config, origins: ReadonlySet<string>): string[] => {
  try {
    return urlsOf([], config).filter((url) => origins.has(new URL(url).origin));
  } catch {
    return [];
  }
};

const originsOf = (reports: readonly Report[]): Set<string> =>
  new Set(
    reports.flatMap((report) => {
      try {
        return [new URL(report.url).origin];
      } catch {
        return [];
      }
    })
  );

const hasScheme = (schemes: Schemes | undefined, scheme: string): boolean =>
  schemes === "both" || schemes === scheme;

const firstSeen = (
  diff: ReturnType<typeof guardDiff>,
  before: readonly Report[]
): ReturnType<typeof guardDiff> => {
  const urls = new Set(
    before.filter((report) => report.version !== "").map((report) => report.url)
  );
  const schemes = schemesOf(before[0]);

  const fresh = (entry: Entry): boolean => {
    const only = onlyInOf(entry.issue);

    return !urls.has(entry.url) || (only !== null && !hasScheme(schemes, only));
  };

  return {
    ...diff,
    added: diff.added.filter((entry) => !fresh(entry)),
    still: [...diff.still, ...diff.added.filter((entry) => fresh(entry))],
  };
};

const unionOf = (
  one: Schemes | undefined,
  two: Schemes | undefined
): Schemes | undefined => {
  if (one === undefined || two === undefined || one === two) {
    return one ?? two;
  }

  return "both";
};

const placeOf = (url: string): string => {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
};

const samePlaces = (
  before: readonly Report[],
  urls: readonly string[],
  runs: readonly Run[],
  view: {
    label: (url: string) => string;
    runner: string;
    source: string | undefined;
  }
): Run[] =>
  runs.map((run, index) => {
    const asked = urls[index] ?? run.url;
    const earlier = before.find((report) => report.url === asked);

    if (run.error !== undefined || earlier === undefined) {
      return run;
    }

    const then = earlier.landed ?? earlier.url;
    const now = run.report.landed ?? run.report.url;

    return samePage(then, now)
      ? run
      : {
          ...run,
          complete: false,
          error: {
            details: [
              "the two checks saw different pages, so pomitka can't compare them",
              "check the url again to start over",
            ],
            headline: `couldn't verify ${view.label(asked)}: it opened ${placeOf(now)}, the earlier check opened ${placeOf(shownUrl(then))}`,
            landed: shownUrl(now),
            next: withSession(
              `${view.runner} pomitka check ${asked}`,
              view.source
            ),
            reason: "redirected",
          },
          url: asked,
        };
  });

const runVerify = async (
  parsed: Verify,
  found: Found | null,
  root: string,
  context: Context
): Promise<number> => {
  const { output } = context;
  const { runner } = output.mode;
  const shown = parsed.against ?? LAST_FILE;

  if (parsed.against === undefined && trackedState(root)) {
    throw failWith({
      details: [
        `git tracks files in ${STATE_DIR}/, so they may come from someone else`,
        `remove them from git (git rm -r --cached ${STATE_DIR}) and check again`,
      ],
      headline: `can't trust ${LAST_FILE}.`,
      next: `${runner} pomitka check`,
      reason: "config",
    });
  }

  const stored = configOf(found);
  const config = withBase(stored, parsed.base, process.env);
  const target = targetOf(parsed.base, config);
  const read = readBefore(nodePath.resolve(root, shown), shown, runner);
  const { carried, raw } = movedBefore(
    read,
    readHidden(root),
    moveOf(read, stored, target)
  );
  const before = withCarried(raw, carried);
  const named = new Set(
    raw.filter((report) => report.named === true).map((report) => report.url)
  );
  const urls = [
    ...new Set(
      [
        ...(parsed.against === undefined
          ? configUrls(config, originsOf(before))
          : []),
        ...before.map((report) => report.url),
      ].filter((url) => WEB_URL.test(url))
    ),
  ];
  const level = parsed.level ?? before[0]?.level;

  if (urls.length === 0 || level === undefined) {
    throw failWith({
      headline: `can't verify: ${shown} has no reports.`,
      next: `${runner} pomitka check`,
      reason: "usage",
    });
  }

  const scheme: Schemes =
    parsed.scheme ??
    unionOf(
      parsed.against === undefined ? found?.config.scheme : undefined,
      schemesOf(before[0])
    ) ??
    "light";
  const view = viewOf(output, parsed, urls);
  const auth = await sessionOf(
    output,
    {
      command: "verify",
      trusted: readTrusted(root, process.env),
      urls,
      ...(parsed.storageState === undefined
        ? {}
        : { state: parsed.storageState }),
    },
    root
  );
  const wcag = parsed.wcag ?? before[0]?.wcag;
  const scope: Scope = { level, wcag: wcag ?? "2.2" };
  const insecure = insecureOf(parsed.insecure);
  const base = {
    auth,
    insecure,
    label: view.label,
    level,
    ...(wcag === undefined ? {} : { wcag }),
  };
  const gate = await gateOf(output, {
    command: nextWithBase(context, parsed.storageState),
    config,
    found,
    guarded: target === null ? urls.filter((url) => !named.has(url)) : [],
    label: view.label,
    root,
    shape: { level, scheme },
    urls,
  });

  const audited = async (
    cdp: CdpClient
  ): Promise<{ first: Run[]; second: Run[] }> => {
    const first = await auditSchemes(
      cdp,
      gate.pending,
      {
        ...base,
        phase: tracker(output, view.label, "checking", schemeText(scheme)),
      },
      scheme
    );
    const second = await auditSchemes(
      cdp,
      gate.pending,
      {
        ...base,
        phase: tracker(output, view.label, "confirming", schemeText(scheme)),
        probes: probesOf(before),
      },
      scheme
    );

    return { first, second };
  };

  const passes = await pendingOr(
    gate,
    { first: [], second: [] },
    async () => await withBrowser(output, audited, auth, insecure)
  );
  const pair = {
    first: gate.merge(passes.first),
    second: gate.merge(passes.second),
  };
  const runs = samePlaces(before, urls, mergePasses(pair.first, pair.second), {
    label: view.label,
    runner,
    source: parsed.storageState,
  });

  debugFaults(output, runs);
  const ok = runs.filter((run) => run.error === undefined);
  const checked = new Set(ok.map((run) => run.url));
  const okOf = (list: readonly Run[]): Report[] =>
    list.filter((run) => checked.has(run.url)).map((run) => run.report);
  const diff = firstSeen(
    guardDiff(
      diffRuns(
        before.filter((report) => checked.has(report.url)),
        okOf(pair.first),
        okOf(pair.second)
      ),
      pair.second.filter((run) => checked.has(run.url))
    ),
    before
  );
  const incomplete = runs.some((run) => statusOf(run) === "incomplete");

  const exit = settle(root, {
    carried,
    certain: certainOf(okOf(pair.second)),
    checked,
    diff,
    incomplete,
    raw,
    runs,
  });
  const meta = metaOf(exit, scope, scheme, parsed.limit);

  render(output, {
    github: () => githubDiff(diff, runs, view),
    json: () => verifyJson(diff, runs, meta),
    text: () => formatDiff(diff, runs, { ...view, coverage: scope }),
  });

  noteMoved(output, runs);

  nextAfter(
    output,
    runs,
    exit,
    {
      command: withInsecure("verify", parsed.insecure),
      insecure: parsed.insecure,
      source: parsed.storageState,
    },
    { auth, root }
  );

  return exit;
};

const workspaceRefusal = (
  apps: readonly string[],
  command: string
): Failure => {
  const [first] = apps;

  return first === undefined
    ? {
        details: ["run init inside the app folder, for example apps/web"],
        headline: "can't set up pomitka in a workspace root.",
        reason: "usage",
      }
    : {
        details: [
          `run init inside the app folder. apps found: ${apps.join(", ")}`,
        ],
        headline: "can't set up pomitka in a workspace root.",
        next: `cd ${quoted(first)} && ${command}`,
        reason: "usage",
      };
};

const runInit = async (parsed: Init, context: Context): Promise<number> => {
  const { argv, cwd, output } = context;
  const { mode } = output;
  const plan = planInit(cwd, {
    hook: parsed.hook,
    install: parsed.install,
    level: parsed.level ?? "aa",
    skill: readFileSync(SKILL_URL, "utf-8"),
    version: versionOf(),
  });

  if (plan.framework === "workspace") {
    throw failWith(
      workspaceRefusal(plan.apps, `${mode.runner} pomitka ${argv.join(" ")}`)
    );
  }

  output.note(`${formatPlan(plan, plan.root)}\n`);

  const clash = await portClash(plan);

  for (const skipped of [...plan.skipped, ...(clash === null ? [] : [clash])]) {
    output.warn(skipped);
  }

  if (!parsed.yes) {
    if (!mode.interactive) {
      throw failWith({
        headline: "can't apply without --yes in non-interactive mode.",
        next: `${mode.runner} pomitka ${argv.join(" ")} --yes`,
        reason: "action_required",
      });
    }

    const answer = await output.ask(`${output.glyphs.review} apply [y/N]`);

    if (answer === "cancel") {
      return EXIT_INTERRUPT;
    }

    if (answer === "no") {
      output.note("nothing changed");

      return EXIT_CLEAN;
    }
  }

  const kept = keptLevel(plan);

  writeFiles(plan, (write) => write.hook !== true);

  const manager = plan.manager ?? "npm";
  const command = plan.install?.join(" ") ?? "";
  const snippet = [
    `then add this to ${plan.snippet.file}, ${plan.snippet.where}:`,
    ...plan.snippet.code.split("\n").map((line) => `  ${line}`),
  ];
  const hooksLeft = plan.writes.some(
    (write) => write.hook === true && !write.unchanged
  )
    ? [
        `the agent hooks are not written. run ${mode.runner} pomitka init --hook after the install`,
      ]
    : [];
  let status = 0;

  try {
    status = install(plan, cwd, mode.interactive);
  } catch (error) {
    throw failWith({
      details: [messageOf(error), ...hooksLeft, ...snippet],
      headline: `failed to install pomitka with ${manager}.`,
      next: command,
      reason: "install_error",
    });
  }

  if (status !== 0) {
    throw failWith({
      details: [
        `${command} exited with ${status}`,
        "the config and skill are written",
        ...hooksLeft,
        ...snippet,
      ],
      headline: `failed to install pomitka with ${manager}.`,
      next: command,
      reason: "install_error",
    });
  }

  writeFiles(plan, (write) => write.hook === true);

  if (parsed.level !== undefined && kept !== null && kept !== parsed.level) {
    output.warn(
      `${CONFIG_NAME} keeps level ${kept}. edit it to use ${parsed.level}.`
    );
  }

  output.out(
    formatResult(plan, plan.root, {
      color: output.paint.green,
      ok: output.glyphs.ok,
    })
  );

  output.next(
    `${plan.install === null ? mode.runner : LOCAL_RUNNER} pomitka check`
  );

  return EXIT_CLEAN;
};

const runLogin = async (
  parsed: Login,
  found: Found | null,
  root: string,
  context: Context
): Promise<number> => {
  const { output } = context;
  const { runner } = output.mode;
  const { env } = process;

  if (output.mode.ci) {
    throw failWith({
      details: ["pass a session with --storage-state instead"],
      headline: "can't open a sign-in window in ci.",
      reason: "action_required",
    });
  }

  if (
    process.platform === "linux" &&
    env.DISPLAY === undefined &&
    env.WAYLAND_DISPLAY === undefined
  ) {
    throw failWith({
      details: ["pass a session with --storage-state instead"],
      headline: "can't open a sign-in window without a display.",
      reason: "action_required",
    });
  }

  const [url] = urlsOf(
    parsed.url === undefined ? [] : [parsed.url],
    withBase(found?.config ?? {}, undefined, process.env)
  );
  const origin = url === undefined ? null : originOf(url);

  if (url === undefined || origin === null) {
    throw failWith({
      details: [`pass one, or add base to ${CONFIG_NAME}`],
      headline: "can't sign in without a url.",
      next: `${runner} pomitka login http://localhost:3000`,
      reason: "usage",
    });
  }

  if (!isLoopback(origin)) {
    output.warn(
      `check uses this session for ${origin} only when you pass a full url, or list it in POMITKA_AUTH_ORIGINS.`
    );
  }

  const browser = await startBrowser(output, { headed: true, sandboxed: true });

  output.stop();
  output.note(`sign in at ${url} in the chrome window, then close the tab.`);

  try {
    const captured = await captureSession(browser.cdp, url);

    if (captured.cookies.length === 0 && captured.origins.length === 0) {
      throw failWith({
        headline: `couldn't save a session for ${origin}: it set no cookies or storage.`,
        reason: "action_required",
      });
    }

    writeSaved(root, env, captured);

    output.out(
      `${output.paint.green(output.glyphs.ok)} saved the session for ${origin}. check and verify use it there until pomitka logout.\n`
    );
  } finally {
    shutdown();
  }

  output.next(`${runner} pomitka check`);

  return EXIT_CLEAN;
};

const LIVE_WAIT_S = 15;
const AFTER_WAIT_S = 20;

const livePort = (): number => {
  const raw = Number(process.env.POMITKA_LIVE_PORT ?? "");

  return Number.isInteger(raw) && raw > 0 && raw < 65_536 ? raw : LIVE_PORT;
};

const missedOf = (
  answer: unknown,
  parsed: Now,
  facts: { runner: string; waitS: number }
): Failure | null => {
  const missing = isMissing(answer) ? answer : null;
  const { runner, waitS } = facts;

  if (missing?.reason === "gone") {
    return {
      details: [
        ...goneLines(missing),
        "ask the user to open or reload the tab, then run pomitka now again",
        "for pages nobody has open, use pomitka check",
      ],
      headline: "the tab was closed or lost its connection to pomitka.",
      next: `${runner} pomitka check`,
      reason: "tab_gone",
    };
  }

  if (missing?.reason !== "timeout") {
    return null;
  }

  const pinned =
    parsed.tab !== undefined && isTabId(parsed.tab)
      ? ` --tab ${parsed.tab}`
      : "";

  return {
    details: [
      `the tab is connected, but it did not finish a check newer than rev ${parsed.after ?? 0}`,
      "if the code changed, check the dev server for a build error",
      "a tab in the background may wait until it is shown",
    ],
    headline: `couldn't see a new check within ${waitS} s.`,
    next: `${runner} pomitka now${pinned} --after ${parsed.after ?? 0}`,
    reason: "action_required",
  };
};

const foldersOf = (from: string, top: string): string[] => {
  const parent = nodePath.dirname(from);

  return from === top || parent === from || !from.startsWith(top)
    ? [top]
    : [from, ...foldersOf(parent, top)];
};

const projectScopeOf = (found: Found | null, cwd: string): Project => ({
  exact: found !== null,
  root: found === null ? rootOf(cwd) : realDir(stateRootOf(cwd, found)),
});

const idle = (answer: unknown): boolean =>
  !isFound(answer) && !(isMissing(answer) && answer.busy === true);

const liveUrlsOf = (
  found: Found | null
): { base: string[]; origins: string[]; urls: string[] } => {
  const base = found === null ? [] : urlsOf([], found.config);
  const urls = [
    ...new Set(
      base.flatMap((url) => {
        const local = localOf(url);

        return local === null || local === url ? [url] : [url, local];
      })
    ),
  ];
  const origins = [
    ...new Set(
      urls.flatMap((url) => {
        const origin = originOf(url);

        return origin === null ? [] : [origin];
      })
    ),
  ];

  return { base, origins, urls };
};

const runNow = async (
  parsed: Now,
  found: Found | null,
  context: Context
): Promise<number> => {
  const { output } = context;
  const { runner } = output.mode;
  const started = !(await reachable(socketPathOf(liveDir())));
  const socketPath = await ensureService(process.env);

  if (socketPath === "") {
    throw failWith({
      details: [`run ${runner} pomitka live to see why`],
      headline: "couldn't start the live service.",
      reason: "browser_error",
    });
  }

  const { base, origins, urls } = liveUrlsOf(found);
  const project = projectScopeOf(found, context.cwd);
  const waitS =
    parsed.timeout ?? (parsed.after === undefined ? LIVE_WAIT_S : AFTER_WAIT_S);
  const port = livePort();
  const read = { origins: [...new Set(origins.flatMap(aliasesOf))], project };
  const homes = foldersOf(realDir(context.cwd), project.root);
  const plain = parsed.after === undefined && parsed.tab === undefined;

  const failed = async (
    missed: unknown,
    known: Diagnosis | null
  ): Promise<Error> => {
    const diagnosis = known ?? (await diagnose(base, port, homes));
    const paired = await ask(socketPath, {
      cmd: "pair",
      fallback: parsed.tab === undefined && !diagnosis.relay,
      home: origins,
      origins: read.origins,
      project,
    });

    return failWith(
      adviceOf({
        answer: missed,
        diagnosis,
        invites: invitesOf(paired),
        origins,
        paired: pairedOf(paired),
        port,
        runner,
        started,
        urls,
      })
    );
  };

  if (plain) {
    const asked = invitesOf(await ask(socketPath, { cmd: "pair", ...read }));

    if (asked.length > 0) {
      throw failWith(
        adviceOf({
          answer: null,
          diagnosis: {
            blocker: null,
            container: false,
            https: false,
            relay: false,
          },
          invites: asked,
          origins,
          paired: [],
          port,
          runner,
          started,
          urls,
        })
      );
    }
  }

  const glance =
    plain && base.length > 0
      ? await ask(socketPath, { cmd: "now", ...read, timeout: 0 })
      : null;

  if (glance !== null && idle(glance)) {
    const early = await diagnose(base, port, homes);

    if (early.blocker?.kind === "down") {
      throw await failed(glance, early);
    }
  }

  output.progress(`waiting for a tab${output.glyphs.more}`);

  const answer = isFound(glance)
    ? glance
    : await ask(socketPath, {
        cmd: parsed.after === undefined ? "now" : "wait",
        ...read,
        timeout: waitS * 1000,
        ...(parsed.after === undefined ? {} : { after: parsed.after }),
        ...(parsed.tab === undefined ? {} : { tab: parsed.tab }),
      });

  output.stop();

  if (!isFound(answer)) {
    const missed = missedOf(answer, parsed, { runner, waitS });

    if (missed !== null) {
      throw failWith(missed);
    }

    throw await failed(answer, null);
  }

  const live = settledOf(answer);
  const run = liveRun(live, versionOf());
  const view = viewOf(output, { all: parsed.all, limit: parsed.limit }, [
    run.url,
  ]);
  const exit = liveExit(live, run);
  const next = liveNext(live, exit, parsed.after);
  const meta: Meta = {
    exit,
    level: run.report.level,
    limit: parsed.limit,
    scheme: "light",
    version: versionOf(),
  };
  const notes = [
    tabLine(live),
    othersLine(live, runner),
    diffLine(live, run, parsed.after),
    movedLine(live),
    closedLine(live),
    outdatedLine(live),
    truncatedLine(live),
    PAGE_NOTE,
  ].filter((line): line is string => line !== null);

  render(output, {
    github: () => githubRun([run], [], view),
    json: () => ({
      ...checkJson([run], [], meta),
      ...liveJson(live),
    }),
    text: () => `${notes.join("\n")}\n\n${formatRun([run], [], view)}`,
  });

  if (next !== null) {
    output.next(`${runner} ${next}`);
  }

  return exit;
};

const runLive = async (parsed: Live, context: Context): Promise<number> => {
  const { output } = context;
  const dir = liveDir();

  if (parsed.stop) {
    const socketPath = socketPathOf(dir);
    const running = await reachable(socketPath);

    if (running) {
      await ask(socketPath, { cmd: "stop" });
    }

    output.out(
      running
        ? "stopped the live service.\n"
        : "the live service is not running.\n"
    );

    return EXIT_CLEAN;
  }

  if (await reachable(socketPathOf(dir))) {
    output.note("pomitka live is already running.");

    return EXIT_CLEAN;
  }

  const port = livePort();
  const service = await startService({
    dir,
    keysPath: keysPathOf(process.env),
    port,
  }).catch((error: unknown) => {
    const taken =
      error instanceof Error && "code" in error && error.code === "EADDRINUSE";

    throw failWith({
      details: taken
        ? [
            "another program uses it, so pomitka did not start",
            "stop that program, or set POMITKA_LIVE_PORT here and live={{ port }} on <Pomitka />",
          ]
        : [
            ...(error instanceof Error &&
            "code" in error &&
            error.code === "EINVAL"
              ? [
                  `the socket path in ${dir} is too long; set POMITKA_LIVE_DIR to a shorter folder`,
                ]
              : []),
            ...(error instanceof Error ? [error.message] : []),
          ],
      headline: taken
        ? `can't start the live service: port ${port} is taken.`
        : "couldn't start the live service.",
      reason: "browser_error",
      ...(error instanceof Error ? { debug: error.message } : {}),
    });
  });

  output.note(
    `pomitka live listens on 127.0.0.1:${port}. tabs connect when they load or get focus.`
  );

  await service.closed;

  return EXIT_CLEAN;
};

const reportAt = (root: string): number | null => {
  try {
    const stat = lstatSync(nodePath.resolve(root, LAST_FILE));

    return stat.isFile() ? stat.mtimeMs : null;
  } catch {
    return null;
  }
};

const certainKeys = (
  reports: readonly Report[],
  carried: readonly Entry[]
): Set<string> =>
  new Set([
    ...reports.flatMap((report) =>
      report.issues
        .filter(
          (issue: unknown) =>
            isRecord(issue) &&
            issue.tier === "certain" &&
            typeof issue.id === "string"
        )
        .map((issue) => `${report.url}|${issue.id}`)
    ),
    ...carried.map((entry) => `${entry.url}|${entry.issue.id}`),
  ]);

const changedPages =
  (root: string) =>
  (since: number, checked: ReadonlySet<string>): string[] => [
    ...new Set(
      routeFilesOf(root)
        .filter(
          (found) => !checked.has(found.route) && mtimeOf(found.file) > since
        )
        .map((found) => found.route)
    ),
  ];

const runHook = async (
  root: string,
  found: Found | undefined,
  output: Output
): Promise<number> => {
  const input = output.mode.piped
    ? await readStdin(true, `${output.mode.runner} pomitka hook`).catch(
        () => ""
      )
    : "";
  const event = parseEvent(input);

  if (found === undefined || looping(event) || trackedState(root)) {
    return EXIT_CLEAN;
  }

  const raw = readPrior(root);
  const carried = readHidden(root);

  if (startsSession(event)) {
    try {
      writeBaseline(root, event, certainKeys(raw, carried));
    } catch {
      return EXIT_CLEAN;
    }

    return EXIT_CLEAN;
  }

  const baseline = readBaseline(root, event);
  const fresh = (keys: Iterable<string>): number =>
    [...keys].filter((key) => baseline === null || !baseline.keys.has(key))
      .length;
  const at = raw.length === 0 ? null : reportAt(root);
  const verdict = judgeHook({
    baseline: baseline !== null && baseline.keys.size > 0,
    changed: (since) => changedSince(root, since),
    pages: changedPages(root),
    report:
      at === null
        ? null
        : {
            at,
            certain:
              baseline === null
                ? withCarried(raw, carried).reduce(
                    (sum, report) => sum + report.counts.certain,
                    0
                  )
                : fresh(certainKeys(raw, carried)),
            hidden: fresh(certainKeys([], carried)),
            paths: new Set(
              raw.map((report) => pathOf(report.url, found.config.base))
            ),
          },
    start: baseline?.start ?? sessionStartOf(event),
  });

  if (verdict.kind !== "quiet") {
    output.out(hookOutput(event, reasonOf(verdict, runnerOf(event, root))));
  }

  return EXIT_CLEAN;
};

const runLogout = (root: string, output: Output): number => {
  output.out(
    removeSaved(root, process.env)
      ? `${output.paint.green(output.glyphs.ok)} deleted the saved session.\n`
      : "no saved session for this project.\n"
  );

  return EXIT_CLEAN;
};

const main = async (context: Context): Promise<number> => {
  const { argv, cwd, output } = context;
  const parsed = parseArgs(argv, output.mode.runner);

  if (parsed.kind === "help") {
    output.out(renderHelp(parsed.command, output.mode.runner));

    return EXIT_CLEAN;
  }

  if (parsed.kind === "version") {
    output.out(`${versionOf()}\n`);

    return EXIT_CLEAN;
  }

  if (parsed.kind === "error") {
    throw failWith(parsed.failure);
  }

  if (parsed.kind === "init") {
    return await runInit(parsed, context);
  }

  if (parsed.kind === "live") {
    return await runLive(parsed, context);
  }

  if (parsed.kind === "hook") {
    const quiet = (): Found | undefined => {
      try {
        return findConfig(cwd) ?? undefined;
      } catch {
        return undefined;
      }
    };

    const config = quiet();

    return await runHook(stateRootOf(cwd, config ?? null), config, output);
  }

  const found = findConfig(cwd);

  for (const key of found?.unknown ?? []) {
    output.warn(
      `${nodePath.relative(cwd, found?.path ?? "") || CONFIG_NAME} has an unknown key ${key}. known keys: ${KEYS.join(", ")}.`
    );
  }

  const root = stateRootOf(cwd, found);

  if (parsed.kind === "login") {
    return await runLogin(parsed, found, root, context);
  }

  if (parsed.kind === "logout") {
    return runLogout(root, output);
  }

  if (parsed.kind === "now") {
    return await runNow(parsed, found, context);
  }

  return parsed.kind === "verify"
    ? await runVerify(parsed, found, root, context)
    : await runCheck(parsed, found, root, context);
};

const argv = process.argv.slice(2);

const output = createOutput(
  modeOf({
    env: process.env,
    flags: globalsOf(argv),
    installed: installedAt(process.cwd(), existsSync),
    platform: process.platform,
    tty: {
      stderr: process.stderr.isTTY,
      stdin: process.stdin.isTTY,
      stdout: process.stdout.isTTY,
    },
  }),
  { stderr: process.stderr, stdin: process.stdin, stdout: process.stdout },
  () => {
    shutdown();
    process.exit(EXIT_CLEAN);
  }
);

const onSignal = async (code: number): Promise<void> => {
  output.stop();
  shutdown();

  const launched = await state.launching?.catch(() => null);

  launched?.kill();

  process.exit(code);
};

process.on("SIGINT", () => {
  void onSignal(EXIT_INTERRUPT);
});

process.on("SIGTERM", () => {
  void onSignal(EXIT_TERMINATE);
});

process.on("exit", shutdown);

const finish = async (): Promise<number> => {
  try {
    return await main({ argv, cwd: process.cwd(), output });
  } catch (error) {
    shutdown();

    const failure = failureOf(error) ?? {
      debug:
        error instanceof Error ? (error.stack ?? error.message) : String(error),
      details: [messageOf(error)],
      headline: "failed to finish the run.",
      reason: "page_error",
    };

    output.fail(failure);

    return EXIT_OF[failure.reason];
  }
};

const code = await finish();

await output.flush();

process.exit(code);
