import { DOC } from "../core/doc";
import { attrOf } from "../core/el";
import type { Evidence, Finding, Fix, Rule } from "../types";

const RULE_ID = "body-hidden";

const check = (el: Element): Finding | null =>
  el === DOC.body(el.ownerDocument) &&
  attrOf(el, "aria-hidden")?.trim().toLowerCase() === "true"
    ? {
        reason:
          "current browsers ignore aria-hidden on body, but older safari and firefox versions hide the whole page",
        rule: RULE_ID,
        tier: "review",
      }
    : null;

const headline = (): string => "body has aria-hidden=true";

const value = (): string => "hidden body";

const fix = (): Fix => ({
  text: "remove aria-hidden from body. to hide the page behind a dialog, use inert or aria-hidden on the app root instead",
});

const evidence = (): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", '<body aria-hidden="true">'],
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
    help: "aria-hidden on body is not allowed. browsers that still honour it hide every element on the page from screen readers.",
    id: RULE_ID,
    inputs: "dom",
    label: "hidden body",
    level: "a",
    local: true,
    title: "body is hidden from assistive technology",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { bodyHidden };
