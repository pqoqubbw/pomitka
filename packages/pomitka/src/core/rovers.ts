import type { Finding, RuleContext } from "../types";
import { nudged } from "./awaited";
import { flatParentOf } from "./el";
import { WIN } from "./win";

type Seen = {
  found: Finding;
  key: string;
  layers: readonly WeakRef<Element>[];
  look: string;
  scrolls: number;
  shown: boolean;
  spots: string;
  x: number;
  y: number;
  ride: number;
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
      live.over?.() !== true &&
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

const PICTURES = "img, video, canvas";

const VEILS = ["::before", "::after"] as const;

const veilsOf = (el: Element): string =>
  VEILS.map((pseudo) => {
    const { backgroundColor, backgroundImage, content, opacity } =
      getComputedStyle(el, pseudo);

    return content === "none"
      ? ""
      : `${content} ${backgroundColor} ${backgroundImage} ${opacity}`;
  }).join(" ");

const lookOf = (el: Element): string => {
  const {
    backgroundColor,
    backgroundImage,
    color,
    display,
    filter,
    opacity,
    overflow,
    visibility,
    zIndex,
  } = getComputedStyle(el);

  return `${color} ${backgroundColor} ${backgroundImage} ${display} ${visibility} ${opacity} ${overflow} ${zIndex} ${filter} ${veilsOf(el)}`;
};

const holderOf = (el: Element, layers: readonly Element[]): Element | null => {
  for (let at = flatParentOf(el); at !== null; at = flatParentOf(at)) {
    const holder = at;

    if (layers.every((layer) => holder.contains(layer))) {
      return holder;
    }
  }

  return null;
};

const aroundOf = (
  el: Element,
  layers: readonly Element[],
  ctx: RuleContext
): Element[] => {
  const holder = holderOf(el, layers);
  const around = new Set<Element>();

  for (const from of [el, ...layers]) {
    let inside = holder !== null && holder.contains(from);

    for (let at: Element | null = from; at !== null; at = flatParentOf(at)) {
      around.add(at);

      if (inside && at !== from) {
        for (const kid of at.children) {
          if (!ctx.isOwn(kid)) {
            around.add(kid);
          }
        }
      }

      inside &&= at !== holder;
    }

    for (const picture of from.querySelectorAll(PICTURES)) {
      around.add(picture);
    }
  }

  return [...around];
};

const sceneOf = (
  el: Element,
  layers: readonly Element[],
  ctx: RuleContext
): string => {
  const looks = ctx.slice(
    "rovers:looks",
    (): Map<Element, string> => new Map()
  );

  return aroundOf(el, layers, ctx)
    .map((at) => {
      const known = looks.get(at) ?? lookOf(at);

      looks.set(at, known);

      return known;
    })
    .join(";");
};

const placeOf = (el: Element, layers: readonly Element[]): string => {
  const frame = layers[0]?.parentElement?.getBoundingClientRect();
  const { left, top } = el.getBoundingClientRect();

  return `${Math.round(left - (frame?.left ?? 0))},${Math.round(top - (frame?.top ?? 0))}`;
};

const onScreen = (el: Element): boolean => {
  const { bottom, top } = el.getBoundingClientRect();

  return bottom > 0 && top < WIN.innerHeight;
};

const layersOf = ({ layers }: Seen): readonly Element[] | null => {
  const live = layers.flatMap((layer) => layer.deref() ?? []);

  return live.length === layers.length && live.every((el) => el.isConnected)
    ? live
    : null;
};

const drivenByScroll = ({ scrolls }: Seen): boolean =>
  SCROLLS.count !== scrolls || performance.now() - SCROLLS.at < EASED_MS;

const rideOf = (el: Element): number => {
  let ride = WIN.scrollX + WIN.scrollY;

  for (let at = flatParentOf(el); at !== null; at = flatParentOf(at)) {
    if (at !== document.scrollingElement) {
      ride += at.scrollLeft + at.scrollTop;
    }
  }

  return ride;
};

const heldStill = (el: Element, { ride, shown, x, y }: Seen): boolean => {
  if (!shown) {
    return false;
  }

  const { left, top } = el.getBoundingClientRect();
  const far = Math.max(
    Math.abs(left - x),
    Math.abs(top - y),
    Math.abs(rideOf(el) - ride)
  );

  return far >= FAR_SCROLL && onScreen(el);
};

const steadied = (
  el: Element,
  found: Finding | null,
  { key, layers, pending }: Sight,
  ctx: RuleContext
): Finding | null => {
  const seen = seenIn(ctx);
  const before = seen.get(el);

  const keep = (kept: Finding, rovers: readonly Element[]): Finding => {
    const { left, top } = el.getBoundingClientRect();

    seen.set(el, {
      found: kept,
      key: `${key}|${placeOf(el, rovers)}`,
      layers: rovers.map((layer) => new WeakRef(layer)),
      look: sceneOf(el, rovers, ctx),
      ride: rideOf(el),
      scrolls: SCROLLS.count,
      shown: onScreen(el),
      spots: spotsOf(rovers),
      x: left,
      y: top,
    });

    watch(el, ctx);

    return kept;
  };

  if (found?.tier === "certain") {
    seen.delete(el);

    return found;
  }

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

  if (rovers !== null && before.look === sceneOf(el, rovers, ctx)) {
    const moved = spotsOf(rovers) !== before.spots;

    if (moved && drivenByScroll(before)) {
      return keep(before.found, rovers);
    }

    if (
      !moved &&
      before.key === `${key}|${placeOf(el, rovers)}` &&
      !heldStill(el, before)
    ) {
      return !before.shown && onScreen(el)
        ? keep(before.found, rovers)
        : before.found;
    }
  }

  seen.delete(el);

  return found;
};

export { EASED_MS, FAR_SCROLL, SCROLL_QUIET_MS, steadied };
