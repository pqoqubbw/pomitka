import { describe } from "../core/dom";
import { onRoute } from "../live/routes";
import type { Link } from "../live/routes";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

const RULE_ID = "consistent-help";
const MIN_FLIPS = 2;

const HELP_NAME =
  /\b(?:help|support|contact|faqs?|live chat|chat with us|customer service|get in touch)\b/iu;

const HELP_HREF =
  /^(?:mailto:|tel:)|\/(?:help|support|contact|faqs?)(?:[/?#.-]|$)/iu;

const isHelp = (link: Link): boolean =>
  HELP_NAME.test(link.name) || HELP_HREF.test(link.key);

const flipsOf = (
  help: string,
  before: readonly string[],
  after: readonly string[]
): number => {
  const old = before.indexOf(help);
  const now = after.indexOf(help);

  return before.filter((key, was) => {
    const is = after.indexOf(key);

    return key !== help && is !== -1 && was < old !== is < now;
  }).length;
};

const watch = (ctx: LiveContext): (() => void) => {
  const flagged = new Set<Element>();

  return onRoute(ctx, (before, after) => {
    for (const el of flagged) {
      ctx.report(el, RULE_ID, null);
    }

    flagged.clear();

    const keysAfter = new Set(after.links.map((link) => link.key));
    const old = before.links
      .map((link) => link.key)
      .filter((key) => keysAfter.has(key));
    const keysBefore = new Set(old);
    const now = after.links
      .map((link) => link.key)
      .filter((key) => keysBefore.has(key));

    for (const link of after.links) {
      const was = before.links.find((item) => item.key === link.key);

      if (
        !was ||
        !isHelp(link) ||
        (was.region === link.region && flipsOf(link.key, old, now) < MIN_FLIPS)
      ) {
        continue;
      }

      flagged.add(link.el);

      ctx.report(link.el, RULE_ID, {
        data: {
          element: describe(link.el),
          from: before.path,
          name: link.name,
          to: after.path,
        },
        reason:
          "the help link sits in a different place than on the previous page",
        rule: RULE_ID,
        tier: "review",
      });
    }
  });
};

const headline = (issue: Issue): string =>
  `"${issue.data?.name}" moved between ${issue.data?.from} and ${issue.data?.to}`;

const value = (): string => "help moved";

const fix = (): Fix => ({
  text: "keep contact, help and chat links in the same place relative to the rest of the page on every page, for example always in the header",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["help", String(issue.data?.name)],
    ["route", `${issue.data?.from} to ${issue.data?.to}`],
  ],
});

const consistentHelp: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "structure",
    help: "help such as contact details, a help page or a chat should sit in the same place relative to the rest of the page on every page, so people who need it can find it again.",
    id: RULE_ID,
    input: true,
    label: "help moved",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "help is in a different place across pages",
    wcag: "3.2.6",
  },
  scope: "live",
  value,
  watch,
};

export { consistentHelp };
