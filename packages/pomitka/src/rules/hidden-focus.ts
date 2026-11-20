import { DOC } from "../core/doc";
import { behindModal, isAriaHidden, isFocusable, isInert } from "../core/dom";
import { matchesOf } from "../core/el";
import type { Finding, Fix, Rule } from "../types";

const FOCUS_GUARD =
  "[data-radix-focus-guard], [data-floating-ui-focus-guard], [data-focus-guard], [data-headlessui-focus-guard]";

const CLIPPED = /^rect\((?:0(?:px)?[ ,]+){3}0(?:px)?\)$|^inset\(50%\)$/u;

const isGuard = (el: Element): boolean => {
  if (matchesOf(el, FOCUS_GUARD)) {
    return true;
  }

  const style = getComputedStyle(el);

  const empty = el.childElementCount === 0 && !el.textContent?.trim();
  const clipped =
    CLIPPED.test(style.getPropertyValue("clip")) ||
    CLIPPED.test(style.clipPath);

  return empty && (Number(style.opacity) === 0 || clipped);
};

const behindAriaModal = (el: Element): boolean =>
  [...DOC.querySelectorAll(document, '[aria-modal="true" i]')].some(
    (modal) => !modal.contains(el) && modal.checkVisibility()
  );

const check = (el: Element): Finding | null => {
  if (!isAriaHidden(el) || !isFocusable(el) || isInert(el) || behindModal(el)) {
    return null;
  }

  if (behindAriaModal(el)) {
    return {
      reason:
        "an aria-modal dialog is open and usually keeps focus out of the page behind it",
      rule: "hidden-focus",
      tier: "review",
    };
  }

  return isGuard(el)
    ? {
        reason: "it looks like a focus guard that keeps focus inside a popup",
        rule: "hidden-focus",
        tier: "review",
      }
    : { rule: "hidden-focus", tier: "certain" };
};

const fix = (): Fix => ({
  code: 'tabindex="-1"',
  text: "remove aria-hidden, or take it out of the tab order",
});

const hiddenFocus: Rule = {
  check,
  fix,
  meta: {
    family: "aria",
    gate: {
      attrs: ["tabindex", "contenteditable"],
      tags: [
        "a",
        "area",
        "button",
        "input",
        "select",
        "textarea",
        "summary",
        "iframe",
      ],
    },
    help: "keyboard users can reach it but screen readers announce nothing. remove aria-hidden or make it inert.",
    id: "hidden-focus",
    label: "hidden focus",
    level: "a",
    local: true,
    title: "focusable element is hidden from assistive tech",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { hiddenFocus };
