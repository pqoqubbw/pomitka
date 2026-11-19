import { DOC } from "../core/doc";

type Attrs = Record<string, string | boolean | undefined>;

type Child = Node | string | null | undefined | false;

const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] => {
  const node = DOC.createTag(document, tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (value === true) {
      node.setAttribute(key, "");
    } else if (typeof value === "string") {
      node.setAttribute(key, value);
    }
  }

  for (const child of children) {
    if (typeof child === "string") {
      node.append(DOC.createTextNode(document, child));
    } else if (child instanceof Node) {
      node.append(child);
    }
  }

  return node;
};

export type { Attrs, Child };
export { h };
