import { appendFileSync } from "node:fs";
import path from "node:path";

import type { Reporter, TestModule } from "vitest/node";

type Budget = { ms: number; why: string };

type Finding = { file: string; title: string; text: string };

type Timed = { file: string; project: string; ms: number };

const ROOT = path.resolve(import.meta.dirname, "..");

const DEFAULT_BUDGET_MS = 60_000;

const SLOWEST = 5;

const INVARIANCE_ALL: Budget = {
  ms: 360_000,
  why: "an eighth of every edge case under eight transforms, run nightly",
};

const BUDGETS: Readonly<Record<string, Budget>> = {
  "act.browser.test.ts": {
    ms: 90_000,
    why: "about 900 conformance pages, 41 s on a usual runner and 61 s on a slow one",
  },
  "busy.browser.test.ts": {
    ms: 120_000,
    why: "moves pages for hundreds of real frames, 44 to 57 s on a usual runner and 93 s in WebKit on macOS",
  },
  "invariance-all-1.browser.test.ts": INVARIANCE_ALL,
  "invariance-all-2.browser.test.ts": INVARIANCE_ALL,
  "invariance-all-3.browser.test.ts": INVARIANCE_ALL,
  "invariance-all-4.browser.test.ts": INVARIANCE_ALL,
  "invariance-all-5.browser.test.ts": INVARIANCE_ALL,
  "invariance-all-6.browser.test.ts": INVARIANCE_ALL,
  "invariance-all-7.browser.test.ts": INVARIANCE_ALL,
  "invariance-all-8.browser.test.ts": INVARIANCE_ALL,
};

const budgetOf = (file: string): Budget =>
  BUDGETS[path.basename(file)] ?? {
    ms: DEFAULT_BUDGET_MS,
    why: "default budget",
  };

const runsOf = (module: TestModule): number =>
  1 +
  Math.max(
    0,
    ...[...module.children.allTests()].map(
      (test) => test.diagnostic()?.repeatCount ?? 0
    )
  );

const ownTime = (module: TestModule): number => {
  const time = module.diagnostic();

  return (
    (time.collectDuration + time.setupDuration + time.duration) / runsOf(module)
  );
};

const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;

const FIRST_ERROR_CHARS = 2000;

const ANSI = new RegExp(`${String.fromCodePoint(27)}\\[[0-9;]*m`, "gu");

const firstError = (
  errors: readonly { message?: string; diff?: string }[] | undefined
): string => {
  const [error] = errors ?? [];

  if (error === undefined) {
    return "";
  }

  const text = [error.message ?? "", error.diff ?? ""]
    .filter(Boolean)
    .join("\n")
    .replaceAll(ANSI, "");

  return `\n  first failure: ${text.length > FIRST_ERROR_CHARS ? `${text.slice(0, FIRST_ERROR_CHARS)}…` : text}`;
};

const retried = (module: TestModule, file: string): Finding[] =>
  [...module.children.allTests()].flatMap((test) => {
    const result = test.result();
    const retries = test.diagnostic()?.retryCount ?? 0;

    if (result.state !== "passed" || retries === 0) {
      return [];
    }

    return [
      {
        file,
        text: `${test.fullName} (${module.project.name}) passed only after ${retries} ${retries === 1 ? "retry" : "retries"}${firstError(result.errors)}`,
        title: "passed on retry",
      },
    ];
  });

const slow = (timed: Timed): Finding[] => {
  const budget = budgetOf(timed.file);

  if (timed.ms <= budget.ms) {
    return [];
  }

  return [
    {
      file: timed.file,
      text: `${timed.file} (${timed.project}) took ${seconds(timed.ms)} per run, over its ${seconds(budget.ms)} budget (${budget.why})`,
      title: "over its time budget",
    },
  ];
};

const escapeData = (text: string): string =>
  text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

const escapeProperty = (text: string): string =>
  escapeData(text).replaceAll(":", "%3A").replaceAll(",", "%2C");

const slowestOf = (times: readonly Timed[]): string[] =>
  times
    .toSorted((a, b) => b.ms - a.ms)
    .slice(0, SLOWEST)
    .map(
      (timed) =>
        `${timed.file} (${timed.project}) ${seconds(timed.ms)} of ${seconds(budgetOf(timed.file).ms)}`
    );

const annotate = (
  findings: readonly Finding[],
  times: readonly Timed[]
): void => {
  for (const finding of findings) {
    process.stdout.write(
      `::warning file=${escapeProperty(finding.file)},title=${escapeProperty(finding.title)}::${escapeData(finding.text)}\n`
    );
  }

  const summary = process.env.GITHUB_STEP_SUMMARY;
  const over = findings.filter(
    (finding) => finding.title !== "passed on retry"
  );

  if (summary === undefined || summary === "") {
    return;
  }

  appendFileSync(
    summary,
    [
      "### Test time",
      "",
      ...over.map((finding) => `- **${finding.title}**: ${finding.text}`),
      "",
      "Slowest files against their budget:",
      "",
      ...slowestOf(times).map((line) => `- ${line}`),
      "",
    ].join("\n")
  );
};

const hygiene = (): Reporter => ({
  onTestRunEnd: (modules) => {
    const times = modules.map((module) => ({
      file: path.relative(ROOT, module.moduleId),
      ms: ownTime(module),
      project: module.project.name,
    }));
    const findings = [
      ...modules.flatMap((module) =>
        retried(module, path.relative(ROOT, module.moduleId))
      ),
      ...times.flatMap(slow),
    ];

    if (process.env.TESTS_TIMES === "1") {
      process.stdout.write(
        `\nslowest test files:\n${slowestOf(times)
          .map((line) => `  ${line}`)
          .join("\n")}\n`
      );
    }

    if (process.env.GITHUB_ACTIONS === "true") {
      annotate(findings, times);
    }

    if (findings.length === 0) {
      return;
    }

    process.stdout.write(
      `\ntest hygiene: ${findings.length} ${findings.length === 1 ? "problem" : "problems"}\n${findings.map((finding) => `  ${finding.title}: ${finding.text}`).join("\n")}\n`
    );

    if (process.env.TESTS_STRICT === "1") {
      process.exitCode = 1;
    }
  },
});

export { hygiene };
