import type { RuleContext } from "../types";
import { DOC } from "./doc";

type Root = Document | ShadowRoot;

const isRoot = (node: Node): node is Root =>
  node.nodeType === Node.DOCUMENT_NODE ||
  node.nodeType === Node.DOCUMENT_FRAGMENT_NODE;

const isShadow = (root: Root): root is ShadowRoot =>
  root.nodeType === Node.DOCUMENT_FRAGMENT_NODE;

const selectIn = <E extends Element = Element>(root: Root, what: string): E[] =>
  isShadow(root)
    ? [...root.querySelectorAll<E>(what)]
    : [...DOC.querySelectorAll<E>(root, what)];

const pageRoots = (ctx: RuleContext): ReadonlySet<Node> =>
  ctx.pass("roots:page", () => {
    const roots = new Set<Root>([ctx.doc]);

    for (const root of roots) {
      for (const el of selectIn(root, "*")) {
        const shadow = ctx.shadowRootOf(el);

        if (shadow !== null) {
          roots.add(shadow);
        }
      }
    }

    return roots;
  });

const foundAcross = <T>(
  key: string,
  el: Element,
  ctx: RuleContext,
  find: (root: Root) => readonly T[]
): readonly T[] => {
  const known = ctx.pass(key, (): Map<Node, readonly T[]> => new Map());
  const roots = pageRoots(ctx);
  const own = el.getRootNode();
  const outside = !roots.has(own);
  const name = outside ? own : ctx.doc;
  let found = known.get(name);

  if (found === undefined) {
    found = [...roots, ...(outside ? [own] : [])]
      .filter(isRoot)
      .flatMap((root) => [...find(root)]);

    known.set(name, found);
  }

  return found;
};

const flatKids = (el: Element, ctx: RuleContext): readonly Element[] => {
  const kids =
    el instanceof HTMLSlotElement && el.assignedElements().length > 0
      ? el.assignedElements()
      : [...(ctx.shadowRootOf(el) ?? el).children];

  return kids.flatMap((kid) =>
    kid instanceof HTMLSlotElement ? flatKids(kid, ctx) : [kid]
  );
};

const flatInside = (top: Element, ctx: RuleContext): readonly Element[] => {
  if (pageRoots(ctx).size === 1) {
    return [...top.querySelectorAll("*")];
  }

  const inside = [...flatKids(top, ctx)];

  for (const el of inside) {
    inside.push(...flatKids(el, ctx));
  }

  return inside;
};

const ownLetters = (el: Element): string =>
  [...el.childNodes]
    .map((node) => (node instanceof Text ? node.data : ""))
    .join("");

const flatText = (top: Element, ctx: RuleContext): string =>
  pageRoots(ctx).size === 1
    ? (top.textContent ?? "")
    : [top, ...flatInside(top, ctx)].map(ownLetters).join(" ");

export { selectIn, flatInside, flatKids, flatText, foundAcross };
