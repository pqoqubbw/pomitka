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

const isPage = (el: Element): boolean =>
  el === DOC.documentElement(document) || el === DOC.body(document);

const sealed = (css: string): string =>
  `all:initial !important;direction:ltr !important;unicode-bidi:normal !important;${css
    .split(";")
    .filter((rule) => rule.trim() !== "")
    .map((rule) => `${rule.replace("!important", "").trim()} !important;`)
    .join("")}`;

export type { Attrs, Child };
export { h, isPage, sealed };
