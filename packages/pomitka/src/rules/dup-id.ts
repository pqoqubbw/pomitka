import { DOC } from "../core/doc";
import { describe, tagOf } from "../core/dom";
import { attrOf, domIdOf } from "../core/el";
import { inEpoch, indexIn } from "../core/epoch";
import { scopeOf } from "../core/scope";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "dup-id";

const REFERENCES = ["aria-labelledby", "aria-describedby"];

const WHITESPACE = /\s+/u;

const GETS: Record<string, string> = {
  "aria-describedby": "the description",
  "aria-labelledby": "the name",
  for: "the label",
};

const referencedIds = (el: Element): [string, string][] => {
  const ids = REFERENCES.flatMap((attribute) => {
    const value = attrOf(el, attribute)?.trim() ?? "";

    return value === ""
      ? []
      : value.split(WHITESPACE).map((id): [string, string] => [attribute, id]);
  });

  if (el instanceof HTMLLabelElement && el.htmlFor !== "") {
    ids.push(["for", el.htmlFor]);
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
        counts.set(domIdOf(node), (counts.get(domIdOf(node)) ?? 0) + 1);
      }

      return counts;
    }).get(id) ?? 0
  );
};

const NAMED =
  "[aria-label], [aria-labelledby], [aria-valuetext], [aria-valuenow]";

const TYPED = "input, select, textarea, [contenteditable]";

const readsAlike = (first: Element, copy: Element): boolean =>
  first.childElementCount === 0 && copy.childElementCount === 0
    ? first.textContent?.trim() === copy.textContent?.trim()
    : first.innerHTML === copy.innerHTML;

const holdsHost = (el: Element): boolean =>
  [el, ...el.querySelectorAll("*")].some(
    (node) => tagOf(node).includes("-") || node.shadowRoot !== null
  );

const sameWords = (scope: ParentNode, id: string): boolean => {
  const read = (): boolean => {
    const [first, ...copies] = scope.querySelectorAll(`#${CSS.escape(id)}`);

    return (
      first !== undefined &&
      first.textContent?.trim() !== "" &&
      !first.matches(NAMED) &&
      !first.matches(TYPED) &&
      first.querySelector(TYPED) === null &&
      !holdsHost(first) &&
      copies.every((copy) => !copy.matches(NAMED) && readsAlike(first, copy))
    );
  };

  return inEpoch() ? indexIn(`dup-id:words:${id}`, scope, read) : read();
};

const check = (el: Element): Finding | null => {
  const scope = scopeOf(el);

  for (const [attr, id] of referencedIds(el)) {
    const count = countOf(scope, id);

    if (count > 1 && (attr === "for" || !sameWords(scope, id))) {
      return {
        data: { attr, count, id },
        reason: "the first match wins and may be the intended one",
        rule: RULE_ID,
        tier: "review",
      };
    }
  }

  return null;
};

const headline = (issue: Issue): string =>
  `${issue.data?.count} elements share this id`;

const card = (issue: Issue): CardCopy => {
  const attr = String(issue.data?.attr ?? "for");

  return {
    line: `Only the first one gets ${GETS[attr] ?? "the reference"}`,
    sheet: [
      code("", `${attr}="${issue.data?.id}"`),
      note("fine if that one is meant"),
    ],
  };
};

const value = (issue: Issue): string => `#${issue.data?.id}`;

const fix = (): Fix => ({
  text: "give each element a unique ID, then point at the right one",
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
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Duplicate ID?",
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
