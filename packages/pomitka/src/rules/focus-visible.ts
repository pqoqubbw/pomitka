import { tagOf } from "../core/dom";
import { same, watchFocusChange } from "../live/focus-style";
import type { CardCopy, Fix, Issue, LiveContext, Rule } from "../types";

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

const headline = (issue: Issue): string =>
  issue.tier === "certain"
    ? "no visible focus style"
    : "nothing visibly changes on focus";

const card = (issue: Issue): CardCopy =>
  issue.tier === "certain"
    ? {
        line: "No style or script reacts to focus",
        sheet: [
          { kind: "code", sign: "+", text: ":focus-visible {" },
          {
            kind: "code",
            sign: "+",
            text: "  outline: 2px solid currentColor;",
          },
          { kind: "code", sign: "+", text: "  outline-offset: 2px;" },
          { kind: "code", sign: "+", text: "}" },
        ],
      }
    : {
        line: "Couldn't prove no style reacts",
        sheet: [{ kind: "note", text: "tab to it and look for a change" }],
      };

const focusVisible: Rule = {
  card,
  fix,
  headline,
  meta: {
    ask: "Focus style?",
    family: "focus",
    help: "keyboard users can't see which element has focus",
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
