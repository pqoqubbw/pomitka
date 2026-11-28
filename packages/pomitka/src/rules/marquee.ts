import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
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

type State = {
  position: string;
  movingSince: number | null;
  reported: string;
};

const RULE_ID = "marquee";

const CONTROLS =
  'button, input[type="button" i], input[type="checkbox" i], [role="button"], [role="switch"], [role="checkbox"], a[href^="javascript:" i], [onclick]';

const hasControls = (el: Element): boolean =>
  [...DOC.querySelectorAll(el.ownerDocument, CONTROLS)].some(
    (control) => !el.contains(control)
  );

const TICK_MS = 1000;

const IDLE_MAX_MS = 8000;

const HTML_NS = "http://www.w3.org/1999/xhtml";

const INTEGER = /^[\t\n\f\r ]*(?<value>[+-]?\d+)/u;

const MOVING_MS = 5000;

const MOVING_S = wholeSeconds(MOVING_MS);

const positionOf = (el: Element): string => {
  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(el);

  const rect = range.getBoundingClientRect();

  return `${Math.round(rect.left)},${Math.round(rect.top)}`;
};

const integerOf = (raw: string | null): number => {
  const digits = INTEGER.exec(raw ?? "")?.groups?.value;

  return digits === undefined ? Number.NaN : Math.trunc(Number(digits));
};

const hasBox = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return rect.width > 0 && rect.height > 0;
};

const reviewOf = (el: Element): Finding | null => {
  const behavior = attrOf(el, "behavior")?.trim().toLowerCase();
  const loop = integerOf(attrOf(el, "loop"));
  const handlers = [...el.attributes].filter((attr) =>
    attr.name.startsWith("on")
  );
  const base = { rule: RULE_ID, tier: "review" } as const;

  if (hasAttrOf(el, "hidden")) {
    return {
      ...base,
      data: { kind: "hidden" },
      reason: "it has the hidden attribute, but this browser still shows it",
    };
  }

  if (behavior === "slide") {
    return {
      ...base,
      data: { kind: "slide" },
      reason: "it slides in once and stops",
    };
  }

  if (loop > 0) {
    return {
      ...base,
      data: { kind: `loop ${loop}` },
      reason: `it stops after ${loop} loops, which may take under ${MOVING_S} s`,
    };
  }

  if (handlers.length > 0) {
    return {
      ...base,
      data: { kind: "handlers" },
      reason: `${handlers.map((attr) => attr.name).join(", ")} may let people pause it`,
    };
  }

  if (hasControls(el)) {
    return {
      ...base,
      data: { kind: "controls" },
      reason: "a button or link on the page may pause it",
    };
  }

  return null;
};

const isStatic = (el: Element): boolean => {
  const amount = attrOf(el, "scrollamount");

  return integerOf(amount) === 0;
};

const watch = (ctx: LiveContext): (() => void) => {
  const states = new Map<Element, State>();

  const send = (el: Element, state: State, finding: Finding | null): void => {
    const signature =
      finding === null ? "" : `${finding.tier}:${finding.data?.kind}`;

    if (signature !== state.reported) {
      state.reported = signature;
      ctx.report(el, RULE_ID, finding);
    }
  };

  const look = (el: Element, now: number): void => {
    const state = states.get(el) ?? {
      movingSince: null,
      position: "",
      reported: "",
    };

    states.set(el, state);

    if (!isRendered(el) || !hasBox(el) || isStatic(el)) {
      state.position = "";
      state.movingSince = null;
      send(el, state, null);

      return;
    }

    const review = reviewOf(el);

    if (review) {
      send(el, state, review);

      return;
    }

    const position = positionOf(el);

    if (state.position !== "" && position !== state.position) {
      state.movingSince ??= now - TICK_MS;
    } else if (state.position !== "") {
      state.movingSince = null;
    }

    state.position = position;

    const moving =
      state.movingSince !== null && now - state.movingSince >= MOVING_MS;

    if (moving) {
      send(el, state, {
        data: { kind: "endless", seconds: MOVING_S },
        rule: RULE_ID,
        tier: "certain",
      });
    } else if (state.movingSince === null) {
      send(el, state, null);
    }
  };

  const found = DOC.getElementsByTagNameNS(ctx.doc, HTML_NS, "marquee");
  let delay = TICK_MS;
  let timer = 0;

  const tick = ctx.guard((): void => {
    const now = performance.now();

    for (const el of states.keys()) {
      if (!el.isConnected) {
        states.delete(el);
      }
    }

    for (const el of found) {
      if (!ctx.isOwn(el)) {
        look(el, now);
      }
    }

    delay = states.size > 0 ? TICK_MS : Math.min(delay * 2, IDLE_MAX_MS);

    timer = ctx.win.setTimeout(tick, delay);
  });

  tick();

  return () => {
    ctx.win.clearTimeout(timer);
    states.clear();
  };
};

const headline = (issue: Issue): string =>
  issue.tier === "certain"
    ? "scrolls with no way to stop it"
    : `scrolling text may move longer than ${MOVING_S} s`;

const value = (issue: Issue): string =>
  issue.data?.kind === "endless" ? "endless scroll" : String(issue.data?.kind);

const fix = (): Fix => ({
  text: "replace the marquee with static text, or add a visible pause button that stops it",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [
      "found",
      issue.tier === "certain"
        ? `still moving after ${MOVING_S} s`
        : (issue.reason ?? String(issue.data?.kind)),
    ],
    ["where", describe(issue.el)],
  ],
});

const LOOP = /^loop (?<count>\d+)$/u;

const MARQUEE_NOTE = `time it, fine if under ${MOVING_S} s`;

const REVIEW_LINES: Record<string, readonly [string, string]> = {
  controls: ["A control on the page may pause it", "check that it pauses it"],
  handlers: ["A handler on it may pause it", "check that it pauses it"],
  hidden: ["Hidden, but this browser shows it", "fine if it never shows"],
  slide: ["Slides in once and stops", MARQUEE_NOTE],
};

const card = (issue: Issue): CardCopy => {
  if (issue.tier === "certain") {
    return {
      line: "Replaced with static text",
      sheet: [
        { kind: "code", sign: "-", text: "<marquee>…</marquee>" },
        { kind: "code", sign: "+", text: "<p>…</p>" },
        { kind: "note", text: "or add a visible pause button" },
      ],
    };
  }

  const kind = String(issue.data?.kind);
  const count = LOOP.exec(kind)?.groups?.count;
  const [line, note] =
    count === undefined
      ? (REVIEW_LINES[kind] ?? ["It may stop on its own", MARQUEE_NOTE])
      : [
          `Stops after ${count} ${count === "1" ? "loop" : "loops"}`,
          MARQUEE_NOTE,
        ];

  return { line, sheet: [{ kind: "note", text: note }] };
};

const marquee: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Moving text?",
    family: "motion",
    help: `moving text that runs longer than ${MOVING_S} s needs a way to pause, stop or hide it. it distracts and is hard to read.`,
    id: RULE_ID,
    label: "moving text",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "text moves with no way to pause it",
    wcag: "2.2.2",
  },
  scope: "live",
  value,
  watch,
};

export { marquee };
