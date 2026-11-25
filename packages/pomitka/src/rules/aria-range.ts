import { describe } from "../core/dom";
import { attrOf } from "../core/el";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-range";

const INTEGER = /^[-+]?\d+$/u;

const NUMBER = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/iu;

const intOf = (el: Element, attribute: string): number | null => {
  const raw = attrOf(el, attribute)?.trim() ?? "";

  return INTEGER.test(raw) ? Math.trunc(Number(raw)) : null;
};

const numberOf = (el: Element, attribute: string): number | null => {
  const raw = attrOf(el, attribute)?.trim() ?? "";

  return NUMBER.test(raw) ? Number(raw) : null;
};

const finding = (problem: string, detail: string, reason?: string): Finding =>
  reason === undefined
    ? { data: { detail, problem }, rule: RULE_ID, tier: "certain" }
    : { data: { detail, problem }, reason, rule: RULE_ID, tier: "review" };

const SHOULD = "WAI-ARIA asks for this, but browsers clamp the value";

const indexFindings = (el: Element): Finding[] => {
  const out: Finding[] = [];
  const position = intOf(el, "aria-posinset");
  const size = intOf(el, "aria-setsize");

  if (position !== null && position < 1) {
    out.push(finding("posinset", `aria-posinset="${position}"`));
  }

  if (position !== null && size !== null && size >= 0 && position > size) {
    out.push(
      finding(
        "posinset-size",
        `aria-posinset="${position}" aria-setsize="${size}"`
      )
    );
  }

  for (const attribute of ["aria-colindex", "aria-rowindex"]) {
    const index = intOf(el, attribute);

    if (index !== null && index < 1) {
      out.push(finding("index", `${attribute}="${index}"`));
    }
  }

  const level = intOf(el, "aria-level");

  if (level !== null && level < 1) {
    out.push(finding("level", `aria-level="${level}"`, SHOULD));
  }

  return out;
};

const valueFindings = (el: Element): Finding[] => {
  const min = numberOf(el, "aria-valuemin");
  const max = numberOf(el, "aria-valuemax");
  const now = numberOf(el, "aria-valuenow");

  if (min !== null && max !== null && min > max) {
    return [
      finding(
        "min-max",
        `aria-valuemin="${min}" aria-valuemax="${max}"`,
        SHOULD
      ),
    ];
  }

  if (
    now !== null &&
    ((min !== null && now < min) || (max !== null && now > max))
  ) {
    return [finding("now", `aria-valuenow="${now}"`, SHOULD)];
  }

  return [];
};

const check = (el: Element): Finding[] | null => {
  const out = [...indexFindings(el), ...valueFindings(el)];

  return out.length === 0 ? null : out;
};

const HEADLINES: Record<string, string> = {
  index: "index must start at 1",
  level: "aria-level must be 1 or more",
  "min-max": "aria-valuemin is above aria-valuemax",
  now: "aria-valuenow is outside its range",
  posinset: "aria-posinset must be 1 or more",
  "posinset-size": "aria-posinset is larger than aria-setsize",
};

const headline = (issue: Issue): string =>
  HEADLINES[String(issue.data?.problem)] ?? "aria value is out of range";

const value = (): string => "out of range";

const fix = (): Fix => ({
  text: "keep positions, levels and values inside the range the attributes describe",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.detail)],
    ["where", describe(issue.el)],
  ],
});

const ariaRange: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "ARIA range?",
    family: "aria",
    gate: { attributes: true },
    help: "assistive tech reads positions, levels and values from these attributes, so impossible numbers mislead.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "aria value is out of range",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaRange };
