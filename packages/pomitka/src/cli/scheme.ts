import type { Hiding } from "../report/guard";
import { countsOf } from "../report/json";
import type { IssueJson, Report } from "../report/json";
import type { Scheme, Schemes } from "./args";
import type { CdpClient } from "./cdp";
import { TABS, auditAll, joinFaults } from "./run";
import type { AuditOptions, Phase, Run } from "./run";

type Elsewhere = {
  scheme: Scheme;
  tier: IssueJson["tier"];
  headline: string;
  data: IssueJson["data"];
  fix: IssueJson["fix"];
};

type SchemeIssue = IssueJson & { onlyIn?: Scheme; elsewhere?: Elsewhere };

type SchemeReport = Report & { schemes?: Scheme[] };

const BOTH: Scheme[] = ["light", "dark"];

const onlyInOf = (issue: SchemeIssue): Scheme | null => issue.onlyIn ?? null;

const elsewhereOf = (issue: SchemeIssue): Elsewhere | null =>
  issue.elsewhere ?? null;

const COLOR_CRITERIA = new Set(["1.4.3", "1.4.6", "1.4.11"]);

const DECLARATIONS = /^(?:[^{}]+\{)?(?:\s*[a-z-]+\s*:[^:;{}]+;)+\s*\}?$/u;

const styled = (issue: IssueJson): boolean =>
  COLOR_CRITERIA.has(issue.wcag) || DECLARATIONS.test(issue.fix.code ?? "");

const onlyIn = (issue: IssueJson, scheme: Scheme): SchemeIssue =>
  styled(issue)
    ? {
        ...issue,
        fix: {
          ...issue.fix,
          text: `in ${scheme} styles only: ${issue.fix.text}`,
        },
        onlyIn: scheme,
      }
    : { ...issue, onlyIn: scheme };

const besides = (
  kept: IssueJson,
  other: IssueJson,
  scheme: Scheme
): SchemeIssue =>
  kept.headline === other.headline
    ? kept
    : {
        ...kept,
        elsewhere: {
          data: other.data,
          fix: other.fix,
          headline: other.headline,
          scheme,
          tier: other.tier,
        },
      };

const schemesOf = (report: Report | undefined): Schemes | undefined => {
  if (report === undefined) {
    return undefined;
  }

  const value: unknown = Reflect.get(report, "schemes");

  return Array.isArray(value) &&
    value.includes("light") &&
    value.includes("dark")
    ? "both"
    : report.colorScheme;
};

const schemeText = (scheme: Schemes): string =>
  scheme === "both" ? " in light and dark" : "";

const mergeReports = (light: Report, dark: Report): SchemeReport => {
  const darks = new Map(dark.issues.map((issue) => [issue.id, issue]));
  const lights = new Set(light.issues.map((issue) => issue.id));
  const issues: SchemeIssue[] = [
    ...light.issues.map((issue): SchemeIssue => {
      const other = darks.get(issue.id);

      if (other === undefined) {
        return onlyIn(issue, "light");
      }

      return other.tier === "certain" && issue.tier !== "certain"
        ? besides(other, issue, "light")
        : besides(issue, other, "dark");
    }),
    ...dark.issues
      .filter((issue) => !lights.has(issue.id))
      .map((issue) => onlyIn(issue, "dark")),
  ];

  return {
    ...light,
    counts: countsOf(issues),
    ...(dark.dimmed === true ? { dimmed: true as const } : {}),
    issues,
    schemes: BOTH,
    unchecked: Math.max(light.unchecked, dark.unchecked),
  };
};

const mergeHidden = (
  light: readonly Hiding[] | undefined,
  dark: readonly Hiding[] | undefined
): Hiding[] => [
  ...new Map(
    [...(light ?? []), ...(dark ?? [])].map((hiding) => [hiding.id, hiding])
  ).values(),
];

const mergeRuns = (light: readonly Run[], dark: readonly Run[]): Run[] =>
  light.map((run, index) => {
    const other = dark[index];

    if (run.error !== undefined || other === undefined) {
      return run;
    }

    if (other.error !== undefined) {
      return other;
    }

    return {
      complete: run.complete && other.complete,
      ...joinFaults(run, other),
      hidden: mergeHidden(run.hidden, other.hidden),
      report: mergeReports(run.report, other.report),
      seconds: Math.max(run.seconds, other.seconds),
      url: run.url,
    };
  });

const auditSchemes = async (
  cdp: CdpClient,
  urls: readonly string[],
  options: Omit<AuditOptions, "scheme">,
  scheme: Schemes
): Promise<Run[]> => {
  if (scheme !== "both") {
    return await auditAll(cdp, urls, { ...options, scheme });
  }

  const { phase } = options;
  const [light, dark] = await Promise.all([
    auditAll(cdp, urls, { ...options, scheme: "light", tabs: TABS / 2 }),
    auditAll(cdp, urls, {
      ...options,
      scheme: "dark",
      tabs: TABS / 2,
      ...(phase === undefined
        ? {}
        : {
            phase: (step: Phase, url: string) => {
              if (step !== "loading") {
                phase(step, url);
              }
            },
          }),
    }),
  ]);

  return mergeRuns(light, dark);
};

export type { SchemeIssue, SchemeReport };
export {
  auditSchemes,
  elsewhereOf,
  mergeRuns,
  onlyInOf,
  schemeText,
  schemesOf,
};
