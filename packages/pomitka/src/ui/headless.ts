import type { Overlay } from "./overlay";

const HEADLESS: Overlay = {
  applyShown: () => {},
  boxOf: () => null,
  chipAt: () => null,
  destroy: () => {},
  dock: () => false,
  layerKind: () => "page",
  pick: () => null,
  refresh: () => {},
  request: () => {},
  setHover: () => {},
  setLook: () => {},
  setShown: () => {},
  stats: () => ({ items: 0, merged: 0, rings: 0 }),
};

export { HEADLESS };
