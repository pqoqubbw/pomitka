import GithubSlugger from "github-slugger";
import type { Element } from "hast";
import type {
  Code,
  Delete,
  Emphasis,
  Heading as MdHeading,
  InlineCode,
  Link as MdLink,
  LinkReference,
  Nodes,
  Paragraph,
  Parent,
  PhrasingContent,
  Root,
  Strong,
  TableCell,
  Text,
} from "mdast";
import type { ContainerDirective } from "mdast-util-directive";
import { toString } from "mdast-util-to-string";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";

import { highlight, langOf } from "./highlight";

type Release = { date: string; day: string; version: string };

type Kind = "group" | "part" | "plain";

type Heading = {
  count: number | null;
  depth: 2 | 3;
  kind: Kind;
  id: string;
  label: string;
  release: Release | null;
  step: number | null;
  text: string;
};

type Link = { line: number; url: string };

type Parsed = {
  headings: Heading[];
  links: Link[];
  toc: Heading[];
  tree: Root;
};

type CodeData = { lines: Element[]; title: string | null };

type Inline =
  | Delete
  | Emphasis
  | LinkReference
  | MdHeading
  | MdLink
  | Paragraph
  | Strong
  | TableCell;

const INLINE: ReadonlySet<string> = new Set([
  "delete",
  "emphasis",
  "heading",
  "link",
  "linkReference",
  "paragraph",
  "strong",
  "tableCell",
]);

const RELEASES = new WeakMap<MdHeading, Release>();

const STEPS = new WeakMap<MdHeading, number>();

const HEADINGS = new WeakMap<MdHeading, Heading>();

const CODES = new WeakMap<Code, CodeData>();

const GLUED = new WeakSet<Nodes>();

const CONTAINERS: ReadonlySet<string> = new Set([
  "fields",
  "rows",
  "steps",
  "tab",
  "tabs",
  "tiers",
]);

const LEAVES: ReadonlySet<string> = new Set(["figure"]);

const FIGURES: ReadonlySet<string> = new Set(["page-mock"]);

const TIERS: ReadonlySet<string> = new Set(["certain", "improve", "review"]);

const VERSION = /^\d+\.\d+\.\d+\S*$/u;

const DAY = /^[A-Z][a-z]+ \d{1,2}, \d{4}$/u;

const TITLE =
  /(?:^|\s)title=(?:"(?<double>[^"]*)"|'(?<single>[^']*)'|(?<bare>\S+))/u;

const STICKY = /^[.,;:!?)\]'’”]+/u;

const PROCESSOR = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkDirective);

const fail = (file: string, node: Nodes, message: string): never => {
  throw new Error(`${file}:${node.position?.start.line ?? 0}: ${message}`);
};

const sourceOf = (node: Nodes, markdown: string): string => {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;

  return start === undefined || end === undefined
    ? toString(node)
    : markdown.slice(start, end);
};

const restoreText = (tree: Root, markdown: string): void => {
  visit(tree, (node, index, parent) => {
    if (parent === undefined || index === undefined) {
      return;
    }

    if (node.type === "textDirective") {
      parent.children.splice(index, 1, {
        type: "text",
        value: sourceOf(node, markdown),
      } as Text);
    }

    if (node.type === "leafDirective" && !LEAVES.has(node.name)) {
      parent.children.splice(index, 1, {
        children: [{ type: "text", value: sourceOf(node, markdown) }],
        type: "paragraph",
      } as Paragraph);
    }
  });
};

const mergeText = (tree: Root): void => {
  visit(tree, (node) => {
    if (!("children" in node)) {
      return;
    }

    const kids = (node as Parent).children;

    for (let index = kids.length - 1; index > 0; index -= 1) {
      const kid = kids[index];
      const before = kids[index - 1];

      if (kid?.type === "text" && before?.type === "text") {
        before.value += kid.value;
        kids.splice(index, 1);
      }
    }
  });
};

const validate = (tree: Root, file: string): void => {
  visit(tree, (node) => {
    if (node.type === "html") {
      fail(file, node, "raw HTML is not allowed");
    }

    if (node.type === "heading" && (node.depth === 1 || node.depth > 3)) {
      fail(file, node, `heading level ${node.depth} is not allowed`);
    }

    if (node.type === "code" && langOf(node.lang) === null) {
      fail(
        file,
        node,
        `code fence needs a known language, got "${node.lang ?? ""}"`
      );
    }

    if (node.type === "containerDirective" && !CONTAINERS.has(node.name)) {
      fail(file, node, `unknown directive :::${node.name}`);
    }

    if (node.type === "leafDirective") {
      if (!LEAVES.has(node.name)) {
        fail(file, node, `unknown directive ::${node.name}`);
      }

      const name = node.attributes?.name ?? "";

      if (!FIGURES.has(name)) {
        fail(file, node, `unknown figure "${name}"`);
      }

      if ((node.attributes?.alt ?? "") === "") {
        fail(file, node, "figure needs alt text");
      }
    }
  });
};

const isoOf = (day: string): string => {
  const time = Date.parse(`${day} UTC`);

  return Number.isNaN(time) ? "" : new Date(time).toISOString().slice(0, 10);
};

const markReleases = (tree: Root): void => {
  const kids = tree.children;

  for (let index = kids.length - 2; index >= 0; index -= 1) {
    const head = kids[index];
    const next = kids[index + 1];

    if (
      head?.type !== "heading" ||
      head.depth !== 2 ||
      next?.type !== "paragraph"
    ) {
      continue;
    }

    const version = toString(head);
    const day = toString(next);

    if (VERSION.test(version) && DAY.test(day)) {
      const release: Release = { date: isoOf(day), day, version };

      RELEASES.set(head, release);
      kids.splice(index + 1, 1);
    }
  }
};

const releaseOf = (node: MdHeading): Release | null =>
  RELEASES.get(node) ?? null;

const numberSteps = (tree: Root): void => {
  visit(tree, "containerDirective", (node: ContainerDirective) => {
    if (node.name !== "steps") {
      return;
    }

    let step = 0;

    for (const kid of node.children) {
      if (kid.type === "heading" && kid.depth === 2) {
        step += 1;
        STEPS.set(kid, step);
      }
    }
  });
};

const stepOf = (node: MdHeading): number | null => STEPS.get(node) ?? null;

const COUNTED = /^(?<name>.*?)\s*\((?<count>\d+)\)$/u;

type Shape = { count: number | null; kind: Kind };

const shapes = (tree: Root): Map<MdHeading, Shape> => {
  const out = new Map<MdHeading, Shape>();
  const kids = tree.children;
  let part: MdHeading | null = null;

  for (const [index, node] of kids.entries()) {
    if (node.type !== "heading") {
      continue;
    }

    if (node.depth === 2) {
      part = node;
    }

    const table = kids[index + 1]?.type === "table" ? kids[index + 1] : null;

    if (table?.type === "table") {
      out.set(node, { count: table.children.length - 1, kind: "group" });

      if (node.depth === 3 && part !== null) {
        out.set(part, { count: null, kind: "part" });
      }
    }
  }

  return out;
};

const collectHeadings = (tree: Root): Heading[] => {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  const shape = shapes(tree);

  visit(tree, "heading", (node) => {
    if (node.depth !== 2 && node.depth !== 3) {
      return;
    }

    const { count, kind } = shape.get(node) ?? { count: null, kind: "plain" };
    const full = toString(node);
    const counted = COUNTED.exec(full)?.groups;
    const text =
      kind === "group" &&
      counted?.name !== undefined &&
      Number(counted.count) === count
        ? counted.name
        : full;
    const release = releaseOf(node);
    const id = slugger.slug(text);
    const heading: Heading = {
      count,
      depth: node.depth,
      id,
      kind,
      label: release?.version ?? text,
      release,
      step: stepOf(node),
      text,
    };

    HEADINGS.set(node, heading);
    headings.push(heading);
  });

  return headings;
};

const collectLinks = (tree: Root): Link[] => {
  const links: Link[] = [];

  visit(tree, (node) => {
    if (node.type === "link" || node.type === "definition") {
      links.push({ line: node.position?.start.line ?? 0, url: node.url });
    }
  });

  return links;
};

const nowrap = (code: InlineCode, sticky: string): Emphasis => {
  const node: Emphasis = {
    children: [code, { type: "text", value: sticky }],
    data: { hName: "span", hProperties: { className: ["whitespace-nowrap"] } },
    type: "emphasis",
  };

  GLUED.add(node);

  return node;
};

const isInline = (node: Nodes): node is Inline => INLINE.has(node.type);

const glue = (tree: Root): void => {
  visit(tree, (node) => {
    if (!isInline(node) || GLUED.has(node)) {
      return;
    }

    const kids: PhrasingContent[] = node.children;

    for (let index = kids.length - 2; index >= 0; index -= 1) {
      const code = kids[index];
      const next = kids[index + 1];

      if (code?.type !== "inlineCode" || next?.type !== "text") {
        continue;
      }

      const sticky = STICKY.exec(next.value)?.[0];

      if (sticky === undefined) {
        continue;
      }

      next.value = next.value.slice(sticky.length);

      kids.splice(
        index,
        2,
        nowrap(code, sticky),
        ...(next.value === "" ? [] : [next])
      );
    }
  });
};

const titleOf = (meta: string | null | undefined): string | null => {
  const match = TITLE.exec(meta ?? "")?.groups;

  return match?.double ?? match?.single ?? match?.bare ?? null;
};

const highlightAll = async (tree: Root): Promise<void> => {
  const codes: Code[] = [];

  visit(tree, "code", (node) => {
    codes.push(node);
  });

  await Promise.all(
    codes.map(async (node) => {
      const lang = langOf(node.lang) ?? "text";
      const data: CodeData = {
        lines: await highlight(node.value, lang),
        title: titleOf(node.meta),
      };

      CODES.set(node, data);
    })
  );
};

const parse = async (markdown: string, file: string): Promise<Parsed> => {
  const tree = PROCESSOR.parse(markdown);

  restoreText(tree, markdown);
  mergeText(tree);
  validate(tree, file);
  numberSteps(tree);
  markReleases(tree);

  const headings = collectHeadings(tree);
  const links = collectLinks(tree);

  glue(tree);
  await highlightAll(tree);

  return {
    headings,
    links,
    toc: headings.some((heading) => heading.kind === "group")
      ? headings.filter((heading) => heading.kind === "group")
      : headings.filter((heading) => heading.depth === 2),
    tree,
  };
};

const codeDataOf = (node: Code): CodeData =>
  CODES.get(node) ?? {
    lines: [],
    title: titleOf(node.meta),
  };

const headingOf = (node: MdHeading): Heading | null =>
  HEADINGS.get(node) ?? null;

export type { CodeData, Heading, Kind, Link, Parsed, Release };
export { PROCESSOR, TIERS, codeDataOf, headingOf, parse, restoreText, titleOf };
