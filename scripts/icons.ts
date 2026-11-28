import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const PACKAGE = path.resolve(import.meta.dirname, "..", "packages", "pomitka");
const SOURCE = path.join(PACKAGE, "design", "icons");
const OUT = path.join(PACKAGE, "src", "ui", "icon-data.ts");

const SVG_ATTRIBUTES: ReadonlySet<string> = new Set([
  "height",
  "viewBox",
  "width",
  "xmlns",
]);
const PATH_ATTRIBUTES: ReadonlySet<string> = new Set([
  "d",
  "fill",
  "stroke",
  "stroke-width",
]);
const ROUND: ReadonlySet<string> = new Set([
  "stroke-linecap",
  "stroke-linejoin",
]);

const attr = (tag: string, name: string): string | null =>
  new RegExp(`\\s${name}="(?<value>[^"]*)"`, "u").exec(tag)?.groups?.value ??
  null;

const ARITY: Readonly<Record<string, number>> = {
  a: 7,
  c: 6,
  h: 1,
  l: 2,
  m: 2,
  q: 4,
  s: 4,
  t: 2,
  v: 1,
  z: 0,
};
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iu;
const SEPARATOR = /^[\s,]*/u;

const short = (value: number): string =>
  String(Number(value.toFixed(3))).replace(/^(?<sign>-?)0\./u, "$<sign>.");

const tokens = (d: string): string[] => {
  const out: string[] = [];
  let rest = d.trim();
  let command = "";
  let index = 0;

  const skip = () => {
    rest = rest.slice(SEPARATOR.exec(rest)?.[0].length ?? 0);
  };

  while (rest !== "") {
    if (/^[a-z]/iu.test(rest)) {
      command = rest.charAt(0);
      index = 0;
      rest = rest.slice(1);
      out.push(command);
      skip();

      if (command.toLowerCase() === "z") {
        continue;
      }
    }

    const arity = ARITY[command.toLowerCase()];

    if (arity === undefined || arity === 0) {
      throw new Error(`can't read path data near "${rest.slice(0, 12)}"`);
    }

    const flag =
      command.toLowerCase() === "a" && index % 7 >= 3 && index % 7 <= 4;
    const match = flag ? /^[01]/u.exec(rest) : NUMBER.exec(rest);

    if (match === null) {
      throw new Error(`can't read path data near "${rest.slice(0, 12)}"`);
    }

    out.push(flag ? match[0] : short(Number(match[0])));
    rest = rest.slice(match[0].length);
    index += 1;
    skip();
  }

  return out;
};

const compact = (d: string): string => {
  let text = "";

  for (const token of tokens(d)) {
    const glued =
      /^[a-z]/iu.test(token) ||
      text === "" ||
      /[a-z]$/iu.test(text) ||
      token.startsWith("-");

    text = glued ? `${text}${token}` : `${text} ${token}`;
  }

  return text;
};

const constOf = (file: string): string =>
  `ICON_${path.basename(file, ".svg").toUpperCase().replaceAll("-", "_")}`;

const glyphOf = (file: string): string => {
  const text = readFileSync(path.join(SOURCE, file), "utf-8");
  const svg = /<svg\b[^>]*>/u.exec(text)?.[0] ?? "";
  const box = attr(svg, "viewBox");

  if (box === null) {
    throw new Error(`${file}: <svg> needs a viewBox`);
  }

  if (/<(?:circle|rect|line|polyline|polygon|ellipse|g|use)\b/u.test(text)) {
    throw new Error(`${file}: convert shapes to <path> elements`);
  }

  const strange = [...svg.matchAll(/\s(?<name>[\w:-]+)=/gu)]
    .map((match) => match.groups?.name ?? "")
    .find((name) => !SVG_ATTRIBUTES.has(name));

  if (strange !== undefined) {
    throw new Error(
      `${file}: <svg ${strange}> is not supported, set it per <path>`
    );
  }

  const parts = [...text.matchAll(/<path\b[^>]*>/gu)].map(([tag]) => {
    const d = attr(tag, "d");
    const fill = attr(tag, "fill");
    const stroke = attr(tag, "stroke");

    if (d === null) {
      throw new Error(`${file}: <path> without d`);
    }

    const extra = [
      ...tag.matchAll(/\s(?<name>[\w:-]+)="(?<value>[^"]*)"/gu),
    ].find((match) => {
      const name = match.groups?.name ?? "";
      const value = match.groups?.value ?? "";

      return ROUND.has(name) ? value !== "round" : !PATH_ATTRIBUTES.has(name);
    });

    if (extra !== undefined) {
      throw new Error(`${file}: <path ${extra[0].trim()}> is not supported`);
    }

    const width =
      stroke === null || stroke === "none"
        ? 0
        : Number(attr(tag, "stroke-width") ?? "1");

    return `[${fill !== null && fill !== "none"}, ${width}, "${compact(d)}"]`;
  });

  if (parts.length === 0) {
    throw new Error(`${file}: no <path> elements`);
  }

  return `const ${constOf(file)}: Glyph = {\n  box: [${box
    .split(/[\s,]+/u)
    .map(Number)
    .join(", ")}],\n  parts: [${parts.join(", ")}],\n};`;
};

const build = (): string => {
  const files = readdirSync(SOURCE)
    .filter((file) => file.endsWith(".svg"))
    .toSorted();

  return [
    "type Part = readonly [fill: boolean, stroke: number, d: string];",
    "",
    "type Glyph = {",
    "  readonly box: readonly [number, number, number, number];",
    "  readonly parts: readonly Part[];",
    "};",
    "",
    ...files.map(glyphOf).flatMap((glyph) => [glyph, ""]),
    "export type { Glyph, Part };",
    `export {\n${files.map((file) => `  ${constOf(file)},`).join("\n")}\n};`,
    "",
  ].join("\n");
};

export { OUT, build, compact };
