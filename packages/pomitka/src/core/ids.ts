import { DOC } from "./doc";
import { attrOf, hasAttrOf, isDocumentNode } from "./el";
import { indexIn } from "./epoch";
import { isImitated } from "./shadow";
import { SPACE_RUN } from "./text";

type IdRoot = Document | ShadowRoot;

type IdLookup = Node & { getElementById?: (id: string) => Element | null };

const tokensOf = (el: Element, attribute: string): string[] => [
  ...new Set(
    (attrOf(el, attribute) ?? "").split(SPACE_RUN).filter((id) => id !== "")
  ),
];

const rootOf = (el: Element): IdRoot | null => {
  const root = el.getRootNode();

  return isDocumentNode(root) || root instanceof ShadowRoot ? root : null;
};

const queryAll = (root: IdRoot, selector: string): NodeListOf<Element> =>
  isDocumentNode(root)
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

const isIdLookup = (node: Node): node is IdLookup => "getElementById" in node;

const byIdIn = (root: Node, id: string): Element | null => {
  if (id === "") {
    return null;
  }

  if (isDocumentNode(root)) {
    return DOC.getElementById(root, id);
  }

  if (root instanceof ShadowRoot && isImitated(root)) {
    return root.querySelector(`#${CSS.escape(id)}`);
  }

  return isIdLookup(root) ? (root.getElementById?.(id) ?? null) : null;
};

const REFLECTED: Readonly<Record<string, string>> = {
  "aria-activedescendant": "ariaActiveDescendantElement",
  "aria-controls": "ariaControlsElements",
  "aria-describedby": "ariaDescribedByElements",
  "aria-details": "ariaDetailsElements",
  "aria-errormessage": "ariaErrorMessageElements",
  "aria-labelledby": "ariaLabelledByElements",
  "aria-owns": "ariaOwnsElements",
};

const setByScript = (el: Element, attribute: string): boolean =>
  hasAttrOf(el, attribute) && tokensOf(el, attribute).length === 0;

const reflectedOf = (el: Element, attribute: string): Element[] | null => {
  const property = REFLECTED[attribute];

  if (property === undefined || !(property in el)) {
    return null;
  }

  const value: unknown = Reflect.get(el, property);

  if (value instanceof Element) {
    return [value];
  }

  return Array.isArray(value)
    ? value.filter((item): item is Element => item instanceof Element)
    : [];
};

type Reflected = { owned: ReadonlySet<Element>; unknown: boolean };

const reflectedOwned = (root: IdRoot): Reflected =>
  indexIn("ids:reflected-owns", root, () => {
    const owned = new Set<Element>();
    let unknown = false;

    for (const owner of queryAll(root, "[aria-owns]")) {
      if (setByScript(owner, "aria-owns")) {
        const targets = reflectedOf(owner, "aria-owns");

        if (targets === null) {
          unknown = true;
        } else {
          for (const target of targets) {
            owned.add(target);
          }
        }
      }
    }

    return { owned, unknown };
  });

const uniqueTarget = (root: IdRoot, id: string): Element | null => {
  if ((idCounts(root).get(id) ?? 0) !== 1) {
    return null;
  }

  const target = byIdIn(root, id);

  return target !== null && attrOf(target, "id") === id ? target : null;
};

export type { IdRoot };
export {
  byIdIn,
  idCounts,
  ownersById,
  reflectedOf,
  reflectedOwned,
  rootOf,
  setByScript,
  tokensOf,
  uniqueTarget,
};
