import type { Overlay } from "./overlay";

const HEADLESS: Overlay = {
  applyShown: () => {},
  destroy: () => {},
  layerKind: () => "page",
  pick: () => null,
  request: () => {},
  setHover: () => {},
  setShown: () => {},
  stats: () => ({ items: 0, merged: 0, rings: 0 }),
};

export { HEADLESS };
