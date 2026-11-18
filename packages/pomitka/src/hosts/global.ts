import { isLocalPage } from "../core/local";
import type { Instance } from "../instance";
import { start } from "../lens";
import { guard } from "../report/guard";

type Injected = {
  force?: boolean;
  level?: string;
  overlay?: boolean;
  cli?: boolean;
};

type Cli = { instance: Instance; guard: typeof guard };

const CLI_KEY = Symbol.for("pomitka.cli");

const SCOPE: typeof globalThis & {
  __POMITKA__?: Injected;
  [CLI_KEY]?: Cli;
} = globalThis;

const script = document.currentScript;

const injected = SCOPE.__POMITKA__ ?? {};

Reflect.deleteProperty(SCOPE, "__POMITKA__");

const boot = (): void => {
  const level =
    (injected.level ?? script?.dataset.level) === "aaa" ? "aaa" : undefined;

  if (injected.cli === true) {
    if (SCOPE[CLI_KEY] !== undefined) {
      return;
    }

    SCOPE[CLI_KEY] = {
      guard,
      instance: start({
        expose: false,
        force: true,
        id: "cli",
        overlay: false,
        ...(level ? { level } : {}),
      }),
    };

    return;
  }

  start({
    force: true,
    ...(level ? { level } : {}),
    ...(injected.overlay === false ? { overlay: false } : {}),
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
