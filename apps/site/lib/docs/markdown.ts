import type { Heading, Nodes, Parent, Root, RootContent } from "mdast";
import type { ContainerDirective } from "mdast-util-directive";
import { gfmToMarkdown } from "mdast-util-gfm";
import { toMarkdown } from "mdast-util-to-markdown";
import { visit } from "unist-util-visit";

import { HOME } from "../../content/nav";
import { SITE_URL } from "./pages";
import { PROCESSOR, restoreText } from "./parse";

type Twin = {
  description: string;
  markdown: string;
  slug: string;
  title: string;
};

const LLMS = `The index of these docs for agents is at ${SITE_URL}/llms.txt.`;

const absolute = (url: string, slug: string): string => {
  if (/^[a-z]+:/iu.test(url)) {
    return url;
  }

  const [path = "", hash = ""] = url.split("#", 2);
  const fragment = hash === "" ? "" : `#${hash}`;
  const page = path === "" ? `/docs/${slug}` : path;

  if (page === "/docs" || page === `/docs/${HOME}`) {
    return `${SITE_URL}/docs.md${fragment}`;
  }

  if (page.startsWith("/docs/")) {
    return `${SITE_URL}${page}.md${fragment}`;
  }

  return `${SITE_URL}${page}${fragment}`;
};

const flatten = (node: ContainerDirective): RootContent[] => {
  switch (node.name) {
    case "steps": {
      let step = 0;

      return node.children.map((kid) => {
        if (kid.type === "heading" && kid.depth === 2) {
          step += 1;

          return {
            ...kid,
            children: [
              { type: "text", value: `${String(step).padStart(2, "0")} ` },
              ...kid.children,
            ],
          } satisfies Heading;
        }

        return kid;
      });
    }

    case "tabs": {
      return node.children.flatMap((kid): RootContent[] =>
        kid.type === "containerDirective"
          ? [
              {
                children: [
                  {
                    children: [
                      { type: "text", value: kid.attributes?.label ?? "" },
                    ],
                    type: "strong",
                  },
                ],
                type: "paragraph",
              },
              ...kid.children,
            ]
          : [kid]
      );
    }

    default: {
      return node.children;
    }
  }
};

const unwrap = (node: Parent): void => {
  node.children = node.children.flatMap((kid): RootContent[] => {
    if (kid.type === "containerDirective") {
      const inner: Root = { children: flatten(kid), type: "root" };

      unwrap(inner);

      return inner.children;
    }

    if (kid.type === "leafDirective") {
      return [
        {
          children: [{ type: "text", value: kid.attributes?.alt ?? "" }],
          type: "paragraph",
        },
      ];
    }

    if ("children" in kid) {
      unwrap(kid);
    }

    return [kid];
  });
};

const relink = (tree: Root, slug: string): void => {
  visit(tree, (node: Nodes) => {
    if (node.type === "link" || node.type === "definition") {
      node.url = absolute(node.url, slug);
    }
  });
};

const bodyOf = (markdown: string, slug: string): string => {
  const tree = PROCESSOR.parse(markdown);

  restoreText(tree, markdown);
  unwrap(tree);
  relink(tree, slug);

  return toMarkdown(tree, {
    bullet: "-",
    emphasis: "_",
    extensions: [gfmToMarkdown()],
    fences: true,
    rule: "-",
  });
};

const twinOf = ({ description, markdown, slug, title }: Twin): string =>
  `# ${title}\n\n> ${description}\n\n${LLMS}\n\n${bodyOf(markdown, slug)}`;

export { LLMS, absolute, bodyOf, twinOf };
