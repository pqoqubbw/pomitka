import { readFileSync } from "node:fs";
import path from "node:path";

import { ROOT } from "./docs/source";

type Path = {
  d: string;
  fill: string | null;
  stroke: string | null;
  width: string | null;
};

type Glyph = { box: string; paths: Path[] };

const ICONS = path.join(ROOT, "packages", "pomitka", "design", "icons");

const ATTR = (name: string): RegExp =>
  new RegExp(`\\s${name}="(?<value>[^"]*)"`, "u");

const attrOf = (tag: string, name: string): string | null =>
  ATTR(name).exec(tag)?.groups?.value ?? null;

const glyphOf = (name: string): Glyph => {
  const svg = readFileSync(path.join(ICONS, `${name}.svg`), "utf-8");
  const box = attrOf(svg.slice(0, svg.indexOf(">")), "viewBox") ?? "0 0 20 20";
  const paths = [...svg.matchAll(/<path\b[^>]*>/gu)].map(([tag]) => ({
    d: attrOf(tag, "d") ?? "",
    fill: attrOf(tag, "fill"),
    stroke: attrOf(tag, "stroke"),
    width: attrOf(tag, "stroke-width"),
  }));

  return { box, paths };
};

export type { Glyph };
export { glyphOf };
