import { ROLE_ATTRS, explicitRole, roleOf } from "../core/aria";
import {
  FOCUSABLE,
  describe,
  isAriaHidden,
  isInert,
  isRendered,
} from "../core/dom";
import { attrOf, matchesOf } from "../core/el";
import { idCounts, ownersById, rootOf, tokensOf } from "../core/ids";
import type { IdRoot } from "../core/ids";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Focus = "focusable" | "programmatic" | "none" | "elsewhere";

const RULE_ID = "aria-activedescendant";

const WALK_LIMIT = 4096;

const CONTROLLING = new Set(["combobox", "searchbox", "textbox"]);

const EDITABLE =
  '[contenteditable=""], [contenteditable="true" i], [contenteditable="plaintext-only" i]';

const isShown = (el: Element): boolean =>
  isRendered(el) && !isAriaHidden(el) && !isInert(el);

const ownsTarget = (root: IdRoot, owner: Element, target: Element): boolean => {
  const owners = ownersById(root);
  const seen = new Set<Element>();
  const queue = [target];

  while (queue.length > 0 && seen.size < WALK_LIMIT) {
    const next = queue.pop();

    if (next !== undefined && !seen.has(next)) {
      if (next === owner) {
        return true;
      }

      seen.add(next);

      const parent = next.parentElement;

      if (parent !== null) {
        queue.push(parent);
      }

      const id = attrOf(next, "id") ?? "";

      if (id !== "" && (idCounts(root).get(id) ?? 0) === 1) {
        queue.push(...(owners.get(id) ?? []));
      }
    }
  }

  return false;
};

const tabIndexOf = (el: Element): number | null => {
  const raw = attrOf(el, "tabindex")?.trim() ?? "";

  return /^[-+]?\d+$/u.test(raw) ? Number(raw) : null;
};

const canFocus = (el: Element): boolean =>
  matchesOf(el, FOCUSABLE) && !matchesOf(el, ":disabled") && !isInert(el);

const focusOf = (el: Element): Focus => {
  if (canFocus(el)) {
    const index = tabIndexOf(el);

    return index !== null && index < 0 ? "programmatic" : "focusable";
  }

  for (const inner of el.querySelectorAll(FOCUSABLE)) {
    if (canFocus(inner) && isShown(inner)) {
      return "elsewhere";
    }
  }

  return "none";
};

const supportsActive = (el: Element): boolean =>
  ROLE_ATTRS.get(roleOf(el))?.has("aria-activedescendant") === true;

const throughControls = (
  root: IdRoot,
  el: Element,
  target: Element,
  ctx: RuleContext
): "supported" | "unsupported" | null => {
  if (!CONTROLLING.has(roleOf(el))) {
    return null;
  }

  let found: "unsupported" | null = null;

  for (const id of tokensOf(el, "aria-controls")) {
    const controlled = ctx.byId(el, id);

    if (
      controlled !== null &&
      controlled !== target &&
      ownsTarget(root, controlled, target)
    ) {
      if (supportsActive(controlled)) {
        return "supported";
      }

      found = "unsupported";
    }
  }

  return found;
};

const review = (problem: string, id: string, reason: string): Finding => ({
  data: { id, problem },
  reason,
  rule: RULE_ID,
  tier: "review",
});

const FOCUS_REASONS: Record<
  Exclude<Focus, "focusable" | "elsewhere">,
  string
> = {
  none: "the element can't take focus, so the rule may not apply; check how focus reaches it",
  programmatic:
    "the element is focused only from script, if at all, so the rule may not apply",
};

const unowned = (
  el: Element,
  target: Element,
  id: string,
  ambiguous: boolean
): Finding | null => {
  if (explicitRole(el) === null && matchesOf(el, EDITABLE)) {
    return review(
      "editor",
      id,
      "an editable region without a role; the editor may expose the popup another way"
    );
  }

  const focus = focusOf(el);

  if (focus === "elsewhere") {
    return null;
  }

  if (focus !== "focusable") {
    return review("not-owned", id, FOCUS_REASONS[focus]);
  }

  if (ambiguous) {
    return review(
      "not-owned",
      id,
      "this id is used more than once, so the target is unclear"
    );
  }

  if (!isShown(target)) {
    return review(
      "not-owned",
      id,
      "the target is hidden, so the popup may be closed"
    );
  }

  return { data: { id, problem: "not-owned" }, rule: RULE_ID, tier: "certain" };
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const id = attrOf(el, "aria-activedescendant")?.trim() ?? "";
  const root = rootOf(el);

  if (id === "" || root === null || !isShown(el)) {
    return null;
  }

  const target = ctx.byId(el, id);

  if (target === null) {
    return review(
      "missing",
      id,
      "no element has this id now; the popup may be closed or the row virtualized"
    );
  }

  if (target === el) {
    return review("self", id, "the element points at itself");
  }

  if (ownsTarget(root, el, target)) {
    return null;
  }

  const controls = throughControls(root, el, target, ctx);

  if (controls === "supported") {
    return null;
  }

  if (controls === "unsupported") {
    return review(
      "controls",
      id,
      "the target sits in a controlled element whose role doesn't take aria-activedescendant"
    );
  }

  return unowned(el, target, id, (idCounts(root).get(id) ?? 0) > 1);
};

const HEADLINES: Record<string, string> = {
  controls: "active descendant sits in an unexpected popup",
  editor: "active descendant is outside the editor",
  missing: "active descendant does not exist",
  "not-owned": "active descendant is outside the element",
  self: "aria-activedescendant points at itself",
};

const headline = (issue: Issue): string =>
  HEADLINES[String(issue.data?.problem)] ?? "aria-activedescendant is broken";

const value = (issue: Issue): string =>
  issue.data?.problem === "missing" ? "missing ID" : "not owned";

const fix = (issue: Issue): Fix => ({
  text:
    issue.data?.problem === "missing"
      ? `point aria-activedescendant at an element that exists, or clear it while the popup is closed`
      : `put #${issue.data?.id} inside the focused element or its aria-owns, or point aria-controls at the popup that contains it`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["focused", describe(issue.el)],
    ["active", `#${issue.data?.id}`],
    ["controls", attrOf(issue.el, "aria-controls") ?? "none"],
  ],
});

const ariaActivedescendant: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Active item?",
    family: "aria",
    gate: { attrs: ["aria-activedescendant"] },
    help: "the active descendant must be inside the focused element, in its aria-owns, or in the popup a combobox or text box controls.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria",
    level: "a",
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "active descendant is not owned by the focused element",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaActivedescendant };
