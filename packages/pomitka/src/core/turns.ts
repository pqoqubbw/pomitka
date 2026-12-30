import type { RuleContext } from "../types";
import { DOC } from "./doc";
import { parentOf } from "./el";
import { callOf, shiftOf } from "./motion";
import type { Shift } from "./motion";
import { everlasting } from "./pulse";

const SPARE = 1;

const PICTURES = "img, svg, picture, video, canvas";

const goesOut = ({ opacity }: ComputedKeyframe): boolean =>
  opacity !== undefined && Number(opacity) === 0;

const showsMore = (el: Element): boolean =>
  (el.textContent ?? "").trim() !== "" || el.querySelector(PICTURES) !== null;

const fadersOf = (): ReadonlySet<HTMLElement> => {
  const faders = new Set<HTMLElement>();

  for (const animation of DOC.getAnimations(document)) {
    const { effect } = animation;

    if (
      effect instanceof KeyframeEffect &&
      effect.pseudoElement === null &&
      effect.target instanceof HTMLElement &&
      !faders.has(effect.target) &&
      everlasting(animation) &&
      showsMore(effect.target) &&
      effect.getKeyframes().some(goesOut)
    ) {
      faders.add(effect.target);
    }
  }

  return faders;
};

const isMoved = (el: Element): boolean => {
  const { rotate, scale, transform, translate } = getComputedStyle(el);

  return [rotate, scale, transform, translate].some(
    (value) => value !== "" && value !== "none"
  );
};

type Movers = Map<Element, Element | null>;

const moverOver = (el: Element, movers: Movers): Element | null => {
  const above = parentOf(el);

  if (above === null) {
    return null;
  }

  const known = movers.get(above);

  if (known !== undefined) {
    return known;
  }

  const mover = isMoved(above) ? above : moverOver(above, movers);

  movers.set(above, mover);

  return mover;
};

type Spot = {
  base: Element | null;
  bottom: number;
  el: HTMLElement;
  left: number;
  mover: Element | null;
  right: number;
  top: number;
};

const spotOf = (el: HTMLElement, movers: Movers): Spot => {
  let base: Element | null = el;
  let left = 0;
  let top = 0;

  for (
    let at: Element | null = el;
    at instanceof HTMLElement;
    at = at.offsetParent
  ) {
    base = at;
    left += at.offsetLeft;
    top += at.offsetTop;
  }

  return {
    base: base === el ? null : base,
    bottom: top + el.offsetHeight,
    el,
    left,
    mover: moverOver(el, movers),
    right: left + el.offsetWidth,
    top,
  };
};

const meets = (a: Spot, b: Spot): boolean =>
  a.base === b.base &&
  a.mover === b.mover &&
  Math.min(a.right, b.right) - Math.max(a.left, b.left) > SPARE &&
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > SPARE &&
  !a.el.contains(b.el) &&
  !b.el.contains(a.el);

const sharersOf = (): ReadonlySet<Element> => {
  const sharers = new Set<Element>();
  const faders = fadersOf();

  if (faders.size < 2) {
    return sharers;
  }

  const movers: Movers = new Map();
  const spots = [...faders]
    .map((el) => spotOf(el, movers))
    .toSorted((a, b) => a.top - b.top);
  let open: Spot[] = [];

  for (const spot of spots) {
    open = open.filter(({ bottom }) => bottom > spot.top);

    for (const other of open) {
      if (meets(spot, other)) {
        sharers.add(spot.el);
        sharers.add(other.el);
      }
    }

    open.push(spot);
  }

  return sharers;
};

const turnOf = (el: Element, ctx: RuleContext): Element | null => {
  const sharers = ctx.pass("turns:sharers", sharersOf);

  if (sharers.size > 0) {
    for (let at: Element | null = el; at; at = parentOf(at)) {
      if (sharers.has(at)) {
        return at;
      }
    }
  }

  return null;
};

const SLIDES = ["transform", "translate"];

const brightnessOf = ({ opacity }: ComputedKeyframe): number =>
  opacity === undefined ? -1 : Number(opacity);

const brightestOf = (animation: Animation): ComputedKeyframe[] => {
  const { effect } = animation;

  if (!(effect instanceof KeyframeEffect) || !everlasting(animation)) {
    return [];
  }

  const frames = effect.getKeyframes();
  const top = Math.max(...frames.map(brightnessOf));

  return frames.some((frame) => SLIDES.some((key) => key in frame))
    ? frames.filter((frame) => brightnessOf(frame) === top)
    : [];
};

const restsOf = (el: Element): Shift[] => {
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const placeOf = (key: string, value: unknown): Shift =>
    shiftOf(callOf(key, value), el, box) ?? { x: 0, y: 0 };
  const now = SLIDES.map((key) => placeOf(key, style.getPropertyValue(key)));
  const rests = el
    .getAnimations()
    .flatMap(brightestOf)
    .map((frame) => {
      const away = { x: 0, y: 0 };

      for (const [at, key] of SLIDES.entries()) {
        const to = placeOf(key, frame[key]);

        away.x += to.x - (now[at]?.x ?? 0);
        away.y += to.y - (now[at]?.y ?? 0);
      }

      return away;
    });

  return rests.length === 0 ? [{ x: 0, y: 0 }] : rests;
};

export { restsOf, turnOf };
