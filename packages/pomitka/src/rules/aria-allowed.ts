import {
  ROLE_ATTRS,
  ROLE_ATTRS_1_2,
  explicitRole,
  isEditable,
  roleOf,
} from "../core/aria";
import { describe, isAriaHidden, isRendered, tagOf } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, parentOf } from "../core/el";
import { FIELD_TAGS, PRESENTATIONAL, VOWEL } from "../core/keywords";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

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

const SCOPED_TAGS: ReadonlySet<string> = new Set([
  "footer",
  "header",
  "section",
]);

const ROLELESS_TAGS: ReadonlySet<string> = new Set(["label", "legend"]);

const FALLBACK_ROLES = /\S\s+\S/u;

const NATIVE_REASON =
  "aria in html allows some extra attributes on native form fields";

const TREE_ROW_ATTRS: ReadonlySet<string> = new Set([
  "aria-expanded",
  "aria-level",
  "aria-posinset",
  "aria-setsize",
]);

const FLAT_ROW_ATTRS: ReadonlySet<string> = new Set(
  [...(ROLE_ATTRS.get("row") ?? [])].filter((name) => !TREE_ROW_ATTRS.has(name))
);

const FLAT_TABLES: ReadonlySet<string> = new Set(["grid", "table"]);

const inFlatTable = (el: Element): boolean => {
  for (let node = parentOf(el); node; node = parentOf(node)) {
    const role = roleOf(node);

    if (role === "treegrid") {
      return false;
    }

    if (FLAT_TABLES.has(role)) {
      return true;
    }
  }

  return false;
};

const allowedOn = (
  el: Element,
  role: string
): ReadonlySet<string> | undefined => {
  if (ROLELESS_TAGS.has(role)) {
    return ROLE_ATTRS.get("generic");
  }

  return role === "row" && inFlatTable(el)
    ? FLAT_ROW_ATTRS
    : ROLE_ATTRS.get(role);
};

const roleFor = (el: Element): string | null => {
  const explicit = explicitRole(el);

  if (FALLBACK_ROLES.test(attrOf(el, "role") ?? "")) {
    return null;
  }

  if (explicit !== null) {
    return PRESENTATIONAL.has(explicit) ? null : roleOf(el);
  }

  if (isEditable(el)) {
    return null;
  }

  const tag = tagOf(el);

  if (MEDIA_TAGS.has(tag)) {
    return "application";
  }

  if (ROLELESS_TAGS.has(tag)) {
    return tag;
  }

  if (SCOPED_TAGS.has(tag) && roleOf(el) === "generic") {
    return "generic";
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

const FALSE_REASON =
  "the role doesn't support it, but the value is false, and ACT 5c01ea has no failed example with a false value";

type Unsupported = { hard: string[]; soft: string[] };

const unsupportedOf = (
  el: Element,
  allowed: ReadonlySet<string>
): Unsupported => {
  const hard: string[] = [];
  const soft: string[] = [];

  for (const name of el.getAttributeNames()) {
    if (ROLE_ATTRS_1_2.has(name) && !allowed.has(name)) {
      const off = attrOf(el, name)?.trim().toLowerCase() === "false";

      (off ? soft : hard).push(name);
    }
  }

  return { hard, soft };
};

const holderOf = (el: Element): Element | null =>
  closestOf(el, "table") ?? parentOf(el);

const repeats = (
  el: Element,
  role: string,
  names: readonly string[]
): boolean => {
  const holder = holderOf(el);

  if (holder === null) {
    return false;
  }

  for (const twin of holder.querySelectorAll(
    tagOf(el) + names.map((name) => `[${name}]`).join("")
  )) {
    if (
      holderOf(twin) === holder &&
      roleFor(twin) === role &&
      !isAriaHidden(twin) &&
      isRendered(twin)
    ) {
      return twin !== el;
    }
  }

  return false;
};

const check = (el: Element): Finding | null => {
  if (!el.hasAttributes() || tagOf(el).includes("-")) {
    return null;
  }

  const role = roleFor(el);
  const allowed = role === null ? undefined : allowedOn(el, role);

  if (role === null || allowed === undefined) {
    return null;
  }

  const { hard, soft } = unsupportedOf(el, allowed);

  if (
    (hard.length === 0 && soft.length === 0) ||
    isAriaHidden(el) ||
    !isRendered(el)
  ) {
    return null;
  }

  if (FIELD_TAGS.has(tagOf(el)) && !hasAttrOf(el, "role")) {
    return hard.length === 0
      ? null
      : {
          data: { attributes: hard.join(", "), role },
          reason: NATIVE_REASON,
          rule: RULE_ID,
          tier: "review",
        };
  }

  if (hard.length === 0 && repeats(el, role, soft)) {
    return null;
  }

  const source = ROLELESS_TAGS.has(role) ? "ARIA in HTML" : "WAI-ARIA 1.2";

  return hard.length > 0
    ? {
        data: { attributes: hard.join(", "), role },
        rule: RULE_ID,
        source,
        tier: "certain",
      }
    : {
        data: { attributes: soft.join(", "), role },
        reason: FALSE_REASON,
        rule: RULE_ID,
        source,
        tier: "review",
      };
};

const STATES: Record<string, string> = {
  "aria-checked": "checked state",
  "aria-expanded": "expanded state",
  "aria-pressed": "pressed state",
  "aria-selected": "selected state",
  "aria-sort": "sort state",
};

const MAX_ROWS = 4;

const namesOf = (issue: Issue): string[] =>
  String(issue.data?.attributes ?? "")
    .split(", ")
    .filter((name) => name !== "");

const headline = (issue: Issue): string => {
  const names = namesOf(issue);

  return names.length === 1
    ? `unsupported ${names[0]}`
    : `${names.length} unsupported aria attributes`;
};

const lineOf = (role: string, names: readonly string[]): string => {
  if (names.length > 1) {
    return `${ROLELESS_TAGS.has(role) ? "A" : "Role"} ${role} supports ${names.length === 2 ? "neither" : "none of them"}`;
  }

  const [name = ""] = names;

  return `${VOWEL.test(role) ? "An" : "A"} ${role} can't carry ${STATES[name] ?? name}`;
};

const card = (issue: Issue): CardCopy => {
  const names = namesOf(issue);
  const role = String(issue.data?.role);
  const shown = names.length > MAX_ROWS ? names.slice(0, MAX_ROWS - 1) : names;
  const sheet: SheetRow[] = shown.map((name) =>
    code("", `${name}="${attrOf(issue.el, name) ?? ""}"`)
  );

  if (shown.length < names.length) {
    sheet.push(note(`and ${names.length - shown.length} more`));
  }

  if (ROLELESS_TAGS.has(role)) {
    sheet.push(note("only global aria attributes work here"));
  } else {
    sheet.push(
      note(
        names.length === 1
          ? "or use a role that supports it"
          : "or use a role that has them"
      )
    );
  }

  return { line: lineOf(role, names), sheet };
};

const value = (issue: Issue): string => String(issue.data?.attributes);

const fix = (issue: Issue): Fix => ({
  text: ROLELESS_TAGS.has(String(issue.data?.role))
    ? `remove ${issue.data?.attributes}. a ${issue.data?.role} takes only global aria attributes`
    : `remove ${issue.data?.attributes}, or use a role that supports it`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [
      ROLELESS_TAGS.has(String(issue.data?.role)) ? "element" : "role",
      String(issue.data?.role),
    ],
    ["not supported", String(issue.data?.attributes)],
    ["where", describe(issue.el)],
  ],
});

const ariaAllowed: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "ARIA attribute?",
    family: "aria",
    gate: { attributes: true },
    help: "aria 1.2 lists which states and properties each role supports. others are ignored, so the state never reaches assistive tech.",
    id: RULE_ID,
    label: "aria not allowed",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "aria attribute is not supported by the role",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaAllowed };
