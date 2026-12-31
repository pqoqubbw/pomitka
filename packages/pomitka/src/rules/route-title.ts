import { DOC } from "../core/doc";
import { textOf } from "../core/dom";
import { checkVisibilityOf } from "../core/el";
import { code, note } from "../core/sheet";
import { onAction } from "../live/action";
import type { Action } from "../live/action";
import { wait } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Page = { title: string; path: string; heading: string };

const RULE_ID = "route-title";

const SITE_SEPARATOR = /\s[|\u2013\u2014-]\s/u;
const LATE_MS = 1000;
const MAX_TEXT = 80;

const headingOf = (doc: Document): Element | null =>
  [...DOC.querySelectorAll(doc, "h1")].find((h1) =>
    checkVisibilityOf(h1, { checkVisibilityCSS: true })
  ) ?? null;

const pageOf = (ctx: LiveContext): Page => {
  const h1 = headingOf(ctx.doc);

  return {
    heading: h1 ? textOf(h1, MAX_TEXT).toLowerCase() : "",
    path: ctx.win.location.pathname,
    title: DOC.title(ctx.doc).trim(),
  };
};

const watch = (ctx: LiveContext): (() => void) => {
  let before: Page = pageOf(ctx);
  let flagged: Element | null = null;

  const clear = (): void => {
    if (flagged?.isConnected === true) {
      ctx.report(flagged, RULE_ID, null);
    }

    flagged = null;
  };

  const judge = ctx.guard(async (was: Page): Promise<void> => {
    await wait(LATE_MS);

    const now = pageOf(ctx);
    const h1 = headingOf(ctx.doc);

    if (
      h1 === null ||
      now.path === was.path ||
      now.heading === "" ||
      now.heading === was.heading
    ) {
      return;
    }

    clear();

    if (now.title !== was.title) {
      return;
    }

    flagged = h1;

    ctx.report(h1, RULE_ID, {
      data: {
        from: was.path,
        heading: now.heading,
        title: now.title || "none",
        to: now.path,
      },
      reason:
        "the page title is the first thing a screen reader says after a route change",
      rule: RULE_ID,
      tier: "review",
    });
  });

  const stop = onAction(ctx.win, {
    begin: ctx.guard((): void => {
      before = pageOf(ctx);
    }),
    end: ctx.guard((action: Action): void => {
      if (action.routed && !action.noisy) {
        judge(before);
      }
    }),
    isOwn: ctx.isOwn,
  });

  return () => {
    stop();
  };
};

const headline = (): string => "title stays the same after navigation";

const value = (): string => "title unchanged";

const fix = (): Fix => ({
  code: "document.title = 'install | acme'",
  text: "set a title for every route that names its content, the way the main heading does",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["route", `${issue.data?.from} to ${issue.data?.to}`],
    ["new heading", String(issue.data?.heading)],
    ["title", String(issue.data?.title)],
  ],
});

const quoted = (text: string): string =>
  text.replace(/\\/gu, "\\\\").replace(/'/gu, "\\'");

const card = (issue: Issue): CardCopy => {
  const title = String(issue.data?.title ?? "none");
  const site =
    title === "none" ? "" : (title.split(SITE_SEPARATOR).at(-1) ?? "");
  const heading = String(issue.data?.heading ?? "");
  const next =
    site === "" || site === heading ? heading : `${heading} | ${site}`;

  return {
    line: "Announced first on every route",
    sheet: [
      code("+", `document.title = '${quoted(next.trim())}';`),
      note("set it on every route change"),
    ],
  };
};

const routeTitle: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Page title?",
    family: "page",
    help: "every view of a single-page app needs its own title. when the route and the main heading change but the title does not, people cannot tell the pages apart in tabs, history and screen readers.",
    id: RULE_ID,
    input: true,
    label: "route title",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "page title stays the same after a route change",
    wcag: "2.4.2",
  },
  scope: "live",
  value,
  watch,
};

export { LATE_MS, routeTitle };
