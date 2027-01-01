import { VEIL_REASON } from "../core/reasons";
import type { Probe } from "../report/guard";
import type { IssueJson, Report } from "../report/json";
import { SCHEMA } from "../version";
import { UNTRUSTED } from "./clean";
import { coverageOf, coverageText } from "./coverage";
import type { CoverageJson, Scope } from "./coverage";
import {
  EXIT_CLEAN,
  EXIT_INCOMPLETE,
  EXIT_ISSUES,
  EXIT_PAGE,
  EXIT_USAGE,
} from "./failure";
import type { Failure } from "./failure";
import type { Glyphs, Paint } from "./output";
import type { Run } from "./run";
import { elsewhereOf, onlyInOf } from "./scheme";
import type { SchemeIssue, SchemeReport } from "./scheme";
import type { SignIn } from "./signin";
import { LAST_FILE, emptyReport } from "./util";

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

type Status = "ok" | "failed" | "incomplete";

type Kind = "error" | "warning" | "notice";

type View = {
  paint: Paint;
  glyphs: Glyphs;
  all: boolean;
  limit: number;
  label: (url: string) => string;
  coverage?: Scope;
};

type Summary = {
  certain: number;
  review: number;
  improve: number;
  hidden: number;
  urls: number;
  failed: number;
};

type Outcome = {
  certain: number;
  incomplete: boolean;
  hidden?: number;
  failed?: number;
  signIn?: number;
};

type Meta = {
  version: string;
  level: string;
  scheme: string;
  exit: number;
  limit: number;
  coverage?: Scope;
};

type SectionName =
  | "fixed"
  | "still"
  | "new"
  | "unstable"
  | "hidden"
  | "removed";

type ErrorJson = {
  message: string;
  reason: string;
  details?: readonly string[];
  hint?: string;
  auth?: SignIn;
  landed?: string;
  server?: string;
};

type ReportJson = SchemeReport & {
  issues: SchemeIssue[];
  status: Status;
  error?: ErrorJson;
  faults?: string[];
  dimmed?: true;
  truncated?: boolean;
};

type HiddenJson = { how: string; issue: IssueJson; url: string };

type Head = {
  schema: string;
  untrusted: readonly string[];
  version: string;
  level: string;
  scheme: string;
  complete: boolean;
  exit: number;
};

type CheckJson = Head & {
  summary: Summary;
  coverage?: CoverageJson;
  reports: ReportJson[];
  hidden: HiddenJson[];
};

type VerifyJson = Head & {
  summary: Summary;
  coverage?: CoverageJson;
  fixed: Entry[];
  still: Entry[];
  new: Entry[];
  unstable: Entry[];
  hidden: HiddenJson[];
  removed: Entry[];
  failed: { url: string; error: ErrorJson }[];
  dimmed?: string[];
  truncated?: boolean;
};

const GAP = "  ";

const SIGN_IN_ASIDE =
  "this page also shows a sign-in form; if the page needs a session, pass --storage-state";

const SIGN_IN_NOTE =
  "this page shows a sign-in form; the findings may be from the sign-in, not the page. pass --storage-state if it needs a session";

const DIMMED_NOTE =
  "a layer such as a cookie banner or a dialog covers this page, so text, icons and small targets behind it were not measured. check it again with that layer closed";

const SHUT_NOTE =
  "an open dialog, such as a cookie banner, makes the rest of this page inert or aria-hidden, so it was not checked. check it again with that dialog closed";

const SOURCE = /^(?<file>.+):(?<line>\d+):(?<col>\d+)$/u;

const SECTIONS: readonly SectionName[] = [
  "fixed",
  "still",
  "new",
  "unstable",
  "hidden",
  "removed",
];

const oneLine = (text: string): string => text.replaceAll(/\s+/gu, " ").trim();

const plural = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const sourceOf = (issue: IssueJson): string => {
  const value: unknown = Reflect.get(issue, "source");

  return typeof value === "string" ? value : "";
};

const whoOf = (issue: IssueJson): string =>
  issue.component.length > 0
    ? issue.component.join(" in ")
    : oneLine(issue.element);

const whereOf = (issue: IssueJson): string =>
  issue.frame === undefined
    ? issue.selector
    : `${issue.selector} in frame ${issue.frame}`;

const onlyText = (issue: IssueJson): string => {
  const only = onlyInOf(issue);

  return only === null ? "" : `only in ${only}`;
};

const ANSWERS: Record<NonNullable<IssueJson["answered"]>, string> = {
  bug: "confirmed by the user",
  fine: "marked fine by the user",
};

const answerText = (issue: IssueJson): string =>
  issue.answered === undefined ? "" : ANSWERS[issue.answered];

const lineOf = (issue: IssueJson, glyph: string, paint: Paint): string =>
  `${glyph} ${[
    sourceOf(issue),
    issue.rule,
    oneLine(issue.headline),
    whoOf(issue),
    paint.faint(whereOf(issue)),
    onlyText(issue),
    answerText(issue),
  ]
    .filter((part) => part !== "")
    .join(GAP)}`;

const stringIn = (value: unknown, key: string): string => {
  const found: unknown =
    typeof value === "object" && value !== null
      ? Reflect.get(value, key)
      : undefined;

  return typeof found === "string" ? oneLine(found) : "";
};

const fixText = (issue: object): string => {
  const fix: unknown = Reflect.get(issue, "fix");

  return [stringIn(fix, "text"), stringIn(fix, "code")]
    .filter((part) => part !== "")
    .join(GAP);
};

const detailLines = (issue: IssueJson): string[] => {
  const why = issue.tier === "review" ? stringIn(issue, "reason") : "";
  const fix = fixText(issue);
  const other = elsewhereOf(issue);
  const otherFix = other === null ? "" : fixText(other);

  return [
    ...(why === "" ? [] : [`${GAP}why: ${why}`]),
    ...(fix === "" ? [] : [`${GAP}fix: ${fix}`]),
    ...(other === null
      ? []
      : [
          `${GAP}in ${other.scheme}: ${oneLine(other.headline)}`,
          ...(otherFix === "" || otherFix === fix
            ? []
            : [`${GAP}fix in ${other.scheme}: ${otherFix}`]),
        ]),
  ];
};

const isFaulted = (run: Run): boolean =>
  run.faults !== undefined && run.faults.length > 0;

const faultMessages = (run: Run): string[] => [
  ...new Set((run.faults ?? []).map((fault) => fault.message)),
];

const statusOf = (run: Run): Status => {
  if (run.error !== undefined) {
    return "failed";
  }

  return run.complete && !isFaulted(run) ? "ok" : "incomplete";
};

const TIER_RANK: Record<IssueJson["tier"], number> = {
  certain: 0,
  improve: 2,
  review: 1,
};

const byIssue = (a: IssueJson, b: IssueJson): number =>
  TIER_RANK[a.tier] - TIER_RANK[b.tier] ||
  a.rule.localeCompare(b.rule) ||
  a.selector.localeCompare(b.selector);

const sortedIssues = (report: Report, all: boolean): IssueJson[] =>
  report.issues
    .filter(
      (issue) => all || issue.tier === "certain" || issue.answered === "bug"
    )
    .toSorted(byIssue);

const certainOf = (reports: readonly Report[]): number =>
  reports.reduce((sum, report) => sum + report.counts.certain, 0);

const exitCodeOf = ({
  certain,
  failed = 0,
  hidden = 0,
  incomplete,
  signIn = 0,
}: Outcome): number => {
  if (failed > 0) {
    return EXIT_PAGE;
  }

  if (signIn > 0) {
    return EXIT_USAGE;
  }

  if (certain > 0 || hidden > 0) {
    return EXIT_ISSUES;
  }

  return incomplete ? EXIT_INCOMPLETE : EXIT_CLEAN;
};

const moreLine = (more: number): string =>
  `${GAP}and ${more} more. run with --limit 0, or read ${LAST_FILE}`;

const capped = <T>(items: readonly T[], limit: number): [T[], number] => {
  const shown = limit > 0 ? items.slice(0, limit) : [...items];

  return [shown, items.length - shown.length];
};

const failureLines = (failure: Failure, view: View): string[] => [
  `${view.paint.red(view.glyphs.fail)} ${failure.headline}`,
  ...(failure.details ?? []).map((detail) => `${GAP}${detail}`),
];

const glyphOf = (issue: IssueJson, view: View): string => {
  if (issue.tier === "certain" || issue.answered === "bug") {
    return view.paint.red(view.glyphs.fail);
  }

  return issue.tier === "improve"
    ? view.paint.cyan(view.glyphs.improve)
    : view.glyphs.review;
};

const issueLines = (issues: readonly IssueJson[], view: View): string[] => {
  const first = issues.findIndex((issue) => issue.tier === "improve");

  return issues.flatMap((issue, index) => [
    ...(index === first ? [view.paint.bold("improve")] : []),
    lineOf(issue, glyphOf(issue, view), view.paint),
    ...detailLines(issue),
  ]);
};

const FAULT_HELP =
  "this is a bug in pomitka, the result is partial. run again with --debug and report the output";

const faultLines = (run: Run, view: View): string[] =>
  isFaulted(run)
    ? [
        ...faultMessages(run).map(
          (message) =>
            `${view.paint.yellow(view.glyphs.warn)} pomitka failed here: ${message}`
        ),
        `${GAP}${FAULT_HELP}`,
      ]
    : [];

const namesOf = (runs: readonly Run[], view: View): string =>
  runs.map((run) => view.label(run.url)).join(", ");

const isDimmed = ({ error, report }: Run): boolean =>
  error === undefined &&
  (report.dimmed === true ||
    report.issues.some(
      ({ answered, frame, reason }) =>
        reason === VEIL_REASON && frame === undefined && answered !== "fine"
    ));

const dimmedNote = ({ report }: Run): string =>
  report.dimmed === true ? SHUT_NOTE : DIMMED_NOTE;

const dimmedLines = (run: Run, view: View): string[] =>
  isDimmed(run)
    ? [`${GAP}${view.paint.yellow(view.glyphs.warn)} ${dimmedNote(run)}`]
    : [];

const blockOf = (run: Run, view: View): string[] => {
  const { paint } = view;
  const status = statusOf(run);

  if (run.error !== undefined) {
    return [paint.bold(run.url), ...failureLines(run.error, view)];
  }

  const { counts } = run.report;
  const review = view.all
    ? `, ${counts.review} review${counts.improve > 0 ? `, ${counts.improve} improve` : ""}`
    : "";
  const mark =
    status === "incomplete"
      ? `${GAP}${paint.yellow(view.glyphs.warn)} incomplete`
      : "";
  const [shown, more] = capped(sortedIssues(run.report, view.all), view.limit);

  return [
    `${paint.bold(run.url)}${GAP}${counts.certain} certain${review}${mark}`,
    ...(run.moved === true && run.report.landed !== undefined
      ? [`${GAP}redirected to ${run.report.landed}, findings are from there`]
      : []),
    ...(run.report.signIn === undefined
      ? []
      : [
          `${GAP}${paint.yellow(view.glyphs.warn)} ${run.report.signIn === "possible" ? SIGN_IN_NOTE : SIGN_IN_ASIDE}`,
        ]),
    ...dimmedLines(run, view),
    ...(run.report.server === undefined
      ? []
      : [
          `${GAP}${paint.yellow(view.glyphs.warn)} this project's next dev server runs at ${run.report.server.lock}, so these findings may be from another app. if that is the app, check it with --base ${run.report.server.lock}`,
        ]),
    ...faultLines(run, view),
    ...issueLines(shown, view),
    ...(more > 0 ? [moreLine(more)] : []),
  ];
};

const summaryOf = (runs: readonly Run[], hidden: number): Summary => {
  const reports = runs
    .filter((run) => run.error === undefined)
    .map((run) => run.report);

  return {
    certain: certainOf(reports),
    failed: runs.filter((run) => run.error !== undefined).length,
    hidden,
    improve: reports.reduce((sum, report) => sum + report.counts.improve, 0),
    review: reports.reduce((sum, report) => sum + report.counts.review, 0),
    urls: runs.length,
  };
};

const elsewhereClause = (runs: readonly Run[]): string => {
  const elsewhere = runs.filter(
    (run) => run.error === undefined && run.report.server !== undefined
  );
  const lock = elsewhere[0]?.report.server?.lock;

  return lock === undefined
    ? ""
    : `${plural(elsewhere.length, "url")} may not be this project's next server (next dev runs on ${new URL(lock).host})`;
};

const summaryText = (
  summary: Summary,
  runs: readonly Run[],
  view: View
): string => {
  const incomplete = runs.filter((run) => statusOf(run) === "incomplete");
  const confirmed = runs.reduce(
    (sum, run) =>
      sum +
      run.report.issues.filter((issue) => issue.answered === "bug").length,
    0
  );
  const review = summary.review - confirmed;

  if (summary.failed > 0 && summary.failed === summary.urls) {
    return `nothing checked: ${plural(summary.urls, "url")} failed`;
  }

  const signIns = runs.filter(
    (run) => run.error === undefined && run.report.signIn === "possible"
  ).length;
  const dimmed = runs.filter((run) => isDimmed(run)).length;
  const clauses = [
    summary.failed > 0
      ? `${summary.failed} of ${plural(summary.urls, "url")} failed`
      : "",
    summary.certain > 0 || incomplete.length > 0
      ? plural(summary.certain, "certain issue")
      : "no certain issues",
    confirmed > 0 ? `${confirmed} confirmed by the user` : "",
    review > 0
      ? `${review} to review${view.all || summary.improve > 0 ? "" : " (add --all)"}`
      : "",
    summary.improve > 0
      ? `${summary.improve} to improve${view.all ? "" : " (add --all)"}`
      : "",
    summary.hidden > 0 ? `${summary.hidden} hidden instead of fixed` : "",
    signIns > 0
      ? `${plural(signIns, "url")} may show a sign-in form instead of the page`
      : "",
    dimmed > 0
      ? `${plural(dimmed, "url")} behind an open layer and only partly checked`
      : "",
    elsewhereClause(runs),
    incomplete.length > 0 || summary.failed > 0
      ? ""
      : plural(summary.urls, "url"),
  ].filter((clause) => clause !== "");

  if (incomplete.length === 0) {
    return clauses.join(", ");
  }

  const faulted = incomplete.filter((run) => isFaulted(run));
  const slow = incomplete.filter((run) => !run.complete);
  const seconds = Math.max(1, ...slow.map((run) => run.seconds));
  const reasons = [
    slow.length > 0
      ? `${namesOf(slow, view)} did not settle in ${seconds} s`
      : "",
    faulted.length > 0 ? `pomitka failed on ${namesOf(faulted, view)}` : "",
  ].filter((reason) => reason !== "");

  return `incomplete: ${reasons.join(", ")}. ${clauses.join(", ")} so far.`;
};

const urlOrder = (urls: readonly string[]) => {
  const rank = (url: string): number => {
    const index = urls.indexOf(url);

    return index === -1 ? urls.length : index;
  };

  return (a: Entry, b: Entry): number =>
    rank(a.url) - rank(b.url) || byIssue(a.issue, b.issue);
};

const sortEntries = <T extends Entry>(
  entries: readonly T[],
  urls: readonly string[]
): T[] => entries.toSorted(urlOrder(urls));

const SECTION_GLYPH: Record<SectionName, keyof Glyphs> = {
  fixed: "ok",
  hidden: "fail",
  new: "fail",
  removed: "warn",
  still: "fail",
  unstable: "warn",
};

const BARE_SECTIONS = new Set(["fixed", "hidden", "removed"]);

const SECTION_NOTES: Partial<Record<string, string>> = {
  hidden:
    "hiding does not count as a fix. undo it and fix the cause, or tell the user if the element is decorative.",
  removed: "these went away with their element. check it was meant to go.",
  unstable: "these came and went between two runs.",
};

const sectionGlyph = (name: SectionName, view: View): string => {
  const glyph = view.glyphs[SECTION_GLYPH[name]];

  if (name === "fixed") {
    return view.paint.green(glyph);
  }

  return SECTION_GLYPH[name] === "warn"
    ? view.paint.yellow(glyph)
    : view.paint.red(glyph);
};

const sectionOf = (
  title: string,
  glyph: string,
  entries: readonly (Entry & { how?: string })[],
  view: View
): string[] => {
  const note = SECTION_NOTES[title];
  const lines = [
    view.paint.bold(`${title} ${entries.length}`),
    ...(note === undefined ? [] : [note]),
  ];
  const urls = [...new Set(entries.map((entry) => entry.url))];

  for (const url of urls) {
    const [shown, more] = capped(
      entries.filter((entry) => entry.url === url),
      view.limit
    );

    lines.push(url);

    for (const entry of shown) {
      lines.push(lineOf(entry.issue, glyph, view.paint));

      if (!BARE_SECTIONS.has(title)) {
        lines.push(...detailLines(entry.issue));
      }

      if (entry.how !== undefined) {
        lines.push(`${GAP}hidden with ${entry.how}`);
      }
    }

    if (more > 0) {
      lines.push(moreLine(more));
    }
  }

  return lines;
};

const hiddenSection = (
  hidden: readonly Hidden[],
  urls: readonly string[],
  view: View
): string[] =>
  sectionOf(
    "hidden",
    sectionGlyph("hidden", view),
    sortEntries(hidden, urls),
    view
  );

const coverageFor = (
  runs: readonly Run[],
  scope: Scope | undefined
): CoverageJson | null => {
  const reports = runs
    .filter((run) => run.error === undefined)
    .map((run) => run.report);

  return scope === undefined || reports.length === 0
    ? null
    : coverageOf(reports, scope);
};

const closingOf = (summary: string, runs: readonly Run[], view: View) => {
  const found = coverageFor(runs, view.coverage);

  return found === null
    ? view.paint.bold(summary)
    : `${view.paint.bold(summary)}\n${coverageText(found)}`;
};

const coverageField = (
  runs: readonly Run[],
  meta: Meta
): { coverage?: CoverageJson } => {
  const found = coverageFor(runs, meta.coverage);

  return found === null ? {} : { coverage: found };
};

const formatRun = (
  runs: readonly Run[],
  hidden: readonly Hidden[],
  view: View
): string => {
  const urls = runs.map((run) => run.url);
  const parts = [runs.flatMap((run) => blockOf(run, view)).join("\n")];

  if (hidden.length > 0) {
    parts.push(hiddenSection(hidden, urls, view).join("\n"));
  }

  parts.push(
    closingOf(
      summaryText(summaryOf(runs, hidden.length), runs, view),
      runs,
      view
    )
  );

  return `${parts.join("\n\n")}\n`;
};

const sectionsOf = (diff: Diff): Record<SectionName, readonly Entry[]> => ({
  fixed: diff.fixed,
  hidden: diff.hidden,
  new: diff.added,
  removed: diff.removed,
  still: diff.still,
  unstable: diff.unstable,
});

const tierEntries = (runs: readonly Run[], tier: IssueJson["tier"]): Entry[] =>
  runs.flatMap((run) =>
    run.error === undefined
      ? run.report.issues
          .filter((issue) => issue.tier === tier)
          .map((issue) => ({ issue, url: run.url }))
      : []
  );

const formatDiff = (diff: Diff, runs: readonly Run[], view: View): string => {
  const urls = runs.map((run) => run.url);
  const sections = sectionsOf(diff);
  const parts = runs
    .filter((run) => run.error !== undefined)
    .map((run) => blockOf(run, view).join("\n"));

  for (const run of runs.filter(isDimmed)) {
    parts.push(
      [view.paint.bold(run.url), ...dimmedLines(run, view)].join("\n")
    );
  }

  for (const name of SECTIONS) {
    const entries = sections[name];

    if (entries.length > 0) {
      parts.push(
        sectionOf(
          name,
          sectionGlyph(name, view),
          sortEntries(entries, urls),
          view
        ).join("\n")
      );
    }
  }

  const review = tierEntries(runs, "review");

  if (view.all && review.length > 0) {
    parts.push(
      sectionOf(
        "review",
        view.glyphs.review,
        sortEntries(review, urls),
        view
      ).join("\n")
    );
  }

  const improve = tierEntries(runs, "improve");

  if (view.all && improve.length > 0) {
    parts.push(
      sectionOf(
        "improve",
        view.paint.cyan(view.glyphs.improve),
        sortEntries(improve, urls),
        view
      ).join("\n")
    );
  }

  parts.push(
    closingOf(
      summaryText(summaryOf(runs, diff.hidden.length), runs, view),
      runs,
      view
    )
  );

  return `${parts.join("\n\n")}\n`;
};

const errorJson = (failure: Failure): ErrorJson => ({
  message: failure.headline,
  reason: failure.reason,
  ...(failure.signIn === undefined ? {} : { auth: failure.signIn }),
  ...(failure.landed === undefined ? {} : { landed: failure.landed }),
  ...(failure.details === undefined || failure.details.length === 0
    ? {}
    : { details: failure.details }),
  ...(failure.hint === undefined ? {} : { hint: failure.hint }),
  ...(failure.server === undefined ? {} : { server: failure.server }),
});

const reportJson = (run: Run, limit: number): ReportJson => {
  const issues = run.report.issues.toSorted(byIssue);
  const truncated = limit > 0 && issues.length > limit;

  return {
    ...run.report,
    issues: truncated ? issues.slice(0, limit) : issues,
    status: statusOf(run),
    ...(run.error === undefined ? {} : { error: errorJson(run.error) }),
    ...(isDimmed(run) ? { dimmed: true } : {}),
    ...(isFaulted(run) ? { faults: faultMessages(run) } : {}),
    ...(truncated ? { truncated: true } : {}),
  };
};

const hiddenJson = (entries: readonly Hidden[]): HiddenJson[] =>
  entries.map(({ how, issue, url }) => ({ how, issue, url }));

const headOf = (runs: readonly Run[], meta: Meta): Head => ({
  complete: runs.every((run) => statusOf(run) === "ok"),
  exit: meta.exit,
  level: meta.level,
  schema: SCHEMA,
  scheme: meta.scheme,
  untrusted: UNTRUSTED,
  version: meta.version,
});

const checkJson = (
  runs: readonly Run[],
  hidden: readonly Hidden[],
  meta: Meta
): CheckJson => ({
  ...headOf(runs, meta),
  ...coverageField(runs, meta),
  hidden: hiddenJson(hidden),
  reports: runs.map((run) => reportJson(run, meta.limit)),
  summary: summaryOf(runs, hidden.length),
});

const trimEntries = <T extends Entry>(
  entries: readonly T[],
  limit: number
): [T[], boolean] => {
  if (limit === 0) {
    return [[...entries], false];
  }

  const counts = new Map<string, number>();
  const kept = entries.filter((entry) => {
    const count = (counts.get(entry.url) ?? 0) + 1;

    counts.set(entry.url, count);

    return count <= limit;
  });

  return [kept, kept.length < entries.length];
};

const verifyJson = (
  diff: Diff,
  runs: readonly Run[],
  meta: Meta
): VerifyJson => {
  const urls = runs.map((run) => run.url);
  const sections = sectionsOf(diff);
  let truncated = false;

  const listOf = (name: SectionName): Entry[] => {
    const [kept, cut] = trimEntries(
      sortEntries(sections[name], urls),
      meta.limit
    );

    truncated ||= cut;

    return kept.map(({ issue, url }) => ({ issue, url }));
  };

  const [hidden, cut] = trimEntries(sortEntries(diff.hidden, urls), meta.limit);
  const dimmed = runs.filter(isDimmed).map((run) => run.url);

  return {
    ...headOf(runs, meta),
    ...coverageField(runs, meta),
    ...(dimmed.length > 0 ? { dimmed } : {}),
    failed: runs.flatMap((run) =>
      run.error === undefined
        ? []
        : [{ error: errorJson(run.error), url: run.url }]
    ),
    fixed: listOf("fixed"),
    hidden: hiddenJson(hidden),
    new: listOf("new"),
    removed: listOf("removed"),
    still: listOf("still"),
    summary: summaryOf(runs, diff.hidden.length),
    unstable: listOf("unstable"),
    ...(truncated || cut ? { truncated: true } : {}),
  };
};

const escapeData = (text: string): string =>
  text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

const escapeProperty = (text: string): string =>
  escapeData(text).replaceAll(":", "%3A").replaceAll(",", "%2C");

const KIND_OF: Record<IssueJson["tier"], Kind> = {
  certain: "error",
  improve: "notice",
  review: "warning",
};

const annotation = (kind: Kind, entry: Entry, suffix = ""): string => {
  const { issue, url } = entry;
  const match = SOURCE.exec(sourceOf(issue))?.groups;
  const only = onlyText(issue);
  const text = `${oneLine(issue.headline)} (${whereOf(issue)})${only === "" ? "" : `, ${only}`}${suffix}`;

  if (match?.file !== undefined) {
    return `::${kind} file=${escapeProperty(match.file)},line=${match.line ?? ""},col=${match.col ?? ""},title=${escapeProperty(issue.rule)}::${escapeData(text)}`;
  }

  return `::${kind} title=${escapeProperty(issue.rule)}::${escapeData(`${url} ${text}`)}`;
};

const dimmedWarnings = (runs: readonly Run[], view: View): string[] =>
  runs
    .filter(isDimmed)
    .map(
      (run) =>
        `::warning title=pomitka::${escapeData(`${view.label(run.url)}: ${dimmedNote(run)}`)}`
    );

const runAnnotations = (run: Run, view: View): string[] => {
  if (run.error !== undefined) {
    return [
      `::error title=pomitka::${escapeData([run.error.headline, ...(run.error.details ?? [])].join("\n"))}`,
    ];
  }

  const [shown] = capped(sortedIssues(run.report, view.all), view.limit);
  const lines = shown.map((issue) =>
    annotation(KIND_OF[issue.tier], {
      issue,
      url: run.url,
    })
  );

  const warnings = [
    ...faultMessages(run).map(
      (message) => `pomitka failed on ${view.label(run.url)}: ${message}`
    ),
    ...(run.complete
      ? []
      : [
          `${view.label(run.url)} did not settle in ${Math.max(1, run.seconds)} s`,
        ]),
  ];

  return [
    ...warnings.map(
      (warning) => `::warning title=pomitka::${escapeData(warning)}`
    ),
    ...dimmedWarnings([run], view),
    ...lines,
  ];
};

const githubRun = (
  runs: readonly Run[],
  hidden: readonly Hidden[],
  view: View
): string =>
  `${[
    ...runs.flatMap((run) => runAnnotations(run, view)),
    ...hidden.map((entry) =>
      annotation("error", entry, ", hidden instead of fixed")
    ),
    summaryText(summaryOf(runs, hidden.length), runs, view),
  ].join("\n")}\n`;

const githubDiff = (diff: Diff, runs: readonly Run[], view: View): string =>
  `${[
    ...runs.flatMap((run) =>
      run.error === undefined ? [] : runAnnotations(run, view)
    ),
    ...dimmedWarnings(runs, view),
    ...[...diff.still, ...diff.added].map((entry) =>
      annotation("error", entry)
    ),
    ...diff.hidden.map((entry) =>
      annotation("error", entry, ", hidden instead of fixed")
    ),
    ...diff.unstable.map((entry) => annotation("warning", entry, ", unstable")),
    ...diff.removed.map((entry) =>
      annotation("warning", entry, ", removed with its element")
    ),
    summaryText(summaryOf(runs, diff.hidden.length), runs, view),
  ].join("\n")}\n`;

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

    const key = report.url;

    map.set(key, [...(map.get(key) ?? []), ...probes]);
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

const shellOf = (url: string, like: Report | undefined): Report =>
  emptyReport(
    url,
    like === undefined
      ? {}
      : {
          at: like.at,
          colorScheme: like.colorScheme,
          level: like.level,
          version: like.version,
          viewport: like.viewport,
        }
  );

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

const labelsOf = (urls: readonly string[]): ((url: string) => string) => {
  const origins = new Set(
    urls.flatMap((url) => {
      try {
        return [new URL(url).origin];
      } catch {
        return [url];
      }
    })
  );

  return (url) => {
    if (origins.size !== 1) {
      return url;
    }

    try {
      const parsed = new URL(url);
      const path = `${parsed.pathname}${parsed.search}`;

      return path === "/" ? url : path;
    } catch {
      return url;
    }
  };
};

export type { Entry, Meta, View };
export {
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
};
