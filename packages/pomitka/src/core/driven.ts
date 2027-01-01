import type { RuleContext } from "../types";
import { playingOn } from "./animated";
import { derived, flatSheet, sheetsFor } from "./css-rules";
import type { FlatSheet } from "./css-rules";
import { DOC } from "./doc";
import { attrOf, flatParentOf, matchesOf } from "./el";
import { indexIn } from "./epoch";
import { hasPrefix } from "./native";

type Dimmer = {
  names: readonly string[];
  selector: string;
  sole: boolean;
};

const SOLE = /^var\(\s*--[\w-]+\s*\)$/u;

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

          return used.length > 0
            ? [
                {
                  names: used,
                  selector,
                  sole: SOLE.test(style.opacity.trim()),
                },
              ]
            : [];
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

const readInline = (el: Element): CSSStyleDeclaration | null => {
  const written = attrOf(el, "style");

  if (written === null) {
    return null;
  }

  const inline = (el as Element & Partial<ElementCSSInlineStyle>).style;

  return inline !== undefined && written.trim() === inline.cssText.trim()
    ? inline
    : null;
};

const inlineOf = (el: Element): CSSStyleDeclaration | null =>
  indexIn("driven:inline", el, () => readInline(el));

type Held = ReadonlyMap<string, Element>;

const NOTHING: Held = new Map();

const newHeld = (): Map<Element, Held> => new Map();

const heldBy = (el: Element, ctx: RuleContext): Held => {
  const known = ctx.slice("opacity:held", newHeld);
  const path: Element[] = [];
  let at: Element | null = el;

  while (at !== null && !known.has(at)) {
    path.push(at);
    at = flatParentOf(at);
  }

  let held = (at === null ? undefined : known.get(at)) ?? NOTHING;

  for (const node of path.toReversed()) {
    const inline = (attrOf(node, "style") ?? "").includes("--")
      ? inlineOf(node)
      : null;
    const names = [...(inline ?? [])].filter((name) => hasPrefix(name, "--"));

    if (names.length > 0) {
      held = new Map([...held, ...names.map((name) => [name, node] as const)]);
    }

    known.set(node, held);
  }

  return held;
};

const CLOSE = 0.001;

const agrees = (el: Element, { names, sole }: Dimmer): boolean => {
  const style = getComputedStyle(el);
  const [name = ""] = names;
  const asked = Number(style.getPropertyValue(name));

  return (
    !sole ||
    Number.isNaN(asked) ||
    Math.abs(Math.min(1, Math.max(0, asked)) - Number(style.opacity)) < CLOSE ||
    playingOn(el).length > 0
  );
};

const holderOf = (el: Element, ctx: RuleContext): Element | null => {
  const held = heldBy(el, ctx);

  if (held.size === 0) {
    return null;
  }

  for (const dimmer of dimmersFor(el, ctx)) {
    const name = dimmer.names.find((used) => held.has(used));

    if (
      name !== undefined &&
      matchesOf(el, dimmer.selector) &&
      agrees(el, dimmer)
    ) {
      return held.get(name) ?? null;
    }
  }

  return null;
};

const driverOf = (el: Element, ctx: RuleContext): Element | null =>
  (inlineOf(el)?.opacity ?? "") === "" ? holderOf(el, ctx) : el;

export { driverOf };
