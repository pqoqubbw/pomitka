import type { RuleContext } from "../types";
import { DOC } from "./doc";
import { rootNodeOf } from "./el";
import { paintsBox } from "./fills";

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
  const own = rootNodeOf(el);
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

const flatNodes = (el: Element, ctx: RuleContext): readonly Node[] => {
  const given = el instanceof HTMLSlotElement ? el.assignedNodes() : [];

  return given.length > 0
    ? given
    : [...(ctx.shadowRootOf(el) ?? el).childNodes];
};

const flatWords = (el: Element, ctx: RuleContext): string =>
  flatNodes(el, ctx)
    .map((node) => (node instanceof Text ? node.data : ""))
    .join("");

const drawsPseudo = (el: Element): boolean =>
  ["::before", "::after"].some((pseudo) => {
    const style = getComputedStyle(el, pseudo);

    return (
      !["none", "normal"].includes(style.content) &&
      style.display !== "none" &&
      (style.content !== '""' ||
        style.outlineStyle !== "none" ||
        paintsBox(style))
    );
  });

const isPassing = (el: Element, ctx: RuleContext): boolean =>
  getComputedStyle(el).display === "contents" &&
  flatWords(el, ctx).trim() === "" &&
  !drawsPseudo(el);

const isElement = (node: Node): node is Element =>
  node.nodeType === Node.ELEMENT_NODE;

const kidsOf = (el: Element, ctx: RuleContext): readonly Element[] =>
  flatNodes(el, ctx).filter(isElement);

const flatKids = (el: Element, ctx: RuleContext): readonly Element[] =>
  kidsOf(el, ctx).flatMap((kid) =>
    isPassing(kid, ctx) ? flatKids(kid, ctx) : [kid]
  );

const flatInside = (top: Element, ctx: RuleContext): readonly Element[] => {
  if (pageRoots(ctx).size === 1) {
    return [...top.querySelectorAll("*")];
  }

  const inside = [...kidsOf(top, ctx)];

  for (const el of inside) {
    inside.push(...kidsOf(el, ctx));
  }

  return inside;
};

const flatText = (top: Element, ctx: RuleContext): string =>
  pageRoots(ctx).size === 1
    ? (top.textContent ?? "")
    : [top, ...flatInside(top, ctx)].map((el) => flatWords(el, ctx)).join(" ");

export {
  flatInside,
  flatKids,
  flatNodes,
  flatText,
  flatWords,
  foundAcross,
  selectIn,
};
