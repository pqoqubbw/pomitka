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

type Kind = "heading" | "release" | "part" | "sub";

const KIND = new WeakMap<Element, Kind>();

const ROW_LISTS = new WeakSet<Element>();

const SUBGROUPS = new WeakSet<Element>();

const FILE_TITLE = /[./]/u;

const DEFAULT = /^\s*default\b/u;

const el = (
  tagName: string,
  properties: Element["properties"],
  children: ElementContent[] = []
): Element => ({ children, properties, tagName, type: "element" });

const cx = (classes: string): string[] => classes.split(" ");

const kinded = (kind: Kind, node: Element): Element => {
  KIND.set(node, kind);

  return node;
};

const headed = (tag: string, id: string, children: ElementContent[]): Element =>
  kinded(
    "heading",
    el(
      tag,
      {
        className: cx(
          "flex items-center gap-3 text-16 font-semibold text-fg after:h-px after:flex-1 after:bg-border"
        ),
        id,
      },
      children
    )
  );

const number = (value: string): Element =>
  el(
    "span",
    {
      className: cx(
        "flex-none font-mono text-13 font-regular tracking-0 text-fg-subtle"
      ),
    },
    [text(value)]
  );

const rowClasses = (tight: boolean): string[] =>
  tight
    ? cx("border-b border-border py-3")
    : cx("border-b border-border py-3.5");

const swatchOf = (tier: string): string[] => {
  if (tier === "certain") {
    return cx("[box-shadow:inset_0_0_0_1.5px_var(--color-fix)]");
  }

  return tier === "review"
    ? cx("[box-shadow:inset_0_0_0_1.5px_var(--color-review)]")
    : cx("[box-shadow:inset_0_0_0_1.5px_var(--color-improve)]");
};

const block = (padding: string, children: ElementContent[]): Element =>
  el(
    "div",
    {
      className: [
        ...cx("flex min-w-0 flex-col rounded-[11px] bg-bg-subtle"),
        ...cx(padding),
      ],
      dataCode: "",
    },
    children
  );

const panel = (
  layout: string,
  children: ElementContent[],
  properties: Element["properties"] = {}
): Element =>
  el(
    "div",
    {
      ...properties,
      className: [
        ...cx(
          "min-w-0 rounded-[7.5px] bg-bg [box-shadow:inset_0_0_0_1px_var(--color-shadow),0_1px_2px_var(--color-shadow)]"
        ),
        ...cx(layout),
      ],
    },
    children
  );

const kindOf = (node: Element | null): Kind | undefined =>
  node === null ? undefined : KIND.get(node);

const titled = (node: Element | null): boolean => {
  const kind = kindOf(node);

  return kind === "heading" || kind === "release";
};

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
    return kinded(
      "release",
      el(
        tag,
        {
          className: cx(
            "flex items-baseline gap-3 text-16 font-semibold text-fg after:h-px after:flex-1 after:self-center after:bg-border"
          ),
          id: info.id,
        },
        [
          el(
            "span",
            { className: cx("font-mono font-regular tracking-0 text-fg") },
            [text(info.release.version)]
          ),
          text(" "),
          el(
            "time",
            {
              className: cx("text-13 font-regular text-fg-muted"),
              dateTime: info.release.date,
            },
            [text(info.release.day)]
          ),
        ]
      )
    );
  }

  const body = el("span", { className: ["min-w-0"] }, state.all(node));

  if (info.step !== null) {
    return headed(tag, info.id, [
      number(String(info.step).padStart(2, "0")),
      text(" "),
      body,
    ]);
  }

  if (info.kind === "group") {
    return headed(tag, info.id, [
      el("span", { className: ["min-w-0"] }, [text(info.text)]),
      text(" "),
      number(String(info.count ?? 0)),
    ]);
  }

  if (info.kind === "part") {
    return kinded(
      "part",
      el(
        tag,
        { className: cx("text-20 font-semibold text-fg"), id: info.id },
        state.all(node)
      )
    );
  }

  if (node.depth === 3) {
    return kinded(
      "sub",
      el(
        tag,
        { className: cx("text-13 font-medium text-fg-muted"), id: info.id },
        state.all(node)
      )
    );
  }

  return headed(tag, info.id, [body]);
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
    const one = lines === 1;

    return block("p-[3.5px]", [
      panel(
        one
          ? "flex min-h-10 items-center justify-between pr-[12.5px]"
          : "flex items-start justify-between py-[12.5px] pr-[12.5px]",
        [pre(node), copy()],
        { dataSolo: one ? "one" : "many" }
      ),
    ]);
  }

  return block("px-[3.5px] pb-[3.5px]", [
    el(
      "div",
      {
        className: cx(
          "flex h-10 flex-none items-center justify-between gap-3 px-[12.5px]"
        ),
      },
      [
        el(
          "span",
          {
            className:
              titleKind(title) === "file"
                ? cx("font-mono text-12 tracking-0 text-fg-muted")
                : cx("text-13 font-medium text-fg"),
          },
          [text(title)]
        ),
        copy(),
      ]
    ),
    panel("py-[12.5px]", [pre(node)]),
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
        className: [
          ...cx("my-0.5 h-4 w-7 flex-none self-center rounded-[5.5px]"),
          ...swatchOf(tierName),
        ],
      })
    );
  }

  if (head.term) {
    parts.push(
      el(
        "span",
        { className: cx("font-medium text-fg") },
        inline(state, head.name)
      )
    );
  } else {
    parts.push(
      el(
        "span",
        {
          className: cx(
            "font-mono text-13 leading-5 tracking-0 whitespace-pre-wrap text-fg"
          ),
        },
        [text(head.name[0]?.type === "inlineCode" ? head.name[0].value : "")]
      )
    );
  }

  if (head.arg !== null) {
    parts.push(
      text(" "),
      el(
        "span",
        {
          className: cx("font-mono text-13 leading-5 tracking-0 text-fg-muted"),
        },
        [text(head.arg[0]?.type === "inlineCode" ? head.arg[0].value : "")]
      )
    );
  }

  if (head.fallback !== null) {
    parts.push(
      text(" "),
      el(
        "span",
        {
          className: cx(
            "text-12 leading-5 tracking-0 text-fg-subtle [&_code]:[font-size:var(--text-12)]"
          ),
        },
        inline(state, head.fallback)
      )
    );
  }

  const description: ElementContent[] = [
    ...(head.rest.length > 0 ? [el("p", {}, inline(state, head.rest))] : []),
    ...state.all({ children: body, type: "listItem", spread: true }),
  ];

  return el(
    "div",
    {
      className: cx(
        "flex flex-col gap-1 border-b border-border py-3.5 first:border-t"
      ),
    },
    [
      el(
        "dt",
        { className: cx("flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5") },
        parts
      ),
      el(
        "dd",
        { className: cx("flex flex-col gap-2 empty:hidden") },
        description
      ),
    ]
  );
};

const listItems = (list: List): ListItem[] => list.children;

const fields = (
  state: State,
  node: ContainerDirective,
  tier: boolean
): Element =>
  el(
    "dl",
    {},
    listItems(onlyList(node)).map((item) => defRow(state, item, tier))
  );

const rowList = (list: Element): Element => {
  list.properties.className = ["block"];
  ROW_LISTS.add(list);

  for (const item of list.children) {
    if (item.type === "element") {
      item.properties.className = rowClasses(false);
    }
  }

  return list;
};

const rows = (state: State, node: ContainerDirective): Element =>
  rowList(
    el(
      "ul",
      {},
      listItems(onlyList(node)).map((item) =>
        el("li", {}, state.all({ ...item, spread: true }))
      )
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
      labels: JSON.stringify(panels.map((tab) => tab.label)),
      titles: JSON.stringify(panels.map((tab) => tab.title)),
    },
    panels.map((tab) =>
      el("div", { className: cx("flex flex-col gap-4") }, [
        el(
          "div",
          {
            className: cx(
              "rounded-b-[11px] bg-bg-subtle px-[3.5px] pb-[3.5px]"
            ),
          },
          [panel("py-[12.5px]", [pre(tab.code)])]
        ),
        ...state.all({ children: tab.rest, type: "blockquote" }),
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
      group = el("div", { className: cx("flex flex-col gap-2") }, [node]);
      SUBGROUPS.add(group);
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

const tighten = (body: ElementContent[]): void => {
  for (const node of body) {
    if (node.type === "element" && ROW_LISTS.has(node)) {
      for (const item of node.children) {
        if (item.type === "element") {
          item.properties.className = rowClasses(true);
        }
      }
    }
  }
};

const spaced = (children: ElementContent[]): ElementContent[] => {
  let previous: Element | null = null;

  for (const node of children) {
    if (node.type !== "element") {
      continue;
    }

    if (SUBGROUPS.has(node) && previous !== null && !titled(previous)) {
      node.properties.className = cx("mt-3 flex flex-col gap-2");
    }

    previous = node;
  }

  return children;
};

const gapOf = (head: Element | null, tight: boolean): string => {
  if (kindOf(head) === "part") {
    return "gap-3";
  }

  return tight ? "gap-2" : "gap-4";
};

const section = (head: Element | null, body: ElementContent[]): Element => {
  const release = kindOf(head) === "release";
  const table = head !== null && rowCount(body) !== null;
  const grouped = head?.tagName === "h3" || table;
  const tight = grouped || release;

  if (table) {
    markGroupTable(body);
  }

  if (release) {
    for (const node of body) {
      if (isHeading(node, "ul")) {
        rowList(node);
      }
    }
  }

  if (tight) {
    tighten(body);
  }

  return el(
    head === null ? "div" : "section",
    {
      ...(head === null ? {} : { ariaLabelledby: String(head.properties.id) }),
      className: cx(`flex min-w-0 flex-col ${gapOf(head, tight)}`),
    },
    spaced([...(head === null ? [] : [head]), ...subgroups(body)])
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

    if (isHeading(node, "h2") || (isHeading(node, "h3") && titled(node))) {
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
