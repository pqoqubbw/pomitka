import { describe } from "../core/dom";
import { onRoute } from "../live/routes";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

const RULE_ID = "consistent-identification";
const WORD = /\p{L}{2,}/gu;

const wordsOf = (name: string): Set<string> => new Set(name.match(WORD));

const unrelated = (a: string, b: string): boolean => {
  const first = wordsOf(a);
  const second = wordsOf(b);

  return (
    first.size > 0 &&
    second.size > 0 &&
    ![...first].some((word) => second.has(word))
  );
};

const watch = (ctx: LiveContext): (() => void) => {
  const flagged = new Set<Element>();

  return onRoute(ctx, (before, after) => {
    for (const el of flagged) {
      ctx.report(el, RULE_ID, null);
    }

    flagged.clear();

    const names = new Map(before.links.map((link) => [link.key, link.name]));

    for (const link of after.links) {
      const was = names.get(link.key);

      if (was === undefined || !unrelated(was, link.name)) {
        continue;
      }

      flagged.add(link.el);

      ctx.report(link.el, RULE_ID, {
        data: {
          before: was,
          element: describe(link.el),
          from: before.path,
          now: link.name,
          to: after.path,
        },
        reason: "the same link has a different name than on the previous page",
        rule: RULE_ID,
        tier: "review",
      });
    }
  });
};

const headline = (issue: Issue): string =>
  `"${issue.data?.now}" was "${issue.data?.before}" on the previous page`;

const value = (): string => "renamed";

const fix = (): Fix => ({
  text: "give a repeated link the same name on every page, such as search on every page instead of search on one and find on another",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [String(issue.data?.from), String(issue.data?.before)],
    [String(issue.data?.to), String(issue.data?.now)],
  ],
});

const consistentIdentification: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "names",
    help: "a link that does the same thing on several pages should carry the same name, so people recognise it and voice users can say it.",
    id: RULE_ID,
    input: true,
    label: "renamed link",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "same link has different names across pages",
    wcag: "3.2.4",
  },
  scope: "live",
  value,
  watch,
};

export { consistentIdentification };
