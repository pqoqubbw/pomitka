import { accessibleName } from "../core/accname";
import { isValidRole } from "../core/aria";
import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
import { attrOf } from "../core/el";
import { indexIn } from "../core/epoch";
import { inPresentationalChildren } from "../core/presentational";
import { scopeOf } from "../core/scope";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "container-name";

const WHITESPACE = /\s+/u;

const REQUIRED: ReadonlySet<string> = new Set(["form", "region"]);

const EXPECTED: ReadonlySet<string> = new Set([
  "application",
  "grid",
  "radiogroup",
  "tabpanel",
  "tree",
  "treegrid",
]);

const POPUP_ROLES: ReadonlySet<string> = new Set(["grid", "tree", "treegrid"]);

const CONTROLLERS = "[aria-controls], [aria-owns]";

const EXPECTED_REASON =
  "wai-aria 1.2 marks the name as required for this role, but sets no author must, and nearby text often names it";

const FALLBACK_REASON =
  "the role attribute lists fallback roles, and browsers differ in which one they use";

const UNSURE_REASON = "the name may come from shadow dom or generated content";

const roleTokens = (el: Element): string[] =>
  (attrOf(el, "role") ?? "")
    .trim()
    .toLowerCase()
    .split(WHITESPACE)
    .filter((part) => part !== "");

const controlledIn = (scope: ParentNode): Set<string> =>
  indexIn("container-name:controlled", scope, () => {
    const ids = new Set<string>();

    for (const owner of scope.querySelectorAll(CONTROLLERS)) {
      for (const attribute of ["aria-controls", "aria-owns"]) {
        for (const id of (attrOf(owner, attribute) ?? "").split(WHITESPACE)) {
          ids.add(id);
        }
      }
    }

    return ids;
  });

const isPopup = (el: Element): boolean =>
  el.id !== "" && controlledIn(scopeOf(el)).has(el.id);

const skipped = (el: Element): boolean =>
  isAriaHidden(el) ||
  isInert(el) ||
  !isRendered(el) ||
  inPresentationalChildren(el);

const check = (el: Element): Finding | null => {
  const tokens = roleTokens(el);
  const role = tokens.find(isValidRole);

  if (role === undefined || !(REQUIRED.has(role) || EXPECTED.has(role))) {
    return null;
  }

  if (skipped(el)) {
    return null;
  }

  const { name, unsure } = accessibleName(el);

  if (name !== "") {
    return null;
  }

  if (POPUP_ROLES.has(role) && isPopup(el)) {
    return null;
  }

  const data = { role };

  if (unsure) {
    return { data, reason: UNSURE_REASON, rule: RULE_ID, tier: "review" };
  }

  if (!REQUIRED.has(role)) {
    return { data, reason: EXPECTED_REASON, rule: RULE_ID, tier: "review" };
  }

  return tokens.length > 1
    ? { data, reason: FALLBACK_REASON, rule: RULE_ID, tier: "review" }
    : { data, rule: RULE_ID, tier: "certain" };
};

const headline = (issue: Issue): string =>
  `${issue.data?.role} has no accessible name`;

const value = (): string => "no name";

const fix = (issue: Issue): Fix =>
  issue.data?.role === "tabpanel"
    ? {
        code: 'aria-labelledby="tab-id"',
        text: "point the panel at the tab that opens it",
      }
    : {
        code: 'aria-labelledby="heading-id"',
        text: "point it at its visible heading, or give it an aria-label",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["role", String(issue.data?.role)],
    ["where", describe(issue.el)],
  ],
});

const containerName: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "names",
    gate: { attrs: ["role"] },
    help: "screen readers list regions and forms by name, and announce a container's name when focus enters it. wai-aria 1.2 requires a name on every region and form role.",
    id: RULE_ID,
    label: "container name",
    level: "a",
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "region, form or widget container has no accessible name",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { containerName };
