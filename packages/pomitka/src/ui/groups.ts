import { IMPROVE_CATEGORIES, improveCategoryOf } from "../core/improve";
import type { ImproveCategory } from "../core/improve";
import type { Rule } from "../types";
import {
  ICON_ARIA,
  ICON_CONTRAST,
  ICON_FOCUS,
  ICON_INPUT,
  ICON_LAYOUT,
  ICON_LINKS,
  ICON_MEDIA,
  ICON_MODES,
  ICON_MOTION,
  ICON_NAMES,
  ICON_PAGE,
  ICON_POINTER,
  ICON_STRUCTURE,
  ICON_TARGETS,
  ICON_TOUCH,
} from "./icon-data";
import type { Glyph } from "./icon-data";
import type { Role } from "./token-data";

type WcagGroup =
  | "aria"
  | "contrast"
  | "focus"
  | "names"
  | "page"
  | "structure"
  | "targets";

type GroupId = WcagGroup | ImproveCategory;

type Group = {
  readonly label: string;
  readonly icon: Glyph;
  readonly tile: Role;
  readonly ink: Role;
};

const GROUP: Readonly<Record<GroupId, Group>> = {
  aria: {
    icon: ICON_ARIA,
    ink: "--color-group-aria-fg",
    label: "ARIA",
    tile: "--color-group-aria",
  },
  contrast: {
    icon: ICON_CONTRAST,
    ink: "--color-group-contrast-fg",
    label: "Contrast",
    tile: "--color-group-contrast",
  },
  focus: {
    icon: ICON_FOCUS,
    ink: "--color-group-focus-fg",
    label: "Focus",
    tile: "--color-group-focus",
  },
  input: {
    icon: ICON_INPUT,
    ink: "--color-group-input-fg",
    label: "Input",
    tile: "--color-group-input",
  },
  layout: {
    icon: ICON_LAYOUT,
    ink: "--color-group-layout-fg",
    label: "Layout",
    tile: "--color-group-layout",
  },
  links: {
    icon: ICON_LINKS,
    ink: "--color-group-links-fg",
    label: "Links",
    tile: "--color-group-links",
  },
  media: {
    icon: ICON_MEDIA,
    ink: "--color-group-media-fg",
    label: "Media",
    tile: "--color-group-media",
  },
  modes: {
    icon: ICON_MODES,
    ink: "--color-group-modes-fg",
    label: "Modes",
    tile: "--color-group-modes",
  },
  motion: {
    icon: ICON_MOTION,
    ink: "--color-group-motion-fg",
    label: "Motion",
    tile: "--color-group-motion",
  },
  names: {
    icon: ICON_NAMES,
    ink: "--color-group-names-fg",
    label: "Names",
    tile: "--color-group-names",
  },
  page: {
    icon: ICON_PAGE,
    ink: "--color-group-page-fg",
    label: "Page",
    tile: "--color-group-page",
  },
  pointer: {
    icon: ICON_POINTER,
    ink: "--color-group-pointer-fg",
    label: "Pointer",
    tile: "--color-group-pointer",
  },
  structure: {
    icon: ICON_STRUCTURE,
    ink: "--color-group-structure-fg",
    label: "Structure",
    tile: "--color-group-structure",
  },
  targets: {
    icon: ICON_TARGETS,
    ink: "--color-group-targets-fg",
    label: "Targets",
    tile: "--color-group-targets",
  },
  touch: {
    icon: ICON_TOUCH,
    ink: "--color-group-touch-fg",
    label: "Touch",
    tile: "--color-group-touch",
  },
};

const WCAG_GROUPS: readonly WcagGroup[] = [
  "contrast",
  "names",
  "targets",
  "focus",
  "aria",
  "structure",
  "page",
];

const IMPROVE_GROUPS: readonly ImproveCategory[] = IMPROVE_CATEGORIES;

const GROUPS: readonly GroupId[] = [...WCAG_GROUPS, ...IMPROVE_GROUPS];

const WCAG_IDS: ReadonlySet<string> = new Set(WCAG_GROUPS);

const FOCUS_FORMS = new Set(["input-navigates", "paste-blocked"]);

const isWcagGroup = (family: string): family is WcagGroup =>
  WCAG_IDS.has(family);

const wcagIdOf = (rule: Rule | undefined): WcagGroup => {
  const family = rule?.meta.family ?? "page";

  if (family === "forms") {
    return FOCUS_FORMS.has(rule?.meta.id ?? "") ? "focus" : "names";
  }

  return isWcagGroup(family) ? family : "page";
};

const groupIdOf = (rule: Rule | undefined): GroupId =>
  improveCategoryOf(rule?.meta.family ?? "") ?? wcagIdOf(rule);

const groupOf = (rule: Rule | undefined): Group => GROUP[groupIdOf(rule)];

export type { Group, GroupId, WcagGroup };
export {
  GROUP,
  GROUPS,
  IMPROVE_GROUPS,
  WCAG_GROUPS,
  groupIdOf,
  groupOf,
  wcagIdOf,
};
