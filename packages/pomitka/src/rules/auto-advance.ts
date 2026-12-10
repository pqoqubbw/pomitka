import { accessibleName } from "../core/accname";
import { DOC } from "../core/doc";
import { describe, styleOf } from "../core/dom";
import { closestOf, parentOf } from "../core/el";
import { wholeSeconds } from "../core/number";
import { code } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Track = {
  shown: readonly boolean[];
  from: number;
  count: number;
  done: boolean;
};

const RULE_ID = "auto-advance";
const EVAL_MS = 250;
const LASTS_MS = 5000;
const MIN_ADVANCES = 2;
const MAX_SLIDES = 50;
const MAX_ROOTS = 20;
const MAX_UP = 4;
const MIN_SIDE = 40;

const ATTRIBUTES = [
  "class",
  "style",
  "aria-hidden",
  "hidden",
  "inert",
  "aria-current",
  "aria-selected",
];

const INPUTS = [
  "keydown",
  "pointerdown",
  "pointermove",
  "touchstart",
  "scroll",
  "focusin",
];

const SEEN = {
  checkVisibilityCSS: true,
  opacityProperty: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const CONTROLS =
  'button, [role="button"], [role="switch"], input[type="checkbox"], input[type="button"]';

const PAUSE = /\b(?:pause|stop|play|autoplay|freeze|resume)\b/iu;

const CAROUSEL = '[aria-roledescription="carousel" i]';

const clipOf = (root: Element): DOMRect | null => {
  const body = DOC.body(document);

  for (
    let node: Element | null = root;
    node && node !== body;
    node = parentOf(node)
  ) {
    const style = styleOf(node);

    if (style.overflowX !== "visible" || style.overflowY !== "visible") {
      return node.getBoundingClientRect();
    }
  }

  return null;
};

const showing = (root: Element): boolean[] => {
  const clip = clipOf(root);

  return [...root.children].slice(0, MAX_SLIDES).map((child) => {
    if (!child.checkVisibility(SEEN)) {
      return false;
    }

    const rect = child.getBoundingClientRect();

    return (
      rect.width > 0 &&
      rect.height > 0 &&
      (clip === null ||
        (rect.right > clip.left + 1 &&
          rect.left < clip.right - 1 &&
          rect.bottom > clip.top + 1 &&
          rect.top < clip.bottom - 1))
    );
  });
};

const swapped = (was: readonly boolean[], now: readonly boolean[]): boolean =>
  was.length === now.length &&
  now.some((shown, index) => shown && was[index] === false) &&
  now.some((shown, index) => !shown && was[index] === true);

const isLarge = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return rect.width >= MIN_SIDE && rect.height >= MIN_SIDE;
};

const hasPause = (root: Element): boolean => {
  const carousel = closestOf(root, CAROUSEL);
  let region: Element | null = carousel ?? root;

  for (let up = 0; region && up <= MAX_UP; up += 1) {
    for (const control of region.querySelectorAll(CONTROLS)) {
      if (
        control.hasAttribute("aria-pressed") ||
        control.getAttribute("role") === "switch" ||
        PAUSE.test(accessibleName(control).name)
      ) {
        return true;
      }
    }

    if (carousel) {
      return false;
    }

    region = parentOf(region);
  }

  return false;
};

const pageScroll = (event: Event): boolean =>
  event.type === "scroll" && !(event.target instanceof Element);

const watch = (ctx: LiveContext): (() => void) => {
  const tracks = new Map<Element, Track>();
  const pending = new Set<Element>();
  const started = performance.now();
  let lastInput = Number.NEGATIVE_INFINITY;
  let timer = 0;

  const onInput = ctx.guard((event: Event): void => {
    if (event.isTrusted && !pageScroll(event)) {
      lastInput = performance.now();
    }
  });

  const advance = (root: Element, track: Track, now: number): void => {
    if (lastInput > track.from) {
      track.from = lastInput;
      track.count = 0;
    }

    track.count += 1;

    if (track.count < MIN_ADVANCES || now - track.from < LASTS_MS) {
      return;
    }

    track.done = true;

    if (!hasPause(root)) {
      ctx.report(root, RULE_ID, {
        data: {
          element: describe(root),
          seconds: wholeSeconds(now - track.from),
        },
        reason:
          "couldn't find a visible control that pauses, stops or hides it",
        rule: RULE_ID,
        tier: "review",
      });
    }
  };

  const evaluate = ctx.guard((): void => {
    timer = 0;

    const roots = [...pending].slice(0, MAX_ROOTS);
    const now = performance.now();

    pending.clear();

    if (DOC.visibilityState(ctx.doc) !== "visible") {
      return;
    }

    for (const root of roots) {
      const track = tracks.get(root);

      if (track?.done === true || !root.isConnected || !isLarge(root)) {
        continue;
      }

      const shown = showing(root);

      if (track === undefined) {
        tracks.set(root, {
          count: 0,
          done: false,
          from: Math.max(started, lastInput),
          shown,
        });

        continue;
      }

      if (swapped(track.shown, shown)) {
        advance(root, track, now);
      }

      track.shown = shown;
    }

    for (const root of tracks.keys()) {
      if (!root.isConnected) {
        tracks.delete(root);
      }
    }
  });

  const consider = (el: Element | null): void => {
    if (
      el !== null &&
      el.childElementCount >= 2 &&
      el !== DOC.body(ctx.doc) &&
      el !== DOC.documentElement(ctx.doc) &&
      !ctx.isOwn(el)
    ) {
      pending.add(el);
    }
  };

  const observer = new MutationObserver(
    ctx.guard((records: MutationRecord[]): void => {
      for (const record of records) {
        const { target } = record;

        if (target instanceof Element && !ctx.isOwn(target)) {
          consider(target);
          consider(parentOf(target));
        }
      }

      if (pending.size > 0 && timer === 0) {
        timer = ctx.win.setTimeout(evaluate, EVAL_MS);
      }
    })
  );

  for (const type of INPUTS) {
    ctx.win.addEventListener(type, onInput, { capture: true, passive: true });
  }

  observer.observe(DOC.documentElement(ctx.doc), {
    attributeFilter: ATTRIBUTES,
    attributes: true,
    subtree: true,
  });

  return () => {
    observer.disconnect();
    ctx.win.clearTimeout(timer);

    for (const type of INPUTS) {
      ctx.win.removeEventListener(type, onInput, { capture: true });
    }

    tracks.clear();
    pending.clear();
  };
};

const headline = (): string => "changes by itself with no way to pause";

const value = (): string => "no pause";

const fix = (): Fix => ({
  code: '<button aria-label="Pause slideshow">Pause</button>',
  text: "add a pause or stop button next to the moving content, or let it advance only when people ask for the next slide",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["moving content", String(issue.data?.element)],
    ["changed by itself for", `${issue.data?.seconds} s`],
    ["pause control", "none found"],
  ],
});

const card = (): CardCopy => ({
  line: "Found no control that pauses it",
  sheet: [code("+", "<button>Pause</button>")],
});

const autoAdvance: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Auto-advance?",
    family: "motion",
    help: "content that moves or updates by itself for more than five seconds needs a way to pause, stop or hide it. otherwise it pulls attention and moves on before people finish reading.",
    id: RULE_ID,
    label: "auto-advance",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "content advances by itself with no pause",
    wcag: "2.2.2",
  },
  scope: "live",
  value,
  watch,
};

export { autoAdvance, EVAL_MS, LASTS_MS };
