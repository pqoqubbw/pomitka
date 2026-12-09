import { DOC } from "../core/doc";
import { wholeSeconds } from "../core/number";
import { note } from "../core/sheet";
import { navigationOf } from "../live/action";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

const RULE_ID = "timed-redirect";
const MIN_DELAY_MS = 1000;
const MAX_DELAY_MS = 72_000_000;
const QUIET_INPUT_MS = 5000;
const NETWORK_MS = 1000;
const NETWORK_CHECK_MS = 100;
const RESOURCE_BUFFER = 250;

const INPUTS = ["keydown", "pointerdown", "mousedown", "touchstart", "submit"];

const SKIPPED_TYPES = new Set(["reload", "traverse"]);

const loadEnd = (): number => {
  const [entry] = performance.getEntriesByType("navigation");

  return entry instanceof PerformanceNavigationTiming ? entry.loadEventEnd : 0;
};

const networkBusy = (since: number): boolean => {
  const entries = performance.getEntriesByType("resource");

  return (
    entries.length >= RESOURCE_BUFFER ||
    entries.some(
      (entry) =>
        entry instanceof PerformanceResourceTiming &&
        entry.responseEnd >= since - NETWORK_MS
    )
  );
};

const watch = (ctx: LiveContext): (() => void) => {
  const navigation = navigationOf(ctx.win);
  let lastInput = Number.NEGATIVE_INFINITY;
  let timer = 0;

  const onInput = ctx.guard((event: Event): void => {
    if (event.isTrusted) {
      lastInput = performance.now();
    }
  });

  const report = ctx.guard((at: number, to: string, kind: string): void => {
    if (networkBusy(at)) {
      return;
    }

    const html = DOC.documentElement(ctx.doc);
    const start = Math.max(loadEnd(), lastInput);

    ctx.report(html, RULE_ID, {
      data: { delay: wholeSeconds(at - start), kind, to },
      reason:
        "couldn't tell whether people can turn off, adjust or extend this time limit",
      rule: RULE_ID,
      tier: "review",
    });
  });

  const onNavigate = ctx.guard((event: NavigateEvent): void => {
    const at = performance.now();
    const end = loadEnd();
    const destination = new URL(event.destination.url);

    if (
      event.userInitiated ||
      event.hashChange ||
      typeof event.downloadRequest === "string" ||
      SKIPPED_TYPES.has(event.navigationType) ||
      DOC.readyState(ctx.doc) !== "complete" ||
      end === 0 ||
      at - end < MIN_DELAY_MS ||
      at - end > MAX_DELAY_MS ||
      at - lastInput < QUIET_INPUT_MS ||
      DOC.querySelector(ctx.doc, 'meta[http-equiv="refresh" i]') !== null ||
      (event.destination.sameDocument &&
        destination.pathname === ctx.win.location.pathname)
    ) {
      return;
    }

    const kind = event.destination.sameDocument ? "route" : "page";

    ctx.win.clearTimeout(timer);

    timer = ctx.win.setTimeout(() => {
      report(at, destination.pathname, kind);
    }, NETWORK_CHECK_MS);
  });

  for (const type of INPUTS) {
    ctx.win.addEventListener(type, onInput, { capture: true, passive: true });
  }

  navigation?.addEventListener("navigate", onNavigate);

  return () => {
    for (const type of INPUTS) {
      ctx.win.removeEventListener(type, onInput, { capture: true });
    }

    navigation?.removeEventListener("navigate", onNavigate);
    ctx.win.clearTimeout(timer);
  };
};

const headline = (issue: Issue): string =>
  `moves to another page after ${issue.data?.delay} s`;

const card = (issue: Issue): CardCopy => ({
  line: `Went to ${issue.data?.to} with no input`,
  sheet: [note("fine if people can extend it")],
});

const value = (issue: Issue): string => `redirect ${issue.data?.delay} s`;

const fix = (): Fix => ({
  text: "let people follow a link instead of moving them on a timer, or warn them and let them extend the time",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["went to", String(issue.data?.to)],
    ["after", `${issue.data?.delay} s without any input`],
    ["kind", issue.data?.kind === "route" ? "client route" : "page load"],
  ],
});

const timedRedirect: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Redirect?",
    family: "page",
    help: "a script moved the page on with no click or key press, long after it loaded. a time limit like this cuts people off before they finish reading or typing.",
    id: RULE_ID,
    label: "timed redirect",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "page redirects on a timer",
    wcag: "2.2.1",
  },
  scope: "live",
  value,
  watch,
};

export { NETWORK_CHECK_MS, timedRedirect };
