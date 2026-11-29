import type { Issue } from "../types";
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

const IGNORED_RING: Role = "--color-border-control";

export type { TierId };
export { IGNORED_RING, TIER, TIERS };
