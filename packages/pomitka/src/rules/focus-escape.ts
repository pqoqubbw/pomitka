import { DOC } from "../core/doc";
import { describe, isInvisible } from "../core/dom";
import { closestOf, parentOf } from "../core/el";
import { FOCUS_GUARDS } from "../core/focus-guards";
import { tokensOf } from "../core/ids";
import { isModal } from "../core/modal";
import { code, note } from "../core/sheet";
import { nextFrame, wait } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

const RULE_ID = "focus-escape";
const POPOVER = "[popover]:popover-open";

const FLOATING =
  '[data-radix-popper-content-wrapper], [data-floating-ui-portal], [data-headlessui-portal], [role="listbox"], [role="menu"]';

const modalAround = (start: Element): Element | null => {
  for (let node: Element | null = start; node; node = parentOf(node)) {
    if (isModal(node)) {
      return node;
    }
  }

  return null;
};

const owns = (dialog: Element, active: Element, ctx: LiveContext): boolean =>
  [dialog, ...dialog.querySelectorAll("[aria-owns], [aria-controls]")].some(
    (owner) =>
      [
        ...tokensOf(owner, "aria-owns"),
        ...tokensOf(owner, "aria-controls"),
      ].some((id) => ctx.byId(owner, id)?.contains(active) ?? false)
  );

const isSentinel = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return rect.width === 0 || rect.height === 0 || isInvisible(el);
};

const insidePopover = (el: Element): boolean => {
  try {
    return closestOf(el, POPOVER) !== null;
  } catch {
    return false;
  }
};

const closing = (dialog: Element): boolean =>
  closestOf(dialog, '[data-state="closed"]') !== null ||
  dialog.getAnimations({ subtree: true }).length > 0;

const floatingOpen = (): boolean =>
  [...DOC.querySelectorAll(document, FLOATING)].some((layer) =>
    layer.checkVisibility({ checkVisibilityCSS: true })
  );

const isTolerated = (
  active: Element,
  dialog: Element,
  ctx: LiveContext
): boolean =>
  closestOf(active, FOCUS_GUARDS) !== null ||
  active.localName === "iframe" ||
  modalAround(active) !== null ||
  insidePopover(active) ||
  owns(dialog, active, ctx) ||
  isSentinel(active);

const watch = (ctx: LiveContext): (() => void) => {
  const reported = new Set<Element>();
  let presses = 0;

  const clear = (dialog: Element): void => {
    if (reported.delete(dialog)) {
      ctx.report(dialog, RULE_ID, null);
    }
  };

  const judge = ctx.guard(
    async (dialog: Element, turn: number): Promise<void> => {
      await wait(0);
      await nextFrame();
      await wait(0);

      if (turn !== presses || dialog.getRootNode() !== document) {
        return;
      }

      if (!dialog.isConnected || !isModal(dialog)) {
        clear(dialog);

        return;
      }

      const active = DOC.activeElement(document);

      if (
        !DOC.hasFocus(document) ||
        !active ||
        active === DOC.body(document) ||
        active === DOC.documentElement(document) ||
        ctx.isOwn(active)
      ) {
        return;
      }

      if (dialog.contains(active)) {
        clear(dialog);

        return;
      }

      if (isTolerated(active, dialog, ctx) || closing(dialog)) {
        return;
      }

      const floating = floatingOpen();

      reported.add(dialog);

      ctx.report(dialog, RULE_ID, {
        data: { dialog: describe(dialog), target: describe(active) },
        rule: RULE_ID,
        ...(floating
          ? { reason: "a floating popup is open and may belong to the dialog" }
          : {}),
        tier: floating ? "review" : "certain",
      });
    }
  );

  const onKey = ctx.guard((event: KeyboardEvent): void => {
    if (event.key !== "Tab" || !event.isTrusted) {
      return;
    }

    presses += 1;

    const active = DOC.activeElement(document);
    const dialog = active ? modalAround(active) : null;

    if (dialog && !ctx.isOwn(dialog)) {
      judge(dialog, presses);
    }
  });

  const observer = new MutationObserver(
    ctx.guard(() => {
      for (const dialog of reported) {
        if (!dialog.isConnected || !isModal(dialog)) {
          clear(dialog);
        }
      }
    })
  );

  DOC.addEventListener(document, "keydown", onKey, true);

  observer.observe(document, {
    attributes: true,
    childList: true,
    subtree: true,
  });

  return () => {
    DOC.removeEventListener(document, "keydown", onKey, true);
    observer.disconnect();
    reported.clear();
  };
};

const headline = (issue: Issue): string =>
  issue.tier === "review"
    ? "tab may leave the open dialog"
    : "tab moves focus out of the open dialog";

const fix = (): Fix => ({
  code: "dialog.showModal()",
  text: "open the dialog with showModal(), or wrap Tab from the last element to the first",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["modal", String(issue.data?.dialog)],
    ["focus moved to", String(issue.data?.target)],
  ],
});

const card = (issue: Issue): CardCopy =>
  issue.tier === "review"
    ? {
        line: "Tab landed in another open popup",
        sheet: [note("fine if the popup belongs to it")],
      }
    : {
        line: `Landed on ${issue.data?.target} behind it`,
        sheet: [
          code("+", "dialog.showModal()"),
          note("or wrap Tab back to the first"),
        ],
      };

const focusEscape: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Focus escapes?",
    family: "focus",
    help: "while a modal dialog is open, tab must stay inside it. when focus lands on the page behind, keyboard users lose their place.",
    id: RULE_ID,
    label: "focus escapes",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focus leaves an open modal dialog",
    wcag: "2.4.3",
  },
  scope: "live",
  value: () => "focus escapes",
  watch,
};

export { focusEscape, isTolerated };
