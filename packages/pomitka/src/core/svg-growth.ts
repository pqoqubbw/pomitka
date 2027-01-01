import { hasPrefix, hasSuffix } from "./native";

type Tag = {
  attrs: ReadonlyMap<string, string>;
  growth: number;
  ids: readonly string[];
  name: string;
};

const REMARK = /<!--[\s\S]*?(?:-->|$)/gu;

const SHEET = /<style\b[^>]*>(?<css>[\s\S]*?)(?:<\/style|$)/giu;

const TAG =
  /<(?<end>\/?)(?<name>[a-z][\w:-]*)(?<rest>(?:"[^"<]*"|'[^'<]*'|[^"'<>])*)>/giu;

const ATTR =
  /(?<![\w:-])(?<name>[\w:-]+)\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/gu;

const CALL = /\b(?<name>[a-z]{1,12})\s*\((?<args>[^()]*)\)/giu;

const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/giu;

const RESHAPED =
  /(?<![-\w])(?:(?:-webkit-)?transform|scale|zoom)\s*:\s*(?!\s|none)/iu;

const FILTERED = /(?<![-\w])(?:-webkit-)?filter\s*:\s*(?!\s|none)/iu;

const TILED: ReadonlySet<string> = new Set(["marker", "pattern"]);

const MAX_DEPTH = 256;

const TURN = Math.PI / 180;

const ANY = Number.POSITIVE_INFINITY;

const numbersIn = (text: string): number[] =>
  [...text.matchAll(NUMBER)].map(([digits]) => Number(digits));

const stretchOf = (a: number, b: number, c: number, d: number): number => {
  const sum = a * a + b * b + c * c + d * d;
  const area = a * d - b * c;

  return Math.sqrt(
    (sum + Math.sqrt(Math.max(sum * sum - 4 * area * area, 0))) / 2
  );
};

const growthIn = (name: string, args: readonly number[]): number => {
  const [a = 0, b = 0, c = 0, d = 0] = args;

  if (name === "rotate" || name === "translate") {
    return 1;
  }

  if (name === "scale") {
    return Math.max(Math.abs(a), Math.abs(args[1] ?? a));
  }

  if (name === "skewX" || name === "skewY") {
    return stretchOf(1, 0, Math.tan(a * TURN), 1);
  }

  return name === "matrix" ? stretchOf(a, b, c, d) : ANY;
};

const viewGrowth = (attrs: ReadonlyMap<string, string>): number => {
  const [wide = 0, tall = 0] = numbersIn(attrs.get("viewBox") ?? "").slice(2);
  const width = Number(attrs.get("width") ?? Number.NaN);
  const height = Number(attrs.get("height") ?? Number.NaN);
  const by = Math.max(width / wide, height / tall);

  if (!attrs.has("viewBox")) {
    return 1;
  }

  return Number.isFinite(by) ? by : ANY;
};

const growthOf = (
  tag: Omit<Tag, "growth" | "ids">,
  nested: boolean
): number => {
  const { attrs, name } = tag;

  if (
    TILED.has(name) ||
    (name === "symbol" && attrs.has("viewBox")) ||
    attrs.get("maskContentUnits") === "objectBoundingBox" ||
    RESHAPED.test(attrs.get("style") ?? "")
  ) {
    return ANY;
  }

  let growth = nested && name === "svg" ? viewGrowth(attrs) : 1;

  for (const { groups } of (attrs.get("transform") ?? "").matchAll(CALL)) {
    growth *= growthIn(groups?.name ?? "", numbersIn(groups?.args ?? ""));
  }

  return growth;
};

const attrsOf = (rest: string): Map<string, string> =>
  new Map(
    [...rest.matchAll(ATTR)].map(({ groups }) => [
      groups?.name ?? "",
      groups?.double ?? groups?.single ?? "",
    ])
  );

const tagsIn = (text: string): Tag[] | null => {
  const open: Tag[] = [];
  const tags: Tag[] = [];

  for (const { groups } of text.matchAll(TAG)) {
    const { end = "", name = "", rest = "" } = groups ?? {};

    if (end === "/") {
      const at = open.findLastIndex((tag) => tag.name === name);

      open.splice(at === -1 ? open.length : at);
    } else {
      const attrs = attrsOf(rest);
      const parent = open.at(-1);
      const id = attrs.get("id");
      const ids = parent?.ids ?? [];
      const tag = {
        attrs,
        growth:
          (parent?.growth ?? 1) *
          growthOf({ attrs, name }, parent !== undefined),
        ids: id === undefined ? ids : [...ids, id],
        name,
      };

      tags.push(tag);

      if (!hasSuffix(rest, "/")) {
        open.push(tag);
      }

      if (open.length > MAX_DEPTH) {
        return null;
      }
    }
  }

  return tags;
};

const largest = (growths: readonly number[]): number => {
  let most = 1;

  for (const growth of growths) {
    most = Math.max(most, growth);
  }

  return most;
};

const reuseIn = (tags: readonly Tag[]): ((tag: Tag) => number) => {
  const uses = new Map<string, Tag[]>();
  const viewed = new Set(
    tags.flatMap(({ attrs }) =>
      attrs.has("viewBox") ? [attrs.get("id") ?? ""] : []
    )
  );
  const known = new Map<string, number>();

  for (const tag of tags) {
    const target = tag.attrs.get("href") ?? tag.attrs.get("xlink:href") ?? "";

    if (tag.name === "use" && hasPrefix(target, "#")) {
      const id = target.slice(1);
      const same = uses.get(id) ?? [];
      const sized = tag.attrs.has("width") || tag.attrs.has("height");

      same.push(viewed.has(id) && sized ? { ...tag, growth: ANY } : tag);
      uses.set(id, same);
    }
  }

  const grownAt = (tag: Tag): number =>
    tag.growth * largest(tag.ids.map(reused));

  const reused = (id: string): number => {
    const seen = known.get(id);

    if (seen !== undefined) {
      return seen;
    }

    known.set(id, ANY);

    const most = largest((uses.get(id) ?? []).map(grownAt));

    known.set(id, most);

    return most;
  };

  return grownAt;
};

const filterGrowth = (source: string): number => {
  const text = source.replace(REMARK, "");
  const css = [...text.matchAll(SHEET)]
    .map(({ groups }) => groups?.css ?? "")
    .join("\n");
  const tags = tagsIn(text);

  if (
    tags === null ||
    RESHAPED.test(css) ||
    tags.some(
      ({ attrs }) => attrs.get("primitiveUnits") === "objectBoundingBox"
    )
  ) {
    return ANY;
  }

  const styled = FILTERED.test(css);

  return largest(
    tags
      .filter(
        ({ attrs }) =>
          styled ||
          (attrs.get("filter") ?? "none") !== "none" ||
          FILTERED.test(attrs.get("style") ?? "")
      )
      .map(reuseIn(tags))
  );
};

export type { Tag };
export { filterGrowth, tagsIn };
