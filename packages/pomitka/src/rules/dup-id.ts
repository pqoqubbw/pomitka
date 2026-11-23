import { DOC } from "../core/doc";
import { describe } from "../core/dom";
import { attrOf } from "../core/el";
import { inEpoch, indexIn } from "../core/epoch";
import { scopeOf } from "../core/scope";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "dup-id";

const REFERENCES = ["aria-labelledby", "aria-describedby"];

const WHITESPACE = /\s+/u;

const referencedIds = (el: Element): string[] => {
  const ids = REFERENCES.flatMap((attribute) => {
    const value = attrOf(el, attribute)?.trim() ?? "";

    return value === "" ? [] : value.split(WHITESPACE);
  });

  if (el instanceof HTMLLabelElement && el.htmlFor !== "") {
    ids.push(el.htmlFor);
  }

  return ids;
};

const countOf = (scope: ParentNode, id: string): number => {
  if (!inEpoch() || DOC.compatMode(document) === "BackCompat") {
    return scope.querySelectorAll(`#${CSS.escape(id)}`).length;
  }

  return (
    indexIn("dup-id:counts", scope, () => {
      const counts = new Map<string, number>();

      for (const node of scope.querySelectorAll("[id]")) {
        counts.set(node.id, (counts.get(node.id) ?? 0) + 1);
      }

      return counts;
    }).get(id) ?? 0
  );
};

const check = (el: Element): Finding | null => {
  const scope = scopeOf(el);

  for (const id of referencedIds(el)) {
    const count = countOf(scope, id);

    if (count > 1) {
      return {
        data: { count, id },
        reason: "the first match wins and may be the intended one",
        rule: RULE_ID,
        tier: "review",
      };
    }
  }

  return null;
};

const headline = (issue: Issue): string =>
  `id "${issue.data?.id}" is used ${issue.data?.count} times`;

const value = (issue: Issue): string => `#${issue.data?.id}`;

const fix = (issue: Issue): Fix => ({
  text: `give each element a unique id, then point at the right one: ${issue.data?.id}`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["id", `#${issue.data?.id}`],
    ["matches", String(issue.data?.count)],
    ["referenced by", describe(issue.el)],
  ],
});

const dupId: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "structure",
    gate: { attrs: ["aria-labelledby", "aria-describedby", "for"] },
    help: "an id must be unique, or a reference to it may resolve to the wrong element.",
    id: RULE_ID,
    inputs: "dom",
    label: "duplicate id",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "a referenced id is used more than once",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { dupId };
