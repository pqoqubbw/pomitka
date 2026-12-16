import { readFileSync } from "node:fs";
import path from "node:path";

import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";

import { NAV } from "../content/nav";
import { llmsTxt, searchIndex, skill } from "../lib/docs/agents";
import { hastOf } from "../lib/docs/hast";
import { twinOf } from "../lib/docs/markdown";
import { allDocs } from "../lib/docs/pages";
import { PROCESSOR } from "../lib/docs/parse";
import { GENERATED, SITE, proseFiles } from "../lib/docs/source";
import { darkPairs } from "../lib/theme";

const DOCS = await allDocs();

const SLUGS = NAV.flatMap((group) => group.items.map((item) => item.slug));

const CSS = readFileSync(path.join(SITE, "app", "globals.css"), "utf-8");

const LINK = /\]\((?<url>[^)\s]+)/gu;

describe("docs", () => {
  it("every nav slug has a page and every page is in the nav", () => {
    expect(DOCS.map((doc) => doc.slug)).toStrictEqual(SLUGS);

    expect(proseFiles().filter((slug) => !SLUGS.includes(slug))).toStrictEqual(
      []
    );

    expect(
      proseFiles().filter((slug) => GENERATED[slug] !== undefined)
    ).toStrictEqual([]);
  });

  it("nav labels match page titles", () => {
    const labels = NAV.flatMap((group) => group.items).filter(
      (item) => item.label !== undefined
    );

    for (const item of labels) {
      expect(DOCS.find((doc) => doc.slug === item.slug)?.title).toBe(
        item.label
      );
    }
  });

  it.each(DOCS.map((doc) => [doc.slug, doc] as const))(
    "%s renders and its twin is portable markdown",
    (_slug, doc) => {
      expect(() => hastOf(doc.tree)).not.toThrow();

      const twin = twinOf(doc);

      expect(twin.startsWith(`# ${doc.title}\n`)).toBe(true);

      for (const match of twin.matchAll(LINK)) {
        expect(match.groups?.url).toMatch(/^(?:https?:|mailto:)/u);
      }

      const tree = PROCESSOR.parse(twin);

      visit(tree, "code", (node) => {
        expect(node.lang ?? "").not.toBe("");
      });
    }
  );

  it("every code fence names a language", () => {
    const bare: string[] = [];

    for (const doc of DOCS) {
      visit(doc.tree, "code", (node) => {
        if (node.lang === null || node.lang === undefined || node.lang === "") {
          bare.push(`${doc.file}:${node.position?.start.line ?? 0}`);
        }
      });
    }

    expect(bare).toStrictEqual([]);
  });

  it("llms.txt lists every page as a markdown link", async () => {
    const text = await llmsTxt();

    expect(text.startsWith("# ")).toBe(true);

    for (const doc of DOCS) {
      expect(text).toContain(
        `(https://pomitka.com${doc.href === "/docs" ? "/docs" : doc.href}.md)`
      );
    }
  });

  it("search index points at real headings", async () => {
    const entries = await searchIndex();
    const lost = entries
      .map((entry) => entry.h)
      .filter((href) => {
        const [page, hash] = href.split("#");
        const doc = DOCS.find((item) => item.href === page);

        return (
          doc === undefined ||
          (hash !== undefined &&
            !doc.headings.some((heading) => heading.id === hash))
        );
      });

    expect(lost).toStrictEqual([]);
  });

  it("the served skill has a name and a digest of its bytes", () => {
    const { digest, name } = skill();

    expect(name).toBe("pomitka");
    expect(digest).toMatch(/^sha256:[0-9a-f]{64}$/u);
  });

  it("every themed color the site uses has a dark twin mapping", () => {
    const mapped = new Set(darkPairs().map(([light]) => light));
    const used = new Set(
      [...CSS.matchAll(/var\(--(?<name>color-[a-z0-9-]+)\)/gu)].map(
        (match) => match.groups?.name ?? ""
      )
    );
    const themed = [...used].filter((name) =>
      /^color-(?:bg|fg|border|panel|control|shadow|code|selected|hover)/u.test(
        name
      )
    );

    expect(themed.filter((name) => !mapped.has(name))).toStrictEqual([]);
  });
});
