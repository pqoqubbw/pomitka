import { attrOf } from "./el";

const TYPED = new WeakMap<Element, string>();

const placeholderOf = (el: Element): string => {
  const text = attrOf(el, "placeholder");

  if (text === null) {
    return "";
  }

  if (text.trim() !== "") {
    TYPED.set(el, text);

    return text;
  }

  return TYPED.get(el) ?? "";
};

export { placeholderOf };
