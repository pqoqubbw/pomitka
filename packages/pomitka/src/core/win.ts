import { DOC } from "./doc";
import { isNative } from "./native";

type Name = "innerHeight" | "innerWidth" | "scrollX" | "scrollY";

const getterOf = (name: string): (() => unknown) | null => {
  const own =
    typeof window === "undefined"
      ? {}
      : { ...Object.getOwnPropertyDescriptor(window, name) };

  return "get" in own && isNative(own.get)
    ? (): unknown => own.get?.call(window)
    : null;
};

const reader = (
  name: Name,
  twin: string,
  fallback: () => number
): (() => number) => {
  const read = getterOf(name) ?? getterOf(twin);

  return read === null ? fallback : () => Number(read());
};

const pageOf = (): Element =>
  DOC.scrollingElement(document) ?? DOC.page(document);

const shownAt = (side: "height" | "width", whole: () => number): number =>
  visualViewport === null
    ? whole()
    : Math.round(visualViewport[side] * Math.max(1, visualViewport.scale));

const height = reader("innerHeight", "innerHeight", () =>
  shownAt("height", () => DOC.page(document).clientHeight)
);

const width = reader("innerWidth", "innerWidth", () =>
  shownAt("width", () => DOC.page(document).clientWidth)
);

const left = reader("scrollX", "pageXOffset", () => pageOf().scrollLeft);

const top = reader("scrollY", "pageYOffset", () => pageOf().scrollTop);

const WIN: Readonly<Record<Name, number>> = {
  get innerHeight() {
    return height();
  },
  get innerWidth() {
    return width();
  },
  get scrollX() {
    return left();
  },
  get scrollY() {
    return top();
  },
};

export type { Name as WindowName };
export { WIN };
