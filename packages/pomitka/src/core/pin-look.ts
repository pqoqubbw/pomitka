import type { RuleContext } from "../types";
import { hasPrefix } from "./affix";
import { playingOn } from "./animated";
import { tick } from "./clock";
import { parseColor } from "./color";
import { homeRect, layersAt, pagePainters, sealsUp } from "./cover";
import type { Layer } from "./cover";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import { flatParentOf, isPicture } from "./el";
import { indexIn } from "./epoch";
import { eraOf } from "./era";
import { styleAt } from "./held-page";
import { canClip, escapeOf, holds } from "./holds";
import { PSEUDOS } from "./keywords";
import { paintsAbove } from "./order";
import { pinsAt } from "./pinned";
import { signed } from "./sign";
import { WIN } from "./win";

type Part = {
  alpha: number;
  bottom: number;
  el: WeakRef<Element>;
  left: number;
  own: boolean;
  paint: number;
  place: string;
  right: number;
  top: number;
};

type Look = {
  ink: number;
  key: string;
  parts: ReadonlyMap<number, Part>;
  turning: boolean;
};

type Tone = { el: WeakRef<Element>; root: boolean; tone: string };

type Home = {
  led: boolean;
  look: Look;
  mood: readonly Tone[];
  rest: DOMRect;
  seen: number;
  swept: number;
  turned: number;
};

type Moves = { all: ReadonlySet<Element>; brief: ReadonlySet<Element> };

type Sway = { dim: boolean; led: boolean; y: number };

const TRAIL_MS = 1000;

const WITNESSES = 12;

const FAINT_STEP = 0.01;

const PLACES = ["bottom", "left", "right", "top"] as const;

const SIDEWAYS = ["left", "right"] as const;

const IDS = new WeakMap<Element, number>();

const LAST_ID = { value: 0 };

const idOf = (el: Element): number => {
  let id = IDS.get(el);

  if (id === undefined) {
    LAST_ID.value += 1;
    id = LAST_ID.value;
    IDS.set(el, id);
  }

  return id;
};

const signOf = (parts: readonly string[]): number => {
  let sign = 0;

  for (const char of parts.join("|")) {
    sign = signed(sign, char.codePointAt(0) ?? 0);
  }

  return sign;
};

const passed = <V>(
  key: string,
  el: Element,
  ctx: RuleContext,
  build: () => V
): V => {
  const known = ctx.pass(key, () => new Map<Element, V>());
  let value = known.get(el);

  if (value === undefined) {
    value = build();
    known.set(el, value);
  }

  return value;
};

const pinHolder = (el: Element): Element | null =>
  indexIn("contrast:pin-holder", el, () => {
    const above = flatParentOf(el);

    if (pinsAt(styleAt(el))) {
      return el;
    }

    return above === null ? null : pinHolder(above);
  });

const coatOf = (style: CSSStyleDeclaration): string[] => [
  style.backgroundColor,
  style.backgroundImage,
  style.backgroundSize,
  style.borderColor,
  style.borderWidth,
  style.boxShadow,
  style.outline,
  style.backdropFilter,
];

const veilOf = (style: CSSStyleDeclaration): string[] => [
  style.clipPath,
  style.filter,
  style.maskImage,
  style.mixBlendMode,
  style.visibility,
];

const sideOf = (el: Element, name: string): string[] => {
  const style = getComputedStyle(el, name);

  return style.content === "none" || style.content === "normal"
    ? []
    : [
        ...coatOf(style),
        ...veilOf(style),
        style.backgroundPosition,
        style.content,
        style.display,
        style.opacity,
        style.transform,
      ];
};

const drawingOf = (el: Element): string[] =>
  [el, ...el.querySelectorAll("*")].flatMap((part) => {
    const style = getComputedStyle(part);

    return [
      style.fill,
      style.stroke,
      style.stopColor,
      style.opacity,
      style.visibility,
      style.display,
      part.localName === "use" ? (part.getAttribute("href") ?? "") : "",
    ];
  });

const ownPaint = (el: Element, ctx: RuleContext): number =>
  passed("contrast:pin-paint", el, ctx, () =>
    signOf([
      ...coatOf(getComputedStyle(el)),
      ...PSEUDOS.flatMap((name) => sideOf(el, name)),
      ...(isPicture(el) ? [el.currentSrc, String(el.complete)] : []),
      ...(el instanceof SVGElement ? drawingOf(el) : []),
    ])
  );

type Over = { alpha: number; veil: number };

const CLEAR_OVER: Over = { alpha: 1, veil: 0 };

const overOf = (el: Element | null, ctx: RuleContext): Over =>
  el === null
    ? CLEAR_OVER
    : passed("contrast:pin-over", el, ctx, () => {
        const up = overOf(flatParentOf(el), ctx);
        const style = getComputedStyle(el);

        return {
          alpha: up.alpha * Number(style.opacity),
          veil: signed(up.veil, signOf(veilOf(style))),
        };
      });

const newMoves = (): Moves => {
  const all = new Set<Element>();
  const brief = new Set<Element>();

  for (const { effect, playState } of DOC.getAnimations(document)) {
    if (
      playState === "running" &&
      effect instanceof KeyframeEffect &&
      effect.target !== null
    ) {
      all.add(effect.target);

      if (Number.isFinite(Number(effect.getComputedTiming().endTime))) {
        brief.add(effect.target);
      }
    }
  }

  return { all, brief };
};

const busy = (
  el: Element,
  ctx: RuleContext,
  kind: keyof Moves = "all"
): boolean => {
  const moving = ctx.slice("contrast:pin-moves", newMoves)[kind];

  for (let at: Element | null = el; at && moving.size > 0;) {
    if (moving.has(at)) {
      return true;
    }

    at = flatParentOf(at);
  }

  return false;
};

const inkOf = (style: CSSStyleDeclaration): string[] => [
  style.color,
  style.webkitTextFillColor,
  style.webkitTextStroke,
  style.textShadow,
];

const ownLayer = (el: Element): boolean =>
  el === DOC.documentElement(document) ||
  el === DOC.body(document) ||
  pinHolder(el) !== null;

const partOf = ({ box, el, text }: Layer, ctx: RuleContext): Part => {
  const { alpha, veil } = overOf(el, ctx);
  const paint = signed(ownPaint(el, ctx), veil);

  return {
    ...box,
    alpha,
    el: new WeakRef(el),
    own: ownLayer(el),
    place: getComputedStyle(el).backgroundPosition,
    paint: text ? signed(paint, signOf(inkOf(getComputedStyle(el)))) : paint,
  };
};

const joined = (part: Part, past: Part | undefined): Part =>
  past === undefined
    ? part
    : {
        ...part,
        bottom: Math.max(part.bottom, past.bottom),
        left: Math.min(part.left, past.left),
        right: Math.max(part.right, past.right),
        top: Math.min(part.top, past.top),
      };

const ownPart = (el: Element): Part => {
  const { bottom, left, right, top } = el.getBoundingClientRect();
  const part = {
    alpha: 1,
    bottom,
    el: new WeakRef(el),
    left,
    own: true,
    paint: 0,
    place: "",
    right,
    top,
  };
  const holder = pinHolder(el);
  const held = holder === null ? null : getComputedStyle(holder);

  if (holder === null || held?.position !== "sticky") {
    return part;
  }

  const from = holder.getBoundingClientRect();

  return {
    ...part,
    bottom: bottom - from.top,
    left: left - from.left,
    paint: signOf([held.transform, held.translate]),
    right: right - from.left,
    top: top - from.top,
  };
};

const lookOf = (el: Element, rest: DOMRect, ctx: RuleContext): Look => {
  const style = getComputedStyle(el);
  const parts = new Map<number, Part>([[0, ownPart(el)]]);
  let turning = busy(el, ctx, "brief");

  for (const layer of layersAt(el, rest, ctx)) {
    if (busy(layer.el, ctx)) {
      turning ||= ownLayer(layer.el) && busy(layer.el, ctx, "brief");
    } else {
      const id = idOf(layer.el);

      parts.set(id, joined(partOf(layer, ctx), parts.get(id)));
    }
  }

  return {
    ink: signOf([
      ...inkOf(style),
      style.fontSize,
      style.fontWeight,
      el.textContent,
    ]),
    key: [location.pathname, location.search, WIN.innerWidth].join("|"),
    parts,
    turning,
  };
};

const alike = (
  part: Part,
  past: Part,
  places: readonly (typeof PLACES)[number][]
): boolean =>
  past.paint === part.paint &&
  (past.place === part.place || (places !== PLACES && !part.own)) &&
  (places !== PLACES || Math.abs(past.alpha - part.alpha) < FAINT_STEP) &&
  places.every((place) => Math.abs(past[place] - part[place]) <= 1);

const changedParts = (
  now: Look,
  then: Look,
  places: readonly (typeof PLACES)[number][]
): Part[] => {
  const changed: Part[] = [];

  for (const [id, part] of now.parts) {
    const past = then.parts.get(id);

    if (past === undefined || !alike(part, past, places)) {
      changed.push(part);
    }
  }

  for (const [id, part] of then.parts) {
    if (!now.parts.has(id)) {
      changed.push(part);
    }
  }

  return changed;
};

const NO_SWAY: Sway = { dim: false, led: false, y: 0 };

const INLINE_OPACITY = /(?:^|[;\s])opacity\s*:/u;

const ledFade = (el: Element): boolean =>
  INLINE_OPACITY.test(el.getAttribute("style") ?? "") ||
  playingOn(el).length > 0;

const MOVE = /calc\([^()]*\)|\S+/gu;

const TERM = /(?<sign>-?)\s*(?<size>[\d.]+)(?<unit>%|px)/gu;

const shiftIn = (moved: string, el: Element): number => {
  let sum = 0;

  for (const { groups } of moved.matchAll(TERM)) {
    const size = Number(groups?.size) * (groups?.sign === "-" ? -1 : 1);

    sum +=
      groups?.unit === "%"
        ? (size * el.getBoundingClientRect().height) / 100
        : size;
  }

  return sum;
};

const swayOf = (el: Element | null, ctx: RuleContext): Sway =>
  el === null
    ? NO_SWAY
    : passed("contrast:pin-sway", el, ctx, () => {
        const up = swayOf(flatParentOf(el), ctx);
        const { opacity, transform, translate } = getComputedStyle(el);
        const [, moved = ""] = translate.match(MOVE) ?? [];
        const { f } = new DOMMatrixReadOnly(
          transform === "none" ? "" : transform
        );

        const dim = Number(opacity) < 1;

        return {
          dim: up.dim || dim,
          led: up.led || (dim && ledFade(el)),
          y: up.y + shiftIn(moved, el) + f,
        };
      });

const drifted = ({ el }: Part, ctx: RuleContext): boolean => {
  const at = el.deref();

  if (at?.isConnected !== true) {
    return false;
  }

  const { dim, y } = swayOf(at, ctx);

  return dim || Math.abs(y) >= 1;
};

const reacts = (now: Look, then: Look, ctx: RuleContext): boolean => {
  const changed = changedParts(now, then, SIDEWAYS).filter(
    (part) => part.own || !drifted(part, ctx)
  );

  return (
    changed.length === 0 ||
    now.ink !== then.ink ||
    now.turning ||
    changed.some(({ own }) => own)
  );
};

const withParents = (
  starts: readonly (Element | undefined)[]
): Set<Element> => {
  const found = new Set<Element>();

  for (const from of starts) {
    for (let at = from ?? null; at !== null && !found.has(at);) {
      found.add(at);
      at = flatParentOf(at);
    }
  }

  return found;
};

const sourcesOf = (el: Element, now: Look, then: Look): Set<Element> =>
  withParents([
    el,
    ...changedParts(now, then, PLACES).map((part) => part.el.deref()),
  ]);

const toneOf = (el: Element): string => {
  const { backgroundColor, backgroundImage, color, colorScheme } =
    getComputedStyle(el);

  return [backgroundColor, backgroundImage, color, colorScheme].join("|");
};

const moodOf = (ctx: RuleContext): readonly Tone[] =>
  ctx.pass("contrast:pin-mood", () => {
    const roots = new Set<Element>(
      [DOC.documentElement(document), DOC.body(document)].filter(
        (root): root is HTMLElement => root !== null
      )
    );
    const painted = new Set(
      pagePainters(ctx)
        .map(({ el }) => el)
        .filter((el) => !roots.has(el))
    );

    return [
      ...[...roots].map((el) => ({ el, root: true })),
      ...[...painted].slice(0, WITNESSES).map((el) => ({ el, root: false })),
    ].map(({ el, root }) => ({ el: new WeakRef(el), root, tone: toneOf(el) }));
  });

const turnedIn = (mood: readonly Tone[]): Element[] => {
  const turned: Element[] = [];
  let rooted = false;
  let seen = 0;

  for (const { el, root, tone } of mood) {
    const at = el.deref();

    if (at?.isConnected === true) {
      const changed = toneOf(at) !== tone;

      if (changed) {
        turned.push(at);
      }

      rooted ||= changed && root;
      seen += Number(!root);
    }
  }

  return rooted || (turned.length > 1 && turned.length * 2 >= seen)
    ? turned
    : [];
};

const inMood = (home: Home, ctx: RuleContext): Home | null => {
  const turned = turnedIn(home.mood);
  const moving = home.mood
    .map(({ el }) => el.deref())
    .filter((el) => el !== undefined && busy(el, ctx, "brief"));

  if (turned.length + moving.length === 0) {
    return home;
  }

  const now = performance.now();
  const byScroll =
    ctx.swept?.(withParents([...turned, ...moving]), home.seen) ?? null;
  let { swept } = home;

  if (byScroll !== null) {
    swept = byScroll ? now : Number.NEGATIVE_INFINITY;
  }

  if (turned.length === 0) {
    return { ...home, swept };
  }

  return now - swept < TRAIL_MS ? { ...home, mood: moodOf(ctx), swept } : null;
};

const slidOn = (
  now: Look,
  then: Look,
  since: number,
  ctx: RuleContext
): boolean => {
  const slid = [...now.parts].flatMap(([id, part]) => {
    const past = then.parts.get(id);

    return past === undefined || past.place === part.place
      ? []
      : [part.el.deref()];
  });

  return slid.length > 0 && ctx.swept?.(withParents(slid), since) !== true;
};

const homeOf = (el: Element, ctx: RuleContext): Home | null => {
  if (pinHolder(el) === null) {
    return null;
  }

  const rest = el.getBoundingClientRect();

  return {
    led: false,
    look: lookOf(el, rest, ctx),
    mood: moodOf(ctx),
    rest,
    seen: tick(),
    swept: Number.NEGATIVE_INFINITY,
    turned: Number.NEGATIVE_INFINITY,
  };
};

const stillHome = (el: Element, home: Home, ctx: RuleContext): Home | null => {
  const look = lookOf(el, home.rest, ctx);
  const now = performance.now();
  const then = home.look;

  if (look.key !== then.key) {
    return null;
  }

  if (
    look.ink === then.ink &&
    (then.turning || !look.turning) &&
    changedParts(look, then, PLACES).length === 0
  ) {
    const calm = home.led ? inMood(home, ctx) : home;

    return calm && { ...calm, look, seen: tick() };
  }

  const led = ctx.led?.(sourcesOf(el, look, then), home.seen) ?? null;
  const kept =
    led ?? ((home.led && then.turning) || now - home.turned < TRAIL_MS);

  const calm =
    kept && !slidOn(look, then, home.seen, ctx) && reacts(look, then, ctx)
      ? inMood(home, ctx)
      : null;

  return (
    calm && {
      ...calm,
      led: true,
      look,
      seen: tick(),
      turned: look.turning ? now : home.turned,
    }
  );
};

const shielded = (el: Element, text: DOMRect): boolean => {
  let solid = false;

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);
    const box = at.getBoundingClientRect();

    solid ||=
      style.visibility === "visible" &&
      parseColor(style.backgroundColor)?.rgba.a === 1 &&
      style.clipPath === "none" &&
      style.backgroundClip === "border-box" &&
      box.left <= text.left &&
      box.top <= text.top &&
      box.right >= text.right &&
      box.bottom >= text.bottom;

    solid &&= style.opacity === "1" && style.maskImage === "none";

    if (pinsAt(style)) {
      return solid && sealsUp(at, text);
    }
  }

  return false;
};

type Rested = { era: object; stances: WeakMap<Element, string> };

const RESTED = new WeakMap<RuleContext, Rested>();

const PLAIN_STANCE = "1 none none";

const stanceOf = (el: Element): string => {
  const { opacity, transform, translate } = getComputedStyle(el);

  return `${opacity} ${transform} ${translate}`;
};

const restNow = (ctx: RuleContext): void => {
  const era = eraOf(ctx);

  if (RESTED.get(ctx)?.era === era) {
    return;
  }

  const stances = new WeakMap<Element, string>();

  for (const el of withParents(pagePainters(ctx).map((layer) => layer.el))) {
    const stance = stanceOf(el);

    if (stance !== PLAIN_STANCE) {
      stances.set(el, stance);
    }
  }

  RESTED.set(ctx, { era, stances });
};

const INLINE_SHIFT = /(?:^|[;\s])(?:transform|translate)\s*:/u;

const driven = (el: Element): boolean =>
  ledFade(el) || INLINE_SHIFT.test(el.getAttribute("style") ?? "");

const asAtRest = (el: Element, ctx: RuleContext): boolean => {
  const stances = RESTED.get(ctx)?.stances;

  return (
    stances !== undefined &&
    [...withParents([el])].every(
      (at) => stanceOf(at) === (stances.get(at) ?? PLAIN_STANCE) && !driven(at)
    )
  );
};

type Band = { bottom: number; top: number };

const shiftOf = (el: Element, ctx: RuleContext): number =>
  swayOf(el, ctx).y - swayOf(flatParentOf(el), ctx).y;

const cutTo = (band: Band, el: Element): Band => {
  const { bottom, top } = el.getBoundingClientRect();

  return {
    bottom: Math.min(band.bottom, bottom + WIN.scrollY),
    top: Math.max(band.top, top + WIN.scrollY),
  };
};

const ROOTS: ReadonlySet<string> = new Set(["body", "html"]);

const cutsY = (el: Element, style: CSSStyleDeclaration): boolean =>
  !ROOTS.has(tagOf(el)) &&
  style.overflowY !== "visible" &&
  canClip(el, style) &&
  hasPrefix(style.overflowClipMargin ?? "0px", "0px");

const swayBand = (
  painter: Element,
  box: Band,
  ctx: RuleContext
): Band | null => {
  let band: Band = { bottom: box.bottom, top: box.top };
  let escape = "";

  for (let at: Element | null = painter; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);
    const held = holds(escape, style);

    if (at !== painter && held && cutsY(at, style)) {
      band = cutTo(band, at);

      if (band.top >= band.bottom) {
        return null;
      }
    }

    const y = shiftOf(at, ctx);

    band = {
      bottom: Math.max(band.bottom, band.bottom - y),
      top: Math.min(band.top, band.top - y),
    };

    escape = held ? escapeOf(style) : escape;
  }

  return band;
};

const swaysUnder = (el: Element, ctx: RuleContext): boolean => {
  const text = homeRect(el, ctx);
  const shut = shielded(el, el.getBoundingClientRect());

  return pagePainters(ctx).some(({ box, el: painter }) => {
    if (
      box.left >= text.right ||
      box.right <= text.left ||
      (shut && !paintsAbove(painter, el))
    ) {
      return false;
    }

    const { dim, led, y } = swayOf(painter, ctx);

    if (!(shut ? led : dim) && Math.abs(y) < 1) {
      return false;
    }

    const band = swayBand(painter, box, ctx);

    return (
      band !== null &&
      band.top < text.bottom &&
      band.bottom > text.top &&
      !asAtRest(painter, ctx)
    );
  });
};

export type { Home };
export { homeOf, pinHolder, restNow, stillHome, swaysUnder };
