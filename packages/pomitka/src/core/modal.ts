import type { RuleContext } from "../types";
import { declaredRole } from "./aria";
import { DOC } from "./doc";
import { OPAQUE_OPTIONS, isAriaHidden, isInert, isRendered } from "./dom";
import {
  attrOf,
  closestOf,
  flatParentOf,
  matchesOf,
  nextSiblingOf,
  previousSiblingOf,
} from "./el";
import { FOCUS_GUARDS } from "./focus-guards";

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

const holds = (modal: Element, el: Element): boolean => {
  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    if (node === modal) {
      return true;
    }
  }

  return false;
};

const focusedOf = (ctx: RuleContext): Element | null => {
  let focused = DOC.activeElement(ctx.doc);

  for (
    let root = focused === null ? null : ctx.shadowRootOf(focused);
    root !== null && root.activeElement !== null;
    root = focused === null ? null : ctx.shadowRootOf(focused)
  ) {
    focused = root.activeElement;
  }

  return focused === null || isAriaHidden(focused) ? null : focused;
};

const isTrue = (el: Element, name: string): boolean =>
  (attrOf(el, name) ?? "").toLowerCase() === "true";

const listOf = (field: Element, ctx: RuleContext): Element | null => {
  if (declaredRole(field) !== "combobox" || !isTrue(field, "aria-expanded")) {
    return null;
  }

  for (const id of (attrOf(field, "aria-controls") ?? "").split(/\s+/u)) {
    const list = id === "" ? null : ctx.byId(field, id);

    if (list !== null && isRendered(list) && !isAriaHidden(list)) {
      return list;
    }
  }

  return null;
};

const POPUPS =
  '[role="menu" i], [role="listbox" i], [role="dialog" i], [role="alertdialog" i], [role="tree" i], [role="grid" i]';

const GUARD_LEVELS = 3;

const LIFTED: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const besideGuard = (el: Element): boolean =>
  [previousSiblingOf(el), nextSiblingOf(el)].some(
    (other) => other !== null && matchesOf(other, FOCUS_GUARDS)
  );

const guardsFocus = (layer: Element): boolean => {
  if (layer.querySelector(FOCUS_GUARDS) !== null) {
    return true;
  }

  let at: Element | null = layer;

  for (let level = 0; at !== null && level < GUARD_LEVELS; level += 1) {
    if (besideGuard(at)) {
      return true;
    }

    at = flatParentOf(at);
  }

  return false;
};

const hidesSiblings = (branch: Element): boolean =>
  [...(branch.parentElement?.children ?? [])].some(
    (other) =>
      other !== branch &&
      isTrue(other, "aria-hidden") &&
      other.firstElementChild !== null
  );

const layerOf = (focused: Element): Element | null => {
  const popup = closestOf(focused, POPUPS);

  for (
    let at: Element | null = focused;
    at !== null && at !== DOC.body(at.ownerDocument);
    at = flatParentOf(at)
  ) {
    if (hidesSiblings(at)) {
      const lifted = LIFTED.has(getComputedStyle(at).position);

      if (
        at.querySelector(FOCUS_GUARDS) !== null ||
        (lifted && popup !== null && holds(at, popup))
      ) {
        return at;
      }
    }
  }

  return null;
};

const layerAround = (focused: Element, ctx: RuleContext): Element | null =>
  isAriaHidden(focused) ? null : (listOf(focused, ctx) ?? layerOf(focused));

const holdsPage = (ctx: RuleContext): Element | null => {
  const focused = focusedOf(ctx);

  return focused === null ? null : layerAround(focused, ctx);
};

const modalsAcross = (ctx: RuleContext): readonly Element[] =>
  ctx.pass("modal:open", () => {
    const layer = holdsPage(ctx);
    const modals = acrossShadows(ctx, MODAL_CANDIDATES).filter(blocksPage);

    return layer === null || modals.includes(layer)
      ? modals
      : [...modals, layer];
  });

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
  guardsFocus,
  isAriaModal,
  isModal,
  isModalShape,
  layerAround,
  matchesModal,
  modalOver,
  modalsMoved,
  openModals,
};
