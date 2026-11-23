import type { RuleContext } from "../types";
import { sheetRules } from "./css-rules";
import { DOC } from "./doc";

const BOX_PSEUDO = /:(?:before|after)\b/iu;

const sheetPseudos = new WeakMap<
  CSSStyleSheet,
  { size: number; uses: boolean }
>();

const sheetHasPseudos = (sheet: CSSStyleSheet): boolean => {
  const rules = sheetRules(sheet);

  if (rules === null) {
    return true;
  }

  const known = sheetPseudos.get(sheet);

  if (known?.size === rules.length) {
    return known.uses;
  }

  const uses = [...rules].some((rule) =>
    rule instanceof CSSImportRule
      ? rule.styleSheet === null || sheetHasPseudos(rule.styleSheet)
      : BOX_PSEUDO.test(rule.cssText)
  );

  sheetPseudos.set(sheet, { size: rules.length, uses });

  return uses;
};

const scanBoxPseudos = (): boolean =>
  [...DOC.styleSheets(document), ...DOC.adoptedStyleSheets(document)].some(
    sheetHasPseudos
  );

const mayHavePseudos = (el: Element, ctx: RuleContext): boolean =>
  el.getRootNode() !== document || ctx.pass("pseudo:box", scanBoxPseudos);

export { mayHavePseudos };
