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
import { hasAttrOf, matchesOf } from "../core/el";
import { epochMemo, indexIn } from "../core/epoch";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const HELP =
  "keyboard users can reach it but screen readers announce nothing. remove aria-hidden or make it inert.";

const MODAL_REASON =
  "an aria-modal dialog is open and usually keeps focus out of the page behind it";

const FOCUS_GUARD =
  "[data-radix-focus-guard], [data-floating-ui-focus-guard], [data-focus-guard], [data-headlessui-focus-guard]";

const ENGINE_STOPS: Record<string, string> = {
  audio:
    "browsers differ on whether media controls take keyboard focus, check it with tab",
  iframe:
    "browsers differ on whether a frame with nothing focusable inside is a tab stop, check it with tab",
  video:
    "browsers differ on whether media controls take keyboard focus, check it with tab",
};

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

const hiddenBehind = (modal: Element): readonly Element[] =>
  indexIn("hidden-focus:behind", modal, () =>
    [...DOC.querySelectorAll(document, FOCUSABLE)].filter(
      (el) =>
        !modal.contains(el) &&
        isAriaHidden(el) &&
        isFocusable(el) &&
        !isInert(el) &&
        !behindModal(el) &&
        isRendered(el)
    )
  );

const modalFinding = (el: Element): Finding | null | undefined => {
  const modal = openModals().find((open) => !open.contains(el));

  if (modal === undefined) {
    return undefined;
  }

  const behind = hiddenBehind(modal);

  return behind[0] === el
    ? {
        data: { count: behind.length, dialog: describe(modal) },
        reason: MODAL_REASON,
        rule: "hidden-focus",
        tier: "review",
      }
    : null;
};

const check = (el: Element): Finding | null => {
  if (!isAriaHidden(el) || !isFocusable(el) || isInert(el) || behindModal(el)) {
    return null;
  }

  const modal = modalFinding(el);

  if (modal !== undefined) {
    return modal;
  }

  if (isGuard(el)) {
    return {
      reason: "it looks like a focus guard that keeps focus inside a popup",
      rule: "hidden-focus",
      tier: "review",
    };
  }

  const engineStop = ENGINE_STOPS[el.localName];

  return engineStop !== undefined && !hasAttrOf(el, "tabindex")
    ? { reason: engineStop, rule: "hidden-focus", tier: "review" }
    : { rule: "hidden-focus", tier: "certain" };
};

const headline = (issue: Issue): string =>
  issue.data?.count === undefined
    ? "focusable element is hidden from assistive tech"
    : `${issue.data.count} focusable elements behind an open dialog are hidden from assistive tech`;

const evidence = (issue: Issue): Evidence =>
  issue.data?.count === undefined
    ? {
        kind: "text",
        text: issue.tier === "review" ? (issue.reason ?? "") : HELP,
      }
    : {
        kind: "pairs",
        pairs: [
          ["dialog", String(issue.data.dialog)],
          ["hidden and focusable", String(issue.data.count)],
          ["first", describe(issue.el)],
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
      attrs: ["tabindex", "contenteditable", "controls"],
      tags: [
        "a",
        "area",
        "audio",
        "button",
        "input",
        "select",
        "textarea",
        "summary",
        "iframe",
        "video",
      ],
    },
    help: HELP,
    id: "hidden-focus",
    label: "hidden focus",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focusable element is hidden from assistive tech",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { hiddenFocus };
