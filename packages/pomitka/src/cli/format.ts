import type { Hiding, Probe } from "../report/guard";
import type { IssueJson, Report } from "../report/json";

type Run = { report: Report; complete: boolean; hidden?: Hiding[] };

type Entry = { url: string; issue: IssueJson };

type Hidden = Entry & { how: string };

type Diff = {
  fixed: Entry[];
  still: Entry[];
  added: Entry[];
  unstable: Entry[];
  hidden: Hidden[];
  removed: Entry[];
};

type FormatOptions = { all: boolean; limit?: number };

type Outcome = { certain: number; incomplete: boolean; hidden?: number };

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
  [
    issue.rule,
    oneLine(issue.headline),
    whoOf(issue),
    issue.frame === undefined
      ? issue.selector
      : `${issue.selector} in frame ${issue.frame}`,
  ].join(GAP);

const certainOf = (reports: readonly Report[]): number =>
  reports.reduce((sum, report) => sum + report.counts.certain, 0);

const exitCodeOf = ({ certain, hidden = 0, incomplete }: Outcome): number => {
  if (certain > 0 || hidden > 0) {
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
      ? "fix them, then run: npx pomitka verify"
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
  const diff: Diff = {
    added: [],
    fixed: [],
    hidden: [],
    removed: [],
    still: [],
    unstable: [],
  };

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

const probesOf = (reports: readonly Report[]): Map<string, Probe[]> => {
  const map = new Map<string, Probe[]>();

  for (const report of reports) {
    const probes = report.issues
      .filter((issue) => issue.tier === "certain" && issue.frame === undefined)
      .map((issue) => ({
        id: issue.id,
        markup: issue.markup,
        rect: issue.rect,
        rule: issue.rule,
        selector: issue.selector,
        text: typeof issue.text === "string" ? issue.text : "",
      }));

    map.set(report.url, [...(map.get(report.url) ?? []), ...probes]);
  }

  return map;
};

const guardDiff = (diff: Diff, runs: readonly Run[]): Diff => {
  const hows = new Map<string, string>();

  for (const run of runs) {
    for (const hiding of run.hidden ?? []) {
      hows.set(`${run.report.url}|${hiding.id}`, hiding.how);
    }
  }

  const next: Diff = { ...diff, fixed: [], hidden: [], removed: [] };

  for (const entry of diff.fixed) {
    const how = hows.get(keyOf(entry.url, entry.issue));

    if (how === undefined) {
      next.fixed.push(entry);
    } else if (how === "removed") {
      next.removed.push(entry);
    } else {
      next.hidden.push({ ...entry, how });
    }
  }

  return next;
};

const shellOf = (url: string, like: Report | undefined): Report => ({
  at: like?.at ?? "",
  colorScheme: like?.colorScheme ?? "light",
  counts: { certain: 0, review: 0 },
  issues: [],
  level: like?.level ?? "aa",
  schema: "pomitka/1",
  stats: { checked: 0, checking: false, ms: 0, passes: 0 },
  unchecked: 0,
  url,
  version: like?.version ?? "",
  viewport: like?.viewport ?? { height: 0, width: 0 },
});

const withCarried = (
  before: readonly Report[],
  carried: readonly Entry[]
): Report[] => {
  const urls = new Set(before.map((report) => report.url));
  const shells = [
    ...new Set(
      carried.map((entry) => entry.url).filter((url) => !urls.has(url))
    ),
  ].map((url) => shellOf(url, before[0]));

  return [...before, ...shells].map((report) => {
    const ids = new Set(
      report.issues
        .filter((issue) => issue.tier === "certain")
        .map((issue) => issue.id)
    );
    const extra = carried
      .filter((entry) => entry.url === report.url && !ids.has(entry.issue.id))
      .map((entry) => entry.issue);

    return extra.length === 0
      ? report
      : {
          ...report,
          counts: {
            ...report.counts,
            certain: report.counts.certain + extra.length,
          },
          issues: [...report.issues, ...extra],
        };
  });
};

const nextCarried = (
  carried: readonly Entry[],
  diff: Diff,
  checked: ReadonlySet<string>,
  incomplete: boolean
): Entry[] => {
  const unstable = new Set(
    diff.unstable.map((entry) => keyOf(entry.url, entry.issue))
  );
  const kept = carried.filter(
    (entry) =>
      incomplete ||
      !checked.has(entry.url) ||
      unstable.has(keyOf(entry.url, entry.issue))
  );
  const map = new Map<string, Entry>();

  for (const entry of [...kept, ...diff.hidden]) {
    map.set(keyOf(entry.url, entry.issue), {
      issue: entry.issue,
      url: entry.url,
    });
  }

  return [...map.values()];
};

const isEntry = (value: unknown): value is Entry =>
  typeof value === "object" &&
  value !== null &&
  "url" in value &&
  typeof value.url === "string" &&
  "issue" in value &&
  typeof value.issue === "object" &&
  value.issue !== null &&
  "id" in value.issue &&
  typeof value.issue.id === "string";

const sectionOf = (title: string, entries: readonly Entry[]): string[] => {
  const lines = [`${title} ${entries.length}`];
  let url = "";

  for (const entry of entries) {
    const { issue, url: at } = entry;

    if (at !== url) {
      url = at;
      lines.push(`${GAP}${at}`);
    }

    lines.push(GAP + GAP + lineOf(issue));

    if ("how" in entry && typeof entry.how === "string") {
      lines.push(`${GAP}${GAP}${GAP}hidden with ${entry.how}`);
    }
  }

  return lines;
};

const formatHidden = (hidden: readonly Hidden[]): string =>
  hidden.length === 0
    ? ""
    : `\n${sectionOf("hidden", hidden).join("\n")}\n\n${plural(hidden.length, "earlier finding")} went away only because the element was hidden, which does not count as a fix. Undo the hiding and fix the cause.\n`;

const formatDiff = (diff: Diff, runs: readonly Run[]): string => {
  const second = runs.map((run) => run.report);
  const certain = certainOf(second);
  const incomplete = runs.some((run) => !run.complete);
  const sections = [
    sectionOf("fixed", diff.fixed),
    sectionOf("still", diff.still),
    sectionOf("new", diff.added),
    sectionOf("unstable", diff.unstable),
    ...(diff.hidden.length > 0 ? [sectionOf("hidden", diff.hidden)] : []),
    ...(diff.removed.length > 0 ? [sectionOf("removed", diff.removed)] : []),
  ];
  const hidden =
    diff.hidden.length > 0
      ? ` ${plural(diff.hidden.length, "finding")} went away only because the element was hidden, which does not count as a fix. Undo the hiding and fix the cause, or tell the user if the element really is decorative.`
      : "";
  const removed =
    diff.removed.length > 0
      ? ` ${plural(diff.removed.length, "finding")} went away with the element. Check that the element was meant to go.`
      : "";
  const note = incomplete
    ? " The run is incomplete, the page did not settle in time."
    : "";
  const next =
    certain > 0 || diff.hidden.length > 0
      ? "fix them, then run: npx pomitka verify"
      : "clean, nothing to fix";

  return `${sections.map((lines) => lines.join("\n")).join("\n")}\n\n${plural(certain, "certain issue")} in the new run.${note}${hidden}${removed} ${next}\n`;
};

export type { Diff, Entry, FormatOptions, Hidden, Outcome, Run };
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
  formatHidden,
  formatRun,
  guardDiff,
  isEntry,
  nextCarried,
  probesOf,
  withCarried,
};
