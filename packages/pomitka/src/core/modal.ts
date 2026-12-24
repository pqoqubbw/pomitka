import type { RuleContext } from "../types";
import { declaredRole } from "./aria";
import { DOC } from "./doc";
import { OPAQUE_OPTIONS, isAriaHidden, isInert, isRendered } from "./dom";
import { attrOf, flatParentOf, matchesOf } from "./el";

const MODAL_ROLES: ReadonlySet<string> = new Set(["dialog", "alertdialog"]);

const MODAL_CANDIDATES = 'dialog, [aria-modal="true" i]';

const isAriaModal = (el: Element): boolean =>
  (attrOf(el, "aria-modal") ?? "").toLowerCase() === "true";

const matchesModal = (el: Element): boolean => {
  try {
    return matchesOf(el, ":modal");
  } catch {
    return false;
  }
};

const isModalShape = (el: Element): boolean =>
  el.localName === "dialog"
    ? matchesModal(el)
    : MODAL_ROLES.has(declaredRole(el) ?? "") && isAriaModal(el);

const isModal = (el: Element): boolean => isRendered(el) && isModalShape(el);

const openModals = (doc: Document): Element[] =>
  [...DOC.querySelectorAll(doc, MODAL_CANDIDATES)].filter(isModal);

type Scope = Document | ShadowRoot;

type Behind = {
  els: Set<Element>;
  modals: readonly Element[];
  settled?: boolean;
  stale?: boolean;
};

const BEHIND = new WeakMap<RuleContext, Behind>();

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

const acrossShadows = (ctx: RuleContext, selector: string): Element[] =>
  ctx
    .pass("modal:scopes", () => [ctx.doc, ...shadowsIn(ctx.doc, ctx)])
    .flatMap((scope) => elementsIn(scope, selector));

const blocksPage = (el: Element): boolean =>
  (matchesModal(el) || isAriaModal(el)) &&
  isRendered(el) &&
  !isInert(el) &&
  (!isAriaHidden(el) || el.checkVisibility(OPAQUE_OPTIONS));

const modalsAcross = (ctx: RuleContext): readonly Element[] =>
  ctx.pass("modal:open", () =>
    acrossShadows(ctx, MODAL_CANDIDATES).filter(blocksPage)
  );

const holds = (modal: Element, el: Element): boolean => {
  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    if (node === modal) {
      return true;
    }
  }

  return false;
};

const modalOver = (el: Element, ctx: RuleContext): Element | null => {
  const modals = modalsAcross(ctx);
  const known = BEHIND.get(ctx);

  if (known === undefined) {
    BEHIND.set(ctx, { els: new Set([el]), modals });
  } else {
    known.stale ||= known.settled === true && !known.els.has(el);
    known.els.add(el);
  }

  const over = modals.filter((modal) => !holds(modal, el));

  return over.find(matchesModal) ?? over[0] ?? null;
};

const closesUp = (el: Element, ctx: RuleContext): void => {
  const known = BEHIND.get(ctx);

  if (known?.els.delete(el) === true) {
    known.stale = true;
  }
};

const modalsMoved = (ctx: RuleContext): readonly Element[] => {
  const known = BEHIND.get(ctx);

  if (known === undefined) {
    return [];
  }

  const els = [...known.els].filter((el) => el.isConnected);

  if (els.length === 0) {
    BEHIND.delete(ctx);

    return [];
  }

  const modals = modalsAcross(ctx);
  const first =
    known.stale !== true &&
    (els.length === known.els.size || modals.length === 0);
  const same =
    first &&
    modals.length === known.modals.length &&
    modals.every((modal, at) => modal === known.modals[at]);

  BEHIND.set(ctx, { els: new Set(same ? els : []), modals, settled: same });

  return same ? [] : els;
};

export {
  MODAL_CANDIDATES,
  acrossShadows,
  closesUp,
  isAriaModal,
  isModal,
  isModalShape,
  matchesModal,
  modalOver,
  modalsMoved,
  openModals,
};
