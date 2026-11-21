import { DOC } from "../core/doc";
import { describe } from "../core/dom";
import { attrOf, closestOf, matchesOf } from "../core/el";
import { onAction, stillFor } from "../live/action";
import type { Action, ActionStart } from "../live/action";
import { isStill, roleOf } from "../live/effect";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

type Open = { trigger: Element; popup: Element; role: string };

const RULE_ID = "escape-close";

const FOLLOW_MS = 300;

const SPLIT = /\s+/u;

const POPUPS =
  '[role~="menu"], [role~="listbox"], [role~="dialog"], [role~="tree"], [role~="grid"], dialog';

const VISIBLE: CheckVisibilityOptions = {
  checkVisibilityCSS: true,
  visibilityProperty: true,
};

const idsOf = (el: Element, name: string): string[] =>
  (attrOf(el, name) ?? "").trim().split(SPLIT).filter(Boolean);

const isModal = (el: Element): boolean => {
  if (attrOf(el, "aria-modal") === "true") {
    return true;
  }

  try {
    return matchesOf(el, ":modal");
  } catch {
    return false;
  }
};

const isOpen = (el: Element): boolean =>
  el.isConnected && el.checkVisibility(VISIBLE);

const comboboxPopup = (target: Element, ctx: LiveContext): Open | null => {
  if (
    roleOf(target) !== "combobox" ||
    attrOf(target, "aria-expanded") !== "true"
  ) {
    return null;
  }

  for (const id of [
    ...idsOf(target, "aria-controls"),
    ...idsOf(target, "aria-owns"),
  ]) {
    const popup = ctx.byId(target, id);

    if (popup && isOpen(popup) && !popup.contains(target)) {
      return { popup, role: roleOf(popup) || "listbox", trigger: target };
    }
  }

  return null;
};

const triggerOf = (popup: Element, ctx: LiveContext): Element | null => {
  const labels = idsOf(popup, "aria-labelledby");

  for (const el of DOC.querySelectorAll(ctx.doc, '[aria-expanded="true"]')) {
    if (popup.contains(el) || !isOpen(el)) {
      continue;
    }

    if (
      (popup.id !== "" && idsOf(el, "aria-controls").includes(popup.id)) ||
      (el.id !== "" && labels.includes(el.id))
    ) {
      return el;
    }
  }

  return null;
};

const openOf = (target: Element, ctx: LiveContext): Open | null => {
  const combobox = comboboxPopup(target, ctx);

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

      const open = openOf(target, ctx);

      if (open) {
        pending.set(start.id, open);
      }
    }),
    end: ctx.guard((action: Action): void => {
      const open = pending.get(action.id);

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
  `Escape did not close the ${issue.data?.popup} opened by ${issue.data?.element}`;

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
  evidence,
  fix,
  headline,
  meta: {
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

export { escapeClose };
