import type { RuleContext } from "../types";
import { pinnedRoots } from "./cover";
import { flatParentOf } from "./el";
import { indexIn } from "./epoch";

type Home = { holder: string; own: string; rest: DOMRect; turn: number };

type Stand = { far: boolean; rect: DOMRect };

const PINS: ReadonlySet<string> = new Set(["fixed", "sticky"]);

const MAX_HOLDER = 200;

const NEAR = 100;

const pinHolder = (el: Element): Element | null =>
  indexIn("contrast:pin-holder", el, () => {
    for (let at: Element | null = el; at; at = flatParentOf(at)) {
      if (PINS.has(getComputedStyle(at).position)) {
        return at;
      }
    }

    return null;
  });

const paintOf = (style: CSSStyleDeclaration): unknown[] => [
  style.backgroundColor,
  style.backgroundImage,
  style.backdropFilter,
  style.filter,
  style.maskImage,
  style.opacity,
  style.visibility,
  style.display,
];

const partOf = (node: Element): unknown[] => [
  ...paintOf(getComputedStyle(node)),
  ...["::before", "::after"].flatMap((name) => {
    const style = getComputedStyle(node, name);

    return style.content === "none" || style.content === "normal"
      ? []
      : paintOf(style);
  }),
];

const holderLook = (holder: Element): string | null =>
  indexIn("contrast:holder-look", holder, () => {
    const inside = holder.querySelectorAll("*");

    if (inside.length > MAX_HOLDER) {
      return null;
    }

    const look: unknown[] = [
      location.href,
      window.innerWidth,
      getComputedStyle(holder).position,
    ];

    for (let at: Element | null = holder; at; at = flatParentOf(at)) {
      look.push(...partOf(at));
    }

    for (const node of inside) {
      look.push(...partOf(node), getComputedStyle(node).transform);
    }

    return JSON.stringify(look);
  });

const homeOf = (el: Element, ctx: RuleContext): Home | null => {
  const pin = pinHolder(el);
  const holder = pin === null ? null : holderLook(pin);

  if (holder === null || ctx.world === undefined) {
    return null;
  }

  const { color, fontSize, fontWeight } = getComputedStyle(el);

  return {
    holder,
    own: [color, fontSize, fontWeight, el.textContent].join("|"),
    rest: el.getBoundingClientRect(),
    turn: ctx.world.turn(),
  };
};

const standOf = (el: Element, ctx: RuleContext): Stand =>
  indexIn("contrast:stirred", el, () => {
    let sized = el;
    let rect = el.getBoundingClientRect();

    for (
      let up = flatParentOf(el);
      up && rect.width * rect.height === 0;
      up = flatParentOf(up)
    ) {
      sized = up;
      rect = up.getBoundingClientRect();
    }

    return {
      far:
        pinHolder(sized) === null &&
        !pinnedRoots(ctx).some((pin) => sized.contains(pin)),
      rect,
    };
  });

const clearOf = (el: Element, { rest }: Home, ctx: RuleContext): boolean => {
  if (!el.isConnected) {
    return true;
  }

  const { far, rect } = standOf(el, ctx);

  return (
    far &&
    (rect.top + window.scrollY > rest.bottom + NEAR ||
      rect.left + window.scrollX > rest.right + NEAR ||
      rect.right + window.scrollX < rest.left - NEAR)
  );
};

const stillHome = (now: Home, then: Home, ctx: RuleContext): boolean =>
  now.own === then.own &&
  now.holder === then.holder &&
  (ctx.world?.stirredSince(then.turn)?.every((el) => clearOf(el, then, ctx)) ??
    false);

export type { Home };
export { homeOf, stillHome };
