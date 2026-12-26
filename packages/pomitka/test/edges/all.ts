import type { EdgeCase } from "../edges";
import type { Fixture } from "../invariance";
import { SUITES as CONTRAST } from "./contrast";
import { SUITES as GAPS } from "./gaps";
import { SUITES as NAMES } from "./names";
import { SUITES as NON_TEXT } from "./non-text";
import { SUITES as PAGE } from "./page";
import { SUITES as QUIET } from "./quiet";
import { SUITES as REVIEW_2 } from "./review-2";
import { SUITES as REVIEW_3 } from "./review-3";
import { SUITES as RULES } from "./rules";
import { SUITES as SHADOW } from "./shadow";
import { SUITES as SWEEP } from "./sweep";

type Suites = Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

const ALL: readonly Suites[] = [
  CONTRAST,
  GAPS,
  NAMES,
  NON_TEXT,
  PAGE,
  QUIET,
  REVIEW_2,
  REVIEW_3,
  RULES,
  SHADOW,
  SWEEP,
];

type Skip = Required<Pick<Fixture, "skip" | "why">>;

const SKIPS: Readonly<Record<string, Skip>> = {
  "non-text non-text-contrast: dark color-scheme with no background set": {
    skip: ["shadow"],
    why: ":root matches nothing inside a shadow root, so the page there stays light",
  },
};

const EDGE_FIXTURES: readonly Fixture[] = ALL.flatMap((suites) =>
  Object.entries(suites).flatMap(([suite, table]) =>
    Object.entries(table).flatMap(([rule, cases]) =>
      cases
        .filter((edge) => edge.setup === undefined)
        .map((edge) => {
          const name = `${suite} ${rule}: ${edge.name}`;

          return {
            html: edge.html,
            ...(edge.level === undefined ? {} : { level: edge.level }),
            name,
            rules: [rule],
            ...SKIPS[name],
          };
        })
    )
  )
);

export { EDGE_FIXTURES };
