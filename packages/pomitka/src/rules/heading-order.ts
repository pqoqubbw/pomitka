import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import { describe, isRendered, isUnexposed, textOf } from "../core/dom";
import { closestOf, hasAttrOf } from "../core/el";
import { MAX_TAG_LEVEL, levelOf } from "../core/heading";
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

const RULE_ID = "heading-order";

const SELECTOR = 'h1, h2, h3, h4, h5, h6, [role~="heading" i], [aria-level]';

const DIALOGS =
  'dialog, [role="dialog" i], [role="alertdialog" i], [aria-modal="true" i]';

const PAGE = Symbol("page");

const counts = (el: Element, ctx: RuleContext): boolean =>
  roleOf(el) === "heading" &&
  !ctx.isOwn(el) &&
  !isUnexposed(el) &&
  isRendered(el) &&
  accessibleName(el).name !== "";

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const last = new Map<Element | typeof PAGE, number>();
  const findings: Finding[] = [];

  for (const el of root.querySelectorAll(SELECTOR)) {
    if (counts(el, ctx)) {
      const group = closestOf(el, DIALOGS) ?? PAGE;
      const level = levelOf(el);
      const before = last.get(group);

      if (before !== undefined && level > before + 1) {
        findings.push({
          data: {
            from: before,
            text: textOf(el),
            to: level,
            where: describe(el),
          },
          node: el,
          reason: `level ${before + 1} is missing, unless this section really sits that deep`,
          rule: RULE_ID,
          tier: "review",
        });
      }

      last.set(group, level);
    }
  }

  return findings;
};

const headline = (issue: Issue): string =>
  `heading level jumps from h${String(issue.data?.from)} to h${String(issue.data?.to)}`;

const TAGGED = /^h[1-6]$/u;

const card = (issue: Issue): CardCopy => {
  const to = Number(issue.data?.to);
  const next = Number(issue.data?.from) + 1;
  const tagged =
    TAGGED.test(issue.el.localName) &&
    !hasAttrOf(issue.el, "aria-level") &&
    next <= MAX_TAG_LEVEL;
  const markup = (level: number): string =>
    tagged ? `<h${level}>` : `aria-level="${level}"`;

  return {
    line: "Moved up to the next level",
    sheet: [
      code("-", markup(to)),
      code("+", markup(next)),
      note("fine if it really sits deeper"),
    ],
  };
};

const value = (issue: Issue): string =>
  `h${String(issue.data?.from)} → h${String(issue.data?.to)}`;

const fix = (issue: Issue): Fix => {
  const next = Number(issue.data?.from) + 1;

  return {
    code: next > MAX_TAG_LEVEL ? `aria-level="${next}"` : `<h${next}>`,
    text: "use the next level down for a subsection, and change the size with css instead of the level",
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["heading", String(issue.data?.text)],
    ["level", String(issue.data?.to)],
    ["previous level", String(issue.data?.from)],
    ["where", String(issue.data?.where)],
  ],
});

const headingOrder: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Heading level?",
    family: "structure",
    help: "screen reader users skim by heading level, and a skipped level suggests a missing section.",
    id: RULE_ID,
    label: "heading order",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "heading skips a level",
    wcag: "1.3.1",
  },
  scope: "page",
  value,
};

export { headingOrder };
