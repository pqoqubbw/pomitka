import { ROLE_ATTRS, ROLE_ATTRS_1_2, explicitRole, roleOf } from "../core/aria";
import { describe, isAriaHidden, isRendered, tagOf } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-allowed";

const MEDIA_TAGS = new Set(["audio", "video"]);

const DISPUTED_TAGS = new Set([
  "aside",
  "dd",
  "dt",
  "figcaption",
  "footer",
  "form",
  "header",
  "mark",
  "section",
]);

const PRESENTATIONAL = new Set(["none", "presentation"]);

const FALLBACK_ROLES = /\S\s+\S/u;

const NATIVE_FIELDS = new Set(["input", "select", "textarea"]);

const NATIVE_REASON =
  "aria in html allows some extra attributes on native form fields";

const roleFor = (el: Element): string | null => {
  const explicit = explicitRole(el);

  if (FALLBACK_ROLES.test(attrOf(el, "role") ?? "")) {
    return null;
  }

  if (explicit !== null) {
    return PRESENTATIONAL.has(explicit) ? null : roleOf(el);
  }

  const tag = tagOf(el);

  if (MEDIA_TAGS.has(tag)) {
    return "application";
  }

  if (DISPUTED_TAGS.has(tag) || (tag === "input" && hasAttrOf(el, "list"))) {
    return null;
  }

  const role = roleOf(el);

  if (tag === "input" && (role === "" || role === "generic")) {
    return null;
  }

  return role === "" || PRESENTATIONAL.has(role) ? null : role;
};

const unsupportedOf = (el: Element, allowed: ReadonlySet<string>): string[] =>
  el
    .getAttributeNames()
    .filter(
      (name) =>
        ROLE_ATTRS_1_2.has(name) &&
        !allowed.has(name) &&
        attrOf(el, name)?.trim().toLowerCase() !== "false"
    );

const check = (el: Element): Finding | null => {
  if (!el.hasAttributes() || tagOf(el).includes("-")) {
    return null;
  }

  const role = roleFor(el);
  const allowed = role === null ? undefined : ROLE_ATTRS.get(role);

  if (role === null || allowed === undefined) {
    return null;
  }

  const unsupported = unsupportedOf(el, allowed);

  if (unsupported.length === 0 || isAriaHidden(el) || !isRendered(el)) {
    return null;
  }

  const data = { attributes: unsupported.join(", "), role };

  return NATIVE_FIELDS.has(tagOf(el)) && !hasAttrOf(el, "role")
    ? { data, reason: NATIVE_REASON, rule: RULE_ID, tier: "review" }
    : { data, rule: RULE_ID, tier: "certain" };
};

const headline = (issue: Issue): string =>
  `${issue.data?.attributes} is not supported on role ${issue.data?.role}`;

const value = (issue: Issue): string => String(issue.data?.attributes);

const fix = (issue: Issue): Fix => ({
  text: `remove ${issue.data?.attributes}, or use a role that supports it`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["role", String(issue.data?.role)],
    ["not supported", String(issue.data?.attributes)],
    ["where", describe(issue.el)],
  ],
});

const ariaAllowed: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "aria",
    gate: { attributes: true },
    help: "aria 1.2 lists which states and properties each role supports. others are ignored, so the state never reaches assistive tech.",
    id: RULE_ID,
    label: "aria not allowed",
    level: "a",
    local: true,
    shadow: true,
    title: "aria attribute is not supported by the role",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaAllowed };
