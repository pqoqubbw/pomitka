import type { RuleContext } from "../types";
import { derived, flatSheet, sheetsFor } from "./css-rules";
import type { FlatSheet } from "./css-rules";
import { DOC } from "./doc";
import { attrOf, flatParentOf, matchesOf } from "./el";

type Dimmer = { names: readonly string[]; selector: string };

const VARIABLE = /var\(\s*(?<name>--[\w-]+)/gu;

const DIMMERS = new WeakMap<FlatSheet, readonly Dimmer[]>();

const dimmersIn = (sheet: CSSStyleSheet): readonly Dimmer[] => {
  const flat = flatSheet(sheet);

  return flat === null
    ? []
    : derived(DIMMERS, flat, () =>
        flat.items.flatMap(({ names, selector, style }) => {
          if (!names.includes("opacity")) {
            return [];
          }

          const used = [...style.opacity.matchAll(VARIABLE)].flatMap(
            ({ groups }) => groups?.name ?? []
          );

          return used.length > 0 ? [{ names: used, selector }] : [];
        })
      );
};

const newDimmers = (): Map<Element, readonly Dimmer[]> => new Map();

const dimmersFor = (el: Element, ctx: RuleContext): readonly Dimmer[] => {
  const root = el.getRootNode();
  const home =
    root instanceof ShadowRoot ? root.host : DOC.documentElement(document);
  const known = ctx.pass("opacity:dimmers", newDimmers);
  let dimmers = known.get(home);

  if (dimmers === undefined) {
    dimmers = sheetsFor(el).flatMap(dimmersIn);
    known.set(home, dimmers);
  }

  return dimmers;
};

const inlineOf = (el: Element): CSSStyleDeclaration | null => {
  const inline = (el as Element & Partial<ElementCSSInlineStyle>).style;

  return inline !== undefined &&
    attrOf(el, "style")?.trim() === inline.cssText.trim()
    ? inline
    : null;
};

const holderOf = (el: Element, ctx: RuleContext): Element | null => {
  const names = dimmersFor(el, ctx).flatMap((dimmer) =>
    matchesOf(el, dimmer.selector) ? dimmer.names : []
  );

  if (names.length === 0) {
    return null;
  }

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const inline = inlineOf(at);

    if (names.some((name) => (inline?.getPropertyValue(name) ?? "") !== "")) {
      return at;
    }
  }

  return null;
};

const driverOf = (el: Element, ctx: RuleContext): Element | null =>
  (inlineOf(el)?.opacity ?? "") === "" ? holderOf(el, ctx) : el;

export { driverOf };
