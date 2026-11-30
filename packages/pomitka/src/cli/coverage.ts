import type { WcagVersion } from "../core/wcag";
import { coverage } from "../report/coverage";
import type { Report } from "../report/json";
import type { Level, Rule, Target } from "../types";

type CriterionState = "fails" | "review" | "clean" | "person";

type CriterionJson = {
  sc: string;
  title: string;
  level: Level;
  state: CriterionState;
  certain: number;
  review: number;
};

type CoverageJson = {
  wcag: WcagVersion;
  level: Target;
  criteria: CriterionJson[];
  totals: Record<CriterionState, number>;
};

type Scope = { level: Target; wcag: WcagVersion };

const CLI_META: readonly (readonly [string, string, Level])[] = [
  ["contrast", "1.4.3", "aa"],
  ["placeholder-contrast", "1.4.3", "aa"],
  ["field-boundary", "1.4.11", "aa"],
  ["non-text-contrast", "1.4.11", "aa"],
  ["link-in-text", "1.4.1", "a"],
  ["same-name-links", "2.4.4", "a"],
  ["spacing", "1.4.12", "aa"],
  ["clipped-text", "1.4.4", "aa"],
  ["name", "4.1.2", "a"],
  ["container-name", "4.1.2", "a"],
  ["toolbar-name", "4.1.2", "a"],
  ["same-frame-names", "4.1.2", "a"],
  ["image-alt", "1.1.1", "a"],
  ["alt-text", "1.1.1", "a"],
  ["alt-quality", "1.1.1", "a"],
  ["label-in-name", "2.5.3", "a"],
  ["link-purpose", "2.4.4", "a"],
  ["autocomplete", "1.3.5", "aa"],
  ["autocomplete-missing", "1.3.5", "aa"],
  ["paste-blocked", "3.3.8", "aa"],
  ["input-navigates", "3.2.2", "a"],
  ["placeholder-label", "3.3.2", "a"],
  ["invalid-without-message", "3.3.1", "a"],
  ["error-suggestion", "3.3.3", "aa"],
  ["required-marker", "3.3.2", "a"],
  ["target", "2.5.8", "aa"],
  ["focus-escape", "2.4.3", "a"],
  ["iframe-tabindex", "2.1.1", "a"],
  ["character-shortcuts", "2.1.4", "a"],
  ["unreachable-scroller", "2.1.1", "a"],
  ["positive-tabindex", "2.4.3", "a"],
  ["role", "4.1.2", "a"],
  ["role-allowed", "4.1.2", "a"],
  ["aria-attr", "4.1.2", "a"],
  ["deprecated-aria", "4.1.2", "a"],
  ["aria-value", "4.1.2", "a"],
  ["aria-required", "4.1.2", "a"],
  ["aria-prohibited", "4.1.2", "a"],
  ["aria-allowed", "4.1.2", "a"],
  ["aria-conflict", "4.1.2", "a"],
  ["aria-range", "4.1.2", "a"],
  ["aria-owns", "4.1.2", "a"],
  ["aria-activedescendant", "4.1.2", "a"],
  ["aria-ref", "4.1.2", "a"],
  ["aria-keyshortcuts", "4.1.2", "a"],
  ["live-region-filled", "4.1.3", "aa"],
  ["aria-parent", "1.3.1", "a"],
  ["aria-children", "1.3.1", "a"],
  ["body-hidden", "4.1.2", "a"],
  ["hidden-focus", "4.1.2", "a"],
  ["nested", "4.1.2", "a"],
  ["list", "1.3.1", "a"],
  ["dl", "1.3.1", "a"],
  ["td-headers", "1.3.1", "a"],
  ["th-scope", "1.3.1", "a"],
  ["headers-without-data", "1.3.1", "a"],
  ["empty-th", "1.3.1", "a"],
  ["table-headers", "1.3.1", "a"],
  ["empty-heading", "1.3.1", "a"],
  ["heading-order", "1.3.1", "a"],
  ["descriptive-labels", "2.4.6", "aa"],
  ["meaningful-sequence", "1.3.2", "a"],
  ["sensory-instructions", "1.3.3", "a"],
  ["layout-table", "1.3.1", "a"],
  ["server-image-map", "2.1.1", "a"],
  ["empty-caption", "1.3.1", "a"],
  ["form-group", "1.3.1", "a"],
  ["label-for", "1.3.1", "a"],
  ["empty-roledescription", "4.1.2", "a"],
  ["viewport-font", "1.4.4", "aa"],
  ["skip-link-target", "2.4.1", "a"],
  ["bypass", "2.4.1", "a"],
  ["dup-id", "4.1.2", "a"],
  ["lang", "3.1.1", "a"],
  ["lang-valid", "3.1.2", "aa"],
  ["lang-script", "3.1.1", "a"],
  ["title", "2.4.2", "a"],
  ["generic-title", "2.4.2", "a"],
  ["zoom", "1.4.4", "aa"],
  ["reflow", "1.4.10", "aa"],
  ["justified-text", "1.4.8", "aaa"],
  ["target-blank", "3.2.5", "aaa"],
  ["orientation-lock", "1.3.4", "aa"],
  ["meta-refresh", "2.2.1", "a"],
  ["timed-redirect", "2.2.1", "a"],
  ["marquee", "2.2.2", "a"],
  ["auto-advance", "2.2.2", "a"],
  ["flashes", "2.3.1", "a"],
  ["reduced-motion", "2.3.3", "aaa"],
  ["video-captions", "1.2.2", "a"],
  ["media-alternative", "1.2.1", "a"],
  ["autoplay-audio", "1.4.2", "a"],
  ["autoplay-loop", "1.4.2", "a"],
];

const CLI_STUBS: readonly Rule[] = CLI_META.map(([id, wcag, level]) => ({
  meta: { family: "", help: "", id, label: "", level, title: "", wcag },
  scope: "document",
}));

const coverageOf = (reports: readonly Report[], scope: Scope): CoverageJson => {
  const result = coverage(
    { issues: reports.flatMap((report) => report.issues) },
    CLI_STUBS,
    scope
  );
  const totals: Record<CriterionState, number> = {
    clean: 0,
    fails: 0,
    person: 0,
    review: 0,
  };
  const criteria = result.criteria.map((criterion): CriterionJson => {
    const { certain, review } = criterion.findings;
    let state: CriterionState = "clean";

    if (certain > 0) {
      state = "fails";
    } else if (review > 0) {
      state = "review";
    } else if (criterion.state === "person") {
      state = "person";
    }

    totals[state] += 1;

    return {
      certain,
      level: criterion.level,
      review,
      sc: criterion.sc,
      state,
      title: criterion.title,
    };
  });

  return { criteria, level: scope.level, totals, wcag: scope.wcag };
};

const coverageText = (result: CoverageJson): string => {
  const { totals } = result;
  const clauses = [
    `${totals.fails} fail`,
    totals.review > 0 ? `${totals.review} to review` : "",
    `${totals.clean} checked clean`,
    `${totals.person} left to a person`,
  ].filter((clause) => clause !== "");

  return `wcag ${result.wcag} ${result.level}: ${clauses.join(", ")}`;
};

export type { CoverageJson, Scope };
export { CLI_META, coverageOf, coverageText };
