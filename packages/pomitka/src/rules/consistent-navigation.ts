import { describe } from "../core/dom";
import { note } from "../core/sheet";
import { keyOf, nameOf, onRoute, overlap } from "../live/routes";
import type { Nav, Page } from "../live/routes";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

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

const linkName = (nav: Element, key: string, win: Window): string => {
  const link = [...nav.querySelectorAll("a[href]")].find(
    (candidate) => keyOf(candidate, win) === key
  );

  return link === undefined ? "" : nameOf(link);
};

const watch = (ctx: LiveContext): (() => void) =>
  onRoute(ctx, RULE_ID, (before, after, flag) => {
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

      const link = now[at] ?? "";

      flag(nav.el, {
        data: {
          element: describe(nav.el),
          from: before.path,
          link,
          name: linkName(nav.el, link, ctx.win),
          to: after.path,
        },
        reason:
          "the same navigation links come in a different order than on the previous page",
        rule: RULE_ID,
        tier: "review",
      });
    }
  });

const headline = (): string => "navigation links changed order";

const card = (issue: Issue): CardCopy => {
  const name = String(issue.data?.name ?? "");

  return {
    line: `“${name === "" ? String(issue.data?.link) : name}” moved since ${String(issue.data?.from)}`,
    sheet: [
      note("share one nav component"),
      note("fine if they're different menus"),
    ],
  };
};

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
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Nav order?",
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
