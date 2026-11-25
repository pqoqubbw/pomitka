type ImproveCategory =
  | "input"
  | "layout"
  | "links"
  | "media"
  | "modes"
  | "motion"
  | "pointer"
  | "touch";

type ImproveFamily = `improve-${ImproveCategory}`;

const IMPROVE_CATEGORIES: readonly ImproveCategory[] = [
  "media",
  "touch",
  "input",
  "motion",
  "links",
  "pointer",
  "modes",
  "layout",
];

const IMPROVE_FAMILY_LIST: readonly ImproveFamily[] = IMPROVE_CATEGORIES.map(
  (category): ImproveFamily => `improve-${category}`
);

const IMPROVE_FAMILIES: ReadonlyMap<string, ImproveCategory> = new Map(
  IMPROVE_CATEGORIES.map((category) => [`improve-${category}`, category])
);

const improveCategoryOf = (family: string): ImproveCategory | null =>
  IMPROVE_FAMILIES.get(family) ?? null;

export type { ImproveCategory, ImproveFamily };
export {
  IMPROVE_CATEGORIES,
  IMPROVE_FAMILIES,
  IMPROVE_FAMILY_LIST,
  improveCategoryOf,
};
