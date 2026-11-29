import { describe } from "../core/dom";
import { note } from "../core/sheet";
import { onRoute, overlap } from "../live/routes";
import type { Link } from "../live/routes";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

const RULE_ID = "consistent-help";
const MIN_FLIPS = 2;
const MAX_PATH = 20;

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

const watch = (ctx: LiveContext): (() => void) =>
  onRoute(ctx, RULE_ID, (before, after, flag) => {
    const keysBefore = before.links.map((link) => link.key);
    const keysAfter = after.links.map((link) => link.key);
    const old = overlap(keysBefore, keysAfter);
    const now = overlap(keysAfter, keysBefore);

    for (const link of after.links) {
      const was = before.links.find((item) => item.key === link.key);

      if (
        !was ||
        !isHelp(link) ||
        (was.region === link.region && flipsOf(link.key, old, now) < MIN_FLIPS)
      ) {
        continue;
      }

      flag(link.el, {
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

const headline = (): string => "help moved since the previous page";

const shortPath = (path: string): string =>
  path.length > MAX_PATH ? `${path.slice(0, MAX_PATH - 1)}…` : path;

const card = (issue: Issue): CardCopy => ({
  line: `It sat elsewhere on ${shortPath(String(issue.data?.from ?? ""))}`,
  sheet: [note("keep it in the same place")],
});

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
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Help moved?",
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
