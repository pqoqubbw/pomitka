import "../core/lang";
import { createInstance, flushOf } from "../instance";
import type { Instance } from "../instance";
import { guard } from "../report/guard";
import { CLI_RULES } from "../rules/cli";
import { whenReady } from "./boot";

type Injected = { level?: string; wcag?: string };

type Fault = { message: string; detail: string };

type Cli = {
  instance: Instance;
  guard: typeof guard;
  flush: () => Promise<void>;
  faults: () => Fault[];
};

const FAULT_MAX = 5;
const OWN_PREFIX = /^pomitka: /u;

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

  const faults: Fault[] = [];

  instance.subscribe((event) => {
    if (event.type === "error" && faults.length < FAULT_MAX) {
      faults.push({
        detail: String(event.error),
        message: event.message.replace(OWN_PREFIX, ""),
      });
    }
  });

  SCOPE[CLI_KEY] = {
    faults: () => [...faults],
    flush: async () => {
      await flushOf(instance)?.();
    },
    guard,
    instance,
  };
};

whenReady(boot);
