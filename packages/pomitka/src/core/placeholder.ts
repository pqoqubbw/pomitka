import { DOC } from "./doc";
import { attrOf } from "./el";

type Typed = { blank: number | null; changes: number; text: string };

const BLANK_MS = 3000;

const TYPED = new WeakMap<Element, Typed>();

const focused = (el: Element): boolean => {
  const root = el.getRootNode();

  return root instanceof ShadowRoot
    ? root.activeElement === el
    : DOC.activeElement(el.ownerDocument) === el;
};

const holdLeft = (el: Element, blank: number): number =>
  focused(el) ? BLANK_MS : blank + BLANK_MS - performance.now();

const placeholderOf = (el: Element): string => {
  const text = attrOf(el, "placeholder");
  const seen = TYPED.get(el);

  if (text === null || text.trim() === "") {
    if (seen === undefined) {
      return "";
    }

    if (text !== null && seen.changes > 0) {
      return seen.text;
    }

    seen.blank ??= performance.now();

    return holdLeft(el, seen.blank) > 0 ? seen.text : "";
  }

  if (seen === undefined) {
    TYPED.set(el, { blank: null, changes: 0, text });
  } else if (seen.text !== text || seen.blank !== null) {
    seen.blank = null;
    seen.changes += 1;
    seen.text = text;
  }

  return text;
};

const blankLeft = (el: Element): number | null => {
  const blank = TYPED.get(el)?.blank ?? null;
  const left = blank === null ? 0 : holdLeft(el, blank);

  return left > 0 ? left : null;
};

export { BLANK_MS, blankLeft, placeholderOf };
