import type { Finding, RuleContext } from "../types";
import { recheckQuietly } from "./later";
import { dropFrom, keepIn } from "./undo";

type Shown = {
  at: number;
  found: Finding | null;
  target: string;
  text: string | null;
};

type Stage = { door: IntersectionObserver; shown: WeakMap<Element, Shown> };

const STAGES = new WeakMap<RuleContext, Stage>();

const doorOf = (ctx: RuleContext): IntersectionObserver => {
  const home = new WeakRef(ctx);

  return new IntersectionObserver((entries, self) => {
    const at = home.deref();

    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) {
        self.unobserve(target);

        if (at !== undefined) {
          recheckQuietly(at, 0, target);
        }
      }
    }
  });
};

const stageOf = (ctx: RuleContext): Stage => {
  const stage = STAGES.get(ctx) ?? {
    door: doorOf(ctx),
    shown: new WeakMap<Element, Shown>(),
  };

  STAGES.set(ctx, stage);

  return stage;
};

const onScreen = (
  { bottom, left, right, top }: DOMRect,
  { innerHeight, innerWidth }: Window
): boolean => bottom > 0 && right > 0 && top < innerHeight && left < innerWidth;

type Sure = "gone" | "held" | "sure";

const note = (
  shown: WeakMap<Element, Shown>,
  el: Element,
  now: Shown,
  sure: Sure
): void => {
  if (sure === "sure") {
    keepIn(shown, el, now);
  } else if (sure === "gone") {
    dropFrom(shown, el);
  }
};

const offstage = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext,
  { at, sure }: { at: number; sure: Sure }
): Finding | null => {
  if (ctx.parked === undefined) {
    return found;
  }

  const { door, shown } = stageOf(ctx);
  const now = { at, found, target: ctx.target, text: el.textContent };

  if (onScreen(el.getBoundingClientRect(), ctx.win)) {
    note(shown, el, now, sure);

    return found;
  }

  const known = shown.get(el);

  if (
    known === undefined ||
    known.target !== now.target ||
    known.text !== now.text ||
    !ctx.parked(el, known.at)
  ) {
    return found;
  }

  door.observe(el);

  return known.found;
};

export type { Sure };
export { offstage };
