import { ATTRS } from "../core/aria";
import { describe } from "../core/dom";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const MAX_DISTANCE = 3;

const distance = (a: string, b: string): number => {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);

  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0] ?? 0;

    row[0] = i;

    for (let j = 1; j <= b.length; j += 1) {
      const saved = row[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      row[j] = Math.min(saved + 1, (row[j - 1] ?? 0) + 1, previous + cost);
      previous = saved;
    }
  }

  return row[b.length] ?? 0;
};

const closestAttr = (name: string): string => {
  let best = "";
  let score = MAX_DISTANCE;

  for (const key of Object.keys(ATTRS)) {
    const current = distance(name, key);

    if (current < score) {
      score = current;
      best = key;
    }
  }

  return best;
};

const check = (el: Element): Finding[] =>
  el
    .getAttributeNames()
    .filter((attribute) => attribute.startsWith("aria-") && !ATTRS[attribute])
    .map((attribute) => ({
      data: { attribute },
      rule: "aria-attr",
      tier: "certain",
    }));

const headline = (issue: Issue): string =>
  `${issue.data?.attribute} does not exist`;

const value = (issue: Issue): string => String(issue.data?.attribute);

const fix = (issue: Issue): Fix => {
  const guess = closestAttr(String(issue.data?.attribute));

  return guess
    ? { code: guess, text: "the browser ignores unknown attributes" }
    : { text: "the browser ignores unknown attributes, check the spelling" };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.attribute)],
    ["where", describe(issue.el)],
  ],
});

const ariaAttr: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "aria",
    help: "check the spelling. unknown aria-* attributes are ignored by assistive tech.",
    id: "aria-attr",
    label: "aria",
    level: "a",
    title: "aria attribute does not exist",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaAttr };
