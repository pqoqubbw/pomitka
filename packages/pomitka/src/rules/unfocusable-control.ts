import { FOCUSABLE, describe, isFocusable, styleOf } from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { onAction } from "../live/action";
import type { Action, ActionStart } from "../live/action";
import { hasEffect, popupOpen, roleOf } from "../live/effect";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

type Pending = { control: Element; role: string };

const RULE_ID = "unfocusable-control";

const CONTROL_ROLES = new Set(["button", "link", "checkbox", "switch"]);

const ROLED =
  '[role~="button"], [role~="link"], [role~="checkbox"], [role~="switch"]';

const GENERIC_ROLES = new Set(["", "generic", "none", "presentation"]);

const SKIP =
  'label, [contenteditable]:not([contenteditable="false" i]), [role~="application"], [inert], canvas, video, audio, iframe, object, embed';

const DRAG = /drag|sortable|handle|resiz|grip|reorder/iu;

const BACKDROP_SHARE = 0.8;

const isDragHandle = (el: Element): boolean =>
  attrOf(el, "draggable") === "true" ||
  DRAG.test(attrOf(el, "aria-roledescription") ?? "") ||
  DRAG.test(attrOf(el, "class") ?? "") ||
  [...el.attributes].some((attr) => DRAG.test(attr.name));

const reachable = (target: Element): boolean => {
  for (let node: Element | null = target; node; node = parentOf(node)) {
    if (isFocusable(node) || matchesOf(node, SKIP)) {
      return true;
    }
  }

  return false;
};

const pointerOrigin = (target: Element): Element | null => {
  let origin: Element | null = null;

  for (let node: Element | null = target; node; node = parentOf(node)) {
    if (styleOf(node).cursor !== "pointer") {
      break;
    }

    origin = node;
  }

  return origin;
};

const controlOf = (target: Element | null): Pending | null => {
  if (!target || reachable(target)) {
    return null;
  }

  const roled = closestOf(target, ROLED);

  if (roled) {
    const role = roleOf(roled);

    if (CONTROL_ROLES.has(role)) {
      return { control: roled, role };
    }
  }

  const origin = pointerOrigin(target);

  if (
    !origin ||
    origin.localName === "body" ||
    origin.localName === "html" ||
    !GENERIC_ROLES.has(roleOf(origin))
  ) {
    return null;
  }

  return { control: origin, role: "" };
};

const isBackdrop = (el: Element, win: Window): boolean => {
  const rect = el.getBoundingClientRect();

  return (
    rect.width >= win.innerWidth * BACKDROP_SHARE &&
    rect.height >= win.innerHeight * BACKDROP_SHARE
  );
};

const holdsFocusable = (el: Element): boolean =>
  [...el.querySelectorAll(FOCUSABLE)].some((node) => isFocusable(node));

const focusMoved = (action: Action, control: Element): boolean =>
  action.focusAfter !== null &&
  action.focusAfter !== action.focusBefore &&
  !control.contains(action.focusAfter) &&
  isFocusable(action.focusAfter);

const watch = (ctx: LiveContext): (() => void) => {
  const pending = new Map<number, Pending>();

  const stop = onAction(ctx.win, {
    begin: ctx.guard((start: ActionStart): void => {
      const { cause } = start;

      if (cause.type !== "pointerdown" || cause.modified) {
        return;
      }

      const found = controlOf(cause.target);

      if (
        found &&
        !ctx.isOwn(found.control) &&
        !popupOpen(ctx.doc, found.control)
      ) {
        pending.set(start.id, found);
      }
    }),
    end: ctx.guard((action: Action): void => {
      const found = pending.get(action.id);

      pending.delete(action.id);

      if (!found || !action.events.includes("click")) {
        return;
      }

      const { control, role } = found;

      if (
        !control.isConnected ||
        isFocusable(control) ||
        attrOf(control, "aria-disabled") === "true" ||
        isDragHandle(control) ||
        holdsFocusable(control) ||
        isBackdrop(control, ctx.win) ||
        focusMoved(action, control) ||
        !hasEffect(action, control)
      ) {
        return;
      }

      ctx.report(control, RULE_ID, {
        data: {
          element: describe(control),
          role: role === "" ? "clickable element" : role,
        },
        rule: RULE_ID,
        tier: "review",
      });
    }),
    isOwn: ctx.isOwn,
  });

  return () => {
    stop();
    pending.clear();
  };
};

const headline = (issue: Issue): string =>
  `${issue.data?.element} works with a click but the keyboard cannot reach it`;

const value = (): string => "not focusable";

const fix = (issue: Issue): Fix => ({
  code:
    issue.data?.role === "link"
      ? '<a href="/next">…</a>'
      : '<button type="button">…</button>',
  text: 'use a real button or link, or add tabindex="0" with a role and handle Enter and Space',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.element)],
    ["role", String(issue.data?.role)],
    ["click", "changed the page"],
    ["focusable", "no"],
  ],
});

const unfocusableControl: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "a mouse click on this element did something, but it is not focusable, so Tab never lands on it. people who use a keyboard or a switch cannot run it.",
    id: RULE_ID,
    input: true,
    label: "not focusable",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "clickable element out of keyboard reach",
    wcag: "2.1.1",
  },
  scope: "live",
  value,
  watch,
};

export { unfocusableControl };
