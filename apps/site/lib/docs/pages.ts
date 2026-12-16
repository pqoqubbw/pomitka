import { HOME } from "../../content/nav";
import { parse } from "./parse";
import type { Heading, Parsed } from "./parse";
import { sources } from "./source";
import type { Source } from "./source";

type Doc = Source & Parsed & { href: string };

const SITE_URL = "https://pomitka.com";

const ROUTES: ReadonlySet<string> = new Set([
  "/",
  "/changelog",
  "/docs",
  "/llms-full.txt",
  "/llms.txt",
  "/privacy",
  "/skill.md",
]);

const hrefOf = (slug: string): string =>
  slug === HOME ? "/docs" : `/docs/${slug}`;

let cache: Promise<Doc[]> | null = null;

const targetOf = (url: string): { hash: string; path: string } => {
  const [path = "", hash = ""] = url.split("#", 2);

  return { hash, path };
};

const brokenLinks = (docs: readonly Doc[]): string[] => {
  const ids = new Map<string, ReadonlySet<string>>();

  for (const doc of docs) {
    const set = new Set(doc.headings.map((heading: Heading) => heading.id));

    ids.set(`/docs/${doc.slug}`, set);

    if (doc.slug === HOME) {
      ids.set("/docs", set);
    }
  }

  const problems: string[] = [];

  for (const doc of docs) {
    for (const link of doc.links) {
      const { url } = link;

      if (/^(?:https?:|mailto:)/u.test(url)) {
        continue;
      }

      const { hash, path } = targetOf(url);
      const page = path === "" ? `/docs/${doc.slug}` : path;
      const where = `${doc.file}:${link.line}`;

      if (!page.startsWith("/")) {
        problems.push(
          `${where}: link "${url}" must be root-relative (/docs/…)`
        );

        continue;
      }

      const headings = ids.get(page);

      if (headings === undefined) {
        if (!(ROUTES.has(page) && hash === "")) {
          problems.push(`${where}: link "${url}" points to no page`);
        }

        continue;
      }

      if (hash !== "" && !headings.has(hash)) {
        problems.push(`${where}: link "${url}" points to no heading`);
      }
    }
  }

  return problems;
};

const build = async (): Promise<Doc[]> => {
  const docs = await Promise.all(
    sources().map(async (source) => ({
      ...source,
      ...(await parse(source.markdown, source.file).catch((error: unknown) => {
        throw new Error(
          `${source.file}: ${error instanceof Error ? error.message : String(error)}`
        );
      })),
      href: hrefOf(source.slug),
    }))
  );
  const problems = brokenLinks(docs);

  if (problems.length > 0) {
    throw new Error(`broken links:\n${problems.join("\n")}`);
  }

  return docs;
};

const allDocs = async (): Promise<Doc[]> => {
  cache ??= build();

  return await cache;
};

const docOf = async (slug: string): Promise<Doc | null> => {
  const docs = await allDocs();

  return docs.find((doc) => doc.slug === slug) ?? null;
};

const neighbors = async (
  slug: string
): Promise<{ next: Doc | null; previous: Doc | null }> => {
  const docs = await allDocs();
  const index = docs.findIndex((doc) => doc.slug === slug);

  return {
    next: docs[index + 1] ?? null,
    previous: index > 0 ? (docs[index - 1] ?? null) : null,
  };
};

export type { Doc };
export { SITE_URL, allDocs, brokenLinks, docOf, hrefOf, neighbors };
