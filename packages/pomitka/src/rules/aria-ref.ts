import { accessibleName } from "../core/accname";
import { describe, isUnexposed } from "../core/dom";
import { attrOf } from "../core/el";
import { idCounts, rootOf, tokensOf } from "../core/ids";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-ref";

const ATTRIBUTES = [
  "aria-controls",
  "aria-describedby",
  "aria-details",
  "aria-errormessage",
  "aria-flowto",
  "aria-labelledby",
] as const;

const REASON =
  "no element in this tree has the ID, and the ARIA 1.3 draft lets browsers ignore it";

const ACROSS_REASON =
  "the id is in the page outside this shadow root, so the description never reaches it";

const CLOSED_VALUES = new Set(["false"]);

const valueOf = (el: Element, name: string): string =>
  attrOf(el, name)?.trim().toLowerCase() ?? "";

const NO_POPUP = new Set(["", "false"]);

const closedPopup = (el: Element): boolean =>
  CLOSED_VALUES.has(valueOf(el, "aria-expanded")) ||
  CLOSED_VALUES.has(valueOf(el, "aria-selected")) ||
  (!NO_POPUP.has(valueOf(el, "aria-haspopup")) &&
    valueOf(el, "aria-expanded") !== "true");

const named = (el: Element): boolean => accessibleName(el).name !== "";

const exempt = (el: Element, name: string): boolean => {
  if (name === "aria-controls") {
    return closedPopup(el);
  }

  if (name === "aria-errormessage") {
    return valueOf(el, "aria-invalid") !== "true";
  }

  return name === "aria-labelledby" && !named(el);
};

const outsideTree = (el: Element, root: Node, id: string): boolean =>
  root.nodeType === Node.DOCUMENT_FRAGMENT_NODE &&
  el.ownerDocument.querySelector(`#${CSS.escape(id)}`) !== null;

const missingOf = (
  el: Element,
  name: string,
  counts: ReadonlyMap<string, number>,
  root: Node
): string[] => {
  const missing = tokensOf(el, name).filter((id) => !counts.has(id));

  return name === "aria-describedby"
    ? missing.filter((id) => outsideTree(el, root, id))
    : missing;
};

const check = (el: Element): Finding[] | null => {
  const root = rootOf(el);

  if (root === null || isUnexposed(el)) {
    return null;
  }

  const counts = idCounts(root);
  const findings: Finding[] = [];

  for (const name of ATTRIBUTES) {
    const missing = missingOf(el, name, counts, root);

    if (missing.length > 0 && !exempt(el, name)) {
      findings.push({
        data: { attribute: name, ids: missing.join(" ") },
        reason: name === "aria-describedby" ? ACROSS_REASON : REASON,
        rule: RULE_ID,
        tier: "review",
      });
    }
  }

  return findings.length === 0 ? null : findings;
};

const headline = (issue: Issue): string =>
  `missing id in ${issue.data?.attribute}`;

const value = (issue: Issue): string =>
  String(issue.data?.ids)
    .split(" ")
    .map((id) => `#${id}`)
    .join(" ");

const fix = (issue: Issue): Fix => ({
  text: `point ${issue.data?.attribute} at an element that exists, or remove it while the target is not rendered`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["attribute", String(issue.data?.attribute)],
    ["missing", value(issue)],
    ["where", describe(issue.el)],
  ],
});

const missingLine = (count: number): string => {
  if (count === 1) {
    return "The id is not on the page now";
  }

  return count === 2
    ? "Neither id is on the page now"
    : `None of the ${count} ids are on the page now`;
};

const laterNote = (count: number): string => {
  if (count === 1) {
    return "fine if it renders later";
  }

  return count === 2
    ? "fine if both render later"
    : "fine if they render later";
};

const card = (issue: Issue): CardCopy => {
  const ids = String(issue.data?.ids);
  const count = ids.split(" ").length;

  if (issue.reason === ACROSS_REASON) {
    return {
      line:
        count === 1
          ? "The id is outside this shadow root"
          : "The ids are outside this shadow root",
      sheet: [code("", ids), note("move the text into the same root")],
    };
  }

  return {
    line: missingLine(count),
    sheet: [code("", ids), note(laterNote(count))],
  };
};

const ariaRef: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Missing ID?",
    family: "aria",
    gate: { attrs: [...ATTRIBUTES] },
    help: "an id reference that points at nothing links nothing. assistive tech gets no label, description or relation from it.",
    id: RULE_ID,
    inputs: "dom",
    label: "missing id",
    level: "a",
    source: "ARIA 1.3 ED",
    tier: "review",
    title: "aria attribute points at a missing id",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaRef };
