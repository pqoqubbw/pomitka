import type { RuleContext } from "../types";
import { cssIndexOf, matchingIn, safeMatches, viewOf } from "./css-index";
import type { CssEntry } from "./css-index";
import { DOC } from "./doc";
import { closestOf, flatParentOf, hasAttrOf, matchesOf } from "./el";

const HOVER = /:hover\b/iu;

const NEGATED = /:not\((?:[^()]|\([^()]*\))*\)/giu;

const EVERY_HOVER = /:hover\b/giu;

const HOVER_NAMED =
  /\.(?:[\w-]|\\.)*hover(?:[\w-]|\\.)*|\[[^\]]*hover[^\]]*\]/giu;

const NEVER = ":not(*)";

const RESTING = new WeakMap<CssEntry, string>();

const PSEUDO_ELEMENT = /::?(?:before|after)\s*$/iu;

const HOVERABLE =
  'a[href], button, label, summary, input, select, textarea, [tabindex], [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"]';

const SCRIPTED = ["data-hover", "data-hovered", "data-highlighted"] as const;

const COLORLESS =
  /^(?:z-index|cursor|will-change|touch-action|pointer-events|(?:-webkit-)?user-select|transition-.+|text-decoration-.+|text-underline-.+)$/u;

const recolors = ({ style }: CssEntry): boolean =>
  style === null || [...style].some((name) => !COLORLESS.test(name));

const hoverEntry = (entry: CssEntry): boolean =>
  HOVER.test(entry.selector.replace(NEGATED, "")) && recolors(entry);

const liveSelector = (entry: CssEntry): string =>
  entry.selector.replace(PSEUDO_ELEMENT, "");

const negatesHover = (entry: CssEntry): boolean =>
  (entry.selector.match(NEGATED) ?? []).some((part) => HOVER.test(part));

const restingOf = (entry: CssEntry): string => {
  const known = RESTING.get(entry);

  if (known !== undefined) {
    return known;
  }

  const resting = liveSelector(entry)
    .replace(EVERY_HOVER, NEVER)
    .replace(HOVER_NAMED, NEVER);

  RESTING.set(entry, resting);

  return resting;
};

const hoverDriven = (el: Element, entry: CssEntry): boolean =>
  safeMatches(el, liveSelector(entry)) === true &&
  (negatesHover(entry) || safeMatches(el, restingOf(entry)) !== true);

const scripted = (el: Element): boolean =>
  SCRIPTED.some((name) => hasAttrOf(el, name));

const indexOf = (ctx: RuleContext): ReturnType<typeof cssIndexOf> =>
  cssIndexOf(DOC.documentElement(ctx.doc), ctx);

const styledNow = (el: Element, ctx: RuleContext): boolean => {
  const view = viewOf(indexOf(ctx), "hover", hoverEntry);

  if (view.size === 0) {
    return false;
  }

  const { hits, unsure } = matchingIn(el, view);

  return [...hits, ...unsure].some((entry) => hoverDriven(el, entry));
};

const fallback = (el: Element): boolean => {
  const control = closestOf(el, HOVERABLE);

  return control !== null && matchesOf(control, ":hover");
};

const hoverAny = (doc: Document): boolean => {
  const html = DOC.documentElement(doc);

  return DOC.compatMode(doc) === "CSS1Compat" && html !== null
    ? matchesOf(html, ":hover")
    : DOC.querySelector(doc, ":hover") !== null;
};

const taintOf = (node: Element, ctx: RuleContext): boolean => {
  const memo = ctx.slice("hover:taint", () => new Map<Element, boolean>());
  const known = memo.get(node);

  if (known !== undefined) {
    return known;
  }

  const value = scripted(node) || styledNow(node, ctx);

  memo.set(node, value);

  return value;
};

const taintedNow = (el: Element, ctx: RuleContext): boolean => {
  const anything = ctx.slice("hover:any", () => hoverAny(ctx.doc));

  if (!anything) {
    return false;
  }

  if (
    !indexOf(ctx).complete ||
    Node.prototype.getRootNode.call(el) !== ctx.doc
  ) {
    return fallback(el);
  }

  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    if (node === DOC.body(ctx.doc)) {
      return false;
    }

    if (taintOf(node, ctx)) {
      return true;
    }
  }

  return false;
};

const hoverTainted = (el: Element, ctx: RuleContext): boolean => {
  try {
    return taintedNow(el, ctx);
  } catch {
    return false;
  }
};

export { hoverTainted };
