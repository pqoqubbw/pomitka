import { accessibleName } from "../core/accname";
import {
  NAMED_ROLES,
  NAME_FROM_CONTENT,
  NAME_PROHIBITED,
  NAME_PROHIBITED_DRAFT,
  declaredRole,
  explicitRole,
  implicitRole,
  isEditable,
  isValidRole,
  roleOf,
} from "../core/aria";
import { isAriaHidden } from "../core/dom";
import { attrOf, hasAttrOf, parentOf } from "../core/el";
import { PRESENTATIONAL, VOWEL } from "../core/keywords";
import { code, note } from "../core/sheet";
import { HTML_NS } from "../core/text";
import type { CardCopy, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-prohibited";

const PHRASE_ROLES: ReadonlyMap<string, string> = new Map([
  ["caption", "caption"],
  ["code", "code"],
  ["del", "deletion"],
  ["em", "emphasis"],
  ["ins", "insertion"],
  ["p", "paragraph"],
  ["strong", "strong"],
  ["sub", "subscript"],
  ["sup", "superscript"],
]);

const LANDMARK_TAGS = new Set(["header", "footer", "section"]);

const DRAFT_TAGS: ReadonlySet<string> = new Set(["dfn", "dt", "time"]);

const UNNAMED_TAGS: ReadonlySet<string> = new Set(
  "abbr cite figcaption kbd legend mark picture rp rt var".split(" ")
);

const filled = (el: Element, attribute: string): boolean =>
  (attrOf(el, attribute)?.trim() ?? "") !== "";

const implicitOf = (el: Element): string | null => {
  if (
    el.namespaceURI !== HTML_NS ||
    el.localName === "input" ||
    LANDMARK_TAGS.has(el.localName) ||
    DRAFT_TAGS.has(el.localName)
  ) {
    return null;
  }

  const role = PHRASE_ROLES.get(el.localName) ?? implicitRole(el);

  return PRESENTATIONAL.has(role) ? null : role;
};

const WIDGET_ROLES = new Set([
  "button",
  "checkbox",
  "combobox",
  "gridcell",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "searchbox",
  "slider",
  "spinbutton",
  "switch",
  "tab",
  "textbox",
  "treeitem",
]);

const insideNamedContent = (el: Element): boolean => {
  for (let node = parentOf(el); node; node = parentOf(node)) {
    const role = roleOf(node);

    if (WIDGET_ROLES.has(role) || NAME_FROM_CONTENT.has(role)) {
      return true;
    }
  }

  return false;
};

const DRAFT_REASON =
  "this attribute comes from aria 1.3, which is still a draft";

const DRAFT_ROLE_REASON =
  "only the aria 1.3 draft prohibits a name on this role, aria 1.2 allows it";

const BRAILLE_ROLEDESCRIPTION_PROHIBITED = new Set([
  "generic",
  "none",
  "presentation",
]);

const UNNAMED_REASON =
  "the role needs a name to stay a landmark, and this one has none, so the label may be what the author meant to give it";

const skipped = (el: Element): boolean =>
  isEditable(el) || el.localName.includes("-") || insideNamedContent(el);

const effectiveRole = (el: Element): string | null => {
  const role = explicitRole(el);

  return role === null || PRESENTATIONAL.has(role) ? implicitOf(el) : role;
};

const draftRole = (el: Element): string | null =>
  declaredRole(el) ?? effectiveRole(el);

const firstRole = (el: Element): string | null =>
  (attrOf(el, "role") ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/u)
    .find(isValidRole) ?? null;

const unnamedLandmark = (el: Element): boolean => {
  const role = firstRole(el);

  return role !== null && NAMED_ROLES.has(role) && declaredRole(el) !== role;
};

const unnamedTag = (el: Element): boolean =>
  el.namespaceURI === HTML_NS &&
  (UNNAMED_TAGS.has(el.localName) ||
    (el.localName === "area" && !hasAttrOf(el, "href"))) &&
  explicitRole(el) === null;

const labelFinding = (el: Element): Finding | null => {
  if (!filled(el, "aria-label") && !filled(el, "aria-labelledby")) {
    return null;
  }

  const attribute = filled(el, "aria-label") ? "aria-label" : "aria-labelledby";

  if (unnamedTag(el)) {
    return {
      data: { attribute, tag: el.localName },
      rule: RULE_ID,
      source: "ARIA in HTML",
      tier: "certain",
    };
  }

  const role = effectiveRole(el);

  if (role === null) {
    return null;
  }

  const data = { attribute, role };

  if (NAME_PROHIBITED_DRAFT.has(role)) {
    return {
      data,
      reason: DRAFT_ROLE_REASON,
      rule: RULE_ID,
      source: "ARIA 1.3 ED",
      tier: "review",
    };
  }

  if (!NAME_PROHIBITED.has(role)) {
    return null;
  }

  if (!unnamedLandmark(el)) {
    return { data, rule: RULE_ID, tier: "certain" };
  }

  return accessibleName(el).name === ""
    ? { data, reason: UNNAMED_REASON, rule: RULE_ID, tier: "review" }
    : null;
};

const roledescriptionFinding = (el: Element): Finding | null => {
  if (!filled(el, "aria-roledescription")) {
    return null;
  }

  const declared = (attrOf(el, "role") ?? "").trim().toLowerCase();
  const role = effectiveRole(el);

  return role === "generic" && (declared === "" || declared === "generic")
    ? {
        data: { attribute: "aria-roledescription", role },
        rule: RULE_ID,
        tier: "certain",
      }
    : null;
};

const brailleAttribute = (el: Element, role: string): string | null => {
  if (
    filled(el, "aria-braillelabel") &&
    (NAME_PROHIBITED.has(role) || NAME_PROHIBITED_DRAFT.has(role))
  ) {
    return "aria-braillelabel";
  }

  return filled(el, "aria-brailleroledescription") &&
    BRAILLE_ROLEDESCRIPTION_PROHIBITED.has(role)
    ? "aria-brailleroledescription"
    : null;
};

const brailleFinding = (el: Element): Finding | null => {
  const role = draftRole(el);

  if (role === null) {
    return null;
  }

  const attribute = brailleAttribute(el, role);

  return attribute === null
    ? null
    : {
        data: { attribute, role },
        reason: DRAFT_REASON,
        rule: RULE_ID,
        source: "ARIA 1.3 ED",
        tier: "review",
      };
};

const scan = (el: Element): Finding | null => {
  const finding =
    labelFinding(el) ?? roledescriptionFinding(el) ?? brailleFinding(el);

  return finding === null || skipped(el) ? null : finding;
};

const check = (el: Element): Finding | null => {
  const found = scan(el);

  return found === null || isAriaHidden(el) ? null : found;
};

const NOUNS: ReadonlyMap<string, string> = new Map([
  ["aria-braillelabel", "braille label"],
  ["aria-brailleroledescription", "braille role description"],
  ["aria-roledescription", "role description"],
]);

const headline = (issue: Issue): string =>
  `${issue.data?.attribute ?? "aria-label"} ${issue.data?.tag === undefined ? "ignored" : "not allowed"} here`;

const card = (issue: Issue): CardCopy => {
  const attribute = String(issue.data?.attribute ?? "aria-label");
  const role = String(issue.data?.role);
  const tag = issue.el.localName;

  if (issue.data?.tag === "picture") {
    return {
      line: "A picture takes its name from the img inside",
      sheet: [code("", attribute), note("put the words in the alt of the img")],
    };
  }

  if (issue.data?.tag !== undefined) {
    return {
      line: `${VOWEL.test(tag) ? "An" : "A"} ${tag} takes its words from its text`,
      sheet: [code("", attribute), note("put the words in the text")],
    };
  }

  const noun = NOUNS.get(attribute) ?? "name";
  const line =
    role === "generic"
      ? `${VOWEL.test(tag) ? "An" : "A"} ${tag} is generic and takes no ${noun}`
      : `Role ${role} takes no ${noun}`;

  return {
    line,
    sheet: [code("", attribute), note(`or give the ${tag} a role`)],
  };
};

const fix = ({ data }: Issue): Fix => {
  if (data?.tag === undefined) {
    return {
      text: "move the label to a control, or give the element a role",
    };
  }

  return {
    text: `drop ${data.attribute} and put the words in ${data.tag === "picture" ? "the alt of the img inside" : `the text of the ${data.tag}`}`,
  };
};

const ariaProhibited: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    ask: "Label?",
    family: "aria",
    gate: {
      attrs: [
        "aria-label",
        "aria-labelledby",
        "aria-roledescription",
        "aria-braillelabel",
        "aria-brailleroledescription",
      ],
    },
    help: "screen readers ignore a name on a generic element",
    id: RULE_ID,
    label: "label ignored",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "aria-label is not allowed on this element",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { ariaProhibited };
