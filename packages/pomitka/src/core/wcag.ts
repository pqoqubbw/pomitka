import type { Level } from "../types";

type WcagVersion = "2.1" | "2.2";

type Criterion = {
  sc: string;
  title: string;
  level: Level;
  since: "2.0" | "2.1" | "2.2";
  removed?: "2.2";
};

const row = (
  sc: string,
  title: string,
  level: Level,
  since: Criterion["since"] = "2.0"
): Criterion => ({ level, sc, since, title });

const CRITERIA: readonly Criterion[] = [
  row("1.1.1", "Non-text Content", "a"),
  row("1.2.1", "Audio-only and Video-only (Prerecorded)", "a"),
  row("1.2.2", "Captions (Prerecorded)", "a"),
  row("1.2.3", "Audio Description or Media Alternative (Prerecorded)", "a"),
  row("1.2.4", "Captions (Live)", "aa"),
  row("1.2.5", "Audio Description (Prerecorded)", "aa"),
  row("1.2.6", "Sign Language (Prerecorded)", "aaa"),
  row("1.2.7", "Extended Audio Description (Prerecorded)", "aaa"),
  row("1.2.8", "Media Alternative (Prerecorded)", "aaa"),
  row("1.2.9", "Audio-only (Live)", "aaa"),
  row("1.3.1", "Info and Relationships", "a"),
  row("1.3.2", "Meaningful Sequence", "a"),
  row("1.3.3", "Sensory Characteristics", "a"),
  row("1.3.4", "Orientation", "aa", "2.1"),
  row("1.3.5", "Identify Input Purpose", "aa", "2.1"),
  row("1.3.6", "Identify Purpose", "aaa", "2.1"),
  row("1.4.1", "Use of Color", "a"),
  row("1.4.2", "Audio Control", "a"),
  row("1.4.3", "Contrast (Minimum)", "aa"),
  row("1.4.4", "Resize Text", "aa"),
  row("1.4.5", "Images of Text", "aa"),
  row("1.4.6", "Contrast (Enhanced)", "aaa"),
  row("1.4.7", "Low or No Background Audio", "aaa"),
  row("1.4.8", "Visual Presentation", "aaa"),
  row("1.4.9", "Images of Text (No Exception)", "aaa"),
  row("1.4.10", "Reflow", "aa", "2.1"),
  row("1.4.11", "Non-text Contrast", "aa", "2.1"),
  row("1.4.12", "Text Spacing", "aa", "2.1"),
  row("1.4.13", "Content on Hover or Focus", "aa", "2.1"),
  row("2.1.1", "Keyboard", "a"),
  row("2.1.2", "No Keyboard Trap", "a"),
  row("2.1.3", "Keyboard (No Exception)", "aaa"),
  row("2.1.4", "Character Key Shortcuts", "a", "2.1"),
  row("2.2.1", "Timing Adjustable", "a"),
  row("2.2.2", "Pause, Stop, Hide", "a"),
  row("2.2.3", "No Timing", "aaa"),
  row("2.2.4", "Interruptions", "aaa"),
  row("2.2.5", "Re-authenticating", "aaa"),
  row("2.2.6", "Timeouts", "aaa", "2.1"),
  row("2.3.1", "Three Flashes or Below Threshold", "a"),
  row("2.3.2", "Three Flashes", "aaa"),
  row("2.3.3", "Animation from Interactions", "aaa", "2.1"),
  row("2.4.1", "Bypass Blocks", "a"),
  row("2.4.2", "Page Titled", "a"),
  row("2.4.3", "Focus Order", "a"),
  row("2.4.4", "Link Purpose (In Context)", "a"),
  row("2.4.5", "Multiple Ways", "aa"),
  row("2.4.6", "Headings and Labels", "aa"),
  row("2.4.7", "Focus Visible", "aa"),
  row("2.4.8", "Location", "aaa"),
  row("2.4.9", "Link Purpose (Link Only)", "aaa"),
  row("2.4.10", "Section Headings", "aaa"),
  row("2.4.11", "Focus Not Obscured (Minimum)", "aa", "2.2"),
  row("2.4.12", "Focus Not Obscured (Enhanced)", "aaa", "2.2"),
  row("2.4.13", "Focus Appearance", "aaa", "2.2"),
  row("2.5.1", "Pointer Gestures", "a", "2.1"),
  row("2.5.2", "Pointer Cancellation", "a", "2.1"),
  row("2.5.3", "Label in Name", "a", "2.1"),
  row("2.5.4", "Motion Actuation", "a", "2.1"),
  row("2.5.5", "Target Size (Enhanced)", "aaa", "2.1"),
  row("2.5.6", "Concurrent Input Mechanisms", "aaa", "2.1"),
  row("2.5.7", "Dragging Movements", "aa", "2.2"),
  row("2.5.8", "Target Size (Minimum)", "aa", "2.2"),
  row("3.1.1", "Language of Page", "a"),
  row("3.1.2", "Language of Parts", "aa"),
  row("3.1.3", "Unusual Words", "aaa"),
  row("3.1.4", "Abbreviations", "aaa"),
  row("3.1.5", "Reading Level", "aaa"),
  row("3.1.6", "Pronunciation", "aaa"),
  row("3.2.1", "On Focus", "a"),
  row("3.2.2", "On Input", "a"),
  row("3.2.3", "Consistent Navigation", "aa"),
  row("3.2.4", "Consistent Identification", "aa"),
  row("3.2.5", "Change on Request", "aaa"),
  row("3.2.6", "Consistent Help", "a", "2.2"),
  row("3.3.1", "Error Identification", "a"),
  row("3.3.2", "Labels or Instructions", "a"),
  row("3.3.3", "Error Suggestion", "aa"),
  row("3.3.4", "Error Prevention (Legal, Financial, Data)", "aa"),
  row("3.3.5", "Help", "aaa"),
  row("3.3.6", "Error Prevention (All)", "aaa"),
  row("3.3.7", "Redundant Entry", "a", "2.2"),
  row("3.3.8", "Accessible Authentication (Minimum)", "aa", "2.2"),
  row("3.3.9", "Accessible Authentication (Enhanced)", "aaa", "2.2"),
  { ...row("4.1.1", "Parsing", "a"), removed: "2.2" },
  row("4.1.2", "Name, Role, Value", "a"),
  row("4.1.3", "Status Messages", "aa", "2.1"),
];

const BY_SC: ReadonlyMap<string, Criterion> = new Map(
  CRITERIA.map((criterion) => [criterion.sc, criterion])
);

const NEW_IN_22: ReadonlySet<string> = new Set(
  CRITERIA.filter((criterion) => criterion.since === "2.2").map(
    (criterion) => criterion.sc
  )
);

const LEVEL_RANK: Record<Level, number> = { a: 1, aa: 2, aaa: 3 };

const NOT_IN_21_REASON = "a WCAG 2.2 criterion, not part of WCAG 2.1";

const criterionOf = (sc: string): Criterion | undefined => BY_SC.get(sc);

const inVersion = (criterion: Criterion, version: WcagVersion): boolean =>
  version === "2.2"
    ? criterion.removed === undefined
    : criterion.since !== "2.2";

const criteriaFor = (version: WcagVersion, level: Level): Criterion[] =>
  CRITERIA.filter(
    (criterion) =>
      inVersion(criterion, version) &&
      LEVEL_RANK[criterion.level] <= LEVEL_RANK[level]
  );

export type { Criterion, WcagVersion };
export {
  CRITERIA,
  NEW_IN_22,
  NOT_IN_21_REASON,
  criteriaFor,
  criterionOf,
  inVersion,
};
