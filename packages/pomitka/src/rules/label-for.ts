import { describe } from "../core/dom";
import { attrOf } from "../core/el";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "label-for";

const LABELABLE = new Set([
  "button",
  "input",
  "meter",
  "output",
  "progress",
  "select",
  "textarea",
]);

const TEXT = /\S/u;

const filled = (el: Element, name: string): boolean =>
  TEXT.test(attrOf(el, name) ?? "");

const customState = (el: Element): "labelable" | "unknown" | "plain" => {
  if (!el.localName.includes("-")) {
    return "plain";
  }

  const definition = customElements.get(el.localName);

  if (definition === undefined) {
    return "unknown";
  }

  return Reflect.get(definition, "formAssociated") === true
    ? "labelable"
    : "plain";
};

const isLabelable = (el: Element): boolean | null => {
  const tag = el.localName;

  if (LABELABLE.has(tag)) {
    return (
      tag !== "input" ||
      (attrOf(el, "type") ?? "").trim().toLowerCase() !== "hidden"
    );
  }

  const state = customState(el);

  return state === "unknown" ? null : state === "labelable";
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const id = attrOf(el, "for");

  if (el.localName !== "label" || id === null || id === "") {
    return null;
  }

  const target = ctx.byId(el, id);

  if (
    target === null ||
    isLabelable(target) !== false ||
    filled(target, "aria-label") ||
    filled(target, "aria-labelledby")
  ) {
    return null;
  }

  return {
    data: { id, target: describe(target) },
    reason: "the element may get its name another way",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (issue: Issue): string =>
  `label points at ${String(issue.data?.target)}, which can't be labelled`;

const value = (issue: Issue): string => `for="${String(issue.data?.id)}"`;

const fix = (): Fix => ({
  text: "point for at the input, select, textarea or button itself, or name the element with aria-labelledby set to the label's id",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["for", String(issue.data?.id)],
    ["target", String(issue.data?.target)],
    ["label", describe(issue.el)],
  ],
});

const labelFor: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Label?",
    family: "forms",
    gate: { tags: ["label"] },
    help: "a label names only form controls. pointed at anything else, it names nothing and clicking it does nothing.",
    id: RULE_ID,
    inputs: "dom",
    label: "label target",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "label points at an element that can't be labelled",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { labelFor };
