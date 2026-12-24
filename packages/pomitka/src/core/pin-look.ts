import type { RuleContext } from "../types";
import { layersAt, pagePainters } from "./cover";
import type { Layer } from "./cover";
import { DOC } from "./doc";
import { flatParentOf } from "./el";
import { indexIn } from "./epoch";
import { PSEUDOS } from "./keywords";
import { leadingNumber } from "./number";
import { signed } from "./sign";

type Part = {
  alpha: number;
  bottom: number;
  left: number;
  paint: number;
  right: number;
  top: number;
};

type Look = { ink: number; key: string; parts: ReadonlyMap<number, Part> };

type Home = { look: Look; moved: number; rest: DOMRect; x: number; y: number };

type Sway = { dim: boolean; y: number };

const PINS: ReadonlySet<string> = new Set(["fixed", "sticky"]);

const TRAIL_MS = 1000;

const FAINT_STEP = 0.01;

const PLACES = ["bottom", "left", "right", "top"] as const;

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
    for (let at: Element | null = el; at; at = flatParentOf(at)) {
      if (PINS.has(getComputedStyle(at).position)) {
        return at;
      }
    }

    return null;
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
        style.content,
        style.display,
        style.opacity,
        style.transform,
      ];
};

const ownPaint = (el: Element, ctx: RuleContext): number =>
  passed("contrast:pin-paint", el, ctx, () =>
    signOf([
      ...coatOf(getComputedStyle(el)),
      ...PSEUDOS.flatMap((name) => sideOf(el, name)),
      el instanceof HTMLImageElement ? el.currentSrc : "",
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

const newBusy = (): ReadonlySet<Element> =>
  new Set(
    DOC.getAnimations(document).flatMap(({ effect, playState }) =>
      playState === "running" &&
      effect instanceof KeyframeEffect &&
      effect.target !== null
        ? [effect.target]
        : []
    )
  );

const busy = (el: Element, ctx: RuleContext): boolean => {
  const moving = ctx.slice("contrast:pin-busy", newBusy);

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

const partOf = ({ box, el, text }: Layer, ctx: RuleContext): Part => {
  const { alpha, veil } = overOf(el, ctx);
  const paint = signed(ownPaint(el, ctx), veil);

  return {
    ...box,
    alpha,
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

const lookOf = (el: Element, rest: DOMRect, ctx: RuleContext): Look => {
  const style = getComputedStyle(el);
  const { bottom, left, right, top } = el.getBoundingClientRect();
  const parts = new Map<number, Part>([
    [0, { alpha: 1, bottom, left, paint: 0, right, top }],
  ]);

  for (const layer of layersAt(el, rest, ctx)) {
    if (!busy(layer.el, ctx)) {
      const id = idOf(layer.el);

      parts.set(id, joined(partOf(layer, ctx), parts.get(id)));
    }
  }

  return {
    ink: signOf([...inkOf(style), style.fontSize, style.fontWeight]),
    key: [location.href, window.innerWidth, el.textContent].join("|"),
    parts,
  };
};

const matches = (
  now: Look,
  then: Look,
  places: readonly (typeof PLACES)[number][],
  dims: boolean
): boolean =>
  now.ink === then.ink &&
  now.parts.size === then.parts.size &&
  [...now.parts].every(([id, part]) => {
    const past = then.parts.get(id);

    return (
      past?.paint === part.paint &&
      (dims || Math.abs(past.alpha - part.alpha) < FAINT_STEP) &&
      places.every((place) => Math.abs(past[place] - part[place]) <= 1)
    );
  });

const homeOf = (el: Element, ctx: RuleContext): Home | null => {
  if (pinHolder(el) === null) {
    return null;
  }

  const rest = el.getBoundingClientRect();

  return {
    look: lookOf(el, rest, ctx),
    moved: performance.now(),
    rest,
    x: window.scrollX,
    y: window.scrollY,
  };
};

const stillHome = (el: Element, home: Home, ctx: RuleContext): Home | null => {
  const look = lookOf(el, home.rest, ctx);
  const now = performance.now();
  const x = window.scrollX;
  const y = window.scrollY;

  if (look.key !== home.look.key) {
    return null;
  }

  if (x !== home.x || y !== home.y) {
    return { look, moved: now, rest: home.rest, x, y };
  }

  if (matches(look, home.look, PLACES, false)) {
    return home;
  }

  return now - home.moved < TRAIL_MS &&
    matches(look, home.look, ["left", "right"], true)
    ? { ...home, look }
    : null;
};

const NO_SWAY: Sway = { dim: false, y: 0 };

const swayOf = (el: Element | null, ctx: RuleContext): Sway =>
  el === null
    ? NO_SWAY
    : passed("contrast:pin-sway", el, ctx, () => {
        const up = swayOf(flatParentOf(el), ctx);
        const { opacity, transform, translate } = getComputedStyle(el);
        const [, moved = "0"] = translate.split(" ");
        const { f } = new DOMMatrixReadOnly(
          transform === "none" ? "" : transform
        );

        return {
          dim: up.dim || Number(opacity) < 1,
          y: up.y + leadingNumber(moved) + f,
        };
      });

const swaysUnder = (el: Element, ctx: RuleContext): boolean => {
  const text = el.getBoundingClientRect();

  return pagePainters(ctx).some(({ box, el: painter }) => {
    if (box.left >= text.right || box.right <= text.left) {
      return false;
    }

    const { dim, y } = swayOf(painter, ctx);

    return (
      (dim || Math.abs(y) >= 1) &&
      Math.min(box.top, box.top - y) < text.bottom &&
      Math.max(box.bottom, box.bottom - y) > text.top
    );
  });
};

export type { Home };
export { homeOf, pinHolder, stillHome, swaysUnder };
