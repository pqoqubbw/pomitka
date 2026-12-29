import { DOC } from "./doc";
import { flatParentOf } from "./el";
import { SCROLLING } from "./keywords";

const leavesStart = (rect: DOMRect, x: number, y: number): boolean =>
  rect.right + x <= 0 || rect.bottom + y <= 0;

const offStart = (el: Element, rects: readonly DOMRect[]): boolean => {
  const win = DOC.defaultView(el.ownerDocument) ?? window;
  const root = DOC.documentElement(el.ownerDocument);
  let [x, y] = [win.scrollX, win.scrollY];

  if (!rects.every((rect) => leavesStart(rect, x, y))) {
    return false;
  }

  for (let at = flatParentOf(el); at && at !== root; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    x += SCROLLING.has(style.overflowX) ? Math.max(0, at.scrollLeft) : 0;
    y += SCROLLING.has(style.overflowY) ? Math.max(0, at.scrollTop) : 0;
  }

  return rects.every((rect) => leavesStart(rect, x, y));
};

export { offStart };
