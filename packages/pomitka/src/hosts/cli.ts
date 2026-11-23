import "../core/lang";
import { createInstance, flushOf } from "../instance";
import type { Instance } from "../instance";
import { guard } from "../report/guard";
import { CLI_RULES } from "../rules/cli";
import { whenReady } from "./boot";

type Injected = { level?: string; wcag?: string };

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

const injected = SCOPE.__POMITKA__ ?? {};

Reflect.deleteProperty(SCOPE, "__POMITKA__");

const boot = (): void => {
  if (SCOPE[CLI_KEY] !== undefined) {
    return;
  }

  const instance = createInstance(
    {
      id: "cli",
      level: injected.level === "aaa" ? "aaa" : "aa",
      wcag: injected.wcag === "2.1" ? "2.1" : "2.2",
    },
    CLI_RULES
  );

  SCOPE[CLI_KEY] = {
    flush: async () => {
      await flushOf(instance)?.();
    },
    guard,
    instance,
  };
};

whenReady(boot);
