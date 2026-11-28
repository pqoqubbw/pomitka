import { describe } from "../core/dom";
import { attrOf } from "../core/el";
import { onRoute } from "../live/routes";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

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

const watch = (ctx: LiveContext): (() => void) =>
  onRoute(ctx, RULE_ID, (before, after, flag) => {
    const names = new Map(before.links.map((link) => [link.key, link.name]));

    for (const link of after.links) {
      const was = names.get(link.key);

      if (was === undefined || !unrelated(was, link.name)) {
        continue;
      }

      flag(link.el, {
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

const headline = (): string => "link renamed since the previous page";

const value = (): string => "renamed";

const fix = (): Fix => ({
  text: 'give a repeated link the same name on every page, like "Search" everywhere',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [String(issue.data?.from), String(issue.data?.before)],
    [String(issue.data?.to), String(issue.data?.now)],
  ],
});

const card = (issue: Issue): CardCopy => {
  const tag = issue.el.localName;
  const href = attrOf(issue.el, "href");
  const open = href === null ? `<${tag}>` : `<${tag} href="${href}">`;

  return {
    line: `Matched the name used on ${issue.data?.from}`,
    sheet: [
      { kind: "code", sign: "-", text: `${open}${issue.data?.now}</${tag}>` },
      {
        kind: "code",
        sign: "+",
        text: `${open}${issue.data?.before}</${tag}>`,
      },
      { kind: "note", text: "fine if they do different jobs" },
    ],
  };
};

const consistentIdentification: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Renamed link?",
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
