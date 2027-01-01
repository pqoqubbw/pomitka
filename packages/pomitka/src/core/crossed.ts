import type { RuleContext } from "../types";
import { DOC } from "./doc";
import { TOP_LAYER, hasOwnText, tagOf } from "./dom";
import { flatParentOf, holdsFlat, matchesOf } from "./el";
import { paintsBox } from "./fills";
import { PSEUDOS } from "./keywords";
import { MEDIA } from "./order";

type Area = {
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
};

type Port = {
  readonly area: Area;
  readonly el: Element;
  readonly whole: boolean;
};

type Drawn = { readonly at: DOMRect; readonly areas: readonly Area[] };

type Crossed = { els: Set<Element>; opened: ReadonlyMap<Element, string> };

const CROSSED = new WeakMap<RuleContext, Crossed>();

const NO_CONTENT: ReadonlySet<string> = new Set(["none", "normal"]);

const BLANK = /^"\s*"$/u;

const MAX_DRAWN = 2000;

const openedNow = (ctx: RuleContext): readonly Element[] =>
  ctx.pass("crossed:opened", () =>
    [...DOC.querySelectorAll(document, TOP_LAYER)].filter(
      (el) => el !== DOC.documentElement(document)
    )
  );

const meet = (one: Area, other: Area): boolean =>
  one.left < one.right &&
  one.top < one.bottom &&
  other.left < other.right &&
  other.top < other.bottom &&
  one.left < other.right &&
  other.left < one.right &&
  one.top < other.bottom &&
  other.top < one.bottom;

const cut = (area: Area, port: Area): Area => ({
  bottom: Math.min(area.bottom, port.bottom),
  left: Math.max(area.left, port.left),
  right: Math.min(area.right, port.right),
  top: Math.max(area.top, port.top),
});

const seenIn = (area: Area, port: Port | null): Area => {
  if (port === null) {
    return area;
  }

  return port.whole ? port.area : cut(area, port.area);
};

const draws = (el: Element, style: CSSStyleDeclaration): boolean =>
  style.visibility === "visible" &&
  (hasOwnText(el) ||
    MEDIA.has(tagOf(el)) ||
    paintsBox(style) ||
    PSEUDOS.some((pseudo) => {
      const fore = getComputedStyle(el, pseudo);

      return (
        !NO_CONTENT.has(fore.content) &&
        fore.display !== "none" &&
        (paintsBox(fore) || !BLANK.test(fore.content))
      );
    }));

const portFor = (
  el: Element,
  { position }: CSSStyleDeclaration,
  port: Port | null
): Port | null => {
  if (port === null || (position !== "absolute" && position !== "fixed")) {
    return port;
  }

  const holder = el instanceof HTMLElement ? el.offsetParent : null;

  return holder !== null && holdsFlat(port.el, holder) ? port : null;
};

const portOf = (
  el: Element,
  { overflowX, overflowY }: CSSStyleDeclaration,
  port: Port | null
): Port | null => {
  if (overflowX === "visible" && overflowY === "visible") {
    return port;
  }

  return {
    area: seenIn(el.getBoundingClientRect(), port),
    el,
    whole:
      port?.whole === true ||
      (overflowY !== "clip" && el.scrollHeight > el.clientHeight) ||
      (overflowX !== "clip" && el.scrollWidth > el.clientWidth),
  };
};

const drawnIn = (root: Element, ctx: RuleContext): readonly Area[] => {
  const areas: Area[] = [];
  const todo: [el: Element, port: Port | null][] = [[root, null]];
  let left = MAX_DRAWN;

  for (let next = todo.pop(); next !== undefined; next = todo.pop()) {
    const [el, outer] = next;
    const style = getComputedStyle(el);

    if (left <= 0) {
      return [...areas, root.getBoundingClientRect()];
    }

    left -= 1;

    if (style.display !== "none" && Number(style.opacity) > 0) {
      const port = portFor(el, style, outer);
      const inner = portOf(el, style, port);

      if (draws(el, style)) {
        areas.push(seenIn(el.getBoundingClientRect(), port));
      }

      for (const kid of [
        ...(ctx.shadowRootOf(el)?.children ?? []),
        ...el.children,
      ]) {
        todo.push([kid, inner]);
      }
    }
  }

  return areas;
};

const newDrawn = (): Map<Element, Drawn> => new Map();

const drawnAcross = (root: Element, text: Area, ctx: RuleContext): boolean => {
  const known = ctx.pass("crossed:drawn", newDrawn);
  const now = root.getBoundingClientRect();
  const { areas, at } = known.get(root) ?? {
    areas: drawnIn(root, ctx),
    at: now,
  };
  const x = now.left - at.left;
  const y = now.top - at.top;

  known.set(root, { areas, at });

  return areas.some((area) =>
    meet(
      {
        bottom: area.bottom + y,
        left: area.left + x,
        right: area.right + x,
        top: area.top + y,
      },
      text
    )
  );
};

const shownIn = (el: Element, root: Element, text: Area): Area => {
  const path: Element[] = [];
  const whole = portOf(root, getComputedStyle(root), null);

  if (el === root) {
    return seenIn(text, whole);
  }

  for (
    let at = flatParentOf(el);
    at !== null && at !== root;
    at = flatParentOf(at)
  ) {
    path.unshift(at);
  }

  let port = whole;

  for (const at of path) {
    const style = getComputedStyle(at);

    port = portOf(at, style, portFor(at, style, port));
  }

  return seenIn(text, portFor(el, getComputedStyle(el), port));
};

const placeOf = (el: Element): string => {
  const { height, left, top, width } = el.getBoundingClientRect();

  return [left, top, width, height].map(Math.round).join(",");
};

const crossedBy = (
  el: Element,
  own: Element,
  text: Area,
  ctx: RuleContext
): boolean => {
  const opened = openedNow(ctx);
  const area = shownIn(el, own, text);
  const crossed = opened.some(
    (other) =>
      !(holdsFlat(other, own) || holdsFlat(own, other)) &&
      drawnAcross(other, area, ctx)
  );

  if (crossed) {
    const known = CROSSED.get(ctx) ?? {
      els: new Set(),
      opened: new Map(opened.map((other) => [other, placeOf(other)])),
    };

    known.els.add(el);
    CROSSED.set(ctx, known);
  }

  return crossed;
};

const uncrossed = (ctx: RuleContext): readonly Element[] => {
  const known = CROSSED.get(ctx);

  if (
    known === undefined ||
    [...known.opened].every(
      ([el, place]) =>
        el.isConnected && matchesOf(el, TOP_LAYER) && placeOf(el) === place
    )
  ) {
    return [];
  }

  CROSSED.delete(ctx);

  return [...known.els].filter((el) => el.isConnected);
};

export { crossedBy, openedNow, uncrossed };
