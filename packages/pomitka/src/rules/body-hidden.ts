import { DOC } from "../core/doc";
import { attrOf, parentOf } from "../core/el";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "body-hidden";

const isHiddenTrue = (el: Element | null): boolean =>
  el !== null && attrOf(el, "aria-hidden")?.trim().toLowerCase() === "true";

const check = (el: Element): Finding | null => {
  if (el !== DOC.body(el.ownerDocument)) {
    return null;
  }

  if (isHiddenTrue(el)) {
    return { data: { on: "body" }, rule: RULE_ID, tier: "certain" };
  }

  const html = parentOf(el);

  return html?.localName === "html" && isHiddenTrue(html)
    ? { data: { on: "html" }, rule: RULE_ID, tier: "certain" }
    : null;
};

const onOf = (issue: Issue): string => String(issue.data?.on ?? "body");

const headline = (issue: Issue): string =>
  `${onOf(issue)} has aria-hidden=true`;

const value = (issue: Issue): string => `hidden ${onOf(issue)}`;

const fix = (issue: Issue): Fix => ({
  text: `remove aria-hidden from ${onOf(issue)}. to hide the page behind a dialog, use inert or aria-hidden on the app root instead`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `<${onOf(issue)} aria-hidden="true">`],
    ["effect", "the whole page may be hidden from screen readers"],
  ],
});

const bodyHidden: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "aria",
    gate: { tags: ["body"] },
    help: "aria in html does not allow aria-hidden on body or html. browsers that honour it hide every element on the page from screen readers.",
    id: RULE_ID,
    inputs: "dom",
    label: "hidden body",
    level: "a",
    local: true,
    source: "ARIA in HTML",
    tier: "certain",
    title: "body is hidden from assistive technology",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { bodyHidden };
