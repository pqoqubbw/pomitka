import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  behindModal,
  describe,
  isAriaHidden,
  isFocusable,
  isInert,
} from "../core/dom";
import { attrOf, matchesOf } from "../core/el";
import { epochMemo, indexIn } from "../core/epoch";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const HELP =
  "keyboard users can reach it but screen readers announce nothing. remove aria-hidden or make it inert.";

const MODAL_REASON =
  "an aria-modal dialog is open and usually keeps focus out of the page behind it";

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

const openModals = (): readonly Element[] =>
  epochMemo("hidden-focus:modals", () =>
    [...DOC.querySelectorAll(document, '[aria-modal="true" i]')].filter(
      (modal) => modal.checkVisibility()
    )
  );

const behindAriaModal = (el: Element): boolean =>
  openModals().some((modal) => !modal.contains(el));

const isModal = (el: Element): boolean =>
  attrOf(el, "aria-modal")?.trim().toLowerCase() === "true";

const hiddenBehind = (modal: Element): readonly Element[] =>
  indexIn("hidden-focus:behind", modal, () =>
    [...DOC.querySelectorAll(document, FOCUSABLE)].filter(
      (el) =>
        !modal.contains(el) &&
        isAriaHidden(el) &&
        isFocusable(el) &&
        !isInert(el) &&
        !behindModal(el)
    )
  );

const modalCheck = (modal: Element): Finding | null => {
  if (!modal.checkVisibility() || isAriaHidden(modal)) {
    return null;
  }

  const behind = hiddenBehind(modal);
  const [first] = behind;

  return first === undefined
    ? null
    : {
        data: { count: behind.length, first: describe(first) },
        reason: MODAL_REASON,
        rule: "hidden-focus",
        tier: "review",
      };
};

const check = (el: Element): Finding | null => {
  if (isModal(el)) {
    return modalCheck(el);
  }

  if (!isAriaHidden(el) || !isFocusable(el) || isInert(el) || behindModal(el)) {
    return null;
  }

  if (behindAriaModal(el)) {
    return null;
  }

  return isGuard(el)
    ? {
        reason: "it looks like a focus guard that keeps focus inside a popup",
        rule: "hidden-focus",
        tier: "review",
      }
    : { rule: "hidden-focus", tier: "certain" };
};

const headline = (issue: Issue): string =>
  issue.data?.count === undefined
    ? "focusable element is hidden from assistive tech"
    : `${issue.data.count} focusable elements behind this dialog are hidden from assistive tech`;

const evidence = (issue: Issue): Evidence =>
  issue.data?.count === undefined
    ? {
        kind: "text",
        text: issue.tier === "review" ? (issue.reason ?? "") : HELP,
      }
    : {
        kind: "pairs",
        pairs: [
          ["dialog", describe(issue.el)],
          ["hidden and focusable", String(issue.data.count)],
          ["first", String(issue.data.first)],
        ],
      };

const fix = (): Fix => ({
  code: 'tabindex="-1"',
  text: "remove aria-hidden, or take it out of the tab order",
});

const hiddenFocus: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "aria",
    gate: {
      attrs: ["tabindex", "contenteditable", "aria-modal"],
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
    help: HELP,
    id: "hidden-focus",
    label: "hidden focus",
    level: "a",
    title: "focusable element is hidden from assistive tech",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { hiddenFocus };
