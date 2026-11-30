import { DOC } from "../core/doc";
import { describe, isInert, isRendered } from "../core/dom";
import { matchesOf, parentOf } from "../core/el";
import { note } from "../core/sheet";
import { countInput, onKeyboardFocus, wait } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

const RULE_ID = "focus-lost";
const REASON = "focus fell back to the page after the element went away";
const MOVED = "focus fell back to the page after the element moved in the DOM";

const ancestorsOf = (el: Element): Element[] => {
  const list: Element[] = [];

  for (let node = parentOf(el); node; node = parentOf(node)) {
    list.push(node);
  }

  return list;
};

const isGone = (el: Element): boolean =>
  !el.isConnected ||
  !isRendered(el) ||
  isInert(el) ||
  matchesOf(el, ":disabled");

const anchorFor = (el: Element, ancestors: readonly Element[]): Element =>
  el.isConnected
    ? el
    : (ancestors.find((node) => node.isConnected) ?? DOC.body(document));

const fellBack = (): boolean => {
  const active = DOC.activeElement(document);

  return active === null || active === DOC.body(document);
};

const watch = (ctx: LiveContext): (() => void) => {
  const input = countInput();

  const check = ctx.guard(async (el: Element): Promise<void> => {
    const seen = input.count();
    const ancestors = ancestorsOf(el);
    const place = { next: el.nextSibling, parent: el.parentNode };

    await wait(0);

    if (input.count() !== seen || !DOC.hasFocus(document)) {
      return;
    }

    if (!fellBack()) {
      if (el.isConnected) {
        ctx.report(el, RULE_ID, null);
      }

      return;
    }

    const moved =
      el.parentNode !== place.parent || el.nextSibling !== place.next;
    const finding: Finding =
      isGone(el) || moved
        ? {
            data: { element: describe(el) },
            reason: moved ? MOVED : REASON,
            rule: RULE_ID,
            tier: "review",
            wcag: "2.4.3",
          }
        : { data: { element: describe(el) }, rule: RULE_ID, tier: "certain" };

    ctx.report(anchorFor(el, ancestors), RULE_ID, finding);
  });

  const keyboard = onKeyboardFocus(
    ctx.isOwn,
    (el) => {
      check(el);
    },
    "focus"
  );

  return () => {
    keyboard.stop();
    input.stop();
  };
};

const headline = (issue: Issue): string => {
  if (issue.tier === "certain") {
    return "drops focus as soon as it gets it";
  }

  return issue.reason === MOVED
    ? "moved while focused, focus is lost"
    : "removed while focused, focus is lost";
};

const card = (issue: Issue): CardCopy => {
  if (issue.tier === "certain") {
    return {
      line: "Focus fell back to the page",
      sheet: [note("find a blur() call on focus")],
    };
  }

  return {
    line: "Tab may start over from the top",
    sheet: [
      note(
        issue.reason === MOVED
          ? "focus it again after moving it"
          : "move focus before removing it"
      ),
    ],
  };
};

const fix = (issue: Issue): Fix =>
  issue.tier === "certain"
    ? {
        text: "leave focus where the user put it, without calling blur() on focus",
      }
    : {
        text: "when you remove or hide the focused element, move focus to the next sensible element yourself",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    ["focus now on", "page body"],
  ],
});

const focusLost: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Focus lost?",
    family: "focus",
    help: "keyboard focus was dropped to the page without any key or click. the user has to start over from the top.",
    id: RULE_ID,
    input: true,
    label: "focus lost",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focus is lost",
    wcag: "2.1.1",
  },
  scope: "live",
  value: () => "focus lost",
  watch,
};

export { focusLost };
