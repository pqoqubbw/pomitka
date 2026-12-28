import type { Finding, RuleContext } from "../types";
import { flatParentOf } from "./el";
import { nudged } from "./replay";

type Seen = {
  found: Finding;
  key: string;
  layers: readonly WeakRef<Element>[];
  scrolls: number;
  shown: boolean;
  spots: string;
  y: number;
};

type Sight = {
  key: string;
  layers: readonly Element[];
  pending: boolean;
};

const SEEN = new WeakMap<RuleContext, WeakMap<Element, Seen>>();

const SCROLLS = { at: Number.NEGATIVE_INFINITY, count: 0, timer: 0 };

const EASED_MS = 2000;

const SCROLL_QUIET_MS = 400;

const FAR_SCROLL = 50;

const HELD: { ctx: WeakRef<RuleContext>; el: WeakRef<Element> }[] = [];

const seenIn = (ctx: RuleContext): WeakMap<Element, Seen> => {
  const known = SEEN.get(ctx) ?? new WeakMap<Element, Seen>();

  SEEN.set(ctx, known);

  return known;
};

const look = (): void => {
  SCROLLS.timer = 0;

  const asked = HELD.splice(0);

  window.removeEventListener("scroll", scrolled, true);

  for (const { ctx, el } of asked) {
    const live = ctx.deref();
    const text = el.deref();

    if (
      live !== undefined &&
      text?.isConnected === true &&
      SEEN.get(live)?.has(text) === true
    ) {
      watch(text, live);
      nudged(text, live);
    }
  }
};

const scrolled = (): void => {
  SCROLLS.at = performance.now();
  SCROLLS.count += 1;
  window.clearTimeout(SCROLLS.timer);
  SCROLLS.timer = window.setTimeout(look, SCROLL_QUIET_MS);
};

const watch = (el: Element, ctx: RuleContext): void => {
  if (HELD.some((held) => held.el.deref() === el && held.ctx.deref() === ctx)) {
    return;
  }

  if (HELD.length === 0) {
    window.addEventListener("scroll", scrolled, {
      capture: true,
      passive: true,
    });
  }

  HELD.push({ ctx: new WeakRef(ctx), el: new WeakRef(el) });
};

const spotOf = (el: Element): string =>
  el instanceof HTMLElement || el instanceof SVGElement
    ? `${el.style.transform} ${el.style.translate}`
    : "";

const spotsOf = (layers: readonly Element[]): string =>
  layers.map(spotOf).join(";");

const dressOf = (el: Element, layers: readonly Element[]): string => {
  const parts: string[] = [];

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const { backgroundColor, backgroundImage, color, opacity } =
      getComputedStyle(at);

    parts.push(`${color} ${backgroundColor} ${backgroundImage} ${opacity}`);
  }

  const frame = layers[0]?.parentElement?.getBoundingClientRect();
  const { left, top } = el.getBoundingClientRect();

  return `${parts.join(";")}|${Math.round(left - (frame?.left ?? 0))},${Math.round(top - (frame?.top ?? 0))}`;
};

const onScreen = (el: Element): boolean => {
  const { bottom, top } = el.getBoundingClientRect();

  return bottom > 0 && top < window.innerHeight;
};

const layersOf = ({ layers }: Seen): readonly Element[] | null => {
  const live = layers.flatMap((layer) => layer.deref() ?? []);

  return live.length === layers.length && live.every((el) => el.isConnected)
    ? live
    : null;
};

const drivenByScroll = ({ scrolls }: Seen): boolean =>
  SCROLLS.count !== scrolls || performance.now() - SCROLLS.at < EASED_MS;

const heldStill = (el: Element, { shown, y }: Seen): boolean =>
  shown && Math.abs(window.scrollY - y) >= FAR_SCROLL && onScreen(el);

const steadied = (
  el: Element,
  found: Finding | null,
  { key, layers, pending }: Sight,
  ctx: RuleContext
): Finding | null => {
  const seen = seenIn(ctx);
  const before = seen.get(el);

  const keep = (kept: Finding, rovers: readonly Element[]): Finding => {
    seen.set(el, {
      found: kept,
      key: `${key}|${dressOf(el, rovers)}`,
      layers: rovers.map((layer) => new WeakRef(layer)),
      scrolls: SCROLLS.count,
      shown: onScreen(el),
      spots: spotsOf(rovers),
      y: window.scrollY,
    });

    watch(el, ctx);

    return kept;
  };

  if (pending) {
    return before?.found ?? found;
  }

  if (found?.tier === "review" && layers.length > 0) {
    return keep(found, layers);
  }

  if (before === undefined) {
    return found;
  }

  const rovers = layersOf(before);

  if (rovers !== null) {
    const moved = spotsOf(rovers) !== before.spots;

    if (moved && drivenByScroll(before)) {
      return keep(before.found, rovers);
    }

    if (
      !moved &&
      before.key === `${key}|${dressOf(el, rovers)}` &&
      !heldStill(el, before)
    ) {
      return before.found;
    }
  }

  seen.delete(el);

  return found;
};

export { EASED_MS, FAR_SCROLL, SCROLL_QUIET_MS, steadied };
