import { DOC } from "../core/doc";
import { createChains } from "../core/source";

const chains = (selectors: readonly string[]): string[][] => {
  const { chainOf } = createChains();

  return selectors.map((selector) => {
    try {
      const el = DOC.querySelector(document, selector);

      return el ? chainOf(el) : [];
    } catch {
      return [];
    }
  });
};

export { chains };
