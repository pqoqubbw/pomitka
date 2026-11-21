import { roleOf } from "../core/aria";
import { describe, isAriaHidden, isRendered, textOf } from "../core/dom";
import { attrOf, closestOf } from "../core/el";
import type {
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

const TAG_LEVEL = /^h(?<level>[1-6])$/u;

const LEVEL = /^[1-9]\d*$/u;

const DEFAULT_LEVEL = 2;

const PAGE = Symbol("page");

const levelOf = (el: Element): number => {
  const aria = attrOf(el, "aria-level")?.trim() ?? "";

  if (LEVEL.test(aria)) {
    return Number(aria);
  }

  const tag = TAG_LEVEL.exec(el.localName);

  return tag?.groups ? Number(tag.groups.level) : DEFAULT_LEVEL;
};

const counts = (el: Element, ctx: RuleContext): boolean =>
  roleOf(el) === "heading" &&
  !ctx.isOwn(el) &&
  !isAriaHidden(el) &&
  isRendered(el);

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
          reason: `level ${before + 1} is skipped; check whether this section really sits that deep`,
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
  `heading jumps from level ${String(issue.data?.from)} to level ${String(issue.data?.to)}`;

const value = (issue: Issue): string =>
  `h${String(issue.data?.from)} → h${String(issue.data?.to)}`;

const fix = (issue: Issue): Fix => ({
  code: `<h${Number(issue.data?.from) + 1}>`,
  text: "use the next level down for a subsection, and change the size with css instead of the level",
});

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
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "structure",
    help: "screen reader users skim by heading level, and a skipped level suggests a missing section.",
    id: RULE_ID,
    label: "heading order",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "heading level skips a level",
    wcag: "1.3.1",
  },
  scope: "page",
  value,
};

export { headingOrder };
