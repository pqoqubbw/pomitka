import { DOC } from "../core/doc";
import { describe, isAriaHidden, isInvisible, isRendered } from "../core/dom";
import { checkVisibilityOf, closestOf, parentOf } from "../core/el";
import { FOCUS_GUARDS } from "../core/focus-guards";
import { tokensOf } from "../core/ids";
import { isModal, layerAround } from "../core/modal";
import { code, note } from "../core/sheet";
import { countInput, focusTarget, nextFrame, wait } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Seen = "gone" | "inside" | "unknown" | Element;

const RULE_ID = "focus-escape";
const POPOVER = "[popover]:popover-open";
const RESTORE_MS = 200;
const LAYER_REASON =
  "the open layer is not a modal dialog, but it hides this part of the page from screen readers";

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
    checkVisibilityOf(layer, { checkVisibilityCSS: true })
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

const staysOpen = (dialog: Element, layer: boolean): boolean =>
  layer ? dialog.isConnected && isRendered(dialog) : isModal(dialog);

const seenFrom = (
  dialog: Element,
  { ctx, layer }: { ctx: LiveContext; layer: boolean }
): Seen => {
  if (!staysOpen(dialog, layer)) {
    return "gone";
  }

  const active = DOC.activeElement(document);

  if (
    !DOC.hasFocus(document) ||
    !active ||
    active === DOC.body(document) ||
    active === DOC.documentElement(document) ||
    ctx.isOwn(active)
  ) {
    return "unknown";
  }

  if (dialog.contains(active) || (layer && !isAriaHidden(active))) {
    return "inside";
  }

  return isTolerated(active, dialog, ctx) || closing(dialog)
    ? "unknown"
    : active;
};

const watch = (ctx: LiveContext): (() => void) => {
  const reported = new Map<Element, number>();
  const input = countInput();
  let presses = 0;
  let pending: Element | null = null;
  const layers = new WeakSet<Element>();

  const clear = (dialog: Element): void => {
    if (reported.delete(dialog)) {
      ctx.report(dialog, RULE_ID, null);
    }
  };

  const escaped = (dialog: Element, active: Element): void => {
    const layer = layers.has(dialog);
    const floating = !layer && floatingOpen();

    reported.set(dialog, input.count());

    ctx.report(dialog, RULE_ID, {
      data: { dialog: describe(dialog), target: describe(active) },
      rule: RULE_ID,
      ...(floating
        ? { reason: "a floating popup is open and may belong to the dialog" }
        : {}),
      ...(layer ? { reason: LAYER_REASON } : {}),
      tier: floating || layer ? "review" : "certain",
    });
  };

  const judge = ctx.guard(
    async (dialog: Element, turn: number): Promise<void> => {
      await wait(0);
      await nextFrame();
      await wait(0);

      if (turn !== presses) {
        return;
      }

      let seen = seenFrom(dialog, { ctx, layer: layers.has(dialog) });

      if (seen instanceof Element) {
        await wait(RESTORE_MS);

        if (turn !== presses) {
          return;
        }

        seen = seenFrom(dialog, { ctx, layer: layers.has(dialog) });
      }

      pending = null;

      if (seen instanceof Element) {
        escaped(dialog, seen);
      } else if (seen !== "unknown") {
        clear(dialog);
      }
    }
  );

  const onKey = ctx.guard((event: KeyboardEvent): void => {
    if (event.key !== "Tab" || !event.isTrusted) {
      return;
    }

    presses += 1;

    const active = DOC.activeElement(document);
    const modal = active ? modalAround(active) : null;
    const layer = active && modal === null ? layerAround(active, ctx) : null;
    const dialog = modal ?? layer ?? pending;

    if (layer !== null) {
      layers.add(layer);
    }

    if (dialog && !ctx.isOwn(dialog)) {
      pending = dialog;
      judge(dialog, presses);
    }
  });

  const onFocus = ctx.guard((event: FocusEvent): void => {
    const target = focusTarget(event);

    for (const [dialog, count] of reported) {
      if (count === input.count() && dialog.contains(target)) {
        clear(dialog);
      }
    }
  });

  const observer = new MutationObserver(
    ctx.guard(() => {
      for (const dialog of reported.keys()) {
        if (!staysOpen(dialog, layers.has(dialog))) {
          clear(dialog);
        }
      }
    })
  );

  DOC.addEventListener(document, "keydown", onKey, true);
  DOC.addEventListener(document, "focusin", onFocus, true);

  observer.observe(document, {
    attributes: true,
    childList: true,
    subtree: true,
  });

  return () => {
    DOC.removeEventListener(document, "keydown", onKey, true);
    DOC.removeEventListener(document, "focusin", onFocus, true);
    input.stop();
    observer.disconnect();
    reported.clear();
  };
};

const headline = (issue: Issue): string => {
  if (issue.reason === LAYER_REASON) {
    return "tab moves to a part of the page the open layer hides";
  }

  return issue.tier === "review"
    ? "tab may leave the open dialog"
    : "tab moves focus out of the open dialog";
};

const fix = (issue: Issue): Fix =>
  issue.reason === LAYER_REASON
    ? {
        code: "inert={open}",
        text: "close the layer on Tab, keep Tab inside it, or put inert on the page behind it",
      }
    : {
        code: "dialog.showModal()",
        text: "open the dialog with showModal(), or wrap Tab from the last element to the first",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["modal", String(issue.data?.dialog)],
    ["focus moved to", String(issue.data?.target)],
  ],
});

const card = (issue: Issue): CardCopy => {
  if (issue.reason === LAYER_REASON) {
    return {
      line: `Landed on ${issue.data?.target}, which screen readers skip`,
      sheet: [note("keep Tab in the layer, or close it on Tab")],
    };
  }

  return issue.tier === "review"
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

export { RESTORE_MS, focusEscape, isTolerated };
