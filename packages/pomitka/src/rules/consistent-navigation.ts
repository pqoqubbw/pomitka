import { describe } from "../core/dom";
import { onRoute, overlap } from "../live/routes";
import type { Nav, Page } from "../live/routes";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

const RULE_ID = "consistent-navigation";
const MIN_COMMON = 3;

const matchOf = (nav: Nav, before: Page): Nav | null => {
  let best: Nav | null = null;
  let most = 0;

  for (const candidate of before.navs) {
    const common = overlap(candidate.keys, nav.keys).length;

    if (common > most) {
      best = candidate;
      most = common;
    }
  }

  return best;
};

const watch = (ctx: LiveContext): (() => void) => {
  const flagged = new Set<Element>();

  return onRoute(ctx, (before, after) => {
    for (const el of flagged) {
      ctx.report(el, RULE_ID, null);
    }

    flagged.clear();

    for (const nav of after.navs) {
      const was = matchOf(nav, before);

      if (!was) {
        continue;
      }

      const old = overlap(was.keys, nav.keys);
      const now = overlap(nav.keys, was.keys);
      const at = now.findIndex((key, index) => old[index] !== key);

      if (old.length < MIN_COMMON || at === -1) {
        continue;
      }

      flagged.add(nav.el);

      ctx.report(nav.el, RULE_ID, {
        data: {
          element: describe(nav.el),
          from: before.path,
          link: now[at] ?? "",
          to: after.path,
        },
        reason:
          "the same navigation links come in a different order than on the previous page",
        rule: RULE_ID,
        tier: "review",
      });
    }
  });
};

const headline = (issue: Issue): string =>
  `navigation order changed between ${issue.data?.from} and ${issue.data?.to}`;

const value = (): string => "order changed";

const fix = (): Fix => ({
  text: "render the shared navigation from one component so its links keep the same order on every page",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["route", `${issue.data?.from} to ${issue.data?.to}`],
    ["first moved link", String(issue.data?.link)],
  ],
});

const consistentNavigation: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "structure",
    help: "navigation that repeats across pages should keep its links in the same order, so people who learn where things are can find them again.",
    id: RULE_ID,
    input: true,
    label: "nav order",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "repeated navigation changes order",
    wcag: "3.2.3",
  },
  scope: "live",
  value,
  watch,
};

export { consistentNavigation };
