import { DOC } from "./doc";
import { attrOf } from "./el";
import { indexIn } from "./epoch";

type IdRoot = Document | ShadowRoot;

const WHITESPACE = /[\t\n\f\r ]+/u;

const tokensOf = (el: Element, attribute: string): string[] => [
  ...new Set(
    (attrOf(el, attribute) ?? "").split(WHITESPACE).filter((id) => id !== "")
  ),
];

const rootOf = (el: Element): IdRoot | null => {
  const root = el.getRootNode();

  return root instanceof Document || root instanceof ShadowRoot ? root : null;
};

const queryAll = (root: IdRoot, selector: string): NodeListOf<Element> =>
  root instanceof Document
    ? DOC.querySelectorAll(root, selector)
    : root.querySelectorAll(selector);

const idCounts = (root: IdRoot): Map<string, number> =>
  indexIn("ids:counts", root, () => {
    const counts = new Map<string, number>();

    for (const node of queryAll(root, "[id]")) {
      const id = attrOf(node, "id") ?? "";

      counts.set(id, (counts.get(id) ?? 0) + 1);
    }

    return counts;
  });

const ownersById = (root: IdRoot): Map<string, Element[]> =>
  indexIn("ids:owners", root, () => {
    const owners = new Map<string, Element[]>();

    for (const owner of queryAll(root, "[aria-owns]")) {
      for (const id of tokensOf(owner, "aria-owns")) {
        const list = owners.get(id);

        if (list) {
          list.push(owner);
        } else {
          owners.set(id, [owner]);
        }
      }
    }

    return owners;
  });

const uniqueTarget = (root: IdRoot, id: string): Element | null => {
  if ((idCounts(root).get(id) ?? 0) !== 1) {
    return null;
  }

  const target =
    root instanceof Document
      ? DOC.getElementById(root, id)
      : root.querySelector(`#${id}`);

  return target !== null && attrOf(target, "id") === id ? target : null;
};

export type { IdRoot };
export { idCounts, ownersById, rootOf, tokensOf, uniqueTarget };
