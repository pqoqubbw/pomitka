import { tagOf } from "../core/dom";
import { same, watchFocusChange } from "../live/focus-style";
import type { Fix, LiveContext, Rule } from "../types";

const RULE_ID = "focus-visible";
const SKIPPED = new Set(["input", "textarea", "select", "canvas", "iframe"]);

const REVIEW_REASON = "nothing around it changed when it got keyboard focus";

const CERTAIN_REASON =
  "no style, script or animation reacts to focus on this element";

const isSkipped = (el: Element): boolean =>
  SKIPPED.has(el.localName) ||
  (el instanceof HTMLElement && el.isContentEditable) ||
  (tagOf(el).includes("-") && el.shadowRoot !== null);

const watch = (ctx: LiveContext): (() => void) =>
  watchFocusChange(ctx, {
    capture: () => null,
    id: RULE_ID,
    judge: (_el, entry, now, calm) => {
      if (!same(entry.focused, now)) {
        return null;
      }

      return entry.provable && calm
        ? { reason: CERTAIN_REASON, rule: RULE_ID, tier: "certain" }
        : { reason: REVIEW_REASON, rule: RULE_ID, tier: "review" };
    },
    skip: isSkipped,
  });

const fix = (): Fix => ({
  code: ":focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }",
  text: "give keyboard focus a visible style",
});

const focusVisible: Rule = {
  fix,
  meta: {
    family: "focus",
    help: "keyboard users need to see which element has focus. add an outline, ring or other clear change on :focus-visible.",
    id: RULE_ID,
    input: true,
    label: "no focus style",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focus is not visible",
    wcag: "2.4.7",
  },
  scope: "live",
  watch,
};

export { focusVisible };
