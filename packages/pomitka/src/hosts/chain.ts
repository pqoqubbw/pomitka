import { bySelector } from "../core/selector";
import { createChains } from "../core/source";

const chains = (selectors: readonly string[]): string[][] => {
  const { chainOf } = createChains();

  return selectors.map((selector) => {
    try {
      const el = bySelector(selector);

      return el ? chainOf(el) : [];
    } catch {
      return [];
    }
  });
};

export { chains };
