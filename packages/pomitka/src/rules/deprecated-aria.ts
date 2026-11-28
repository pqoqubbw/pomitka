import { isValidRole } from "../core/aria";
import { describe, isRendered } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

const RULE_ID = "deprecated-aria";

const WHITESPACE = /\s+/u;

const ROLES: ReadonlyMap<string, string> = new Map([
  ["directory", 'role="list"'],
  ["doc-biblioentry", 'role="listitem"'],
  ["doc-endnote", 'role="listitem"'],
]);

const ATTRIBUTES: readonly string[] = ["aria-dropeffect", "aria-grabbed"];

const NATIVE: ReadonlyMap<string, readonly string[]> = new Map([
  ['role="list"', ["ul", "ol", "menu"]],
  ['role="listitem"', ["li"]],
]);

const SEPARATOR = ", ";

const REASON =
  "deprecated features still work, but screen readers may drop them";

const deprecatedRole = (el: Element): string | null => {
  const role = (attrOf(el, "role") ?? "")
    .trim()
    .toLowerCase()
    .split(WHITESPACE)
    .find(isValidRole);

  return role !== undefined && ROLES.has(role) ? role : null;
};

const check = (el: Element): Finding | null => {
  const role = deprecatedRole(el);
  const found = [
    ...(role === null ? [] : [`role="${role}"`]),
    ...ATTRIBUTES.filter((name) => hasAttrOf(el, name)),
  ];

  if (found.length === 0 || !isRendered(el)) {
    return null;
  }

  return {
    data: { features: found.join(", "), role: role ?? "" },
    reason: REASON,
    rule: RULE_ID,
    tier: "review",
  };
};

const featuresOf = (issue: Issue): string[] =>
  String(issue.data?.features).split(SEPARATOR);

const headline = (issue: Issue): string => {
  const features = featuresOf(issue);
  const role = String(issue.data?.role ?? "");

  if (features.length > 1) {
    return `${features.length} deprecated aria ${role === "" ? "attributes" : "features"}`;
  }

  return role === ""
    ? `deprecated ${features[0]}`
    : `deprecated role "${role}"`;
};

const value = (issue: Issue): string => String(issue.data?.features);

const fix = (issue: Issue): Fix => {
  const replacement = ROLES.get(String(issue.data?.role ?? ""));

  return replacement === undefined
    ? {
        text: "remove aria-grabbed and aria-dropeffect, and describe drag and drop with instructions and live announcements",
      }
    : { code: replacement, text: "use the role that replaced it" };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["deprecated", String(issue.data?.features)],
    ["where", describe(issue.el)],
  ],
});

const attributesOf = (el: Element): SheetRow[] =>
  el
    .getAttributeNames()
    .filter((name) => ATTRIBUTES.includes(name))
    .map((name) => ({
      kind: "code",
      sign: "",
      text: `${name}="${attrOf(el, name) ?? ""}"`,
    }));

const roleRows = (role: string): SheetRow[] => {
  const replacement = ROLES.get(role);

  return [
    { kind: "code", sign: "-", text: `role="${role}"` },
    ...(replacement === undefined
      ? []
      : [{ kind: "code", sign: "+", text: replacement } as const]),
  ];
};

const lineOf = (count: number, role: string): string => {
  if (count > 2) {
    return "Screen readers may drop them";
  }

  if (count === 2) {
    return "Screen readers may drop both";
  }

  return role === ""
    ? "Screen readers may drop it"
    : "Screen readers may drop the role";
};

const roleNote = (issue: Issue, role: string): SheetRow[] => {
  const tag = issue.el.localName;
  const native = NATIVE.get(ROLES.get(role) ?? "") ?? [];

  return native.includes(tag)
    ? [
        {
          kind: "note",
          text: `or remove it on ${tag === "li" ? "an" : "a"} ${tag}`,
        },
      ]
    : [];
};

const card = (issue: Issue): CardCopy => {
  const role = String(issue.data?.role ?? "");
  const count = featuresOf(issue).length;
  const attributes = attributesOf(issue.el);

  if (attributes.length === 0) {
    return {
      line: lineOf(count, role),
      sheet: [...roleRows(role), ...roleNote(issue, role)],
    };
  }

  return {
    line: lineOf(count, role),
    sheet: [
      ...(role === "" ? [] : roleRows(role)),
      ...attributes,
      {
        kind: "note",
        text:
          count === 1
            ? "explain the drag in text"
            : "announce drag and drop instead",
      },
    ],
  };
};

const deprecatedAria: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Deprecated?",
    family: "aria",
    gate: { attrs: ["role", ...ATTRIBUTES] },
    help: "wai-aria 1.2 deprecated these roles and attributes. they still pass, but support may go away.",
    id: RULE_ID,
    label: "deprecated aria",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "review",
    title: "ARIA role or attribute is deprecated",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { deprecatedAria };
