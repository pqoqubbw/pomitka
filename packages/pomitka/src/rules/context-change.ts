import { DOC } from "../core/doc";
import { describe, isUnexposed } from "../core/dom";
import { attrOf, checkVisibilityOf, closestOf } from "../core/el";
import { FOCUS_GUARDS } from "../core/focus-guards";
import { MODAL_CANDIDATES, isModal, openModals } from "../core/modal";
import { code, note } from "../core/sheet";
import { deepActive } from "../live/action";
import {
  countInput,
  focusTarget,
  onKeyboardFocus,
  wait,
} from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Cause = "focus" | "change";

type Kind = "focus" | "dialog" | "route";

type Shot = {
  el: Element;
  cause: Cause;
  path: string;
  modals: readonly Element[];
  prev: Element | null;
  count: number;
};

const RULE_ID = "context-change";
const WINDOW_MS = 300;

const CHOICES = new Set(["radio", "checkbox"]);

const LAYERS =
  'dialog, [role~="dialog"], [role~="alertdialog"], [popover], [role~="menu"], [role~="menubar"], [role~="listbox"], [role~="tree"], [role~="treegrid"], [role~="grid"], [role~="toolbar"], [role~="tablist"], [role~="radiogroup"], [role~="combobox"], [data-radix-popper-content-wrapper], [data-floating-ui-portal], [data-headlessui-portal]';

const WHAT: Record<Kind, string> = {
  dialog: "opens a modal dialog",
  focus: "moves focus elsewhere",
  route: "changes the route",
};

const SAID: Record<Cause, string> = {
  change: "changing it",
  focus: "tabbing here",
};

const ACT: Record<Kind, string> = {
  dialog: "open it",
  focus: "move focus",
  route: "route",
};

const isChoice = (el: Element): boolean =>
  el.localName === "select" ||
  (el.localName === "input" &&
    CHOICES.has((attrOf(el, "type") ?? "").toLowerCase()));

const isGuard = (el: Element): boolean => {
  if (closestOf(el, FOCUS_GUARDS) !== null) {
    return true;
  }

  const rect = el.getBoundingClientRect();

  return (
    rect.width === 0 ||
    rect.height === 0 ||
    !checkVisibilityOf(el, {
      checkVisibilityCSS: true,
      opacityProperty: true,
    })
  );
};

const sameGroup = (el: Element, active: Element): boolean =>
  el.localName === "input" &&
  active.localName === "input" &&
  attrOf(el, "type") === "radio" &&
  attrOf(active, "type") === "radio" &&
  attrOf(el, "name") !== null &&
  attrOf(el, "name") === attrOf(active, "name");

const related = (shot: Shot, active: Element): boolean => {
  const { el, prev } = shot;
  const layer = closestOf(el, LAYERS);
  const trap = closestOf(active, MODAL_CANDIDATES);

  return (
    el.contains(active) ||
    active.contains(el) ||
    active === prev ||
    isGuard(el) ||
    sameGroup(el, active) ||
    (layer !== null && layer === closestOf(active, LAYERS)) ||
    (trap !== null && isModal(trap) && !trap.contains(el))
  );
};

const watch = (ctx: LiveContext): (() => void) => {
  const input = countInput();
  let prev: Element | null = null;

  const kindOf = (shot: Shot): Kind | null => {
    if (ctx.win.location.pathname !== shot.path) {
      return "route";
    }

    if (
      openModals(ctx.doc).some(
        (modal) => !shot.modals.includes(modal) && !ctx.isOwn(modal)
      )
    ) {
      return "dialog";
    }

    const active = deepActive(ctx.doc);

    return active !== null &&
      active !== shot.el &&
      active !== DOC.body(ctx.doc) &&
      active !== DOC.documentElement(ctx.doc) &&
      !ctx.isOwn(active) &&
      !related(shot, active)
      ? "focus"
      : null;
  };

  const judge = ctx.guard(async (el: Element, cause: Cause): Promise<void> => {
    const shot: Shot = {
      cause,
      count: input.count(),
      el,
      modals: openModals(ctx.doc),
      path: ctx.win.location.pathname,
      prev,
    };

    await wait(WINDOW_MS);

    if (input.count() !== shot.count || !el.isConnected) {
      return;
    }

    const kind = kindOf(shot);

    if (kind === null) {
      return;
    }

    ctx.report(el, RULE_ID, {
      data: { cause, element: describe(el), kind },
      reason:
        cause === "change"
          ? "fine only if the page says beforehand that changing this field does it"
          : "moving focus, opening a dialog or changing the route on focus loses keyboard users' place",
      rule: RULE_ID,
      tier: "review",
      wcag: cause === "change" ? "3.2.2" : "3.2.1",
    });
  });

  const onKey = ctx.guard((event: KeyboardEvent): void => {
    if (event.isTrusted && event.key === "Tab") {
      prev = deepActive(ctx.doc);
    }
  });

  const onChange = ctx.guard((event: Event): void => {
    const el = focusTarget(event);

    if (
      event.isTrusted &&
      el &&
      isChoice(el) &&
      !ctx.isOwn(el) &&
      !isUnexposed(el) &&
      !isGuard(el) &&
      !(el instanceof HTMLElement && el.tabIndex < 0)
    ) {
      judge(el, "change");
    }
  });

  const keyboard = onKeyboardFocus(
    ctx.isOwn,
    (el) => {
      judge(el, "focus");
    },
    "focus"
  );

  DOC.addEventListener(ctx.doc, "keydown", onKey, true);
  DOC.addEventListener(ctx.doc, "change", onChange, true);

  return () => {
    keyboard.stop();
    input.stop();
    DOC.removeEventListener(ctx.doc, "keydown", onKey, true);
    DOC.removeEventListener(ctx.doc, "change", onChange, true);
  };
};

const kindOfIssue = (issue: Issue): Kind => {
  const kind = issue.data?.kind;

  return kind === "dialog" || kind === "route" ? kind : "focus";
};

const causeOf = (issue: Issue): Cause =>
  issue.data?.cause === "change" ? "change" : "focus";

const headline = (issue: Issue): string =>
  `${SAID[causeOf(issue)]} ${WHAT[kindOfIssue(issue)]}`;

const card = (issue: Issue): CardCopy => {
  const act = ACT[kindOfIssue(issue)];

  return causeOf(issue) === "change"
    ? {
        line: "Fine if the page warns beforehand",
        sheet: [
          code("+", "<button>Apply</button>"),
          note(`and ${act} only on its click`),
        ],
      }
    : {
        line: "Keyboard users lose their place",
        sheet: [note(`${act} on click or key only`)],
      };
};

const value = (issue: Issue): string =>
  causeOf(issue) === "change" ? "changes on input" : "changes on focus";

const fix = (issue: Issue): Fix =>
  causeOf(issue) === "change"
    ? {
        code: '<button type="submit">Apply</button>',
        text: "let people pick a value first and then confirm with a button, or say next to the field what changing it will do",
      }
    : {
        text: "open dialogs, move focus or change the route only on a key press or click",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    [
      causeOf(issue) === "change" ? "after a change it" : "on focus it",
      WHAT[kindOfIssue(issue)],
    ],
  ],
});

const contextChange: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Context change?",
    family: "focus",
    help: "receiving focus or changing a field must not move focus, open a modal dialog or switch the route by itself. people lose their place when the context shifts without a clear action.",
    id: RULE_ID,
    input: true,
    label: "context change",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "focus or input changes the context",
    wcag: "3.2.1",
  },
  scope: "live",
  value,
  watch,
};

export { WINDOW_MS, contextChange };
