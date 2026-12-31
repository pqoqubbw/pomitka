import { roleOf as computedRole } from "../core/aria";
import { DOC } from "../core/doc";
import { describe, STYLE_VISIBLE } from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  domIdOf,
  parentOf,
} from "../core/el";
import { tokensOf } from "../core/ids";
import { OUT_OF_FLOW } from "../core/keywords";
import { isAriaModal, matchesModal } from "../core/modal";
import { code, note } from "../core/sheet";
import { onAction, stillFor } from "../live/action";
import type { Action, ActionStart } from "../live/action";
import { isStill, roleOf } from "../live/effect";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Open = { trigger: Element; popup: Element; role: string };

const RULE_ID = "escape-close";

const FOLLOW_MS = 300;

const POPUPS =
  '[role~="menu"], [role~="listbox"], [role~="dialog"], [role~="tree"], [role~="grid"], dialog';

const isModal = (el: Element): boolean => isAriaModal(el) || matchesModal(el);

const isOpen = (el: Element): boolean =>
  el.isConnected && checkVisibilityOf(el, STYLE_VISIBLE);

const inFlow = (popup: Element, target: Element): boolean => {
  for (
    let at: Element | null = popup;
    at !== null && !at.contains(target);
    at = parentOf(at)
  ) {
    if (OUT_OF_FLOW.has(getComputedStyle(at).position)) {
      return false;
    }
  }

  return true;
};

const inOpenPanel = (target: Element, ctx: LiveContext): boolean =>
  [...DOC.querySelectorAll(ctx.doc, '[aria-expanded="true"]')].some(
    (el) =>
      isOpen(el) &&
      tokensOf(el, "aria-controls").some((id) => {
        const panel = ctx.byId(el, id);

        return (
          panel !== null &&
          panel.contains(target) &&
          !panel.contains(el) &&
          !isModal(panel) &&
          !inFlow(panel, el)
        );
      })
  );

const isCombobox = (el: Element): boolean => roleOf(el) === "combobox";

const isExpanded = (el: Element): boolean =>
  attrOf(el, "aria-expanded") === "true";

const comboboxPopup = (
  target: Element,
  toggled: WeakSet<Element>,
  ctx: LiveContext
): Open | null => {
  if (!isCombobox(target) || !isExpanded(target)) {
    return null;
  }

  const opened = toggled.has(target) || inOpenPanel(target, ctx);

  for (const id of [
    ...tokensOf(target, "aria-controls"),
    ...tokensOf(target, "aria-owns"),
  ]) {
    const popup = ctx.byId(target, id);

    if (
      popup &&
      isOpen(popup) &&
      !popup.contains(target) &&
      (opened || !inFlow(popup, target))
    ) {
      return { popup, role: roleOf(popup) || "listbox", trigger: target };
    }
  }

  return null;
};

const triggerOf = (popup: Element, ctx: LiveContext): Element | null => {
  const labels = tokensOf(popup, "aria-labelledby");

  for (const el of DOC.querySelectorAll(ctx.doc, '[aria-expanded="true"]')) {
    if (popup.contains(el) || !isOpen(el)) {
      continue;
    }

    if (
      (domIdOf(popup) !== "" &&
        tokensOf(el, "aria-controls").includes(domIdOf(popup))) ||
      (domIdOf(el) !== "" && labels.includes(domIdOf(el)))
    ) {
      return el;
    }
  }

  return null;
};

const openOf = (
  target: Element,
  toggled: WeakSet<Element>,
  ctx: LiveContext
): Open | null => {
  const combobox = comboboxPopup(target, toggled, ctx);

  if (combobox) {
    return combobox;
  }

  const popup = closestOf(target, POPUPS);

  if (!popup || isModal(popup) || !isOpen(popup)) {
    return null;
  }

  const trigger = triggerOf(popup, ctx);

  return trigger
    ? { popup, role: roleOf(popup) || popup.localName, trigger }
    : null;
};

const watch = (ctx: LiveContext): (() => void) => {
  const pending = new Map<number, Open>();
  const toggled = new WeakSet<Element>();

  const judge = ctx.guard(async (action: Action, open: Open): Promise<void> => {
    const still =
      isStill(action) &&
      (await stillFor(ctx.win, FOLLOW_MS, ctx.isOwn, action.started));

    if (
      still &&
      isOpen(open.popup) &&
      isOpen(open.trigger) &&
      attrOf(open.trigger, "aria-expanded") === "true"
    ) {
      ctx.report(open.trigger, RULE_ID, {
        data: {
          element: describe(open.trigger),
          popup: open.role,
        },
        rule: RULE_ID,
        tier: "review",
      });
    }
  });

  const stop = onAction(ctx.win, {
    begin: ctx.guard((start: ActionStart): void => {
      const { cause } = start;
      const { target } = cause;

      if (target && isCombobox(target) && !isExpanded(target)) {
        toggled.add(target);
      }

      if (
        cause.type !== "keydown" ||
        cause.key !== "Escape" ||
        cause.modified ||
        cause.repeat ||
        !target ||
        target !== start.focusBefore ||
        ctx.isOwn(target)
      ) {
        return;
      }

      const open = openOf(target, toggled, ctx);

      if (open) {
        pending.set(start.id, open);
      }
    }),
    end: ctx.guard((action: Action): void => {
      const open = pending.get(action.id);

      for (const [el, changed] of action.attributes) {
        if (changed.has("aria-expanded") && isCombobox(el)) {
          toggled.add(el);
        }
      }

      pending.delete(action.id);

      if (open) {
        judge(action, open);
      }
    }),
    isOwn: ctx.isOwn,
  });

  return () => {
    stop();
    pending.clear();
  };
};

const headline = (issue: Issue): string =>
  `Escape leaves the ${issue.data?.popup} open`;

const TRIGGERS: Record<string, string> = {
  button: "button",
  combobox: "field",
  link: "link",
};

const card = (issue: Issue): CardCopy => ({
  line: "Closed on Escape, focus returned",
  sheet: [
    code("-", 'aria-expanded="true"'),
    code("+", 'aria-expanded="false"'),
    note(
      `then focus this ${TRIGGERS[computedRole(issue.el)] ?? "control"} again`
    ),
  ],
});

const value = (): string => "Escape ignored";

const fix = (): Fix => ({
  text: 'close the popup on Escape, set aria-expanded="false" on its trigger and return focus to the trigger',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["trigger", String(issue.data?.element)],
    ["popup", String(issue.data?.popup)],
    ["after Escape", "still open"],
  ],
});

const escapeClose: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Escape?",
    family: "focus",
    help: "focus was inside an open popup and Escape left it open. keyboard users expect Escape to close menus, listboxes and popovers and take them back to the control that opened them.",
    id: RULE_ID,
    input: true,
    label: "escape ignored",
    level: "a",
    source: "APG",
    tier: "review",
    title: "popup does not close on Escape",
    wcag: "2.1.1",
  },
  scope: "live",
  value,
  watch,
};

export { FOLLOW_MS, escapeClose };
