import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { NAV } from "../../content/nav";
import type { NavItem } from "../../content/nav";
import { markdownOf as changelogOf } from "./generated/changelog";
import { markdownOf as checksOf } from "./generated/checks";
import { markdownOf as commandsOf } from "./generated/commands";

type Source = {
  description: string;
  file: string;
  group: string;
  label: string;
  markdown: string;
  mono: boolean;
  slug: string;
  title: string;
};

type Generated = () => { description: string; markdown: string; title: string };

const SITE = existsSync(path.join(process.cwd(), "content", "nav.ts"))
  ? process.cwd()
  : path.join(process.cwd(), "apps", "site");

const ROOT = path.join(SITE, "..", "..");

const CONTENT = path.join(SITE, "content", "docs");

const GENERATED: Readonly<Record<string, { file: string; page: Generated }>> = {
  changelog: { file: "changelog", page: changelogOf },
  checks: { file: "checks", page: checksOf },
  "command-reference": { file: "commands", page: commandsOf },
};

const FRONTMATTER = /^---\r?\n(?<head>[\s\S]*?)\r?\n---\r?\n?/u;

const FIELD = /^(?<key>[A-Za-z]+):\s*(?<value>.*)$/u;

const unquote = (value: string): string => {
  const trimmed = value.trim();

  if (
    trimmed.length >= 2 &&
    (trimmed.startsWith('"') || trimmed.startsWith("'")) &&
    trimmed.endsWith(trimmed[0] ?? "")
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
};

const frontmatterOf = (
  text: string,
  file: string
): { body: string; fields: Record<string, string> } => {
  const match = FRONTMATTER.exec(text);

  if (match?.groups?.head === undefined) {
    throw new Error(`${file}: missing frontmatter`);
  }

  const fields: Record<string, string> = {};

  for (const line of match.groups.head.split(/\r?\n/u)) {
    const field = FIELD.exec(line)?.groups;

    if (field?.key !== undefined && field.value !== undefined) {
      fields[field.key] = unquote(field.value);
    }
  }

  return { body: text.slice(match[0].length), fields };
};

const proseOf = (
  slug: string
): { description: string; file: string; markdown: string; title: string } => {
  const file = path.join(CONTENT, `${slug}.md`);
  const { body, fields } = frontmatterOf(readFileSync(file, "utf-8"), file);

  if (fields.title === undefined || fields.description === undefined) {
    throw new Error(`${file}: frontmatter needs title and description`);
  }

  return {
    description: fields.description,
    file: path.relative(ROOT, file),
    markdown: body,
    title: fields.title,
  };
};

const sourceOf = (item: NavItem, group: string): Source | null => {
  const generated = GENERATED[item.slug];
  const file = path.join(CONTENT, `${item.slug}.md`);

  if (generated === undefined && !existsSync(file)) {
    return null;
  }

  const page =
    generated === undefined
      ? proseOf(item.slug)
      : {
          ...generated.page(),
          file: `apps/site/lib/docs/generated/${generated.file}.ts`,
        };

  return {
    ...page,
    group,
    label: item.label ?? page.title,
    mono: item.mono === true,
    slug: item.slug,
  };
};

const sources = (): Source[] =>
  NAV.flatMap((group) =>
    group.items.flatMap((item) => {
      const source = sourceOf(item, group.label);

      return source === null ? [] : [source];
    })
  );

const proseFiles = (): string[] =>
  existsSync(CONTENT)
    ? readdirSync(CONTENT)
        .filter((name) => name.endsWith(".md"))
        .map((name) => name.slice(0, -3))
    : [];

export type { Source };
export { GENERATED, ROOT, SITE, proseFiles, sources };
