import { appendFileSync } from "node:fs";
import path from "node:path";

import type { Reporter, TestModule } from "vitest/node";

type Budget = { ms: number; why: string };

type Finding = { file: string; title: string; text: string };

const ROOT = path.resolve(import.meta.dirname, "..");

const DEFAULT_BUDGET_MS = 60_000;

const BUDGETS: Readonly<Record<string, Budget>> = {
  "act-all-2.browser.test.ts": {
    ms: 90_000,
    why: "runs about 400 W3C ACT cases in iframes, 39 s in Chromium",
  },
  "act.browser.test.ts": {
    ms: 90_000,
    why: "runs every mapped W3C ACT case in iframes, 36 s in Chromium",
  },
};

const budgetOf = (file: string): Budget =>
  BUDGETS[path.basename(file)] ?? {
    ms: DEFAULT_BUDGET_MS,
    why: "default budget",
  };

const wallTime = (module: TestModule): number => {
  const time = module.diagnostic();

  return (
    time.environmentSetupDuration +
    time.prepareDuration +
    time.collectDuration +
    time.setupDuration +
    time.duration
  );
};

const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;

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
        text: `${test.fullName} (${module.project.name}) passed only after ${retries} ${retries === 1 ? "retry" : "retries"}`,
        title: "passed on retry",
      },
    ];
  });

const runsOf = (module: TestModule): number =>
  1 +
  Math.max(
    0,
    ...[...module.children.allTests()].map(
      (test) => test.diagnostic()?.repeatCount ?? 0
    )
  );

const slow = (module: TestModule, file: string): Finding[] => {
  const budget = budgetOf(file);
  const ms = wallTime(module) / runsOf(module);

  if (ms <= budget.ms) {
    return [];
  }

  return [
    {
      file,
      text: `${file} (${module.project.name}) took ${seconds(ms)} per run, over its ${seconds(budget.ms)} budget (${budget.why})`,
      title: "over its time budget",
    },
  ];
};

const escapeData = (text: string): string =>
  text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

const escapeProperty = (text: string): string =>
  escapeData(text).replaceAll(":", "%3A").replaceAll(",", "%2C");

const annotate = (findings: readonly Finding[]): void => {
  for (const finding of findings) {
    process.stdout.write(
      `::warning file=${escapeProperty(finding.file)},title=${escapeProperty(finding.title)}::${escapeData(finding.text)}\n`
    );
  }

  const summary = process.env.GITHUB_STEP_SUMMARY;

  if (summary !== undefined && summary !== "") {
    appendFileSync(
      summary,
      [
        "### Test hygiene",
        "",
        "A test that passed only on retry is a flake to fix. A file over its budget slows every run.",
        "",
        ...findings.map((finding) => `- **${finding.title}**: ${finding.text}`),
        "",
      ].join("\n")
    );
  }
};

const hygiene = (): Reporter => ({
  onTestRunEnd: (modules) => {
    const findings = modules.flatMap((module) => {
      const file = path.relative(ROOT, module.moduleId);

      return [...retried(module, file), ...slow(module, file)];
    });

    if (findings.length === 0) {
      return;
    }

    process.stdout.write(
      `\ntest hygiene: ${findings.length} ${findings.length === 1 ? "problem" : "problems"}\n${findings.map((finding) => `  ${finding.title}: ${finding.text}`).join("\n")}\n`
    );

    if (process.env.GITHUB_ACTIONS === "true") {
      annotate(findings);
    }

    if (process.env.TESTS_STRICT === "1") {
      process.exitCode = 1;
    }
  },
});

export { budgetOf, hygiene };
