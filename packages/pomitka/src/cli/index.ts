import { existsSync, readFileSync, readdirSync } from "node:fs";
import nodePath from "node:path";

import type { IssueJson, Report } from "../report/json";
import { globalsOf, parseArgs } from "./args";
import type { Parsed, Scheme } from "./args";
import { authOf, isLoopback, originOf, secretsOf } from "./auth";
import type { Auth } from "./auth";
import type { CdpClient } from "./cdp";
import { INSTALL_COMMAND, isNotFound, launchBrowser } from "./chrome";
import type { Browser } from "./chrome";
import { CONFIG_NAME, allOf, findConfig, stateRootOf, urlsOf } from "./config";
import type { Found } from "./config";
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
import {
  formatPlan,
  formatResult,
  install,
  keptLevel,
  planInit,
  writeFiles,
} from "./init";
import type { Found as LiveFound } from "./live/hub";
import { liveDir, socketPathOf } from "./live/keys";
import { ask, ensureService, reachable } from "./live/reader";
import { DEFAULT_PORT, startService } from "./live/service";
import {
  captureSession,
  keysPathOf,
  readSaved,
  readTrusted,
  removeSaved,
  writeSaved,
  writeTrusted,
} from "./login";
import { renderHelp } from "./meta";
import { modeOf } from "./mode";
import { createOutput } from "./output";
import type { Output } from "./output";
import { auditAll, isReport } from "./run";
import type { AuditOptions, Phase, Run } from "./run";
import { STATE_DIR, readState, trackedState, writeState } from "./state";

type Check = Extract<Parsed, { kind: "check" }>;

type Verify = Extract<Parsed, { kind: "verify" }>;

type Login = Extract<Parsed, { kind: "login" }>;

type Now = Extract<Parsed, { kind: "now" }>;

type Live = Extract<Parsed, { kind: "live" }>;

type Init = Extract<Parsed, { kind: "init" }>;

type Context = { argv: readonly string[]; cwd: string; output: Output };

const LAST_FILE = ".pomitka/last.json";
const WEB_URL = /^https?:\/\//iu;
const HIDDEN_FILE = ".pomitka/hidden.json";
const PACKAGE_URL = new URL("../package.json", import.meta.url);
const SKILL_URL = new URL("../skills/pomitka/SKILL.md", import.meta.url);
const STILL_MS = 15_000;
const TYPICAL_SECONDS = 10;
const KNOWN_KEYS = "base, routes, level, all";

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

const noBrowser = (runner: string): Failure => ({
  details: ["install one, or set CHROME_PATH to a chrome or chromium binary"],
  headline: "can't find chrome.",
  next: `${runner} ${INSTALL_COMMAND}`,
  reason: "no_browser",
});

const withBrowser = async <T>(
  output: Output,
  work: (cdp: CdpClient) => Promise<T>,
  auth: Auth | null = null
): Promise<T> => {
  output.progress(`starting chrome${output.glyphs.more}`);

  const launching = launchBrowser({
    sandboxed: auth !== null,
    warn: output.warn,
  });

  state.launching = launching;

  try {
    state.browser = await launching;
  } catch (error) {
    throw isNotFound(error) ? failWith(noBrowser(output.mode.runner)) : error;
  } finally {
    state.launching = null;
  }

  output.debug(`chrome ${state.browser.version} at ${state.browser.binary}`);

  try {
    return await work(state.browser.cdp);
  } finally {
    shutdown();
    output.stop();
  }
};

const tracker = (
  output: Output,
  label: (url: string) => string,
  verb: string
): ((phase: Phase, url: string) => void) => {
  const { more } = output.glyphs;
  let timer: ReturnType<typeof setTimeout> | undefined;

  return (phase, url) => {
    const name = label(url);

    if (phase === "loading") {
      clearTimeout(timer);
      output.progress(`${verb} ${name}${more}`, `${verb} ${url}`);

      timer = setTimeout(() => {
        const still = `still ${verb} ${name}. most pages finish within ${TYPICAL_SECONDS} s.`;

        output.progress(still, still);
      }, STILL_MS);

      timer.unref();
    } else if (phase === "waiting") {
      clearTimeout(timer);
      output.progress(`waiting for ${url}${more}`, `waiting for ${url}${more}`);
    } else if (phase === "scrolling") {
      output.progress(`scrolling ${name}${more}`);
    } else {
      clearTimeout(timer);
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

const PLAYWRIGHT_AUTH = [
  "playwright/.auth",
  ".auth",
  "e2e/.auth",
  "tests/.auth",
];

const playwrightState = (root: string): string | null => {
  for (const dir of PLAYWRIGHT_AUTH) {
    const path = nodePath.join(root, dir);

    if (existsSync(path)) {
      const file = readdirSync(path).find((name) => name.endsWith(".json"));

      if (file !== undefined) {
        return `${dir}/${file}`;
      }
    }
  }

  return null;
};

const readStdin = async (): Promise<string> => {
  if (process.stdin.isTTY) {
    throw failWith({
      details: ["pipe it in: node login.mjs | pomitka check --storage-state -"],
      headline: "can't read a storage state from a terminal.",
      reason: "usage",
    });
  }

  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }

  return Buffer.concat(chunks).toString("utf-8");
};

const sessionOf = async (
  output: Output,
  input: {
    state?: string;
    urls: readonly string[];
    trusted: readonly string[];
  },
  root: string
): Promise<Auth | null> => {
  const saved =
    input.state === undefined && process.env.CI === undefined
      ? readSaved(root, process.env)
      : null;
  const auth = await authOf({
    env: process.env,
    root,
    stdin: readStdin,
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

const signInNext = (
  output: Output,
  root: string,
  command: string,
  auth: Auth | null
): void => {
  const { runner } = output.mode;
  const found = playwrightState(root);

  if (readSaved(root, process.env) !== null) {
    output.warn(
      "the session saved by pomitka login did not sign this page in. it may have expired."
    );

    output.next(`${runner} pomitka login`);
  } else if (auth === null && found !== null) {
    output.next(`${runner} pomitka ${command} --storage-state ${found}`);
  } else {
    output.next(
      `node login.mjs | ${runner} pomitka ${command} --storage-state -`
    );
  }
};

const withoutState = (argv: readonly string[]): string[] =>
  argv.filter(
    (arg, index) =>
      !arg.startsWith("--storage-state") &&
      argv[index - 1] !== "--storage-state"
  );

const nextAfter = (
  output: Output,
  runs: readonly Run[],
  exit: number,
  command: string,
  signIn?: () => void
): void => {
  const { runner } = output.mode;

  if (
    signIn !== undefined &&
    runs.some((run) => run.error?.reason === "auth_required")
  ) {
    signIn();
  } else if (runs.some((run) => run.error !== undefined)) {
    output.next(`${runner} pomitka ${command}`);
  } else if (exit === EXIT_ISSUES) {
    output.next(`${runner} pomitka verify`);
  } else if (runs.some((run) => statusOf(run) === "incomplete")) {
    output.next(`${runner} pomitka ${command}`);
  }
};

const runCheck = async (
  parsed: Check,
  found: Found | null,
  root: string,
  context: Context
): Promise<number> => {
  const { output } = context;
  const config = found?.config ?? {};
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
  const scheme: Scheme = parsed.scheme ?? "light";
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
  const trusted = parsed.urls.filter((value) => value.includes("://"));
  const auth = await sessionOf(
    output,
    {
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

  const options: AuditOptions = {
    auth,
    label: view.label,
    level,
    ...(parsed.wcag === undefined ? {} : { wcag: parsed.wcag }),
    phase: tracker(output, view.label, "checking"),
    probes: probesOf(prior),
    scheme,
  };
  const runs = await withBrowser(
    output,
    async (cdp) => await auditAll(cdp, urls, options),
    auth
  );
  const ok = runs.filter((run) => run.error === undefined);
  const checked = new Set(ok.map((run) => run.url));
  const reports = ok.map((run) => run.report);
  const incomplete = runs.some((run) => statusOf(run) === "incomplete");
  const diff = guardDiff(
    diffRuns(
      prior.filter((report) => checked.has(report.url)),
      reports,
      reports
    ),
    ok
  );

  writeJson(root, LAST_FILE, lastOf(runs, raw));
  writeHidden(root, nextCarried(carried, diff, checked, incomplete));

  const exit = exitCodeOf({
    certain: certainOf(reports),
    failed: runs.filter(
      (run) => run.error !== undefined && run.error.reason !== "auth_required"
    ).length,
    hidden: diff.hidden.length,
    incomplete,
    signIn: runs.filter((run) => run.error?.reason === "auth_required").length,
  });
  const meta: Meta = {
    coverage: scope,
    exit,
    level,
    limit: parsed.limit,
    scheme,
    version: versionOf(),
  };

  render(output, {
    github: () => githubRun(runs, diff.hidden, view),
    json: () => checkJson(runs, diff.hidden, meta),
    text: () => formatRun(runs, diff.hidden, view),
  });

  nextAfter(output, runs, exit, context.argv.join(" "), () => {
    signInNext(output, root, withoutState(context.argv).join(" "), auth);
  });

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

const mergePasses = (first: readonly Run[], second: readonly Run[]): Run[] =>
  second.map((run, index) => {
    const early = first[index];

    if (early?.error !== undefined) {
      return early;
    }

    return early === undefined || run.error !== undefined
      ? run
      : {
          ...run,
          complete: run.complete && early.complete,
          seconds: Math.max(run.seconds, early.seconds),
        };
  });

const runVerify = async (
  parsed: Verify,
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

  const raw = readBefore(nodePath.resolve(root, shown), shown, runner);
  const carried = readHidden(root);
  const before = withCarried(raw, carried);
  const urls = [
    ...new Set(
      before.map((report) => report.url).filter((url) => WEB_URL.test(url))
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

  const scheme: Scheme = parsed.scheme ?? before[0]?.colorScheme ?? "light";
  const view = viewOf(output, parsed, urls);
  const auth = await sessionOf(
    output,
    {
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
  const base = {
    auth,
    label: view.label,
    level,
    scheme,
    ...(wcag === undefined ? {} : { wcag }),
  };
  const pair = await withBrowser(
    output,
    async (cdp) => {
      const first = await auditAll(cdp, urls, {
        ...base,
        phase: tracker(output, view.label, "checking"),
      });
      const second = await auditAll(cdp, urls, {
        ...base,
        phase: tracker(output, view.label, "confirming"),
        probes: probesOf(before),
      });

      return { first, second };
    },
    auth
  );
  const runs = mergePasses(pair.first, pair.second);
  const ok = runs.filter((run) => run.error === undefined);
  const checked = new Set(ok.map((run) => run.url));
  const okOf = (list: readonly Run[]): Report[] =>
    list.filter((run) => checked.has(run.url)).map((run) => run.report);
  const diff = guardDiff(
    diffRuns(
      before.filter((report) => checked.has(report.url)),
      okOf(pair.first),
      okOf(pair.second)
    ),
    pair.second.filter((run) => checked.has(run.url))
  );
  const incomplete = runs.some((run) => statusOf(run) === "incomplete");

  writeJson(root, LAST_FILE, lastOf(runs, raw));
  writeHidden(root, nextCarried(carried, diff, checked, incomplete));

  const exit = exitCodeOf({
    certain: certainOf(okOf(pair.second)),
    failed: runs.filter(
      (run) => run.error !== undefined && run.error.reason !== "auth_required"
    ).length,
    hidden: diff.hidden.length,
    incomplete,
    signIn: runs.filter((run) => run.error?.reason === "auth_required").length,
  });
  const meta: Meta = {
    coverage: scope,
    exit,
    level,
    limit: parsed.limit,
    scheme,
    version: versionOf(),
  };

  render(output, {
    github: () => githubDiff(diff, runs, view),
    json: () => verifyJson(diff, runs, meta),
    text: () => formatDiff(diff, runs, { ...view, coverage: scope }),
  });

  nextAfter(output, runs, exit, "verify", () => {
    signInNext(output, root, "verify", auth);
  });

  return exit;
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
    throw failWith({
      details: ["run init inside the app folder, for example apps/web"],
      headline: "can't set up pomitka in a workspace root.",
      reason: "usage",
    });
  }

  output.note(`${formatPlan(plan, cwd)}\n`);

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

  writeFiles(plan);

  const manager = plan.manager ?? "npm";
  const command = plan.install?.join(" ") ?? "";
  let status = 0;

  try {
    status = install(plan, cwd, mode.interactive);
  } catch (error) {
    throw failWith({
      details: [messageOf(error)],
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
      ],
      headline: `failed to install pomitka with ${manager}.`,
      next: command,
      reason: "install_error",
    });
  }

  if (parsed.level !== undefined && kept !== null && kept !== parsed.level) {
    output.warn(
      `${CONFIG_NAME} keeps level ${kept}. edit it to use ${parsed.level}.`
    );
  }

  output.out(
    formatResult(plan, cwd, { color: output.paint.green, ok: output.glyphs.ok })
  );

  output.next(`${mode.runner} pomitka check`);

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

  if (env.CI !== undefined) {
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
    found?.config ?? {}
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

  output.progress(`starting chrome${output.glyphs.more}`);

  const browser = await launchBrowser({
    headed: true,
    sandboxed: true,
    warn: output.warn,
  }).catch((error: unknown) => {
    throw isNotFound(error) ? failWith(noBrowser(runner)) : error;
  });

  state.browser = browser;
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

  return Number.isInteger(raw) && raw > 0 && raw < 65_536 ? raw : DEFAULT_PORT;
};

const textField = (value: unknown): string =>
  typeof value === "string" ? value : "";

const numberField = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const issueOf = (issue: Record<string, unknown>): IssueJson => {
  const { fix, rect } = issue;
  const box = typeof rect === "object" && rect !== null ? rect : {};

  return {
    component: Array.isArray(issue.component)
      ? issue.component.filter(
          (name): name is string => typeof name === "string"
        )
      : [],
    data: {},
    element: textField(issue.element),
    fix: {
      text:
        typeof fix === "object" && fix !== null && "text" in fix
          ? textField(fix.text)
          : "",
    },
    headline: textField(issue.headline),
    id: textField(issue.id),
    level: issue.level === "a" || issue.level === "aaa" ? issue.level : "aa",
    markup: textField(issue.markup),
    rect: {
      height: numberField("height" in box ? box.height : 0),
      width: numberField("width" in box ? box.width : 0),
      x: numberField("x" in box ? box.x : 0),
      y: numberField("y" in box ? box.y : 0),
    },
    rule: textField(issue.rule),
    selector: textField(issue.selector),
    text: textField(issue.text),
    tier: issue.tier === "certain" ? "certain" : "review",
    wcag: textField(issue.wcag),
  };
};

const liveRun = (found: LiveFound): Run => ({
  complete: true,
  report: {
    at: new Date(Date.now() - found.tab.ageMs).toISOString(),
    colorScheme: "light",
    counts: found.counts,
    issues: found.issues.map((issue) => issueOf(issue)),
    level: found.level === "aaa" ? "aaa" : "aa",
    schema: "pomitka/1",
    stats: { checked: 0, checking: false, ms: 0, passes: 0 },
    unchecked: 0,
    url: found.tab.url,
    version: versionOf(),
    viewport: { height: 0, width: 0 },
  },
  seconds: 0,
  url: found.tab.url,
});

const tabLine = (found: LiveFound): string => {
  const age = Math.round(found.tab.ageMs / 1000);
  let where = "in the background";

  if (found.tab.focused) {
    where = "focused";
  } else if (found.tab.visible) {
    where = "visible";
  }

  return `tab ${found.tab.url}, ${where}, checked ${age} s ago, rev ${found.rev}`;
};

const diffLine = (found: LiveFound): string | null => {
  if (found.reloaded === true) {
    return "the tab reloaded, so this is a fresh check.";
  }

  if (found.diff === undefined) {
    return null;
  }

  const { added, fixed, still } = found.diff;

  return `fixed ${fixed.length}, new ${added.length}, still ${still.length}`;
};

const otherTabs = (answer: unknown, origins: readonly string[]): string[] => {
  if (
    origins.length === 0 ||
    typeof answer !== "object" ||
    answer === null ||
    !("tabs" in answer) ||
    !Array.isArray(answer.tabs)
  ) {
    return [];
  }

  const urls = answer.tabs.flatMap((tab: unknown) =>
    typeof tab === "object" &&
    tab !== null &&
    "url" in tab &&
    typeof tab.url === "string"
      ? [tab.url]
      : []
  );

  return urls.length === 0
    ? []
    : [
        `open tabs are on ${urls.slice(0, 3).join(", ")}, not on this project's ${origins.join(", ")}`,
      ];
};

const runNow = async (
  parsed: Now,
  found: Found | null,
  root: string,
  context: Context
): Promise<number> => {
  const { output } = context;
  const { runner } = output.mode;
  const socketPath = await ensureService(process.env);

  if (socketPath === "") {
    throw failWith({
      details: [`run ${runner} pomitka live to see why`],
      headline: "couldn't start the live service.",
      reason: "browser_error",
    });
  }

  const base = found === null ? [] : urlsOf([], found.config);
  const origins = base.flatMap((url) => {
    const origin = originOf(url);

    return origin === null ? [] : [origin];
  });
  const waitS =
    parsed.timeout ?? (parsed.after === undefined ? LIVE_WAIT_S : AFTER_WAIT_S);

  output.progress(`waiting for a tab${output.glyphs.more}`);

  const answer = await ask(socketPath, {
    cmd: parsed.after === undefined ? "now" : "wait",
    origins,
    timeout: waitS * 1000,
    ...(parsed.after === undefined ? {} : { after: parsed.after }),
    ...(parsed.tab === undefined ? {} : { tab: parsed.tab }),
  });

  output.stop();

  if (answer === null || !("rev" in answer)) {
    const timedOut =
      answer !== null && "reason" in answer && answer.reason === "timeout";

    throw failWith(
      timedOut
        ? {
            details: [
              "the page did not change; check the dev server for a build error",
              "a tab in the background may wait until it is shown",
            ],
            headline: `couldn't see a new check within ${waitS} s.`,
            next: `${runner} pomitka now`,
            reason: "action_required",
          }
        : {
            details: [
              ...otherTabs(answer, origins),
              `open the app${origins[0] === undefined ? "" : ` at ${origins[0]}`} in a browser with <Pomitka /> or start() mounted`,
              "click into the tab once; after its first connection pomitka finds it by itself",
              "for pages nobody has open, use pomitka check",
            ],
            headline: "can't find a browser tab running pomitka.",
            next: `${runner} pomitka check`,
            reason: "action_required",
          }
    );
  }

  const run = liveRun(answer);
  const view = viewOf(output, { all: parsed.all, limit: parsed.limit }, [
    run.url,
  ]);
  const exit = exitCodeOf({
    certain: answer.counts.certain,
    incomplete: false,
  });
  const meta: Meta = {
    exit,
    level: run.report.level,
    limit: parsed.limit,
    scheme: "light",
    version: versionOf(),
  };
  const notes = [tabLine(answer), diffLine(answer)].filter(
    (line): line is string => line !== null
  );

  render(output, {
    github: () => githubRun([run], [], view),
    json: () => ({
      ...checkJson([run], [], meta),
      live: {
        rev: answer.rev,
        tab: answer.tab,
        ...(answer.diff === undefined ? {} : { diff: answer.diff }),
        ...(answer.reloaded === true ? { reloaded: true } : {}),
      },
    }),
    text: () => `${notes.join("\n")}\n\n${formatRun([run], [], view)}`,
  });

  if (exit === EXIT_ISSUES) {
    output.next(`${runner} pomitka now --after ${answer.rev}`);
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

const hookReason = (certain: number, runner: string): string =>
  `pomitka: the last check still has ${certain} certain accessibility ${certain === 1 ? "issue" : "issues"}. fix ${certain === 1 ? "it" : "them"} in the source, then run ${runner} pomitka verify.`;

const runHook = async (root: string, output: Output): Promise<number> => {
  const input = process.stdin.isTTY ? "" : await readStdin().catch(() => "");
  let event: Record<string, unknown> = {};

  try {
    const value: unknown = JSON.parse(input);

    event =
      typeof value === "object" && value !== null && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value))
        : {};
  } catch {
    event = {};
  }

  if (
    event.stop_hook_active === true ||
    (typeof event.loop_count === "number" && event.loop_count > 0)
  ) {
    return EXIT_CLEAN;
  }

  const certain = readPrior(root).reduce(
    (sum, report) => sum + report.counts.certain,
    0
  );

  if (certain === 0) {
    return EXIT_CLEAN;
  }

  const reason = hookReason(certain, "npx --no-install");

  output.out(
    `${JSON.stringify(
      event.hook_event_name === "stop"
        ? { followup_message: reason }
        : { decision: "block", reason }
    )}\n`
  );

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

  const found = findConfig(cwd);

  for (const key of found?.unknown ?? []) {
    output.warn(
      `${nodePath.relative(cwd, found?.path ?? "") || CONFIG_NAME} has an unknown key ${key}. known keys: ${KNOWN_KEYS}.`
    );
  }

  const root = stateRootOf(cwd, found);

  if (parsed.kind === "login") {
    return await runLogin(parsed, found, root, context);
  }

  if (parsed.kind === "logout") {
    return runLogout(root, output);
  }

  if (parsed.kind === "hook") {
    return await runHook(root, output);
  }

  if (parsed.kind === "now") {
    return await runNow(parsed, found, root, context);
  }

  return parsed.kind === "verify"
    ? await runVerify(parsed, root, context)
    : await runCheck(parsed, found, root, context);
};

const argv = process.argv.slice(2);

const output = createOutput(
  modeOf({
    env: process.env,
    flags: globalsOf(argv),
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
