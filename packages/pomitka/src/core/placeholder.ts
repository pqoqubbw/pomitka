import { attrOf } from "./el";

type Typed = { changes: number; text: string };

const TYPED = new WeakMap<Element, Typed>();

const placeholderOf = (el: Element): string => {
  const text = attrOf(el, "placeholder");
  const seen = TYPED.get(el);

  if (text === null) {
    return "";
  }

  if (text.trim() === "") {
    return seen !== undefined && seen.changes > 0 ? seen.text : "";
  }

  if (seen === undefined) {
    TYPED.set(el, { changes: 0, text });
  } else if (seen.text !== text) {
    seen.changes += 1;
    seen.text = text;
  }

  return text;
};

export { placeholderOf };
