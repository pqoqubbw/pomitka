import { isLocalPage } from "../core/local";
import { flushOf } from "../instance";
import type { Instance } from "../instance";
import { start } from "../lens";
import { guard } from "../report/guard";

type Injected = {
  force?: boolean;
  level?: string;
  overlay?: boolean;
  cli?: boolean;
};

type Cli = {
  instance: Instance;
  guard: typeof guard;
  flush: () => Promise<void>;
};

const CLI_KEY = Symbol.for("pomitka.cli");

const SCOPE: typeof globalThis & {
  __POMITKA__?: Injected;
  [CLI_KEY]?: Cli;
} = globalThis;

const script = document.currentScript;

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

  if (injected.cli === true) {
    if (SCOPE[CLI_KEY] !== undefined) {
      return;
    }

    const instance = start({
      expose: false,
      force: true,
      id: "cli",
      live: false,
      overlay: false,
      ...(level ? { level } : {}),
    });

    SCOPE[CLI_KEY] = {
      flush: async () => {
        await flushOf(instance)?.();
      },
      guard,
      instance,
    };

    return;
  }

  start({
    force: true,
    ...(level ? { level } : {}),
    ...(injected.overlay === false ? { overlay: false } : {}),
    ...liveOf(script),
  });
};

if (
  isLocalPage() ||
  injected.force === true ||
  script?.dataset.force !== undefined
) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
