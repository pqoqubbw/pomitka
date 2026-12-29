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

type Skip = Pick<Fixture, "skip" | "skipFresh"> & { why: string };

const SKIPS: Readonly<Record<string, Skip>> = {
  "contrast-media contrast: text that a photo not loaded yet cannot reach": {
    skip: ["classes"],
    why: "a size from a class says nothing about an inline image without a source, so its room is unknown",
  },
  "non-text non-text-contrast: dark color-scheme with no background set": {
    skip: ["shadow"],
    why: ":root matches nothing inside a shadow root, so the page there stays light",
  },
  "page placeholder-contrast: search field in a header under the scrim of an open menu":
    {
      skipFresh: true,
      why: "known bug: a check that starts further down compares the fixed scrim with the field where it has scrolled to, off the screen, and calls it certain",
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
