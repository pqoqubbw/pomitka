import type { RuleContext } from "../types";
import { DOC } from "./doc";
import { parentOf } from "./el";
import { everlasting } from "./pulse";

const SPARE = 1;

const goesOut = ({ opacity }: ComputedKeyframe): boolean =>
  opacity !== undefined && Number(opacity) === 0;

const fadersOf = (): ReadonlySet<HTMLElement> => {
  const faders = new Set<HTMLElement>();

  for (const animation of DOC.getAnimations(document)) {
    const { effect } = animation;

    if (
      effect instanceof KeyframeEffect &&
      effect.pseudoElement === null &&
      effect.target instanceof HTMLElement &&
      everlasting(animation) &&
      effect.getKeyframes().some(goesOut)
    ) {
      faders.add(effect.target);
    }
  }

  return faders;
};

type Spot = { root: Element; x: number; y: number };

const spotOf = (el: HTMLElement): Spot => {
  const spot: Spot = { root: el, x: 0, y: 0 };

  for (
    let at: Element | null = el;
    at instanceof HTMLElement;
    at = at.offsetParent
  ) {
    spot.root = at;
    spot.x += at.offsetLeft;
    spot.y += at.offsetTop;
  }

  return spot;
};

const overlaps = (
  start: number,
  size: number,
  other: number,
  span: number
): boolean =>
  Math.min(start + size, other + span) - Math.max(start, other) > SPARE;

const sharesSpot = (a: HTMLElement, b: HTMLElement): boolean => {
  const own = spotOf(a);
  const other = spotOf(b);

  return (
    own.root === other.root &&
    overlaps(own.x, a.offsetWidth, other.x, b.offsetWidth) &&
    overlaps(own.y, a.offsetHeight, other.y, b.offsetHeight)
  );
};

const faderOver = (
  el: Element,
  faders: ReadonlySet<Element>
): HTMLElement | null => {
  for (let at: Element | null = el; at; at = parentOf(at)) {
    if (at instanceof HTMLElement && faders.has(at)) {
      return at;
    }
  }

  return null;
};

const turnOf = (el: Element, ctx: RuleContext): HTMLElement | null => {
  const faders = ctx.pass("turns:faders", fadersOf);
  const own = faders.size < 2 ? null : faderOver(el, faders);

  return own !== null &&
    [...faders].some(
      (other) =>
        !own.contains(other) && !other.contains(own) && sharesSpot(own, other)
    )
    ? own
    : null;
};

export { turnOf };
