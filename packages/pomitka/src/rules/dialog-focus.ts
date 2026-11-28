import { DOC } from "../core/doc";
import { describe } from "../core/dom";
import { closestOf } from "../core/el";
import { MODAL_CANDIDATES, isModal, openModals } from "../core/modal";
import { deepActive, onAction } from "../live/action";
import type { Action, ActionStart } from "../live/action";
import { settle } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";
import { isTolerated } from "./focus-escape";

type Kind = "open" | "close";

const RULE_ID = "dialog-focus";

const CLOSE_KEYS = new Set(["Escape", "Enter", " "]);

const OPEN_REASON = "focus stayed behind the dialog when it opened";

const CLOSE_REASON =
  "the modal dialog closed and keyboard focus fell back to the page. return it to the control that opened the dialog";

const isPage = (el: Element | null, doc: Document): boolean =>
  el === null || el === DOC.body(doc) || el === DOC.documentElement(doc);

const placed = (active: Element, modal: Element, ctx: LiveContext): boolean =>
  modal.contains(active) ||
  active.contains(modal) ||
  closestOf(active, MODAL_CANDIDATES) !== null ||
  isTolerated(active, modal, ctx);

const watch = (ctx: LiveContext): (() => void) => {
  const openers = new WeakMap<Element, Element>();
  const flagged = new Set<Element>();
  let before: Element[] = [];

  const flag = (el: Element, kind: Kind, target: string): void => {
    flagged.add(el);

    ctx.report(el, RULE_ID, {
      data: { element: describe(el), kind, target },
      reason: kind === "open" ? OPEN_REASON : CLOSE_REASON,
      rule: RULE_ID,
      tier: "review",
    });
  };

  const clear = (el: Element): void => {
    if (flagged.delete(el) && el.isConnected) {
      ctx.report(el, RULE_ID, null);
    }
  };

  const judgeOpen = ctx.guard(async (modal: Element): Promise<void> => {
    await settle([modal]);

    const active = deepActive(ctx.doc);

    if (!modal.isConnected || !isModal(modal) || !DOC.hasFocus(ctx.doc)) {
      return;
    }

    if (
      active !== null &&
      !isPage(active, ctx.doc) &&
      placed(active, modal, ctx)
    ) {
      clear(modal);

      return;
    }

    if (active !== null && ctx.isOwn(active)) {
      return;
    }

    flag(
      modal,
      "open",
      isPage(active, ctx.doc) || active === null ? "page" : describe(active)
    );
  });

  const judgeClose = (action: Action, closed: readonly Element[]): void => {
    const { focusBefore, cause } = action;
    const left = closed.find(
      (modal) => focusBefore !== null && modal.contains(focusBefore)
    );

    if (
      left === undefined ||
      cause.type !== "keydown" ||
      !CLOSE_KEYS.has(cause.key) ||
      !DOC.hasFocus(ctx.doc)
    ) {
      return;
    }

    const opener = openers.get(left);
    const anchor = opener?.isConnected === true ? opener : DOC.body(ctx.doc);

    if (anchor === null) {
      return;
    }

    if (isPage(deepActive(ctx.doc), ctx.doc)) {
      flag(anchor, "close", "page");
    } else {
      clear(anchor);
    }
  };

  const begin = ctx.guard((start: ActionStart): void => {
    before = openModals(ctx.doc);

    if (start.focusBefore !== null && !isPage(start.focusBefore, ctx.doc)) {
      for (const modal of before) {
        if (!modal.contains(start.focusBefore)) {
          openers.set(modal, start.focusBefore);
        }
      }
    }
  });

  const end = ctx.guard((action: Action): void => {
    const was = before;
    const now = openModals(ctx.doc);

    before = now;

    if (action.noisy || action.routed) {
      return;
    }

    const opened = now.filter(
      (modal) => !was.includes(modal) && !ctx.isOwn(modal)
    );
    const closed = was.filter((modal) => !now.includes(modal));
    const top = opened.at(-1);

    if (top) {
      const opener = action.focusBefore ?? action.cause.target;

      if (opener !== null && !isPage(opener, ctx.doc)) {
        openers.set(top, opener);
      }

      judgeOpen(top);
    }

    if (closed.length > 0 && opened.length === 0) {
      judgeClose(action, closed);
    }
  });

  const stop = onAction(ctx.win, { begin, end, isOwn: ctx.isOwn });

  return () => {
    stop();
    flagged.clear();
  };
};

const isClose = (issue: Issue): boolean => issue.data?.kind === "close";

const headline = (issue: Issue): string =>
  isClose(issue)
    ? "focus is lost when the dialog closes"
    : "focus stays outside the opened dialog";

const card = (issue: Issue): CardCopy =>
  isClose(issue)
    ? {
        line: "It went to the page, not back here",
        sheet: [
          {
            kind: "note",
            text: `on close, focus this ${issue.el.localName === "button" ? "button" : "control"}`,
          },
        ],
      }
    : {
        line: "Opened from here, focus stayed put",
        sheet: [
          { kind: "code", sign: "+", text: "dialog.showModal()" },
          { kind: "note", text: "or focus its first control" },
        ],
      };

const value = (issue: Issue): string =>
  isClose(issue) ? "focus not returned" : "focus not moved";

const fix = (issue: Issue): Fix =>
  isClose(issue)
    ? {
        text: "when the dialog closes, move focus back to the button that opened it, or to the next logical place if that button is gone",
      }
    : {
        code: "dialog.showModal()",
        text: "when the dialog opens, move focus into it: to its first control, or to the dialog itself with tabindex=-1",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: isClose(issue)
    ? [
        ["opened from", String(issue.data?.element)],
        ["focus after close", "page body"],
      ]
    : [
        ["dialog", String(issue.data?.element)],
        [
          "focus stayed on",
          issue.data?.target === "page"
            ? "page body"
            : String(issue.data?.target),
        ],
      ],
});

const dialogFocus: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Dialog focus?",
    family: "focus",
    help: "when a modal dialog opens, keyboard focus has to move into it, and when it closes, focus has to come back to where the user was. otherwise keyboard and screen reader users are left on content the dialog covers.",
    id: RULE_ID,
    input: true,
    label: "dialog focus",
    level: "a",
    source: "APG",
    tier: "review",
    title: "focus does not follow a modal dialog",
    wcag: "2.4.3",
  },
  scope: "live",
  value,
  watch,
};

export { dialogFocus };
