import { DOC } from "../core/doc";
import { describe, isInert, isRendered } from "../core/dom";
import { matchesOf, nodeAfter, parentOf } from "../core/el";
import { note, replaced } from "../core/sheet";
import { onAction } from "../live/action";
import type { Action, ActionStart } from "../live/action";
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

const DISABLED = "focus fell back to the page after the element was disabled";

const PRESS_KEYS = new Set(["Enter", " "]);

const PRESSED: MutationObserverInit = {
  attributeFilter: ["disabled"],
  attributes: true,
};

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
  const disabled = new WeakSet<Element>();
  const pressed = new MutationObserver(() => {
    turnedOff = true;
  });
  let turnedOff = false;

  const check = ctx.guard(async (el: Element): Promise<void> => {
    const seen = input.count();
    const ancestors = ancestorsOf(el);
    const place = { next: nodeAfter(el), parent: el.parentNode };

    await wait(0);

    if (input.count() !== seen || !DOC.hasFocus(document)) {
      return;
    }

    if (!fellBack()) {
      if (el.isConnected && !disabled.has(el)) {
        ctx.report(el, RULE_ID, null);
      }

      return;
    }

    const moved =
      el.parentNode !== place.parent || nodeAfter(el) !== place.next;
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

  const begin = ctx.guard((start: ActionStart): void => {
    const { cause, focusBefore } = start;

    pressed.disconnect();
    turnedOff = false;

    if (
      cause.type === "keydown" &&
      PRESS_KEYS.has(cause.key) &&
      focusBefore !== null &&
      !matchesOf(focusBefore, ":disabled")
    ) {
      pressed.observe(focusBefore, PRESSED);
    }
  });

  const end = ctx.guard((action: Action): void => {
    const el = action.focusBefore;

    turnedOff ||= pressed.takeRecords().length > 0;
    pressed.disconnect();

    if (
      el === null ||
      !turnedOff ||
      !el.isConnected ||
      !isRendered(el) ||
      ctx.isOwn(el) ||
      action.noisy ||
      action.routed ||
      !DOC.hasFocus(document)
    ) {
      return;
    }

    if (fellBack()) {
      disabled.add(el);

      ctx.report(el, RULE_ID, {
        data: { element: describe(el) },
        reason: DISABLED,
        rule: RULE_ID,
        tier: "review",
        wcag: "2.4.3",
      });
    } else if (disabled.delete(el)) {
      ctx.report(el, RULE_ID, null);
    }
  });

  const stopActions = onAction(ctx.win, { begin, end, isOwn: ctx.isOwn });

  const keyboard = onKeyboardFocus(
    ctx.isOwn,
    (el) => {
      check(el);
    },
    "focus"
  );

  return () => {
    pressed.disconnect();
    stopActions();
    keyboard.stop();
    input.stop();
  };
};

const headline = (issue: Issue): string => {
  if (issue.tier === "certain") {
    return "drops focus as soon as it gets it";
  }

  if (issue.reason === DISABLED) {
    return "disabled while focused, focus is lost";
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

  if (issue.reason === DISABLED) {
    return {
      line: "The next key press goes to the page",
      sheet: [
        ...replaced("disabled", 'aria-disabled="true"'),
        note("and ignore presses while it waits"),
      ],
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

const fix = (issue: Issue): Fix => {
  if (issue.tier === "certain") {
    return {
      text: "leave focus where the user put it, without calling blur() on focus",
    };
  }

  return issue.reason === DISABLED
    ? {
        code: 'aria-disabled="true"',
        text: "use aria-disabled instead of disabled while it waits, and ignore presses in the handler, so focus stays on it",
      }
    : {
        text: "when you remove or hide the focused element, move focus to the next sensible element yourself",
      };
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
