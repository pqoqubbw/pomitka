import "../ui/fonts";
import "../core/lang";
import "../ui/icons";
import { DOC } from "../core/doc";
import { isLocalPage } from "../core/local";
import { start } from "../lens";

type Injected = {
  force?: boolean;
  level?: string;
  overlay?: boolean;
};

const SCOPE: typeof globalThis & { __POMITKA__?: Injected } = globalThis;

const scriptOf = (): HTMLScriptElement | null => {
  const found: unknown = Object.getOwnPropertyDescriptor(
    Document.prototype,
    "currentScript"
  )?.get?.call(document);

  return found instanceof HTMLScriptElement ? found : null;
};

const script = scriptOf();

const injected = SCOPE.__POMITKA__ ?? {};

Reflect.deleteProperty(SCOPE, "__POMITKA__");

const liveOf = (
  element: HTMLOrSVGScriptElement | null
): { live?: false | { port: number } } => {
  if (element?.dataset.live === "off") {
    return { live: false };
  }

  const port = Number(element?.dataset.livePort ?? "");

  return Number.isInteger(port) && port > 0 ? { live: { port } } : {};
};

const boot = (): void => {
  const level =
    (injected.level ?? script?.dataset.level) === "aaa" ? "aaa" : undefined;

  start({
    force: true,
    ...(level ? { level } : {}),
    ...(injected.overlay === false ? { overlay: false } : {}),
    ...liveOf(script),
  });
};

const safeBoot = (): void => {
  try {
    boot();
  } catch (error) {
    console.warn(
      "pomitka: could not start, so it stays off on this page",
      error
    );
  }
};

if (
  isLocalPage() ||
  injected.force === true ||
  script?.dataset.force !== undefined
) {
  if (DOC.readyState(document) === "loading") {
    DOC.addEventListener(document, "DOMContentLoaded", safeBoot, {
      once: true,
    });
  } else {
    safeBoot();
  }
}
