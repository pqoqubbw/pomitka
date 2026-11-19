import { DOC } from "../core/doc";
import type { RuleContext } from "../types";

const BOX_PSEUDO = /:(?:before|after)\b/iu;

const sheetPseudos = new WeakMap<
  CSSStyleSheet,
  { size: number; uses: boolean }
>();

const sheetHasPseudos = (sheet: CSSStyleSheet): boolean => {
  try {
    const rules = sheet.cssRules;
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
  } catch {
    return true;
  }
};

const scanBoxPseudos = (): boolean =>
  [...DOC.styleSheets(document), ...DOC.adoptedStyleSheets(document)].some(
    sheetHasPseudos
  );

const mayHavePseudos = (el: Element, ctx: RuleContext): boolean =>
  el.getRootNode() !== document || ctx.pass("pseudo:box", scanBoxPseudos);

export { mayHavePseudos };
