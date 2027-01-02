import { DOC } from "./doc";
import { sliceIn } from "./epoch";
import { WIN } from "./win";

type Held = { body: Element | null; height: number; lift: number };

const LOOSE: Held = { body: null, height: 0, lift: 0 };

const readHeld = (): Held => {
  const body: Element | null = DOC.body(document);

  if (
    body === null ||
    getComputedStyle(body).position !== "fixed" ||
    body.scrollHeight <= WIN.innerHeight
  ) {
    return LOOSE;
  }

  return {
    body,
    height: body.scrollHeight,
    lift: Math.max(0, -body.getBoundingClientRect().top),
  };
};

const heldNow = (): Held => sliceIn("page:held", document, readHeld);

const pageHeight = (): number =>
  Math.max(DOC.page(document).scrollHeight, heldNow().height);

const pageLift = (): number => heldNow().lift;

const IN_FLOW: ProxyHandler<CSSStyleDeclaration> = {
  get: (style, name) => {
    if (name === "position") {
      return "relative";
    }

    const value: unknown = Reflect.get(style, name, style);

    return typeof value === "function"
      ? (...args: unknown[]): unknown =>
          Reflect.apply(value, style, args) as unknown
      : value;
  },
};

const styleAt = (el: Element): CSSStyleDeclaration => {
  const style = getComputedStyle(el);

  return el === heldNow().body ? new Proxy(style, IN_FLOW) : style;
};

export { pageHeight, pageLift, styleAt };
