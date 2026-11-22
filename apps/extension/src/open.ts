import { holdOpen } from "../../../packages/pomitka/src/live/navigation";
import { RELEASE_EVENT } from "./protocol";

const KEY = Symbol.for("pomitka.extension-open");

const SCOPE: typeof globalThis & { [KEY]?: boolean } = globalThis;

if (SCOPE[KEY] !== true) {
  const release = holdOpen(window);

  Object.defineProperty(SCOPE, KEY, {
    configurable: true,
    enumerable: false,
    value: true,
  });

  window.addEventListener(
    RELEASE_EVENT,
    () => {
      release();
      Reflect.deleteProperty(SCOPE, KEY);
    },
    { capture: true, once: true }
  );
}
