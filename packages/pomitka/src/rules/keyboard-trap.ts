import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  behindModal,
  describe,
  isAriaHidden,
  isFocusable,
  isInert,
  isRendered,
} from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { nextFrame, wait } from "../live/keyboard";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

type Press = { el: Element; prevented: boolean };

type Streak = {
  history: Press[];
  escapeAt: number;
};

const RULE_ID = "keyboard-trap";

const MIN_PRESSES = 4;

const MAX_SET = 12;

const ROLE_SPLIT = /\s+/u;

const MODAL_ROLES = new Set(["dialog", "alertdialog"]);

const EDITORS =
  'textarea, [contenteditable]:not([contenteditable="false" i]), [role="application"], [role="textbox"][aria-multiline="true" i], .cm-editor, .CodeMirror, .monaco-editor, .ace_editor';

const ESCAPABLE =
  '[role="menu"], [role="menubar"], [role="listbox"], [role="tree"], [role="grid"], [role="dialog"], [role="alertdialog"], [popover], dialog';

const ADVICE = /\b(?:press|esc(?:ape)?|ctrl|control|alt|option|cmd|tab)\b/iu;

const deepActive = (doc: Document): Element | null => {
  let active = DOC.activeElement(doc);

  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }

  return active;
};

const isModal = (el: Element): boolean => {
  if (el.localName === "dialog") {
    try {
      return matchesOf(el, ":modal");
    } catch {
      return false;
    }
  }

  const [role] = (attrOf(el, "role") ?? "").trim().split(ROLE_SPLIT);

  return (
    MODAL_ROLES.has(role ?? "") &&
    attrOf(el, "aria-modal") === "true" &&
    isRendered(el)
  );
};

const inModal = (el: Element): boolean => {
  for (let node: Element | null = el; node; node = parentOf(node)) {
    if (isModal(node)) {
      return true;
    }
  }

  return behindModal(el);
};

const isTabbable = (el: Element): boolean =>
  isFocusable(el) &&
  !(el instanceof HTMLElement && el.tabIndex < 0) &&
  !isInert(el) &&
  isRendered(el);

const reachableOutside = (
  seen: readonly Element[],
  ctx: LiveContext
): boolean =>
  [...DOC.querySelectorAll(ctx.doc, FOCUSABLE)].some(
    (el) =>
      !seen.some((inside) => inside === el || el.contains(inside)) &&
      !ctx.isOwn(el) &&
      isTabbable(el) &&
      !isAriaHidden(el) &&
      !behindModal(el)
  );

const commonAncestor = (seen: readonly Element[], doc: Document): Element => {
  const [first] = seen;

  for (let node: Element | null = first ?? null; node; node = parentOf(node)) {
    if (node === DOC.body(doc) || node === DOC.documentElement(doc)) {
      break;
    }

    if (seen.every((el) => node.contains(el))) {
      return node;
    }
  }

  return seen.at(-1) ?? DOC.body(doc);
};

const textOfIds = (el: Element, ctx: LiveContext, attr: string): string =>
  (attrOf(el, attr) ?? "")
    .split(ROLE_SPLIT)
    .map((id) => (id === "" ? "" : (ctx.byId(el, id)?.textContent ?? "")))
    .join(" ");

const advised = (el: Element, ctx: LiveContext): boolean => {
  for (
    let node: Element | null = el;
    node && node !== DOC.body(ctx.doc);
    node = parentOf(node)
  ) {
    const text = [
      attrOf(node, "aria-label"),
      attrOf(node, "aria-description"),
      attrOf(node, "title"),
      textOfIds(node, ctx, "aria-describedby"),
    ].join(" ");

    if (ADVICE.test(text)) {
      return true;
    }
  }

  return false;
};

const needsEscape = (seen: readonly Element[]): boolean =>
  seen.some(
    (el) =>
      closestOf(el, EDITORS) !== null ||
      closestOf(el, ESCAPABLE) !== null ||
      (el instanceof HTMLElement && el.isContentEditable)
  );

const fresh = (): Streak => ({ escapeAt: -1, history: [] });

const trappedSet = (history: readonly Press[]): Element[] | null => {
  for (let size = MIN_PRESSES; size <= history.length; size += 1) {
    const tail = history.slice(-size);
    const distinct = [...new Set(tail.map((press) => press.el))];
    const prevented =
      distinct.length === 1
        ? tail.every((press) => press.prevented)
        : tail.some((press) => press.prevented);

    if (
      prevented &&
      distinct.length <= MAX_SET &&
      size >= Math.max(MIN_PRESSES, distinct.length * 2)
    ) {
      return distinct;
    }
  }

  return null;
};

const watch = (ctx: LiveContext): (() => void) => {
  let streak = fresh();
  let turn = 0;
  let reported: Element | null = null;

  const clear = (): void => {
    if (reported) {
      ctx.report(reported, RULE_ID, null);
      reported = null;
    }
  };

  const reset = (): void => {
    streak = fresh();
  };

  const trapped = (): Element[] | null => {
    const seen = trappedSet(streak.history);

    if (!seen) {
      return null;
    }

    if (!needsEscape(seen)) {
      return seen;
    }

    const after = streak.history.length - streak.escapeAt;

    return streak.escapeAt >= 0 &&
      after >= MIN_PRESSES &&
      streak.history
        .slice(streak.escapeAt)
        .every((press) => seen.includes(press.el))
      ? seen
      : null;
  };

  const leftPage = (active: Element, event: KeyboardEvent): boolean =>
    !DOC.hasFocus(ctx.doc) ||
    active === DOC.body(ctx.doc) ||
    active === DOC.documentElement(ctx.doc) ||
    ctx.isOwn(active) ||
    active.localName === "iframe" ||
    !matchesOf(active, ":focus") ||
    (!event.defaultPrevented && streak.history.at(-1)?.el === active);

  const excused = (seen: readonly Element[]): boolean =>
    seen.some(inModal) ||
    !reachableOutside(seen, ctx) ||
    (needsEscape(seen) && seen.some((el) => advised(el, ctx)));

  const judge = ctx.guard(
    async (current: number, event: KeyboardEvent): Promise<void> => {
      await wait(0);
      await nextFrame();

      if (current !== turn) {
        return;
      }

      const active = deepActive(ctx.doc);

      if (!active || leftPage(active, event)) {
        reset();
        clear();

        return;
      }

      if (reported && !reported.contains(active)) {
        clear();
      }

      streak.history.push({ el: active, prevented: event.defaultPrevented });

      if (streak.history.length > MAX_SET * 2) {
        streak.history.shift();

        if (streak.escapeAt > 0) {
          streak.escapeAt -= 1;
        }
      }

      const seen = trapped();

      if (reported || !seen || excused(seen)) {
        return;
      }

      const host = commonAncestor(seen, ctx.doc);
      const escaped = streak.escapeAt >= 0;

      reported = host;

      ctx.report(host, RULE_ID, {
        data: {
          count: seen.length,
          presses: Math.max(MIN_PRESSES, seen.length * 2),
          where: describe(host),
          ...(escaped ? { escape: "yes" } : {}),
        },
        reason:
          "tab kept focus inside this part of the page; check whether a documented key lets keyboard users leave",
        rule: RULE_ID,
        tier: "review",
      });
    }
  );

  const onKey = ctx.guard((event: KeyboardEvent): void => {
    if (!event.isTrusted) {
      return;
    }

    if (event.key === "Escape") {
      if (streak.history.length > 0) {
        streak.escapeAt = streak.history.length;
      }

      return;
    }

    if (event.key !== "Tab" || event.ctrlKey || event.metaKey) {
      if (event.key !== "Shift" && event.key !== "Alt") {
        reset();
      }

      return;
    }

    turn += 1;
    judge(turn, event);
  });

  const onPointer = ctx.guard((event: PointerEvent): void => {
    if (event.isTrusted) {
      reset();
    }
  });

  const onBlur = ctx.guard((): void => {
    reset();
  });

  DOC.addEventListener(ctx.doc, "keydown", onKey, true);
  DOC.addEventListener(ctx.doc, "pointerdown", onPointer, true);
  ctx.win.addEventListener("blur", onBlur);

  return () => {
    DOC.removeEventListener(ctx.doc, "keydown", onKey, true);
    DOC.removeEventListener(ctx.doc, "pointerdown", onPointer, true);
    ctx.win.removeEventListener("blur", onBlur);
    reported = null;
  };
};

const headline = (): string => "tab can't move focus out of this part";

const value = (issue: Issue): string => `${issue.data?.count} stops`;

const fix = (): Fix => ({
  text: "let tab and shift+tab move on to the rest of the page, or tell people which key releases focus (escape is the usual one)",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["where", String(issue.data?.where)],
    [
      "tab presses",
      `${issue.data?.presses} presses stayed on ${issue.data?.count} element${issue.data?.count === 1 ? "" : "s"}`,
    ],
    ...(issue.data?.escape === "yes"
      ? [["escape", "pressed, focus stayed"] as [string, string]]
      : []),
  ],
});

const keyboardTrap: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "keyboard users must be able to move focus away from every part of the page with the keyboard alone.",
    id: RULE_ID,
    input: true,
    label: "keyboard trap",
    level: "a",
    title: "focus is trapped",
    wcag: "2.1.2",
  },
  scope: "live",
  value,
  watch,
};

export { keyboardTrap };
