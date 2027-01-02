import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  describe,
  isAriaHidden,
  takesFocus,
  isInert,
  isRendered,
  clipsAll,
  tagOf,
} from "../core/dom";
import {
  attrOf,
  closestOf,
  flatClosestOf,
  flatParentOf,
  hasAttrOf,
  holdsFlat,
  matchesOf,
  parentOf,
} from "../core/el";
import { indexIn } from "../core/epoch";
import { FOCUS_GUARDS } from "../core/focus-guards";
import {
  acrossShadows,
  closesUp,
  guardsFocus,
  isAriaModal,
  matchesModal,
  modalOver,
} from "../core/modal";
import { leadingNumber } from "../core/number";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const HELP = "keyboard users reach it, but screen readers announce nothing";

const HIDDEN_BY_POPUP =
  "[data-base-ui-inert], [data-floating-ui-inert], [data-aria-hidden]";

const HIDDEN = '[aria-hidden="true" i]';

const DIALOGS =
  'dialog, [role~="dialog" i], [role~="alertdialog" i], [aria-modal="true" i]';

const MODAL_REASON =
  "an aria-modal dialog is open and usually keeps focus out of the page behind it";

const LAYER_REASON =
  "an open layer hides the page behind it, and tab usually closes it or stays inside";

const ENGINE_STOPS: Record<string, string> = {
  audio:
    "browsers differ on whether media controls take keyboard focus, check it with tab",
  iframe:
    "browsers differ on whether a frame with nothing focusable inside is a tab stop, check it with tab",
  video:
    "browsers differ on whether media controls take keyboard focus, check it with tab",
};

const UNSEEN = 0.01;

const isEmpty = (el: Element): boolean =>
  el.childElementCount === 0 && !el.textContent?.trim();

const TICKED = 'input[type="checkbox" i], input[type="radio" i]';

const isGuard = (el: Element): boolean => {
  if (matchesOf(el, TICKED)) {
    return false;
  }

  const style = getComputedStyle(el);

  return isEmpty(el) && (Number(style.opacity) <= UNSEEN || clipsAll(style));
};

const takesNoSpace = (el: Element): boolean => {
  const { height, width } = el.getBoundingClientRect();

  return isEmpty(el) && Math.min(height, width) <= 1;
};

const handsFocusOn = (el: Element): boolean =>
  matchesOf(el, FOCUS_GUARDS) && (isGuard(el) || takesNoSpace(el));

const passedOver = (el: Element, ctx: RuleContext): boolean => {
  for (let at = flatParentOf(el); at !== null; at = flatParentOf(at)) {
    if (
      Math.trunc(leadingNumber(attrOf(at, "tabindex") ?? "")) < 0 &&
      (tagOf(at) === "slot" || ctx.shadowRootOf(at) !== null)
    ) {
      return true;
    }
  }

  return false;
};

const MIN_ALIKE = 3;

const sizeOf = (el: Element): number => el.querySelectorAll("*").length;

const oneOfMany = (hider: Element): boolean =>
  indexIn("hidden-focus:many", hider, () => {
    const names = [...hider.classList];

    if (names.length === 0) {
      return false;
    }

    const alike = [
      ...DOC.querySelectorAll(
        document,
        names.map((name) => `.${CSS.escape(name)}`).join("")
      ),
    ].filter(
      (other) =>
        other === hider ||
        (other.localName === hider.localName &&
          !holdsFlat(other, hider) &&
          !holdsFlat(hider, other))
    );

    return (
      alike.length >= MIN_ALIKE &&
      sizeOf(hider) * 2 < sizeOf(DOC.page(document))
    );
  });

const hiddenInside = (
  el: Element,
  stops: (hider: Element) => boolean,
  counts: (hider: Element) => boolean
): boolean => {
  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (stops(at)) {
      return false;
    }

    if (matchesOf(at, HIDDEN) && counts(at)) {
      return true;
    }
  }

  return false;
};

const byPopupOnly = (el: Element): boolean => {
  const marked = flatClosestOf(el, HIDDEN_BY_POPUP);

  return (
    marked !== null &&
    (!matchesOf(marked, HIDDEN) ||
      !hiddenInside(
        el,
        (at) => at === marked,
        () => true
      ))
  );
};

const byPageItself = (el: Element, modal: Element): boolean =>
  matchesOf(modal, DIALOGS) &&
  hiddenInside(
    el,
    (at) =>
      [flatParentOf(at), parentOf(at)].some(
        (around) => around !== null && holdsFlat(around, modal)
      ),
    oneOfMany
  );

const leaks = (el: Element, ctx: RuleContext): boolean =>
  isAriaHidden(el) &&
  takesFocus(el) &&
  !isInert(el) &&
  !byPopupOnly(el) &&
  !handsFocusOn(el) &&
  !passedOver(el, ctx);

const hiddenBehind = (modal: Element, ctx: RuleContext): readonly Element[] =>
  indexIn("hidden-focus:behind", modal, () =>
    acrossShadows(ctx, FOCUSABLE).filter(
      (el) =>
        !ctx.isOwn(el) &&
        ctx.audits?.(el) !== false &&
        leaks(el, ctx) &&
        modalOver(el, ctx) === modal &&
        !byPageItself(el, modal) &&
        isRendered(el)
    )
  );

const modalFinding = (
  el: Element,
  modal: Element,
  ctx: RuleContext
): Finding | null => {
  const layer = !isAriaModal(modal);

  if (matchesModal(modal) || guardsFocus(modal)) {
    return null;
  }

  const behind = hiddenBehind(modal, ctx);

  return behind[0] === el
    ? {
        data: { count: behind.length, dialog: describe(modal) },
        reason: layer ? LAYER_REASON : MODAL_REASON,
        rule: "hidden-focus",
        tier: "review",
      }
    : null;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (!leaks(el, ctx)) {
    closesUp(el, ctx);

    return null;
  }

  const modal = modalOver(el, ctx);

  if (modal !== null && !byPageItself(el, modal)) {
    return modalFinding(el, modal, ctx);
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

const headline = (issue: Issue): string => {
  const count = issue.data?.count;

  if (count === undefined) {
    return "focusable but aria-hidden";
  }

  if (count === 1) {
    return issue.reason === LAYER_REASON
      ? "behind an open layer but still focusable"
      : "behind the dialog but still focusable";
  }

  return `${count} hidden elements still focusable`;
};

const evidence = (issue: Issue): Evidence =>
  issue.data?.count === undefined
    ? {
        kind: "text",
        text: issue.tier === "review" ? (issue.reason ?? "") : HELP,
      }
    : {
        kind: "pairs",
        pairs: [
          [
            issue.reason === LAYER_REASON ? "open layer" : "dialog",
            String(issue.data.dialog),
          ],
          ["hidden and focusable", String(issue.data.count)],
          ["first", describe(issue.el)],
        ],
      };

const fix = (): Fix => ({
  code: 'tabindex="-1"',
  text: "remove aria-hidden, or take it out of the tab order",
});

const DIALOG_NOTE = "fine if Tab stays in the dialog";

const LAYER_NOTE = "fine if Tab closes it or stays inside";

const REVIEW_CARDS: Record<string, readonly [string, string]> = {
  "it looks like a focus guard that keeps focus inside a popup": [
    "Looks like a focus guard for a popup",
    "fine if it keeps focus in a popup",
  ],
};

const ENGINE_CARD: readonly [string, string] = [
  "Browsers differ on this tab stop",
  "check it with Tab",
];

const hiderOf = (el: Element): string => {
  const hider = closestOf(el, '[aria-hidden="true" i]') ?? el;

  return `<${hider.localName} aria-hidden>`;
};

const card = (issue: Issue): CardCopy => {
  const count = issue.data?.count;

  if (count !== undefined) {
    const layer = issue.reason === LAYER_REASON;
    const alone = layer
      ? "The open layer usually keeps Tab out"
      : "The modal usually keeps focus out";

    return {
      line:
        count === 1 ? alone : `First one, behind ${String(issue.data?.dialog)}`,
      sheet: [note(layer ? LAYER_NOTE : DIALOG_NOTE)],
    };
  }

  if (issue.tier === "review") {
    const [line, hint] = REVIEW_CARDS[issue.reason ?? ""] ?? ENGINE_CARD;

    return { line, sheet: [note(hint)] };
  }

  return {
    line: "Tab stops on it, nothing is read",
    sheet: [
      code("-", hiderOf(issue.el)),
      note("or keep it and skip Tab here"),
      code("+", `<${issue.el.localName} tabIndex={-1}>`),
    ],
  };
};

const hiddenFocus: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Hidden?",
    family: "focus",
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
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "focusable element is hidden from screen readers",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { hiddenFocus };
