import type { IssueJson, Report } from "../report/json";

type Run = { report: Report; complete: boolean };

type Entry = { url: string; issue: IssueJson };

type Diff = {
  fixed: Entry[];
  still: Entry[];
  added: Entry[];
  unstable: Entry[];
};

type FormatOptions = { all: boolean; limit?: number };

type Outcome = { certain: number; incomplete: boolean };

const EXIT_CLEAN = 0;
const EXIT_ISSUES = 1;
const EXIT_USAGE = 2;
const EXIT_PAGE = 3;
const EXIT_NO_BROWSER = 4;
const EXIT_INCOMPLETE = 5;

const GAP = "  ";

const oneLine = (text: string): string => text.replaceAll(/\s+/gu, " ").trim();

const whoOf = (issue: IssueJson): string =>
  issue.component.length > 0
    ? issue.component.join(" in ")
    : oneLine(issue.element);

const lineOf = (issue: IssueJson): string =>
  [issue.rule, oneLine(issue.headline), whoOf(issue), issue.selector].join(GAP);

const certainOf = (reports: readonly Report[]): number =>
  reports.reduce((sum, report) => sum + report.counts.certain, 0);

const exitCodeOf = ({ certain, incomplete }: Outcome): number => {
  if (certain > 0) {
    return EXIT_ISSUES;
  }

  return incomplete ? EXIT_INCOMPLETE : EXIT_CLEAN;
};

const plural = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const issuesOf = (report: Report, all: boolean): IssueJson[] =>
  report.issues
    .filter((issue) => all || issue.tier === "certain")
    .toSorted(
      (a, b) =>
        Number(b.tier === "certain") - Number(a.tier === "certain") ||
        a.rule.localeCompare(b.rule) ||
        a.selector.localeCompare(b.selector)
    );

const formatRun = (runs: readonly Run[], options: FormatOptions): string => {
  const lines: string[] = [];

  for (const { report } of runs) {
    const shown = issuesOf(report, options.all);
    const capped =
      options.limit === undefined ? shown : shown.slice(0, options.limit);
    const hidden = shown.length - capped.length;
    const review = options.all ? `, ${report.counts.review} review` : "";

    lines.push(`${report.url}  ${report.counts.certain} certain${review}`);

    for (const issue of capped) {
      lines.push(
        issue.tier === "certain" ? GAP + lineOf(issue) : `~ ${lineOf(issue)}`
      );
    }

    if (hidden > 0) {
      lines.push(`${GAP}+${hidden} more`);
    }
  }

  const reports = runs.map((run) => run.report);
  const certain = certainOf(reports);
  const review = reports.reduce((sum, report) => sum + report.counts.review, 0);
  const incomplete = runs.some((run) => !run.complete);
  const parts = [
    plural(certain, "certain issue"),
    options.all
      ? `${review} review (marked ~)`
      : `${review} review (hidden, add --all)`,
    plural(reports.length, "url"),
  ];

  if (incomplete) {
    parts.push("incomplete, the page did not settle in time");
  }

  const next =
    certain > 0
      ? "fix them, then run: npx virka verify"
      : "clean, nothing to fix";

  return `${lines.join("\n")}\n\n${parts.join(", ")}. ${next}\n`;
};

const keyOf = (url: string, issue: IssueJson): string => `${url}|${issue.id}`;

const entriesOf = (reports: readonly Report[]): Map<string, Entry> => {
  const map = new Map<string, Entry>();

  for (const report of reports) {
    for (const issue of report.issues) {
      if (issue.tier === "certain") {
        map.set(keyOf(report.url, issue), { issue, url: report.url });
      }
    }
  }

  return map;
};

const diffRuns = (
  before: readonly Report[],
  first: readonly Report[],
  second: readonly Report[]
): Diff => {
  const old = entriesOf(before);
  const one = entriesOf(first);
  const two = entriesOf(second);
  const diff: Diff = { added: [], fixed: [], still: [], unstable: [] };

  for (const [key, entry] of old) {
    if (!one.has(key) && !two.has(key)) {
      diff.fixed.push(entry);
    }
  }

  for (const [key, entry] of new Map([...one, ...two])) {
    const stable = one.has(key) && two.has(key);

    if (!stable) {
      diff.unstable.push(entry);
    } else if (old.has(key)) {
      diff.still.push(entry);
    } else {
      diff.added.push(entry);
    }
  }

  return diff;
};

const sectionOf = (title: string, entries: readonly Entry[]): string[] => {
  const lines = [`${title} ${entries.length}`];
  let url = "";

  for (const { issue, url: at } of entries) {
    if (at !== url) {
      url = at;
      lines.push(`${GAP}${at}`);
    }

    lines.push(GAP + GAP + lineOf(issue));
  }

  return lines;
};

const formatDiff = (diff: Diff, runs: readonly Run[]): string => {
  const second = runs.map((run) => run.report);
  const certain = certainOf(second);
  const incomplete = runs.some((run) => !run.complete);
  const sections = [
    sectionOf("fixed", diff.fixed),
    sectionOf("still", diff.still),
    sectionOf("new", diff.added),
    sectionOf("unstable", diff.unstable),
  ];
  const note = incomplete
    ? " The run is incomplete, the page did not settle in time."
    : "";
  const next =
    certain > 0
      ? "fix them, then run: npx virka verify"
      : "clean, nothing to fix";

  return `${sections.map((lines) => lines.join("\n")).join("\n")}\n\n${plural(certain, "certain issue")} in the new run.${note} ${next}\n`;
};

export type { Diff, Entry, FormatOptions, Outcome, Run };
export {
  EXIT_CLEAN,
  EXIT_INCOMPLETE,
  EXIT_ISSUES,
  EXIT_NO_BROWSER,
  EXIT_PAGE,
  EXIT_USAGE,
  certainOf,
  diffRuns,
  exitCodeOf,
  formatDiff,
  formatRun,
};
