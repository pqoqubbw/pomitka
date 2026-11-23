import { DOC } from "../core/doc";
import { describe, isInvisible, isRendered } from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { nextFrame, wait } from "../live/keyboard";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

const RULE_ID = "focus-escape";
const ROLE_SPLIT = /\s+/u;

const MODAL_ROLES = new Set(["dialog", "alertdialog"]);

const GUARDS =
  "[data-radix-focus-guard], [data-floating-ui-focus-guard], [data-focus-guard]";

const POPOVER = "[popover]:popover-open";

const FLOATING =
  '[data-radix-popper-content-wrapper], [data-floating-ui-portal], [data-headlessui-portal], [role="listbox"], [role="menu"]';

const safeMatches = (el: Element, selector: string): boolean => {
  try {
    return matchesOf(el, selector);
  } catch {
    return false;
  }
};

const isModal = (el: Element): boolean => {
  if (!isRendered(el)) {
    return false;
  }

  if (el.localName === "dialog") {
    return safeMatches(el, ":modal");
  }

  const [role] = (attrOf(el, "role") ?? "").trim().split(ROLE_SPLIT);

  return MODAL_ROLES.has(role ?? "") && attrOf(el, "aria-modal") === "true";
};

const modalAround = (start: Element): Element | null => {
  for (let node: Element | null = start; node; node = parentOf(node)) {
    if (isModal(node)) {
      return node;
    }
  }

  return null;
};

const owns = (dialog: Element, active: Element): boolean => {
  const owners = [
    dialog,
    ...dialog.querySelectorAll("[aria-owns], [aria-controls]"),
  ];

  return owners.some((owner) =>
    [attrOf(owner, "aria-owns"), attrOf(owner, "aria-controls")]
      .flatMap((value) => (value ?? "").split(ROLE_SPLIT))
      .some((id) => {
        const target =
          id === "" ? null : DOC.querySelector(document, `#${CSS.escape(id)}`);

        return target !== null && target.contains(active);
      })
  );
};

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

const isTolerated = (active: Element, dialog: Element): boolean =>
  closestOf(active, GUARDS) !== null ||
  active.localName === "iframe" ||
  modalAround(active) !== null ||
  insidePopover(active) ||
  owns(dialog, active) ||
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

      if (isTolerated(active, dialog) || closing(dialog)) {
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
  `tab leaves ${issue.data?.dialog} for ${issue.data?.target}`;

const fix = (): Fix => ({
  text: "keep focus inside the open dialog: wrap from the last element to the first, or use a native dialog opened with showModal()",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["modal", String(issue.data?.dialog)],
    ["focus moved to", String(issue.data?.target)],
  ],
});

const focusEscape: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "while a modal dialog is open, tab must stay inside it. when focus lands on the page behind, keyboard users lose their place.",
    id: RULE_ID,
    label: "focus escapes",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focus escapes an open modal",
    wcag: "2.4.3",
  },
  scope: "live",
  value: () => "focus escapes",
  watch,
};

export { focusEscape, isModal, isTolerated };
