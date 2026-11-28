import { accessibleName } from "../core/accname";
import { isValidRole, roleTokens } from "../core/aria";
import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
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

const SELECTOR = '[role~="toolbar" i]';

const FALLBACK_REASON =
  "the role attribute lists fallback roles, and browsers differ in which one they use";

const UNSURE_REASON = "the name may come from shadow dom or generated content";

const isToolbar = (el: Element, ctx: RuleContext): boolean =>
  roleTokens(el).find(isValidRole) === "toolbar" &&
  !ctx.isOwn(el) &&
  !isAriaHidden(el) &&
  !isInert(el) &&
  isRendered(el);

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const toolbars = [...root.querySelectorAll(SELECTOR)].filter((el) =>
    isToolbar(el, ctx)
  );

  if (toolbars.length < 2) {
    return [];
  }

  const count = toolbars.length;

  return toolbars.flatMap((el): Finding[] => {
    const { name, unsure } = accessibleName(el);

    if (name !== "") {
      return [];
    }

    const data = { count, where: describe(el) };

    if (unsure || roleTokens(el).length > 1) {
      return [
        {
          data,
          node: el,
          reason: unsure ? UNSURE_REASON : FALLBACK_REASON,
          rule: RULE_ID,
          tier: "review",
        },
      ];
    }

    return [{ data, node: el, rule: RULE_ID, tier: "certain" }];
  });
};

const headline = (issue: Issue): string =>
  `no name to tell ${issue.data?.count} toolbars apart`;

const card = (): CardCopy => ({
  line: "Read out as just “toolbar”",
  sheet: [
    { kind: "code", sign: "+", text: 'aria-label="…"' },
    { kind: "note", text: "name it by what it controls" },
  ],
});

const value = (): string => "no name";

const fix = (): Fix => ({
  code: 'aria-label="Text formatting"',
  text: "give each toolbar a name that tells them apart",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["toolbars on the page", String(issue.data?.count)],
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
    help: "with more than one toolbar on the page, wai-aria 1.2 requires a name on each, so people can tell them apart.",
    id: RULE_ID,
    label: "toolbar name",
    level: "a",
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "one of several toolbars has no accessible name",
    wcag: "4.1.2",
  },
  scope: "page",
  value,
};

export { toolbarName };
