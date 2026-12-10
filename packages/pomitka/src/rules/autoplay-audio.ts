import { accessibleName } from "../core/accname";
import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import { hasAttrOf, parentOf } from "../core/el";
import { wholeSeconds } from "../core/number";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Media = HTMLMediaElement & {
  audioTracks?: { length: number };
  mozHasAudio?: boolean;
  webkitAudioDecodedByteCount?: number;
};

type State = { since: number; reported: boolean };

const RULE_ID = "autoplay-audio";

const TICK_MS = 500;

const AUDIBLE_MS = 3000;

const GESTURE_MS = 1000;

const GESTURES = ["pointerdown", "keydown", "click", "touchstart"];

const PAUSE_WORDS = /\b(?:pause|stop|mute|unmute|sound|volume|audio)\b/iu;

const CONTROLS =
  'button, [role="button"], [role="switch"], [role="checkbox"], input[type="button"], input[type="checkbox"], input[type="range"], [role="slider"]';

const isMedia = (node: EventTarget | null): node is Media =>
  node instanceof Element &&
  (node.localName === "video" || node.localName === "audio");

const audible = (el: Media): boolean =>
  !el.paused && !el.ended && !el.muted && el.volume > 0;

const silentTrack = (el: Media): boolean => {
  if (el.mozHasAudio === false) {
    return true;
  }

  if (el.audioTracks !== undefined && el.audioTracks.length === 0) {
    return true;
  }

  return el.webkitAudioDecodedByteCount === 0;
};

const hasPauseControl = (doc: Document): boolean => {
  for (const media of DOC.querySelectorAll(
    doc,
    "audio[controls], video[controls]"
  )) {
    if (isRendered(media)) {
      return true;
    }
  }

  for (const control of DOC.querySelectorAll(doc, CONTROLS)) {
    if (PAUSE_WORDS.test(accessibleName(control).name) && isRendered(control)) {
      return true;
    }
  }

  return false;
};

const watch = (ctx: LiveContext): (() => void) => {
  const states = new Map<Media, State>();
  const touched = new WeakSet<Element>();
  let lastGesture = Number.NEGATIVE_INFINITY;
  let due = performance.now();
  let timer = 0;

  const onGesture = ctx.guard((event: Event): void => {
    lastGesture = performance.now();

    if (event.target instanceof Element) {
      touched.add(event.target);
    }
  });

  const userStarted = (el: Media): boolean => {
    if (performance.now() - lastGesture < GESTURE_MS) {
      return true;
    }

    for (let node: Element | null = el; node; node = parentOf(node)) {
      if (touched.has(node)) {
        return true;
      }
    }

    return false;
  };

  const clear = (el: Media, state: State): void => {
    if (state.reported) {
      ctx.report(el, RULE_ID, null);
    }

    states.delete(el);
  };

  const tick = (): void => {
    const now = performance.now();

    for (const [el, state] of states) {
      if (!el.isConnected || el.paused || el.ended) {
        clear(el, state);
      } else if (!audible(el) || hasAttrOf(el, "controls")) {
        state.since = now;

        if (state.reported) {
          state.reported = false;
          ctx.report(el, RULE_ID, null);
        }
      } else if (
        !state.reported &&
        now - state.since > AUDIBLE_MS &&
        !silentTrack(el) &&
        !hasPauseControl(ctx.doc)
      ) {
        state.reported = true;

        ctx.report(el, RULE_ID, {
          data: {
            seconds: wholeSeconds(now - state.since),
            where: describe(el),
          },
          reason:
            "audio started on its own and no pause or mute control was found",
          rule: RULE_ID,
          tier: "review",
        });
      }
    }
  };

  const arm = ctx.guard((fired: boolean): void => {
    if (fired) {
      timer = 0;
      due += TICK_MS;
      tick();
    }

    if (timer !== 0 || states.size === 0) {
      return;
    }

    const now = performance.now();

    while (due <= now) {
      due += TICK_MS;
    }

    timer = ctx.win.setTimeout(() => {
      arm(true);
    }, due - now);
  });

  const onPlay = ctx.guard((event: Event): void => {
    const el = event.target;

    if (!isMedia(el) || ctx.isOwn(el) || states.has(el)) {
      return;
    }

    if (!userStarted(el)) {
      states.set(el, { reported: false, since: performance.now() });
      arm(false);
    }
  });

  for (const type of GESTURES) {
    DOC.addEventListener(ctx.doc, type, onGesture, { capture: true });
  }

  DOC.addEventListener(ctx.doc, "playing", onPlay, { capture: true });

  for (const media of DOC.querySelectorAll(ctx.doc, "audio, video")) {
    if (
      isMedia(media) &&
      !media.paused &&
      hasAttrOf(media, "autoplay") &&
      !ctx.isOwn(media)
    ) {
      states.set(media, { reported: false, since: performance.now() });
    }
  }

  arm(false);

  return () => {
    ctx.win.clearTimeout(timer);

    for (const type of GESTURES) {
      DOC.removeEventListener(ctx.doc, type, onGesture, { capture: true });
    }

    DOC.removeEventListener(ctx.doc, "playing", onPlay, { capture: true });
    states.clear();
  };
};

const headline = (): string => "plays sound with no way to stop it";

const card = (issue: Issue): CardCopy => ({
  line: "Started with no click or key press",
  sheet: [
    code("+", `<${issue.el.localName} controls>`),
    note("or a pause button near the top"),
  ],
});

const value = (): string => "autoplay audio";

const fix = (): Fix => ({
  code: "<audio controls>",
  text: "do not start sound on load, or show a pause or mute button near the top of the page",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["media", String(issue.data?.where)],
    ["playing", `over ${issue.data?.seconds} s without a click or key press`],
    ["missing", "a visible pause, stop or mute control"],
  ],
});

const autoplayAudio: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Autoplay?",
    family: "media",
    help: "sound that starts on its own and plays longer than 3 s makes screen readers hard to hear unless people can pause or mute it.",
    id: RULE_ID,
    label: "autoplay audio",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "audio plays automatically",
    wcag: "1.4.2",
  },
  scope: "live",
  value,
  watch,
};

export { AUDIBLE_MS, GESTURE_MS, TICK_MS, autoplayAudio };
