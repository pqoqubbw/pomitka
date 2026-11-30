import { LEVEL_RANK, criteriaFor } from "../core/wcag";
import type { Criterion, WcagVersion } from "../core/wcag";
import type { Counts, Rule, Target } from "../types";
import type { Report } from "./json";

type CoverageState = "checked" | "partly" | "person";

type WcagCounts = Pick<Counts, "certain" | "review">;

type CriterionCoverage = Criterion & {
  title: string;
  state: CoverageState;
  rules: string[];
  findings: WcagCounts;
};

type Coverage = {
  wcag: WcagVersion;
  level: Target;
  criteria: CriterionCoverage[];
  totals: Record<CoverageState, number>;
};

type CoverageOptions = {
  level: Target;
  wcag?: WcagVersion;
  full?: ReadonlySet<string>;
};

const ALSO: Readonly<Record<string, readonly string[]>> = {
  "context-change": ["3.2.2"],
  contrast: ["1.4.6"],
  "dup-id": ["4.1.1"],
  "error-identification": ["1.3.1", "1.4.1"],
  flashes: ["2.3.2"],
  "focus-lost": ["2.4.3", "2.4.7", "3.2.1"],
  "focus-obscured": ["2.4.12"],
  "iframe-tabindex": ["2.1.3"],
  "lang-script": ["3.1.2"],
  "media-alternative": ["1.2.3", "1.2.5"],
  "meta-refresh": ["2.2.4", "3.2.5"],
  "paste-blocked": ["3.3.9"],
  "placeholder-contrast": ["1.4.6"],
  target: ["2.5.5"],
};

const FULL: ReadonlySet<string> = new Set();

const ARIA_SPECS: ReadonlySet<string> = new Set([
  "WAI-ARIA 1.2",
  "ARIA in HTML",
]);

const ARIA_IN_WCAG: ReadonlySet<string> = new Set([
  "aria-children",
  "aria-parent",
]);

const failsWcag = (issue: Report["issues"][number]): boolean =>
  !ARIA_SPECS.has(issue.spec ?? "") || ARIA_IN_WCAG.has(issue.rule);

const TITLES: Readonly<Record<string, string>> = {
  "1.1.1": "Non-text Content",
  "1.2.1": "Audio-only and Video-only (Prerecorded)",
  "1.2.2": "Captions (Prerecorded)",
  "1.2.3": "Audio Description or Media Alternative (Prerecorded)",
  "1.2.4": "Captions (Live)",
  "1.2.5": "Audio Description (Prerecorded)",
  "1.2.6": "Sign Language (Prerecorded)",
  "1.2.7": "Extended Audio Description (Prerecorded)",
  "1.2.8": "Media Alternative (Prerecorded)",
  "1.2.9": "Audio-only (Live)",
  "1.3.1": "Info and Relationships",
  "1.3.2": "Meaningful Sequence",
  "1.3.3": "Sensory Characteristics",
  "1.3.4": "Orientation",
  "1.3.5": "Identify Input Purpose",
  "1.3.6": "Identify Purpose",
  "1.4.1": "Use of Color",
  "1.4.10": "Reflow",
  "1.4.11": "Non-text Contrast",
  "1.4.12": "Text Spacing",
  "1.4.13": "Content on Hover or Focus",
  "1.4.2": "Audio Control",
  "1.4.3": "Contrast (Minimum)",
  "1.4.4": "Resize Text",
  "1.4.5": "Images of Text",
  "1.4.6": "Contrast (Enhanced)",
  "1.4.7": "Low or No Background Audio",
  "1.4.8": "Visual Presentation",
  "1.4.9": "Images of Text (No Exception)",
  "2.1.1": "Keyboard",
  "2.1.2": "No Keyboard Trap",
  "2.1.3": "Keyboard (No Exception)",
  "2.1.4": "Character Key Shortcuts",
  "2.2.1": "Timing Adjustable",
  "2.2.2": "Pause, Stop, Hide",
  "2.2.3": "No Timing",
  "2.2.4": "Interruptions",
  "2.2.5": "Re-authenticating",
  "2.2.6": "Timeouts",
  "2.3.1": "Three Flashes or Below Threshold",
  "2.3.2": "Three Flashes",
  "2.3.3": "Animation from Interactions",
  "2.4.1": "Bypass Blocks",
  "2.4.10": "Section Headings",
  "2.4.11": "Focus Not Obscured (Minimum)",
  "2.4.12": "Focus Not Obscured (Enhanced)",
  "2.4.13": "Focus Appearance",
  "2.4.2": "Page Titled",
  "2.4.3": "Focus Order",
  "2.4.4": "Link Purpose (In Context)",
  "2.4.5": "Multiple Ways",
  "2.4.6": "Headings and Labels",
  "2.4.7": "Focus Visible",
  "2.4.8": "Location",
  "2.4.9": "Link Purpose (Link Only)",
  "2.5.1": "Pointer Gestures",
  "2.5.2": "Pointer Cancellation",
  "2.5.3": "Label in Name",
  "2.5.4": "Motion Actuation",
  "2.5.5": "Target Size (Enhanced)",
  "2.5.6": "Concurrent Input Mechanisms",
  "2.5.7": "Dragging Movements",
  "2.5.8": "Target Size (Minimum)",
  "3.1.1": "Language of Page",
  "3.1.2": "Language of Parts",
  "3.1.3": "Unusual Words",
  "3.1.4": "Abbreviations",
  "3.1.5": "Reading Level",
  "3.1.6": "Pronunciation",
  "3.2.1": "On Focus",
  "3.2.2": "On Input",
  "3.2.3": "Consistent Navigation",
  "3.2.4": "Consistent Identification",
  "3.2.5": "Change on Request",
  "3.2.6": "Consistent Help",
  "3.3.1": "Error Identification",
  "3.3.2": "Labels or Instructions",
  "3.3.3": "Error Suggestion",
  "3.3.4": "Error Prevention (Legal, Financial, Data)",
  "3.3.5": "Help",
  "3.3.6": "Error Prevention (All)",
  "3.3.7": "Redundant Entry",
  "3.3.8": "Accessible Authentication (Minimum)",
  "3.3.9": "Accessible Authentication (Enhanced)",
  "4.1.1": "Parsing",
  "4.1.2": "Name, Role, Value",
  "4.1.3": "Status Messages",
};

const criteriaOf = (rule: Rule): readonly string[] =>
  rule.meta.tier === "improve"
    ? []
    : [rule.meta.wcag, ...(ALSO[rule.meta.id] ?? [])];

const rulesBySc = (
  rules: readonly Rule[],
  level: Target
): Map<string, Rule[]> => {
  const out = new Map<string, Rule[]>();

  for (const rule of rules) {
    if (LEVEL_RANK[rule.meta.level] <= LEVEL_RANK[level]) {
      for (const sc of criteriaOf(rule)) {
        const list = out.get(sc) ?? [];

        list.push(rule);
        out.set(sc, list);
      }
    }
  }

  return out;
};

const stateOf = (
  sc: string,
  rules: readonly Rule[],
  full: ReadonlySet<string>
): CoverageState => {
  if (rules.length === 0) {
    return "person";
  }

  return full.has(sc) && rules.some((rule) => rule.meta.tier === "certain")
    ? "checked"
    : "partly";
};

const coverage = (
  report: Pick<Report, "issues">,
  rules: readonly Rule[],
  options: CoverageOptions
): Coverage => {
  const wcag = options.wcag ?? "2.2";
  const full = options.full ?? FULL;
  const bySc = rulesBySc(rules, options.level);
  const found = new Map<string, WcagCounts>();

  for (const issue of report.issues) {
    if (
      issue.answered !== "fine" &&
      issue.tier !== "improve" &&
      issue.spec !== "platform guideline"
    ) {
      const tally = found.get(issue.wcag) ?? { certain: 0, review: 0 };

      tally[failsWcag(issue) ? issue.tier : "review"] += 1;
      found.set(issue.wcag, tally);
    }
  }

  const totals: Record<CoverageState, number> = {
    checked: 0,
    partly: 0,
    person: 0,
  };

  const criteria = criteriaFor(wcag, options.level).map(
    (criterion): CriterionCoverage => {
      const mapped = bySc.get(criterion.sc) ?? [];
      const state = stateOf(criterion.sc, mapped, full);

      totals[state] += 1;

      return {
        ...criterion,
        findings: found.get(criterion.sc) ?? { certain: 0, review: 0 },
        rules: mapped.map((rule) => rule.meta.id),
        state,
        title: TITLES[criterion.sc] ?? "",
      };
    }
  );

  return { criteria, level: options.level, totals, wcag };
};

export type { Coverage, CoverageOptions, CoverageState, CriterionCoverage };
export { TITLES, coverage, criteriaOf };
