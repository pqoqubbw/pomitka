import { viewportFlow } from "./cover";
import { DOC } from "./doc";
import { flatParentOf } from "./el";
import { escapeOf, holds } from "./holds";
import { SCROLLING } from "./keywords";

const before = (rect: DOMRect): boolean => rect.right <= 0 || rect.bottom <= 0;

const offStart = (el: Element, rects: readonly DOMRect[]): boolean => {
  if (!rects.every(before)) {
    return false;
  }

  const root = DOC.documentElement(el.ownerDocument);
  let free = escapeOf(getComputedStyle(el));
  let [x, y] = [0, 0];

  for (let at = flatParentOf(el); at && at !== root; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (style.display !== "contents" && holds(free, style)) {
      const rides = !viewportFlow(at);

      free = escapeOf(style);
      x += rides && SCROLLING.has(style.overflowX) ? at.scrollLeft : 0;
      y += rides && SCROLLING.has(style.overflowY) ? at.scrollTop : 0;
    }
  }

  const win = DOC.defaultView(el.ownerDocument) ?? window;

  if (free !== "fixed" || holds(free, getComputedStyle(root))) {
    x += win.scrollX;
    y += win.scrollY;
  }

  return rects.every((rect) => rect.right + x <= 0 || rect.bottom + y <= 0);
};

export { offStart };
