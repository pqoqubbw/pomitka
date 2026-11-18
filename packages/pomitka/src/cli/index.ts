import { once } from "node:events";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import nodePath from "node:path";
import { createInterface } from "node:readline/promises";

import type { Report } from "../report/json";
import { parseArgs } from "./args";
import type { CdpClient } from "./cdp";
import { INSTALL_HELP, isNotFound, launchBrowser } from "./chrome";
import type { Browser } from "./chrome";
import { allOf, findConfig, stateRootOf, urlsOf } from "./config";
import type { Config, Found } from "./config";
import {
  EXIT_NO_BROWSER,
  EXIT_PAGE,
  EXIT_USAGE,
  certainOf,
  diffRuns,
  exitCodeOf,
  formatDiff,
  formatRun,
  guardDiff,
  formatHidden,
  isEntry,
  nextCarried,
  probesOf,
  withCarried,
} from "./format";
import type { Entry, Run } from "./format";
import { applyInit, formatPlan, planInit } from "./init";
import { auditAll, isReport } from "./run";

const LAST_FILE = ".pomitka/last.json";
const HIDDEN_FILE = ".pomitka/hidden.json";

const PACKAGE_URL = new URL("../package.json", import.meta.url);

const SKILL_URL = new URL("../skills/pomitka/SKILL.md", import.meta.url);

const SIGINT_CODE = 130;

const HELP = `pomitka, an accessibility checker for agents

usage
  pomitka check [url...] [--level aa|aaa] [--json] [--all] [--limit n]
  pomitka verify [--against file]
  pomitka init [--yes] [--no-install] [--level aa|aaa]
  pomitka --help | --version

check opens each url in headless Chrome, scrolls the page, and prints every
certain finding as: rule  headline  element-or-component  selector
verify reruns the urls from the last run twice and prints fixed, still, new
and unstable findings. a finding that went away because its element was hidden
(aria-hidden, display none, opacity 0, clipped and the like) is listed as
hidden, does not count as fixed, and keeps check and verify failing until the
hiding is undone. the list lives in .pomitka/hidden.json.

init finds next, vite or plain html in this folder, writes pomitka.config.json
and the agent skill to .claude/skills/pomitka, installs pomitka as a dev
dependency and prints the line to add to your layout or entry. it asks
first, or applies right away with --yes. existing files are never changed.

urls come from the arguments, else from pomitka.config.json (base + routes).
reports are written to ${LAST_FILE}.

config (pomitka.config.json, found from the working directory upward)
  { "base": "http://localhost:3000", "routes": ["/", "/pricing"],
    "level": "aa", "all": false }

exit codes
  0 clean   1 certain issues   2 usage   3 page or build error
  4 no browser (set CHROME_PATH to use your own)   5 incomplete run
`;

const USAGE = `pomitka: no urls. pass one, or add base and routes to pomitka.config.json
try: npx pomitka check http://localhost:3000
`;

const state: {
  browser: Browser | null;
  launching: Promise<Browser> | null;
} = { browser: null, launching: null };

const out = (text: string): void => {
  process.stdout.write(text);
};

const err = (text: string): void => {
  process.stderr.write(`${text}\n`);
};

const versionOf = (): string => {
  const raw: unknown = JSON.parse(readFileSync(PACKAGE_URL, "utf-8"));

  return typeof raw === "object" &&
    raw !== null &&
    "version" in raw &&
    typeof raw.version === "string"
    ? raw.version
    : "unknown";
};

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const shutdown = (): void => {
  state.browser?.cdp.close();
  state.browser?.kill();
  state.browser = null;
};

const readLast = (file: string): Report[] => {
  const raw: unknown = JSON.parse(readFileSync(file, "utf-8"));

  if (!Array.isArray(raw) || !raw.every((item) => isReport(item))) {
    throw new Error(`${file} is not a pomitka report list`);
  }

  return raw;
};

const writeLast = (cwd: string, runs: readonly Run[]): void => {
  const file = nodePath.resolve(cwd, LAST_FILE);

  mkdirSync(nodePath.dirname(file), { recursive: true });

  writeFileSync(
    file,
    `${JSON.stringify(
      runs.map((run) => run.report),
      null,
      2
    )}\n`
  );
};

const readHidden = (root: string): Entry[] => {
  try {
    const raw: unknown = JSON.parse(
      readFileSync(nodePath.resolve(root, HIDDEN_FILE), "utf-8")
    );

    return Array.isArray(raw) ? raw.filter((item) => isEntry(item)) : [];
  } catch {
    return [];
  }
};

const readPrior = (root: string): Report[] => {
  try {
    return readLast(nodePath.resolve(root, LAST_FILE));
  } catch {
    return [];
  }
};

const writeHidden = (root: string, entries: readonly Entry[]): void => {
  const file = nodePath.resolve(root, HIDDEN_FILE);

  mkdirSync(nodePath.dirname(file), { recursive: true });

  writeFileSync(
    file,
    `${JSON.stringify(
      entries.map(({ issue, url }) => ({ issue, url })),
      null,
      2
    )}\n`
  );
};

const reports = (runs: readonly Run[]): Report[] =>
  runs.map((run) => run.report);

const withBrowser = async <T>(
  work: (cdp: CdpClient) => Promise<T>
): Promise<T | "no-browser"> => {
  const launching = launchBrowser();

  state.launching = launching;

  try {
    state.browser = await launching;
  } catch (error) {
    if (isNotFound(error)) {
      return "no-browser";
    }

    throw error;
  } finally {
    state.launching = null;
  }

  try {
    return await work(state.browser.cdp);
  } finally {
    shutdown();
  }
};

const runCheck = async (
  parsed: Extract<ReturnType<typeof parseArgs>, { kind: "check" }>,
  config: Config,
  root: string
): Promise<number> => {
  let urls: string[] = [];

  try {
    urls = urlsOf(parsed.urls, config);
  } catch (error) {
    err(`pomitka: ${messageOf(error)}\ntry: pomitka --help`);

    return EXIT_USAGE;
  }

  if (urls.length === 0) {
    err(USAGE.trim());

    return EXIT_USAGE;
  }

  const level = parsed.level ?? config.level ?? "aa";
  const all = allOf(parsed.all, config);
  const checked = new Set(urls);
  const carried = readHidden(root);
  const prior = withCarried(readPrior(root), carried).filter((report) =>
    checked.has(report.url)
  );
  const runs = await withBrowser(
    async (cdp) => await auditAll(cdp, urls, level, probesOf(prior))
  );

  if (runs === "no-browser") {
    err(INSTALL_HELP);

    return EXIT_NO_BROWSER;
  }

  const incomplete = runs.some((run) => !run.complete);
  const diff = guardDiff(diffRuns(prior, reports(runs), reports(runs)), runs);

  writeLast(root, runs);
  writeHidden(root, nextCarried(carried, diff, checked, incomplete));

  out(
    parsed.json
      ? `${JSON.stringify(runs.map((run) => run.report))}\n`
      : `${formatRun(runs, {
          all,
          ...(parsed.limit === undefined ? {} : { limit: parsed.limit }),
        })}${formatHidden(diff.hidden)}`
  );

  return exitCodeOf({
    certain: certainOf(runs.map((run) => run.report)),
    hidden: diff.hidden.length,
    incomplete,
  });
};

const runVerify = async (
  against: string | undefined,
  root: string
): Promise<number> => {
  const file = nodePath.resolve(root, against ?? LAST_FILE);
  const carried = readHidden(root);
  let before: Report[] = [];

  try {
    before = withCarried(readLast(file), carried);
  } catch (error) {
    err(
      `pomitka: cannot read ${file}, run pomitka check first (${messageOf(error)})`
    );

    return EXIT_USAGE;
  }

  const urls = [...new Set(before.map((report) => report.url))];
  const level = before[0]?.level;

  if (urls.length === 0 || level === undefined) {
    err(`pomitka: ${file} has no reports`);

    return EXIT_USAGE;
  }

  const pair = await withBrowser(async (cdp) => {
    const first = await auditAll(cdp, urls, level);
    const second = await auditAll(cdp, urls, level, probesOf(before));

    return { first, second };
  });

  if (pair === "no-browser") {
    err(INSTALL_HELP);

    return EXIT_NO_BROWSER;
  }

  writeLast(root, pair.second);

  const diff = guardDiff(
    diffRuns(before, reports(pair.first), reports(pair.second)),
    pair.second
  );

  writeHidden(
    root,
    nextCarried(
      carried,
      diff,
      new Set(urls),
      [...pair.first, ...pair.second].some((run) => !run.complete)
    )
  );

  out(formatDiff(diff, pair.second));

  return exitCodeOf({
    certain: certainOf(reports(pair.second)),
    hidden: diff.hidden.length,
    incomplete: [...pair.first, ...pair.second].some((run) => !run.complete),
  });
};

const confirm = async (): Promise<boolean> => {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const closed = once(prompt, "close").then(() => "");

  try {
    const answer = await Promise.race([
      prompt.question("apply? [y/N] "),
      closed,
    ]);

    return answer.trim().toLowerCase().startsWith("y");
  } finally {
    prompt.close();
  }
};

const runInit = async (
  parsed: Extract<ReturnType<typeof parseArgs>, { kind: "init" }>,
  cwd: string
): Promise<number> => {
  const plan = planInit(cwd, {
    install: parsed.install,
    level: parsed.level ?? "aa",
    skill: readFileSync(SKILL_URL, "utf-8"),
  });

  out(formatPlan(plan, cwd));

  if (plan.framework === "workspace") {
    return EXIT_USAGE;
  }

  if (!parsed.yes) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      out("nothing changed. run again with --yes to apply\n");

      return 0;
    }

    if (!(await confirm())) {
      out("nothing changed\n");

      return 0;
    }
  }

  let status = 0;

  try {
    status = applyInit(plan, cwd);
  } catch (error) {
    err(
      `pomitka: ${plan.install?.join(" ") ?? "install"} failed: ${messageOf(error)}`
    );

    return EXIT_PAGE;
  }

  if (status !== 0) {
    err(`pomitka: ${plan.install?.join(" ") ?? "install"} failed`);

    return EXIT_PAGE;
  }

  out("done\n");

  return 0;
};

const main = async (argv: string[], cwd: string): Promise<number> => {
  const parsed = parseArgs(argv);

  if (parsed.kind === "help") {
    out(HELP);

    return 0;
  }

  if (parsed.kind === "version") {
    out(`${versionOf()}\n`);

    return 0;
  }

  if (parsed.kind === "error") {
    err(`pomitka: ${parsed.message}\ntry: pomitka --help`);

    return EXIT_USAGE;
  }

  if (parsed.kind === "init") {
    return await runInit(parsed, cwd);
  }

  try {
    let found: Found | null = null;

    try {
      found = findConfig(cwd);
    } catch (error) {
      if (parsed.kind === "check") {
        err(`pomitka: bad pomitka.config.json (${messageOf(error)})`);

        return EXIT_USAGE;
      }
    }

    const root = stateRootOf(cwd, found);

    if (parsed.kind === "verify") {
      return await runVerify(parsed.against, root);
    }

    return await runCheck(parsed, found?.config ?? {}, root);
  } catch (error) {
    shutdown();
    err(messageOf(error));

    return EXIT_PAGE;
  }
};

const onSignal = async (): Promise<void> => {
  shutdown();

  const launched = await state.launching?.catch(() => null);

  launched?.kill();

  process.exit(SIGINT_CODE);
};

process.on("SIGINT", () => {
  void onSignal();
});

process.on("SIGTERM", () => {
  void onSignal();
});

process.on("exit", shutdown);

const code = await main(process.argv.slice(2), process.cwd());

process.exit(code);
