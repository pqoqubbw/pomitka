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
  "contrast contrast: appleguyza.co.za product details beside the zoomed photo of a gallery":
    {
      skip: ["classes"],
      why: "an opacity from a class is not one a script set, so the clear photo is not expected to appear",
    },
  "contrast contrast: gallery box that a photo beside it stretches, or that moves apart from the words":
    {
      skip: ["classes"],
      skipFresh: true,
      why: "an opacity from a class is not one a script set, so the clear photo is not expected to appear; known bug: a check that starts further down finds the sticky box past the words and no longer asks whether it crosses them",
    },
  "non-text non-text-contrast: an icon that passes only once its section is fully shown":
    {
      skip: ["classes"],
      why: "an opacity from a class is not one a script set, so the icon is not expected to get darker",
    },
  "contrast contrast: lazy tile that names the picture it already shows in an img":
    {
      skip: ["split"],
      why: "the picture sits in a shadow root of the tile, where the check does not look for it, so it stays a question",
    },
  "contrast contrast: two lines of which a mask hides the first": {
    skip: ["slots"],
    why: "the pixel replay does not copy words that reach a masked host through a slot, so they stay a question",
  },
  "contrast contrast: WP Rocket section whose photo waits in a variable (serveravatar.com)":
    {
      skip: ["shadow"],
      why: "the script that holds the photo belongs to the page, not to a shadow root",
    },
  "contrast contrast: WP Rocket section whose photo waits in the background shorthand":
    {
      skip: ["shadow"],
      why: "the script that holds the photo belongs to the page, not to a shadow root",
    },
  "contrast contrast: table inside a clip-path sr-only wrapper": {
    skip: ["shadow"],
    why: "html matches nothing inside a shadow root, so the page there stays white under the light text",
  },
  "non-text non-text-contrast: 4fence.it: a glyph centered in a box that fills its round button":
    {
      skip: ["shadow"],
      why: "a font face declared inside a shadow root is not one of the page's fonts, so nothing there is still loading",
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
