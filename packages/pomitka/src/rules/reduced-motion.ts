import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import { closestOf } from "../core/el";
import { wholeSeconds } from "../core/number";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

const RULE_ID = "reduced-motion";

const QUERY = "(prefers-reduced-motion: reduce)";

const LONG_MS = 5000;

const SMALL_SPINNER = 64;

const MOTION_PROPS = new Set([
  "transform",
  "translate",
  "rotate",
  "scale",
  "offsetDistance",
  "left",
  "right",
  "top",
  "bottom",
  "marginLeft",
  "marginTop",
  "backgroundPosition",
]);

const KEYFRAME_META = new Set([
  "offset",
  "easing",
  "composite",
  "computedOffset",
]);

const ROTATE_ONLY = /^(?:none|rotate(?:z)?\([^)]*\)|\s)*$/iu;

const RECHECK_EVENTS = [
  "animationstart",
  "animationcancel",
  "animationend",
  "transitionrun",
  "transitionend",
  "transitioncancel",
];

type Motion = { name: string; seconds: number | "infinite" };

const nameOf = (animation: Animation): string => {
  if ("animationName" in animation) {
    return String(animation.animationName);
  }

  if ("transitionProperty" in animation) {
    return String(animation.transitionProperty);
  }

  return animation.id || "script animation";
};

const motionOf = (
  animation: Animation,
  target: Element,
  doc: Document
): Motion | null => {
  const { effect } = animation;

  if (
    animation.playState !== "running" ||
    animation.timeline !== DOC.timeline(doc) ||
    !(effect instanceof KeyframeEffect)
  ) {
    return null;
  }

  const timing = effect.getComputedTiming();
  const endless = timing.iterations === Number.POSITIVE_INFINITY;
  const active = Number(timing.activeDuration);

  if (!endless && !(active > LONG_MS)) {
    return null;
  }

  const frames = effect.getKeyframes();
  const props = new Set(
    frames.flatMap((frame) =>
      Object.keys(frame).filter((key) => !KEYFRAME_META.has(key))
    )
  );
  const moving = [...props].filter((prop) => MOTION_PROPS.has(prop));

  if (moving.length === 0) {
    return null;
  }

  const spins =
    moving.every((prop) => prop === "transform" || prop === "rotate") &&
    frames.every((frame) => {
      const value = String(frame.transform ?? "none");

      return frame.rotate !== undefined || ROTATE_ONLY.test(value);
    });
  const rect = target.getBoundingClientRect();

  if (spins && rect.width <= SMALL_SPINNER && rect.height <= SMALL_SPINNER) {
    return null;
  }

  return {
    name: nameOf(animation),
    seconds: endless ? "infinite" : wholeSeconds(active),
  };
};

const watch = (ctx: LiveContext): (() => void) => {
  const media = ctx.win.matchMedia(QUERY);
  const reported = new Set<Element>();
  let timer = 0;

  const scan = ctx.guard((): void => {
    timer = 0;

    const found = new Map<Element, Motion>();

    if (media.matches) {
      for (const animation of ctx.doc.getAnimations()) {
        const { effect } = animation;
        const target = effect instanceof KeyframeEffect ? effect.target : null;

        if (
          target === null ||
          found.has(target) ||
          ctx.isOwn(target) ||
          closestOf(target, "[inert]") !== null
        ) {
          continue;
        }

        const motion = motionOf(animation, target, ctx.doc);

        if (motion !== null && isRendered(target)) {
          found.set(target, motion);
        }
      }
    }

    for (const el of reported) {
      if (!found.has(el)) {
        reported.delete(el);
        ctx.report(el, RULE_ID, null);
      }
    }

    for (const [el, motion] of found) {
      if (!reported.has(el)) {
        reported.add(el);

        const finding: Finding = {
          data: {
            name: motion.name,
            seconds: motion.seconds,
            where: describe(el),
          },
          reason: "reduced motion is on, and this keeps moving",
          rule: RULE_ID,
          tier: "review",
        };

        ctx.report(el, RULE_ID, finding);
      }
    }
  });

  const later = ctx.guard((): void => {
    if (timer === 0) {
      timer = ctx.win.setTimeout(scan, 0);
    }
  });

  media.addEventListener("change", later);

  for (const type of RECHECK_EVENTS) {
    DOC.addEventListener(ctx.doc, type, later, { capture: true });
  }

  scan();

  return () => {
    ctx.win.clearTimeout(timer);
    media.removeEventListener("change", later);

    for (const type of RECHECK_EVENTS) {
      DOC.removeEventListener(ctx.doc, type, later, { capture: true });
    }

    reported.clear();
  };
};

const headline = (): string => "animation ignores reduced motion";

const card = (issue: Issue): CardCopy => ({
  line:
    issue.data?.seconds === "infinite"
      ? "It loops forever"
      : `It runs for ${issue.data?.seconds} s`,
  sheet: [
    { kind: "code", sign: "+", text: "@media (prefers-reduced-motion) {" },
    { kind: "code", sign: "+", text: "  * { animation: none; }" },
    { kind: "code", sign: "+", text: "}" },
    { kind: "note", text: "fine if the movement is small" },
  ],
});

const value = (issue: Issue): string =>
  issue.data?.seconds === "infinite"
    ? "endless motion"
    : `${issue.data?.seconds} s motion`;

const fix = (): Fix => ({
  code: "@media (prefers-reduced-motion: reduce) { * { animation: none; } }",
  text: "stop or shorten this animation when people ask the system for reduced motion",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.where)],
    ["animation", String(issue.data?.name)],
    [
      "runs",
      issue.data?.seconds === "infinite"
        ? "forever"
        : `${issue.data?.seconds} s`,
    ],
  ],
});

const reducedMotion: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Motion?",
    family: "motion",
    help: "people who turn on reduced motion can get dizzy or sick from large or endless movement.",
    id: RULE_ID,
    label: "reduced motion",
    level: "aaa",
    source: "WCAG 2.2",
    tier: "review",
    title: "motion ignores reduced motion",
    wcag: "2.3.3",
  },
  scope: "live",
  value,
  watch,
};

export { reducedMotion };
