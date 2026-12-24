import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  behindModal,
  describe,
  isAriaHidden,
  isFocusable,
  isInert,
  isRendered,
  clipsAll,
} from "../core/dom";
import { closestOf, hasAttrOf, matchesOf } from "../core/el";
import { indexIn } from "../core/epoch";
import { FOCUS_GUARDS } from "../core/focus-guards";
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

const MODAL_REASON =
  "an aria-modal dialog is open and usually keeps focus out of the page behind it";

const ENGINE_STOPS: Record<string, string> = {
  audio:
    "browsers differ on whether media controls take keyboard focus, check it with tab",
  iframe:
    "browsers differ on whether a frame with nothing focusable inside is a tab stop, check it with tab",
  video:
    "browsers differ on whether media controls take keyboard focus, check it with tab",
};

const isGuard = (el: Element): boolean => {
  const style = getComputedStyle(el);

  const empty = el.childElementCount === 0 && !el.textContent?.trim();

  return empty && (Number(style.opacity) === 0 || clipsAll(style));
};

const MODAL = '[aria-modal="true" i]';

type Scope = Document | ShadowRoot;

const elementsIn = (scope: Scope, selector: string): Element[] => [
  ...(scope instanceof ShadowRoot
    ? scope.querySelectorAll(selector)
    : DOC.querySelectorAll(scope, selector)),
];

const shadowsIn = (scope: Scope, ctx: RuleContext): ShadowRoot[] =>
  elementsIn(scope, "*").flatMap((el) => {
    const root = ctx.isOwn(el) ? null : ctx.shadowRootOf(el);

    return root === null ? [] : [root, ...shadowsIn(root, ctx)];
  });

const openModals = (ctx: RuleContext): readonly Element[] =>
  ctx.pass("hidden-focus:modals", () =>
    [document, ...shadowsIn(document, ctx)]
      .flatMap((scope) => elementsIn(scope, MODAL))
      .filter((modal) => modal.checkVisibility())
  );

const holdsIn = (modal: Element, el: Element): boolean => {
  const root = modal.getRootNode();

  return (
    modal.contains(el) || (root instanceof ShadowRoot && root.host.contains(el))
  );
};

const hiddenBehind = (modal: Element): readonly Element[] =>
  indexIn("hidden-focus:behind", modal, () =>
    [...DOC.querySelectorAll(document, FOCUSABLE)].filter(
      (el) =>
        !holdsIn(modal, el) &&
        isAriaHidden(el) &&
        isFocusable(el) &&
        !isInert(el) &&
        !behindModal(el) &&
        isRendered(el)
    )
  );

const modalFinding = (
  el: Element,
  ctx: RuleContext
): Finding | null | undefined => {
  const modal = openModals(ctx).find((open) => !holdsIn(open, el));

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

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    !isAriaHidden(el) ||
    !isFocusable(el) ||
    isInert(el) ||
    behindModal(el) ||
    closestOf(el, HIDDEN_BY_POPUP) !== null ||
    matchesOf(el, FOCUS_GUARDS)
  ) {
    return null;
  }

  const modal = modalFinding(el, ctx);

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

const headline = (issue: Issue): string => {
  const count = issue.data?.count;

  if (count === undefined) {
    return "focusable but aria-hidden";
  }

  return count === 1
    ? "behind the dialog but still focusable"
    : `${count} hidden elements still focusable`;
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
          ["dialog", String(issue.data.dialog)],
          ["hidden and focusable", String(issue.data.count)],
          ["first", describe(issue.el)],
        ],
      };

const fix = (): Fix => ({
  code: 'tabindex="-1"',
  text: "remove aria-hidden, or take it out of the tab order",
});

const DIALOG_NOTE = "fine if Tab stays in the dialog";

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
    return {
      line:
        count === 1
          ? "The modal usually keeps focus out"
          : `First one, behind ${String(issue.data?.dialog)}`,
      sheet: [note(DIALOG_NOTE)],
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
    source: "WCAG 2.2",
    tier: "certain",
    title: "focusable element is hidden from screen readers",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { hiddenFocus };
