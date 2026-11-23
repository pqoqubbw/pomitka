import { declaredRole } from "./aria";
import { DOC } from "./doc";
import { isRendered } from "./dom";
import { attrOf, matchesOf } from "./el";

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

export {
  MODAL_CANDIDATES,
  isAriaModal,
  isModal,
  isModalShape,
  matchesModal,
  openModals,
};
