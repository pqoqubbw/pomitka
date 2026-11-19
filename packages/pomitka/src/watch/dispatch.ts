import { tagOf } from "../core/dom";
import type { Rule, RuleGate } from "../types";

type Dispatch = (el: Element) => readonly Rule[];

const NON_SPACE = /\S/u;
const ATTRIBUTE_BIT = 1;
const TEXT_BIT = 2;
const FIRST_NAME_BIT = 4;

const hasText = (el: Element): boolean => {
  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (
      node.nodeType === Node.TEXT_NODE &&
      NON_SPACE.test(node.nodeValue ?? "")
    ) {
      return true;
    }
  }

  return false;
};

const opens = (
  gate: RuleGate | undefined,
  tag: string,
  mask: number,
  present: (name: string) => boolean
): boolean => {
  if (!gate) {
    return true;
  }

  if (gate.tags?.includes(tag) === true) {
    return true;
  }

  if (gate.text === true && Math.floor(mask / TEXT_BIT) % 2 === 1) {
    return true;
  }

  if (mask % 2 === 0) {
    return false;
  }

  return gate.attributes === true || (gate.attrs?.some(present) ?? false);
};

const createDispatch = (rules: readonly Rule[]): Dispatch => {
  const names = [
    ...new Set(rules.flatMap((rule) => rule.meta.gate?.attrs ?? [])),
  ];
  const bits = new Map(
    names.map((name, index) => [name, FIRST_NAME_BIT * 2 ** index])
  );
  const wantsText = rules.some((rule) => rule.meta.gate?.text === true);
  const cache = new Map<string, Map<number, readonly Rule[]>>();

  return (el) => {
    const tag = tagOf(el);
    let mask = 0;

    if (el.hasAttributes()) {
      mask += ATTRIBUTE_BIT;

      for (const name of el.getAttributeNames()) {
        const bit = bits.get(name);

        if (bit !== undefined && Math.floor(mask / bit) % 2 === 0) {
          mask += bit;
        }
      }
    }

    if (wantsText && el.firstChild !== null && hasText(el)) {
      mask += TEXT_BIT;
    }

    let byMask = cache.get(tag);

    if (!byMask) {
      byMask = new Map();
      cache.set(tag, byMask);
    }

    const known = byMask.get(mask);

    if (known) {
      return known;
    }

    const present = (name: string): boolean => {
      const index = names.indexOf(name);

      return (
        index !== -1 &&
        Math.floor(mask / (FIRST_NAME_BIT * 2 ** index)) % 2 === 1
      );
    };

    const picked = rules.filter((rule) =>
      opens(rule.meta.gate, tag, mask, present)
    );

    byMask.set(mask, picked);

    return picked;
  };
};

export type { Dispatch };
export { createDispatch };
