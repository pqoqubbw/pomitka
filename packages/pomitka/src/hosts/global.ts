import "../ui/fonts";
import "../core/lang";
import "../ui/icon-data";
import { isLocalPage } from "../core/local";
import { start } from "../lens";
import { warnNotStarted, whenReady } from "./boot";

type Injected = {
  force?: boolean;
  level?: string;
  wcag?: string;
  targetSize?: number | string;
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

  const wcag = (injected.wcag ?? script?.dataset.wcag) === "2.1";
  const size = Number(injected.targetSize ?? script?.dataset.targetSize);
  const targetSize = size === 44 || size === 48 ? size : null;

  start({
    force: true,
    ...(level ? { level } : {}),
    ...(wcag ? { wcag: "2.1" as const } : {}),
    ...(targetSize === null ? {} : { targetSize }),
    ...(injected.overlay === false ? { overlay: false } : {}),
    ...liveOf(script),
  });
};

const safeBoot = (): void => {
  try {
    boot();
  } catch (error) {
    warnNotStarted(error);
  }
};

if (
  isLocalPage() ||
  injected.force === true ||
  script?.dataset.force !== undefined
) {
  whenReady(safeBoot);
}
