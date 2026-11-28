import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, hasAttrOf, parentOf } from "../core/el";
import { inEpoch, indexIn } from "../core/epoch";
import { scopeOf } from "../core/scope";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

type Leader = { first: Element; count: number };

const RULE_ID = "form-group";

const CHOICES = new Set(["checkbox", "radio"]);

const GROUP_ROLES = new Set(["group", "radiogroup"]);

const CELL_TAGS = new Set(["td", "th"]);

const CELL_ROLES = new Set(["cell", "gridcell"]);

const CELL = Symbol("cell");

const typeOf = (el: Element): string =>
  (attrOf(el, "type") ?? "").trim().toLowerCase();

const nameOf = (el: Element): string => attrOf(el, "name") ?? "";

const isChoice = (el: Element): el is HTMLInputElement =>
  el instanceof HTMLInputElement &&
  CHOICES.has(typeOf(el)) &&
  nameOf(el) !== "";

const groupOf = (el: Element): Element | typeof CELL | null => {
  for (let up = parentOf(el); up !== null; up = parentOf(up)) {
    const tag = up.localName;

    if (CELL_TAGS.has(tag)) {
      return CELL;
    }

    if (tag === "fieldset" || hasAttrOf(up, "role")) {
      const role = roleOf(up);

      if (GROUP_ROLES.has(role)) {
        return up;
      }

      if (CELL_ROLES.has(role)) {
        return CELL;
      }
    }
  }

  return null;
};

const counts = (el: Element): boolean => isRendered(el) && !isAriaHidden(el);

const keyOf = (el: Element): string => `${typeOf(el)}\u0000${nameOf(el)}`;

const leadersOf = (
  inputs: Iterable<Element>
): Map<string, Map<HTMLFormElement | null, Leader>> => {
  const leaders = new Map<string, Map<HTMLFormElement | null, Leader>>();

  for (const input of inputs) {
    if (isChoice(input) && groupOf(input) === null && counts(input)) {
      const key = keyOf(input);
      const byForm =
        leaders.get(key) ?? new Map<HTMLFormElement | null, Leader>();
      const known = byForm.get(input.form);

      if (known) {
        known.count += 1;
      } else {
        byForm.set(input.form, { count: 1, first: input });
      }

      leaders.set(key, byForm);
    }
  }

  return leaders;
};

const leaderOf = (el: HTMLInputElement): Leader | undefined => {
  const scope = scopeOf(el);

  if (!inEpoch()) {
    return leadersOf(
      scope.querySelectorAll(`input[name="${CSS.escape(nameOf(el))}"]`)
    )
      .get(keyOf(el))
      ?.get(el.form);
  }

  return indexIn("form-group:leaders", scope, () =>
    leadersOf(scope.querySelectorAll("input[name]"))
  )
    .get(keyOf(el))
    ?.get(el.form);
};

const choiceFinding = (el: Element): Finding | null => {
  if (!isChoice(el) || groupOf(el) !== null || !counts(el)) {
    return null;
  }

  const leader = leaderOf(el);

  return leader?.first === el && leader.count > 1
    ? {
        data: {
          count: leader.count,
          kind: "ungrouped",
          name: nameOf(el),
          type: typeOf(el),
        },
        reason: "a nearby heading may already name the options visually",
        rule: RULE_ID,
        tier: "review",
      }
    : null;
};

const legendCount = (el: Element): number =>
  [...el.children].filter((child) => child.localName === "legend").length;

const groupsChoices = (fieldset: Element): boolean => {
  const seen = new Set<string>();

  for (const input of fieldset.querySelectorAll("input[name]")) {
    if (isChoice(input) && groupOf(input) === fieldset && counts(input)) {
      const key = keyOf(input);

      if (seen.has(key)) {
        return true;
      }

      seen.add(key);
    }
  }

  return false;
};

const fieldsetFinding = (el: Element): Finding | null => {
  if (el.localName !== "fieldset" || isAriaHidden(el)) {
    return null;
  }

  const legends = legendCount(el);

  if (legends > 1) {
    return {
      data: { count: legends, kind: "legends" },
      reason: "only the first legend names the group",
      rule: RULE_ID,
      tier: "review",
    };
  }

  const { name, unsure } = accessibleName(el);

  return name === "" && !unsure && groupsChoices(el)
    ? {
        data: { kind: "unnamed" },
        reason: "a nearby heading may already name the options visually",
        rule: RULE_ID,
        tier: "review",
      }
    : null;
};

const check = (el: Element): Finding | null =>
  el.localName === "fieldset" ? fieldsetFinding(el) : choiceFinding(el);

const choices = (issue: Issue): string =>
  issue.data?.type === "radio" ? "radio buttons" : "checkboxes";

const headline = (issue: Issue): string => {
  switch (String(issue.data?.kind)) {
    case "legends": {
      return `${String(issue.data?.count)} legends in one fieldset`;
    }

    case "unnamed": {
      return "option group has no legend";
    }

    default: {
      return `${String(issue.data?.count)} ${choices(issue)} with no fieldset`;
    }
  }
};

const value = (issue: Issue): string => {
  switch (String(issue.data?.kind)) {
    case "legends": {
      return `${String(issue.data?.count)} legends`;
    }

    case "unnamed": {
      return "no legend";
    }

    default: {
      return `name="${String(issue.data?.name)}"`;
    }
  }
};

const fix = (issue: Issue): Fix => {
  switch (String(issue.data?.kind)) {
    case "legends": {
      return {
        text: "keep one legend as the first child of the fieldset, and turn the others into plain text",
      };
    }

    case "unnamed": {
      return {
        code: "<legend>question</legend>",
        text: "add a legend as the first child that asks the question",
      };
    }

    default: {
      return {
        code: "<fieldset><legend>question</legend>…</fieldset>",
        text: `wrap the ${choices(issue)} in a fieldset with a legend, or in an element with role="${issue.data?.type === "radio" ? "radiogroup" : "group"}" and aria-labelledby`,
      };
    }
  }
};

const evidence = (issue: Issue): Evidence => {
  const pairs: [string, string][] =
    issue.data?.kind === "legends" || issue.data?.kind === "unnamed"
      ? [["where", describe(issue.el)]]
      : [
          ["name", String(issue.data?.name)],
          [choices(issue), String(issue.data?.count)],
          ["first", describe(issue.el)],
        ];

  return { kind: "pairs", pairs };
};

const card = (issue: Issue): CardCopy => {
  switch (String(issue.data?.kind)) {
    case "legends": {
      return {
        line: "Only the first one names the group",
        sheet: [
          { kind: "code", sign: "-", text: "<legend>…</legend>" },
          { kind: "code", sign: "+", text: "<p>…</p>" },
          { kind: "note", text: "for each legend after the first" },
        ],
      };
    }

    case "unnamed": {
      return {
        line: "No question is read before them",
        sheet: [
          { kind: "code", sign: "+", text: "<legend>…</legend>" },
          { kind: "note", text: "fine if a heading above asks it" },
        ],
      };
    }

    default: {
      return {
        line: "Each is read with no question",
        sheet: [
          { kind: "code", sign: "+", text: "<fieldset>" },
          { kind: "code", sign: "+", text: "  <legend>…</legend>" },
          { kind: "code", sign: "+", text: "  …" },
          { kind: "code", sign: "+", text: "</fieldset>" },
          { kind: "note", text: "fine if each label stands alone" },
        ],
      };
    }
  }
};

const formGroup: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Group?",
    family: "structure",
    gate: { tags: ["fieldset", "input"] },
    help: "screen readers announce the group name before each option, so related radio buttons and checkboxes need a named group.",
    id: RULE_ID,
    label: "form group",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "related options are not in a named group",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { formGroup };
