import type { Issue } from "../types";
import { ICON_IGNORED } from "./icon-data";
import type { Glyph } from "./icon-data";
import type { Role } from "./token-data";

type TierId = Issue["tier"];

type Tier = {
  readonly label: string;
  readonly color: Role;
  readonly ink: Role;
  readonly phrase: string;
};

const TIER: Readonly<Record<TierId, Tier>> = {
  certain: {
    color: "--color-fix",
    ink: "--color-fix-fg",
    label: "To fix",
    phrase: "to fix",
  },
  improve: {
    color: "--color-improve",
    ink: "--color-improve-fg",
    label: "Improve",
    phrase: "to improve",
  },
  review: {
    color: "--color-review",
    ink: "--color-review-fg",
    label: "To check",
    phrase: "to check",
  },
};

const TIERS: readonly TierId[] = ["certain", "review", "improve"];

type Ignored = {
  readonly label: string;
  readonly icon: Glyph;
  readonly ring: Role;
  readonly tile: Role;
  readonly ink: Role;
};

const IGNORED: Ignored = {
  icon: ICON_IGNORED,
  ink: "--color-group-level-fg",
  label: "Ignored",
  ring: "--color-fg-subtle",
  tile: "--color-group-level",
};

export type { TierId };
export { IGNORED, TIER, TIERS };
