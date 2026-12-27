import { DOC } from "./doc";
import { leadingNumber } from "./number";

const zoomOf = (el: Element | null): number => {
  const zoom = el?.currentCSSZoom;

  return typeof zoom === "number" && zoom > 0 ? zoom : 1;
};

const EVEN = 1e-4;

const undoZoom = (host: HTMLElement): void => {
  const by = 1 / zoomOf(DOC.documentElement(document));
  const now = leadingNumber(host.style.getPropertyValue("zoom")) || 1;

  if (Math.abs(by - now) > EVEN) {
    host.style.setProperty("zoom", String(by), "important");
  }
};

export { undoZoom, zoomOf };
