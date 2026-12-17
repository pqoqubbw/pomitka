import type {
  Element,
  ElementContent,
  Nodes as HastNodes,
  Root as HastRoot,
} from "hast";
import type {
  Code,
  Heading as MdHeading,
  List,
  ListItem,
  Nodes,
  Paragraph,
  PhrasingContent,
  Root,
} from "mdast";
import type { ContainerDirective, LeafDirective } from "mdast-util-directive";
import { toHast } from "mdast-util-to-hast";
import type { Handler, State } from "mdast-util-to-hast";

import { TIERS, codeDataOf, headingOf } from "./parse";

const FILE_TITLE = /[./]/u;

const DEFAULT = /^\s*default\b/u;

const el = (
  tagName: string,
  properties: Element["properties"],
  children: ElementContent[] = []
): Element => ({ children, properties, tagName, type: "element" });

const text = (value: string): ElementContent => ({ type: "text", value });

const fail = (node: Nodes, message: string): never => {
  throw new Error(`line ${node.position?.start.line ?? 0}: ${message}`);
};

const inline = (state: State, children: PhrasingContent[]): ElementContent[] =>
  state.all({ children, type: "paragraph" });

const heading: Handler = (state, node: MdHeading) => {
  const info = headingOf(node);
  const tag = `h${node.depth}`;

  if (info === null) {
    return el(tag, {}, state.all(node));
  }

  if (info.release !== null) {
    return el(tag, { className: ["heading", "release"], id: info.id }, [
      el("span", { className: ["release-version"] }, [
        text(info.release.version),
      ]),
      text(" "),
      el("time", { className: ["release-date"], dateTime: info.release.date }, [
        text(info.release.day),
      ]),
    ]);
  }

  const body = el("span", { className: ["heading-text"] }, state.all(node));

  if (info.step !== null) {
    return el(tag, { className: ["heading", "step"], id: info.id }, [
      el("span", { className: ["step-number"] }, [
        text(String(info.step).padStart(2, "0")),
      ]),
      text(" "),
      body,
    ]);
  }

  if (info.kind === "group") {
    return el(tag, { className: ["heading"], id: info.id }, [
      el("span", { className: ["heading-text"] }, [text(info.text)]),
      text(" "),
      el("span", { className: ["heading-count"] }, [
        text(String(info.count ?? 0)),
      ]),
    ]);
  }

  if (info.kind === "part") {
    return el(tag, { className: ["part"], id: info.id }, state.all(node));
  }

  if (node.depth === 3) {
    return el(tag, { className: ["sub"], id: info.id }, state.all(node));
  }

  return el(tag, { className: ["heading"], id: info.id }, [body]);
};

const copy = (): Element => el("docs-copy", {});

const pre = (node: Code): Element =>
  el("pre", {}, [
    el(
      "code",
      {},
      codeDataOf(node).lines.flatMap((line, index) =>
        index === 0 ? [line] : [text("\n"), line]
      )
    ),
  ]);

const titleKind = (title: string): string =>
  FILE_TITLE.test(title) ? "file" : "label";

const code: Handler = (_state, node: Code) => {
  const { title } = codeDataOf(node);
  const lines = node.value.split("\n").length;

  if (title === null) {
    return el(
      "div",
      { className: ["code"], dataLines: lines === 1 ? "one" : "many" },
      [
        el("div", { className: ["code-panel", "code-solo"] }, [
          pre(node),
          copy(),
        ]),
      ]
    );
  }

  return el("div", { className: ["code"], dataLines: "many" }, [
    el("div", { className: ["code-bar"] }, [
      el("span", { className: ["code-title"], dataKind: titleKind(title) }, [
        text(title),
      ]),
      copy(),
    ]),
    el("div", { className: ["code-panel"] }, [pre(node)]),
  ]);
};

const onlyList = (node: ContainerDirective): List => {
  const [list, ...rest] = node.children;

  if (list?.type !== "list" || rest.length > 0) {
    return fail(node, `:::${node.name} must hold exactly one list`);
  }

  return list;
};

type Head = {
  arg: PhrasingContent[] | null;
  fallback: PhrasingContent[] | null;
  name: PhrasingContent[];
  rest: PhrasingContent[];
  term: boolean;
};

const trimStart = (nodes: PhrasingContent[]): PhrasingContent[] => {
  const [first, ...rest] = nodes;

  if (first?.type !== "text") {
    return nodes;
  }

  const value = first.value.replace(/^[\s:–—-]+/u, "");

  return value === "" ? rest : [{ ...first, value }, ...rest];
};

const splitHead = (paragraph: Paragraph): Head => {
  const kids = paragraph.children;
  const [first] = kids;

  if (first?.type !== "inlineCode") {
    return { arg: null, fallback: null, name: kids, rest: [], term: true };
  }

  let index = 1;
  let arg: PhrasingContent[] | null = null;
  const space = kids[index];
  const second = kids[index + 1];

  if (
    space?.type === "text" &&
    space.value.trim() === "" &&
    second?.type === "inlineCode"
  ) {
    arg = [second];
    index += 2;
  }

  const tail = trimStart(kids.slice(index));
  const [lead] = tail;

  if (lead?.type === "text" && DEFAULT.test(lead.value)) {
    return { arg, fallback: tail, name: [first], rest: [], term: false };
  }

  return { arg, fallback: null, name: [first], rest: tail, term: false };
};

const itemParts = (
  item: ListItem
): { body: ListItem["children"]; head: Head } => {
  const [first, ...body] = item.children;

  if (first?.type !== "paragraph") {
    return fail(item, "a row must start with a paragraph");
  }

  return { body, head: splitHead(first) };
};

const defRow = (state: State, item: ListItem, tier: boolean): Element => {
  const { body, head } = itemParts(item);
  const tierName =
    head.name[0]?.type === "inlineCode" ? head.name[0].value : "";

  if (tier && !TIERS.has(tierName)) {
    fail(
      item,
      `a :::tiers row must start with certain, review or improve, got "${tierName}"`
    );
  }

  const parts: ElementContent[] = [];

  if (tier) {
    parts.push(
      el("span", {
        ariaHidden: "true",
        className: ["swatch"],
        dataTier: tierName,
      })
    );
  }

  if (head.term) {
    parts.push(
      el("span", { className: ["def-term"] }, inline(state, head.name))
    );
  } else {
    parts.push(
      el("span", { className: ["def-name"] }, [
        text(head.name[0]?.type === "inlineCode" ? head.name[0].value : ""),
      ])
    );
  }

  if (head.arg !== null) {
    parts.push(
      text(" "),
      el("span", { className: ["def-arg"] }, [
        text(head.arg[0]?.type === "inlineCode" ? head.arg[0].value : ""),
      ])
    );
  }

  if (head.fallback !== null) {
    parts.push(
      text(" "),
      el("span", { className: ["def-default"] }, inline(state, head.fallback))
    );
  }

  const description: ElementContent[] = [
    ...(head.rest.length > 0 ? [el("p", {}, inline(state, head.rest))] : []),
    ...state.all({ children: body, type: "listItem", spread: true }),
  ];

  return el("div", { className: ["def-row"] }, [
    el("dt", { className: ["def-head"] }, parts),
    el("dd", { className: ["def-body"] }, description),
  ]);
};

const listItems = (list: List): ListItem[] => list.children;

const fields = (
  state: State,
  node: ContainerDirective,
  tier: boolean
): Element =>
  el(
    "dl",
    { className: ["defs", ...(tier ? ["tiers"] : [])] },
    listItems(onlyList(node)).map((item) => defRow(state, item, tier))
  );

const rows = (state: State, node: ContainerDirective): Element =>
  el(
    "ul",
    { className: ["rows"] },
    listItems(onlyList(node)).map((item) =>
      el("li", { className: ["row"] }, state.all({ ...item, spread: true }))
    )
  );

const tabs = (state: State, node: ContainerDirective): Element => {
  const panels = node.children.map((kid) => {
    if (kid.type !== "containerDirective" || kid.name !== "tab") {
      return fail(node, ":::tabs holds only ::::tab blocks");
    }

    const label = kid.attributes?.label ?? "";

    if (label === "") {
      return fail(kid, "a tab needs a label");
    }

    const [first, ...rest] = kid.children;

    if (first?.type !== "code") {
      return fail(kid, "a tab starts with a code block");
    }

    return { code: first, label, rest, title: codeDataOf(first).title ?? "" };
  });

  return el(
    "docs-tabs",
    {
      labels: JSON.stringify(panels.map((panel) => panel.label)),
      titles: JSON.stringify(panels.map((panel) => panel.title)),
    },
    panels.map((panel) =>
      el("div", { className: ["tab-body"] }, [
        el("div", { className: ["tab-code"] }, [
          el("div", { className: ["code-panel"] }, [pre(panel.code)]),
        ]),
        ...state.all({ children: panel.rest, type: "blockquote" }),
      ])
    )
  );
};

const container: Handler = (state, node: ContainerDirective) => {
  switch (node.name) {
    case "steps": {
      return state.all(node);
    }

    case "fields": {
      return fields(state, node, false);
    }

    case "tiers": {
      return fields(state, node, true);
    }

    case "rows": {
      return rows(state, node);
    }

    case "tabs": {
      return tabs(state, node);
    }

    default: {
      return fail(node, `:::${node.name} is not allowed here`);
    }
  }
};

const leaf: Handler = (_state, node: LeafDirective) =>
  el("docs-figure", {
    alt: node.attributes?.alt ?? "",
    name: node.attributes?.name ?? "",
  });

const isHeading = (node: ElementContent, tag: string): node is Element =>
  node.type === "element" && node.tagName === tag;

const rowCount = (body: ElementContent[]): number | null => {
  const blocks = body.filter((node) => node.type === "element");
  const [only] = blocks;

  if (blocks.length !== 1 || only?.tagName !== "table") {
    return null;
  }

  const tbody = only.children.find(
    (kid): kid is Element => kid.type === "element" && kid.tagName === "tbody"
  );

  return tbody?.children.filter((kid) => kid.type === "element").length ?? 0;
};

const subgroups = (body: ElementContent[]): ElementContent[] => {
  const out: ElementContent[] = [];
  let group: Element | null = null;

  for (const node of body) {
    if (isHeading(node, "h3")) {
      group = el("div", { className: ["subgroup"] }, [node]);
      out.push(group);
    } else if (group === null || node.type === "text") {
      if (node.type !== "text" || node.value.trim() !== "") {
        out.push(node);
      }
    } else {
      group.children.push(node);
    }
  }

  return out;
};

const classesOf = (node: Element | null): string[] => {
  const value = node?.properties.className;

  return Array.isArray(value) ? value.map(String) : [];
};

const NONE = "—";

const textOf = (node: ElementContent): string => {
  if (node.type === "text") {
    return node.value;
  }

  return node.type === "element" ? node.children.map(textOf).join("") : "";
};

const visitCells = (node: Element): void => {
  for (const kid of node.children) {
    if (kid.type !== "element") {
      continue;
    }

    if (kid.tagName === "td" && textOf(kid).trim() === NONE) {
      kid.properties.className = ["none"];
    }

    visitCells(kid);
  }
};

const markGroupTable = (body: ElementContent[]): void => {
  const table = body.find((node): node is Element => isHeading(node, "table"));

  if (table === undefined) {
    return;
  }

  table.properties.className = ["group-table"];

  visitCells(table);
};

const section = (head: Element | null, body: ElementContent[]): Element => {
  const kinds = classesOf(head);
  const table = head !== null && rowCount(body) !== null;
  const grouped = head?.tagName === "h3" || table;
  const tight = grouped || kinds.includes("release");

  if (table) {
    markGroupTable(body);
  }

  if (kinds.includes("release")) {
    for (const node of body) {
      if (isHeading(node, "ul")) {
        node.properties.className = ["rows"];

        for (const item of node.children) {
          if (item.type === "element") {
            item.properties.className = ["row"];
          }
        }
      }
    }
  }

  return el(
    head === null ? "div" : "section",
    {
      ...(head === null ? {} : { ariaLabelledby: String(head.properties.id) }),
      className: [
        "section",
        ...(tight ? ["tight"] : []),
        ...(kinds.includes("part") ? ["part-section"] : []),
      ],
    },
    [...(head === null ? [] : [head]), ...subgroups(body)]
  );
};

const sectionize = (root: HastRoot): HastRoot => {
  const sections: Element[] = [];
  let head: Element | null = null;
  let body: ElementContent[] = [];

  const flush = (): void => {
    if (head !== null || body.some((node) => node.type === "element")) {
      sections.push(section(head, body));
    }
  };

  for (const node of root.children) {
    if (node.type === "doctype") {
      continue;
    }

    if (
      isHeading(node, "h2") ||
      (isHeading(node, "h3") && classesOf(node).includes("heading"))
    ) {
      flush();
      head = node;
      body = [];
    } else {
      body.push(node);
    }
  }

  flush();

  return { children: sections, type: "root" };
};

const rooted = (node: HastNodes): HastRoot =>
  node.type === "root" ? node : { children: [node], type: "root" };

const hastOf = (tree: Root): HastRoot =>
  sectionize(
    rooted(
      toHast(tree, {
        handlers: {
          code,
          containerDirective: container,
          heading,
          leafDirective: leaf,
        },
      })
    )
  );

export { hastOf };
