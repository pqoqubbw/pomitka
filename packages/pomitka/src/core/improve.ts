type ImproveCategory =
  | "input"
  | "layout"
  | "links"
  | "media"
  | "modes"
  | "motion"
  | "pointer"
  | "touch";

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

const IMPROVE_FAMILIES: ReadonlyMap<string, ImproveCategory> = new Map(
  IMPROVE_CATEGORIES.map((category) => [`improve-${category}`, category])
);

const improveCategoryOf = (family: string): ImproveCategory | null =>
  IMPROVE_FAMILIES.get(family) ?? null;

export type { ImproveCategory };
export { IMPROVE_CATEGORIES, IMPROVE_FAMILIES, improveCategoryOf };
