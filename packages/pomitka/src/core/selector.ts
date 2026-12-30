import { DOC } from "./doc";

const PIERCE = " >>> ";

const bySelector = (selector: string): Element | null => {
  const [first = "", ...inner] = selector.split(PIERCE);
  let el = DOC.querySelector(document, first);

  for (const step of inner) {
    el = el?.shadowRoot?.querySelector(step) ?? null;
  }

  return el;
};

export { PIERCE, bySelector };
