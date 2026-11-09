import { accessibleName } from "../core/accname";
import { NEEDS_NAME, roleOf } from "../core/aria";
import {
  describe,
  isAriaHidden,
  isInert,
  isInvisible,
  isRendered,
} from "../core/dom";
import { inPresentationalChildren } from "../core/presentational";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const FIELD_INPUTS: ReadonlySet<string> = new Set(
  "color date datetime-local file month time week".split(" ")
);

const LABELLED_ROLES: ReadonlySet<string> = new Set([
  "textbox",
  "combobox",
  "searchbox",
  "listbox",
]);

const STATUS_ROLES: ReadonlySet<string> = new Set(["meter", "progressbar"]);

const FRAMES = "iframe, frame";

const hasOwnText = (el: Element): boolean =>
  [...el.childNodes].some(
    (node) =>
      node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim())
  );

const isFirstSummary = (el: Element): boolean =>
  el.parentElement?.localName === "details" &&
  el.parentElement.querySelector(":scope > summary") === el;

const roleToCheck = (el: Element): string | null => {
  if (el.matches(FRAMES)) {
    return "frame";
  }

  if (el instanceof HTMLInputElement) {
    if (el.type === "image") {
      return null;
    }

    if (FIELD_INPUTS.has(el.type)) {
      return "textbox";
    }
  }

  if (el.localName === "summary") {
    return isFirstSummary(el) ? "summary" : null;
  }

  const role = roleOf(el);

  if (role === "img" || role === "tooltip" || !NEEDS_NAME.has(role)) {
    return null;
  }

  return role;
};

const skipped = (el: Element): boolean =>
  isAriaHidden(el) ||
  isInert(el) ||
  !isRendered(el) ||
  inPresentationalChildren(el) ||
  Boolean(el.parentElement?.closest("select, datalist"));

const frameIsNamed = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return (
    rect.width <= 1 ||
    rect.height <= 1 ||
    el.hasAttribute("title") ||
    el.hasAttribute("aria-label") ||
    el.hasAttribute("aria-labelledby")
  );
};

const check = (el: Element): Finding | null => {
  const role = roleToCheck(el);

  if (role === null || skipped(el)) {
    return null;
  }

  if (role === "frame" && frameIsNamed(el)) {
    return null;
  }

  if (
    (el.localName === "button" || el.matches("a[href]")) &&
    hasOwnText(el) &&
    !el.hasAttribute("aria-labelledby")
  ) {
    return null;
  }

  if (isInvisible(el)) {
    return {
      data: { role },
      reason: "the control is invisible and may sit on top of a visible one",
      rule: "name",
      tier: "review",
    };
  }

  const { name, unsure } = accessibleName(el);

  if (name !== "") {
    return null;
  }

  if (unsure) {
    return {
      data: { role },
      reason: "the name may come from shadow dom or generated content",
      rule: "name",
      tier: "review",
    };
  }

  if (STATUS_ROLES.has(role)) {
    return {
      data: { role },
      reason: "status indicators are often described by nearby text",
      rule: "name",
      tier: "review",
    };
  }

  return { data: { role }, rule: "name", tier: "certain" };
};

const headline = (issue: Issue): string =>
  `${issue.data?.role} has no accessible name`;

const value = (): string => "no name";

const fix = (issue: Issue): Fix => {
  const role = String(issue.data?.role);

  if (LABELLED_ROLES.has(role)) {
    return {
      code: `<label for="${issue.el.id || "id"}">…</label>`,
      text: "add a visible label that points at the field",
    };
  }

  if (role === "frame") {
    return { code: 'title="…"', text: "give the frame a title" };
  }

  return { code: 'aria-label="…"', text: "give it a name" };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["role", String(issue.data?.role)],
    ["where", describe(issue.el)],
  ],
});

const name: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "names",
    help: "screen readers announce an unnamed control as just its role. add a label, visible text or aria-label.",
    id: "name",
    label: "name",
    level: "a",
    title: "interactive element has no accessible name",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { name };
