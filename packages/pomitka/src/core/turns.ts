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

const overlaps = (
  start: number,
  size: number,
  other: number,
  span: number
): boolean =>
  Math.min(start + size, other + span) - Math.max(start, other) > SPARE;

const sharesSpot = (a: HTMLElement, b: HTMLElement): boolean =>
  a.offsetParent !== null &&
  a.offsetParent === b.offsetParent &&
  overlaps(a.offsetLeft, a.offsetWidth, b.offsetLeft, b.offsetWidth) &&
  overlaps(a.offsetTop, a.offsetHeight, b.offsetTop, b.offsetHeight);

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

const fadesInTurn = (el: Element, ctx: RuleContext): boolean => {
  const faders = ctx.pass("turns:faders", fadersOf);
  const own = faders.size < 2 ? null : faderOver(el, faders);

  return (
    own !== null &&
    [...faders].some(
      (other) =>
        !own.contains(other) && !other.contains(own) && sharesSpot(own, other)
    )
  );
};

export { fadesInTurn };
