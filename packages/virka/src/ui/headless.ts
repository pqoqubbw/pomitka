import type { Overlay } from "./overlay";

const HEADLESS: Overlay = {
  destroy: () => {},
  layerKind: () => "page",
  pick: () => null,
  request: () => {},
  setHover: () => {},
  setShown: () => {},
};

export { HEADLESS };
