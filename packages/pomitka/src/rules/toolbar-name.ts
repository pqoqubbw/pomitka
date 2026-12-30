import { accessibleName } from "../core/accname";
import { isValidRole, roleTokens } from "../core/aria";
import {
  describe,
  isAriaHidden,
  isFocusable,
  isInert,
  isRendered,
} from "../core/dom";
import { FALLBACK_REASON, UNSURE_REASON } from "../core/reasons";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "toolbar-name";

const SPLITTER_REASON =
  "wai-aria 1.2 only advises a name on each splitter, so a page may rely on what is around it";

type Kind = { noun: string; role: string };

const TOOLBAR: Kind = { noun: "toolbars", role: "toolbar" };

const SPLITTER: Kind = { noun: "splitters", role: "separator" };

const shownIn = (
  root: Element,
  { role }: Kind,
  ctx: RuleContext
): readonly Element[] =>
  [...root.querySelectorAll(`[role~="${role}" i]`)].filter(
    (el) =>
      roleTokens(el).find(isValidRole) === role &&
      (role !== SPLITTER.role || isFocusable(el)) &&
      !ctx.isOwn(el) &&
      !isAriaHidden(el) &&
      !isInert(el) &&
      isRendered(el)
  );

const doubtOf = (el: Element, kind: Kind, unsure: boolean): string | null => {
  if (unsure) {
    return UNSURE_REASON;
  }

  if (roleTokens(el).length > 1) {
    return FALLBACK_REASON;
  }

  return kind === SPLITTER ? SPLITTER_REASON : null;
};

const unnamed = (root: Element, kind: Kind, ctx: RuleContext): Finding[] => {
  const shown = shownIn(root, kind, ctx);
  const count = shown.length;

  if (count < 2) {
    return [];
  }

  return shown.flatMap((el): Finding[] => {
    const { name, unsure } = accessibleName(el);

    if (name !== "") {
      return [];
    }

    const reason = doubtOf(el, kind, unsure);
    const found = {
      data: { count, noun: kind.noun, where: describe(el) },
      node: el,
      rule: RULE_ID,
    };

    return [
      reason === null
        ? { ...found, tier: "certain" }
        : { ...found, reason, tier: "review" },
    ];
  });
};

const check = (root: Element, ctx: RuleContext): Finding[] => [
  ...unnamed(root, TOOLBAR, ctx),
  ...unnamed(root, SPLITTER, ctx),
];

const splits = (issue: Issue): boolean => issue.data?.noun === SPLITTER.noun;

const headline = (issue: Issue): string =>
  `no name to tell ${issue.data?.count} ${issue.data?.noun} apart`;

const card = (issue: Issue): CardCopy => ({
  line: `Read out as just “${splits(issue) ? SPLITTER.role : TOOLBAR.role}”`,
  sheet: [
    code("+", 'aria-label="…"'),
    note(
      splits(issue)
        ? "name it by the pane it resizes"
        : "name it by what it controls"
    ),
  ],
});

const value = (): string => "no name";

const fix = (issue: Issue): Fix =>
  splits(issue)
    ? {
        code: 'aria-label="Sidebar width"',
        text: "give each splitter a name that says which pane it resizes",
      }
    : {
        code: 'aria-label="Text formatting"',
        text: "give each toolbar a name that tells them apart",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [`${issue.data?.noun} on the page`, String(issue.data?.count)],
    ["where", String(issue.data?.where)],
  ],
});

const toolbarName: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Name?",
    family: "names",
    help: "with more than one toolbar on the page, wai-aria 1.2 requires a name on each, so people can tell them apart. it advises the same for splitters that take focus.",
    id: RULE_ID,
    label: "toolbar name",
    level: "a",
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "one of several toolbars or splitters has no accessible name",
    wcag: "4.1.2",
  },
  scope: "page",
  value,
};

export { toolbarName };
