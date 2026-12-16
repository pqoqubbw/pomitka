import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { toString } from "mdast-util-to-string";

import { NAV } from "../../content/nav";
import { twinOf } from "./markdown";
import { SITE_URL, allDocs } from "./pages";
import type { Doc } from "./pages";
import { ROOT } from "./source";

type Skill = {
  body: string;
  description: string;
  digest: string;
  name: string;
};

type Entry = { h: string; p: string; t: string; x?: string };

const SKILL_FILE = path.join(
  ROOT,
  "packages",
  "pomitka",
  "skills",
  "pomitka",
  "SKILL.md"
);

const SUMMARY =
  "pomitka is an accessibility checker for web apps. It runs inside your app during development, outlines problems on the page, keeps checking while you click, type and scroll, and has a CLI for CI and coding agents.";

const twinUrl = (doc: Doc): string =>
  doc.href === "/docs" ? `${SITE_URL}/docs.md` : `${SITE_URL}${doc.href}.md`;

const frontOf = (text: string, key: string): string => {
  const head =
    /^---\r?\n(?<head>[\s\S]*?)\r?\n---/u.exec(text)?.groups?.head ?? "";
  const line = head.split(/\r?\n/u).find((row) => row.startsWith(`${key}:`));

  return line === undefined ? "" : line.slice(key.length + 1).trim();
};

const skill = (): Skill => {
  const body = readFileSync(SKILL_FILE, "utf-8");

  return {
    body,
    description: frontOf(body, "description").slice(0, 1024),
    digest: `sha256:${createHash("sha256").update(body, "utf-8").digest("hex")}`,
    name: frontOf(body, "name"),
  };
};

const twin = async (slug: string): Promise<string | null> => {
  const docs = await allDocs();
  const doc = docs.find((item) => item.slug === slug);

  return doc === undefined ? null : twinOf(doc);
};

const llmsTxt = async (): Promise<string> => {
  const docs = await allDocs();
  const groups = NAV.map((group) => {
    const lines = docs
      .filter((doc) => doc.group === group.label)
      .map((doc) => `- [${doc.title}](${twinUrl(doc)}): ${doc.description}`);

    return lines.length === 0
      ? ""
      : `## ${group.label}\n\n${lines.join("\n")}\n`;
  }).filter((part) => part !== "");

  return [
    "# Pomitka",
    "",
    `> ${SUMMARY}`,
    "",
    `Every page is Markdown at its URL with .md added, and ${SITE_URL}/llms-full.txt has all of them in one file. The agent skill for the CLI is at ${SITE_URL}/skill.md.`,
    "",
    ...groups,
  ].join("\n");
};

const llmsFullTxt = async (): Promise<string> => {
  const docs = await allDocs();

  return [
    `# Pomitka\n\n> ${SUMMARY}\n`,
    ...docs.map((doc) => `${twinOf(doc)}\nSource: ${twinUrl(doc)}\n`),
  ].join("\n---\n\n");
};

const tableRows = (doc: Doc): Entry[] => {
  const rows: Entry[] = [];
  let anchor = doc.href;

  for (const node of doc.tree.children) {
    if (node.type === "heading") {
      const id = doc.headings.find(
        (heading) => heading.text === toString(node)
      )?.id;

      anchor = id === undefined ? doc.href : `${doc.href}#${id}`;
    }

    if (node.type === "table") {
      for (const row of node.children.slice(1)) {
        const [name, ...rest] = row.children.map((cell) => toString(cell));

        if (name !== undefined && name !== "") {
          rows.push({ h: anchor, p: doc.label, t: name, x: rest.join(" ") });
        }
      }
    }
  }

  return rows;
};

const searchIndex = async (): Promise<Entry[]> => {
  const docs = await allDocs();
  const entries: Entry[] = [];

  for (const doc of docs) {
    entries.push({
      h: doc.href,
      p: doc.group,
      t: doc.title,
      x: doc.description,
    });

    for (const heading of doc.headings) {
      entries.push({
        h: `${doc.href}#${heading.id}`,
        p: doc.label,
        t: heading.label,
      });
    }

    for (const row of tableRows(doc)) {
      entries.push(row);
    }
  }

  return entries;
};

export type { Entry, Skill };
export { llmsFullTxt, llmsTxt, searchIndex, skill, twin };
